import { prisma } from "@/lib/prisma";
import { hypeScore } from "@/lib/estimates";

const ratio = (up: number, down: number) =>
  up + down === 0 ? null : (up / (up + down)) * 100;

let rebuildLock = false;

async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const start = Date.now();
  while (rebuildLock) {
    if (Date.now() - start > 30000) {
      console.warn(`[materialize] lock for "${key}" timed out after 30s — skipping`);
      return 0 as T;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  rebuildLock = true;
  try {
    return await fn();
  } finally {
    rebuildLock = false;
  }
}

/**
 * Rebuild the GameLatest / UgcLatest materialized tables from the snapshot
 * history. Runs at the end of each collection pass so the website reads tiny,
 * indexed tables instead of distinct-scanning millions of snapshot rows.
 *
 * Uses a mutex lock to prevent concurrent rebuilds from interleaving their
 * delete/create operations (which would cause brief empty-table reads).
 */
export async function rebuildGameLatest(): Promise<number> {
  return withLock("gameLatest", async () => {
    const now = Date.now();
    const dayCut = new Date(now - 24 * 3600 * 1000);

    const [games, latest, dayAgo, priorRanks] = await Promise.all([
      prisma.game.findMany(),
      prisma.gameSnapshot.findMany({
        distinct: ["gameId"],
        orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
      }),
      prisma.gameSnapshot.findMany({
        where: { takenAt: { lte: dayCut } },
        distinct: ["gameId"],
        orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
      }),
      prisma.gameLatest.findMany({ select: { universeId: true, rankOverall: true } }),
    ]);

    const gameMap = new Map(games.map((g) => [g.universeId.toString(), g]));
    const dayMap = new Map(dayAgo.map((s) => [s.gameId.toString(), s]));
    const priorRankMap = new Map(priorRanks.map((r) => [r.universeId.toString(), r.rankOverall]));
    const newCut = new Date(now - 24 * 3600 * 1000);

    const rows = latest
      .map((s) => {
        const g = gameMap.get(s.gameId.toString());
        if (!g) return null;
        const prev = dayMap.get(s.gameId.toString());
        const change24hPct =
          prev && prev.playing > 0 ? ((s.playing - prev.playing) / prev.playing) * 100 : null;
        const effRank = s.rankOverall ?? priorRankMap.get(s.gameId.toString()) ?? null;
        const rankChange24h =
          prev?.rankOverall != null && effRank != null ? prev.rankOverall - effRank : null;
        return {
          universeId: g.universeId,
          name: g.name,
          creatorName: g.creatorName,
          creatorId: g.creatorId,
          creatorType: g.creatorType,
          genre: g.genre,
          iconUrl: g.iconUrl,
          thumbnailUrl: g.thumbnailUrl,
          playing: s.playing,
          visits: s.visits,
          favorites: s.favorites,
          upVotes: s.upVotes,
          downVotes: s.downVotes,
          estEarnings: s.estEarnings,
          estEarningsRobux: s.estEarningsRobux ?? 0,
          sessionMinutes: s.sessionMinutes ?? null,
          rankOverall: effRank,
          change24hPct,
          rankChange24h,
          isNew: g.firstSeenAt >= newCut,
          hype: hypeScore(s.playing, change24hPct ?? 0),
          takenAt: s.takenAt,
        };
      })
      .filter((r): r is NonNullable<typeof r> => !!r);

    await prisma.$transaction([
      prisma.gameLatest.deleteMany({}),
      ...chunk(rows, 200).map((c) => prisma.gameLatest.createMany({ data: c })),
    ]);
    return rows.length;
  });
}

export async function rebuildUgcLatest(): Promise<number> {
  return withLock("ugcLatest", async () => {
    const dayCut = new Date(Date.now() - 24 * 3600 * 1000);
    const [items, latest, dayAgo] = await Promise.all([
      prisma.ugcItem.findMany(),
      prisma.ugcSnapshot.findMany({
        distinct: ["itemId"],
        orderBy: [{ itemId: "asc" }, { takenAt: "desc" }],
      }),
      prisma.ugcSnapshot.findMany({
        where: { takenAt: { lte: dayCut } },
        distinct: ["itemId"],
        orderBy: [{ itemId: "asc" }, { takenAt: "desc" }],
      }),
    ]);
    const itemMap = new Map(items.map((i) => [i.assetId.toString(), i]));
    const dayMap = new Map(dayAgo.map((s) => [s.itemId.toString(), s]));

    const rows = latest
      .map((s) => {
        const it = itemMap.get(s.itemId.toString());
        if (!it) return null;
        const prev = dayMap.get(s.itemId.toString());
        const favChange24h =
          prev?.favorites != null && s.favorites != null ? s.favorites - prev.favorites : null;
        const priceChange24h =
          prev?.price != null && s.price != null && prev.price > 0
            ? ((s.price - prev.price) / prev.price) * 100
            : null;
        return {
          assetId: it.assetId,
          name: it.name,
          assetType: it.assetType,
          category: it.category,
          creatorName: it.creatorName,
          creatorId: it.creatorId,
          price: s.price ?? it.price,
          isLimited: it.isLimited,
          iconUrl: it.iconUrl,
          favorites: s.favorites,
          rap: s.rap,
          lowestResalePrice: s.lowestResalePrice,
          numSellers: s.numSellers,
          salesEstimate: s.salesEstimate,
          favChange24h,
          priceChange24h,
          value: it.value,
          demand: it.demand,
          trend: it.trend,
          projected: it.projected,
          rare: it.rare,
          takenAt: s.takenAt,
        };
      })
      .filter((r): r is NonNullable<typeof r> => !!r);

    await prisma.$transaction([
      prisma.ugcLatest.deleteMany({}),
      ...chunk(rows, 200).map((c) => prisma.ugcLatest.createMany({ data: c })),
    ]);
    return rows.length;
  });
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function rebuildMaterialized(): Promise<void> {
  const g = await rebuildGameLatest();
  const u = await rebuildUgcLatest();
  console.log(`[collect:materialize] GameLatest=${g} UgcLatest=${u}`);
}
