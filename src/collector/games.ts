import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import {
  getTrendingUniverseIds,
  getCreatorGames,
  searchGames,
  getGameDetails,
  getGameVotes,
  getGameIcons,
  getGameThumbnails,
  getGamepasses,
} from "@/lib/roblox/api";
import { estimateDailyEarnings, estimateSessionMinutes } from "@/lib/estimates";
import { hasOpenCloud, getUniverseCloud, deviceFlagsFromCloud } from "@/lib/roblox/openCloud";

const DISCOVERY_KEYWORDS = [
  "simulator", "tycoon", "obby", "rpg", "horror", "roleplay", "anime",
  "tower defense", "racing", "pet", "clicker", "survival", "fps", "fashion",
  "story", "city", "war", "zombie", "parkour", "dress up", "cafe", "school",
  "prison", "ninja", "dragon", "magic", "build", "battle", "tower", "escape",
  "farm", "fishing", "cooking", "music", "dance", "soccer", "basketball",
  "car", "plane", "train", "hangout", "vibe", "rng", "gacha", "idle", "merge",
  "puzzle", "adventure", "shooter", "tower of hell", "brainrot", "sword",
  "kingdom", "empire", "restaurant", "hospital", "police", "army", "pirate",
  "wizard", "robot", "alien", "space", "ocean", "island", "jungle", "winter",
  "halloween", "christmas", "easter", "summer", "trading", "auto", "afk",
];

/**
 * Discover NEW universe ids from live sources (trending + creator catalogs +
 * keyword search). These get inserted as stubs; the rotating refresh in
 * collectGames updates their live stats over subsequent passes. Returns up to
 * `cap` ids. Does NOT include the whole DB (that's what the refresh slice is for).
 */
/**
 * Discover as many universe ids as possible from all known sources:
 * 1. Trending charts (large batch)
 * 2. Creator catalogs (rotating slice per pass, cursor in Meta)
 * 3. Keyword search (many genres, full pagination)
 */
async function discoverUniverseIds(): Promise<number[]> {
  const ids = new Set<number>();

  // 1. trending charts — get the full list
  try {
    const trending = await getTrendingUniverseIds(5000);
    for (const id of trending) if (id) ids.add(id);
    console.log(`[discover] trending: +${trending.length} ids (total: ${ids.size})`);
  } catch (e) {
    console.warn("[discover] trending failed:", e);
  }

  // 2. Creator catalogs — a rotating slice per pass (crawling ALL creators
  // every pass made a single discovery pass take hours and it rarely finished;
  // the rotation cursor lives in Meta so every creator still gets covered).
  const allCreators = await prisma.game.findMany({
    where: { creatorId: { not: null } },
    select: { creatorId: true, creatorType: true },
    distinct: ["creatorId"],
    orderBy: { lastSeenAt: "asc" },
  });
  const perPass = config.collector.creatorsPerDiscoveryPass;
  const rawOffset = await prisma.meta.findUnique({ where: { key: "creatorCrawlOffset" } });
  let offset = rawOffset ? parseInt(rawOffset.value, 10) : 0;
  if (!Number.isFinite(offset) || offset >= allCreators.length) offset = 0;
  const creatorSlice = allCreators.slice(offset, offset + perPass);
  console.log(
    `[discover] crawling ${creatorSlice.length}/${allCreators.length} creator catalogs (offset ${offset})...`,
  );
  for (let i = 0; i < creatorSlice.length; i++) {
    const cr = creatorSlice[i];
    try {
      const gameIds = await getCreatorGames(
        cr.creatorType === "Group" ? "Group" : "User",
        Number(cr.creatorId),
        config.collector.creatorCrawlPages,
      );
      for (const id of gameIds) if (id) ids.add(id);
      if (i > 0 && i % 100 === 0)
        console.log(`[discover] creator crawl: ${i}/${creatorSlice.length} (${ids.size} ids found)`);
      // small delay to avoid hammering creator endpoints
      if (i < creatorSlice.length - 1) await new Promise((r) => setTimeout(r, 30));
    } catch {
      /* ignore individual creator failures */
    }
  }
  await prisma.meta.upsert({
    where: { key: "creatorCrawlOffset" },
    create: { key: "creatorCrawlOffset", value: String(offset + creatorSlice.length) },
    update: { value: String(offset + creatorSlice.length) },
  });

  // 3. keyword search — more keywords, more pages
  const keywords = [
    ...DISCOVERY_KEYWORDS,
    "adopt me", "blox fruits", "murder mystery", "Brookhaven", "Bloxburg",
    " Royale", "Piggy", "Tower of Hell", "Arsenal", "Rogue", "Strucid",
    "Jailbreak", "Work at a Pizza Place", "Welcome to Bloxburg",
    "Bee Swarm Simulator", "Murder Mystery 2", "Pet Simulator X",
    "Blox Fruits", "King Legacy", "Anime Dimensions", "Strongest Punch",
    "Combat Warriors", "A One Piece Game", "Kat", "2Player", "Goal",
  ];
  for (const kw of keywords) {
    try {
      const found = await searchGames(kw, config.collector.searchPagesPerKeyword);
      for (const id of found) if (id) ids.add(id);
    } catch {
      /* ignore */
    }
  }

  // NOTE: the old "sequential universe ID scan" was removed — current games
  // have universe ids in the billions, so scanning upward from 2M only ever
  // found dead 2008-era places and polluted the catalog with junk stubs.

  return [...ids];
}

/**
 * Discovery pass (own cron, slow): find NEW universe ids and insert them as
 * stubs so the rotating refresh in collectGames picks them up. This is what
 * grows the catalog toward tens of thousands.
 */
export async function collectDiscovery(): Promise<{ discovered: number; added: number; catalog: number }> {
  const catalogBefore = await prisma.game.count();
  if (catalogBefore >= config.collector.catalogCap) {
    console.log(`[collect:discovery] catalog at cap (${catalogBefore}) — skipping`);
    return { discovered: 0, added: 0, catalog: catalogBefore };
  }
  const discovered = await discoverUniverseIds();
  const added = await insertStubs(discovered);
  const catalog = await prisma.game.count();
  console.log(
    `[collect:discovery] discovered ${discovered.length} ids · +${added} new stubs · catalog ${catalog}`,
  );
  return { discovered: discovered.length, added, catalog };
}

/** Insert newly-discovered ids as stub Game rows (invisible until refreshed). */
async function insertStubs(ids: number[]): Promise<number> {
  if (!ids.length) return 0;
  const existing = await prisma.game.findMany({
    where: { universeId: { in: ids.map((i) => BigInt(i)) } },
    select: { universeId: true },
  });
  const have = new Set(existing.map((g) => g.universeId.toString()));
  const stubs = ids
    .filter((id) => !have.has(String(id)))
    .map((id) => ({
      universeId: BigInt(id),
      name: `Universe ${id}`,
      // very old lastSeenAt so the rotating refresh picks them up first
      firstSeenAt: new Date(),
      lastSeenAt: new Date(0),
    }));
  if (!stubs.length) return 0;
  // chunk to avoid huge single inserts
  for (let i = 0; i < stubs.length; i += 5000) {
    await prisma.game.createMany({ data: stubs.slice(i, i + 5000) });
  }
  return stubs.length;
}

/**
 * One games pass:
 *  1. discover universes (DB + trending + creators + search)
 *  2. fetch details + votes + icons/thumbnails
 *  3. estimate earnings, write GameSnapshot, upsert Game
 *  4. detect `updated` changes -> GameUpdateEvent
 * Rank + movement is computed afterward in ranks.ts.
 */
export async function collectGames(opts: { hotOnly?: boolean } = {}): Promise<{
  tracked: number;
  totalCcu: number;
}> {
  let ids: number[];
  if (opts.hotOnly) {
    // Fast pass: only the current top games by CCU (from the materialized table).
    const hot = await prisma.gameLatest.findMany({
      orderBy: { playing: "desc" },
      take: config.collector.hotGamesCount,
      select: { universeId: true },
    });
    ids = hot.map((g) => Number(g.universeId));
    console.log(`[collect:games] HOT pass — refreshing top ${ids.length} games`);
  } else {
    // Refresh a rotating slice: stalest-first (new stubs have epoch lastSeenAt
    // so they're refreshed first), bounded so a huge catalog stays per-minute
    // feasible. Discovery (which grows the catalog) runs separately — see
    // collectDiscovery() on its own slower cron.
    const total = await prisma.game.count();
    const slice = await prisma.game.findMany({
      orderBy: { lastSeenAt: "asc" },
      take: config.collector.refreshBatchSize,
      select: { universeId: true },
    });
    ids = slice.map((g) => Number(g.universeId));
    console.log(`[collect:games] catalog ${total} · refreshing ${ids.length} stalest`);
  }
  if (!ids.length) {
    console.warn("[collect:games] no universe ids discovered — skipping pass");
    return { tracked: 0, totalCcu: 0 };
  }

  const [details, votes, icons, thumbs] = await Promise.all([
    getGameDetails(ids),
    getGameVotes(ids),
    getGameIcons(ids),
    getGameThumbnails(ids),
  ]);

  const takenAt = new Date();
  let totalCcu = 0;
  let tracked = 0;
  let gamepassBudget = config.collector.gamepassBudgetPerPass;

  // process higher-CCU games first so the gamepass budget is spent where it matters
  details.sort((a, b) => (b.playing ?? 0) - (a.playing ?? 0));

  for (const d of details) {
    const v = votes.get(d.id);
    const up = v?.upVotes ?? 0;
    const down = v?.downVotes ?? 0;
    const icon = icons.get(d.id) ?? null;
    const thumb = thumbs.get(d.id) ?? null;
    const updated = d.updated ? new Date(d.updated) : null;

    // Earnings need gamepass prices — fetched for higher-CCU games, within a
    // per-pass budget so a big catalog doesn't explode call volume.
    let gamepassPrices: number[] = [];
    if (
      config.collector.gamepassEnabled &&
      gamepassBudget > 0 &&
      d.playing >= config.collector.gamepassCcuFloor
    ) {
      gamepassBudget--;
      try {
        const passes = await getGamepasses(d.id);
        gamepassPrices = passes
          .map((p) => p.price)
          .filter((p): p is number => typeof p === "number" && p > 0);
        // keep gamepasses table fresh
        for (const p of passes) {
          await prisma.gamepass.upsert({
            where: { id: BigInt(p.id) },
            create: {
              id: BigInt(p.id),
              gameId: BigInt(d.id),
              name: p.name,
              price: p.price ?? null,
            },
            update: { name: p.name, price: p.price ?? null, lastSeenAt: takenAt },
          });
        }
      } catch (e) {
        console.warn(`[collect:games] gamepass fetch failed for ${d.id}`, e);
      }
    }

    // --- engagement signals for session-time + earnings (from our own history)
    const dayAgo = await prisma.gameSnapshot.findFirst({
      where: { gameId: BigInt(d.id), takenAt: { lte: new Date(takenAt.getTime() - 24 * 3600 * 1000) } },
      orderBy: { takenAt: "desc" },
      select: { visits: true },
    });
    const visitsPerDay = dayAgo
      ? Math.max(0, Number(d.visits ?? 0) - Number(dayAgo.visits))
      : Math.round(Number(d.visits ?? 0) * config.earnings.visitsConversion); // bootstrap

    const recent = await prisma.gameSnapshot.aggregate({
      where: { gameId: BigInt(d.id), takenAt: { gte: new Date(takenAt.getTime() - 24 * 3600 * 1000) } },
      _avg: { playing: true },
      _max: { playing: true },
      _count: true,
    });
    const peakRecent = Math.max(recent._max.playing ?? 0, d.playing);
    const avgRecent = recent._avg.playing ?? d.playing;
    const stickiness = peakRecent > 0 ? avgRecent / peakRecent : 0.4;
    const snapshotCount = recent._count;

    const sessionMinutes = estimateSessionMinutes({
      playing: d.playing,
      visitsPerDay,
      stickiness,
      snapshotCount,
    });

    const earnings = estimateDailyEarnings({
      playing: d.playing,
      visitsPerDay,
      gamepassPrices,
      sessionMinutes,
      genre: d.genre,
    });

    // upsert Game, detect update events
    const existing = await prisma.game.findUnique({
      where: { universeId: BigInt(d.id) },
      select: { updated: true, devices: true },
    });

    // Open Cloud enrichment (only with a key, and only once per game until we
    // have device flags) — fills VR / voice / age / supported devices.
    let flags: {
      isVr: boolean;
      hasVoiceChat: boolean;
      ageRating: string | null;
      devices: string[];
    } | null = null;
    if (hasOpenCloud() && !existing?.devices) {
      const cloud = await getUniverseCloud(d.id);
      if (cloud) flags = deviceFlagsFromCloud(cloud);
    }

    await prisma.game.upsert({
      where: { universeId: BigInt(d.id) },
      create: {
        universeId: BigInt(d.id),
        rootPlaceId: d.rootPlaceId ? BigInt(d.rootPlaceId) : null,
        name: d.name,
        description: d.description ?? null,
        creatorName: d.creator?.name ?? null,
        creatorId: d.creator?.id ? BigInt(d.creator.id) : null,
        creatorType: d.creator?.type ?? null,
        genre: d.genre ?? null,
        created: d.created ? new Date(d.created) : null,
        updated,
        iconUrl: icon,
        thumbnailUrl: thumb,
        maxPlayers: d.maxPlayers ?? null,
        isVr: flags?.isVr ?? false,
        hasVoiceChat: flags?.hasVoiceChat ?? false,
        ageRating: flags?.ageRating ?? null,
        devices: flags ? JSON.stringify(flags.devices) : null,
        firstSeenAt: takenAt,
        lastSeenAt: takenAt,
      },
      update: {
        ...(flags
          ? {
              isVr: flags.isVr,
              hasVoiceChat: flags.hasVoiceChat,
              ageRating: flags.ageRating ?? undefined,
              devices: JSON.stringify(flags.devices),
            }
          : {}),
        name: d.name,
        description: d.description ?? undefined,
        creatorName: d.creator?.name ?? undefined,
        creatorId: d.creator?.id ? BigInt(d.creator.id) : undefined,
        creatorType: d.creator?.type ?? undefined,
        genre: d.genre ?? undefined,
        updated,
        iconUrl: icon ?? undefined,
        thumbnailUrl: thumb ?? undefined,
        lastSeenAt: takenAt,
      },
    });

    if (
      updated &&
      existing?.updated &&
      updated.getTime() !== existing.updated.getTime()
    ) {
      await prisma.gameUpdateEvent.create({
        data: { gameId: BigInt(d.id), updatedTo: updated, detectedAt: takenAt, note: "Game updated" },
      });
    }

    await prisma.gameSnapshot.create({
      data: {
        gameId: BigInt(d.id),
        takenAt,
        playing: d.playing ?? 0,
        visits: BigInt(d.visits ?? 0),
        favorites: d.favoritedCount ?? 0,
        upVotes: up,
        downVotes: down,
        estEarnings: earnings.usdPerDay,
        estEarningsRobux: earnings.robuxPerDay,
        sessionMinutes,
      },
    });

    totalCcu += d.playing ?? 0;
    tracked++;
  }

  // Rotate out ids in this slice that returned NO details (deleted/private):
  // bump their lastSeenAt so they don't clog the stalest queue next pass.
  if (!opts.hotOnly) {
    const gotDetails = new Set(details.map((d) => d.id));
    const dead = ids.filter((id) => !gotDetails.has(id));
    if (dead.length) {
      await prisma.game.updateMany({
        where: { universeId: { in: dead.map((id) => BigInt(id)) } },
        data: { lastSeenAt: takenAt },
      });
    }
  }

  console.log(`[collect:games] wrote ${tracked} snapshots, total CCU ${totalCcu}`);
  return { tracked, totalCcu };
}
