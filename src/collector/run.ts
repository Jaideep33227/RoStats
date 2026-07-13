import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import { collectGames, collectDiscovery } from "./games";
import { computeRanks } from "./ranks";
import { collectUgc } from "./ugc";
import { collectAvatars } from "./avatars";
import { rebuildCooccurrence } from "./cooccurrence";
// v2 collectors
import { collectServers } from "./servers";
import { collectBadges } from "./badges";
import { collectMetaChanges } from "./meta-changes";
import { collectLimitedValues } from "./limited-values";
import { collectBundles } from "./bundles";
import { checkAnomalies, checkWatchlistAlerts } from "./discord";
import { rebuildGameLatest, rebuildUgcLatest } from "./materialize";
import { resolveWornItems } from "./resolve-worn";
import { getFetchStats } from "@/lib/roblox/robloxFetch";
import { collectRolimonsLimiteds } from "./rolimons";
import { collectLimitedsDiscovery } from "./limiteds-discovery";

async function setMeta(key: string, value: string) {
  await prisma.meta.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

/** Games + ranks + a GlobalSnapshot. The core, frequent pass. */
export async function runGamesPass(): Promise<void> {
  const takenAt = new Date();
  const { tracked, totalCcu } = await collectGames();
  if (tracked > 0) {
    // snapshots created inside collectGames use their own `takenAt`; recompute
    // ranks over the latest snapshot per game instead of an exact timestamp.
    await computeRanksLatest();
    // global snapshot
    const prevPeak = await prisma.globalSnapshot.aggregate({
      _max: { peakCCU: true },
    });
    const peak = Math.max(totalCcu, Number(prevPeak._max.peakCCU ?? 0));
    await prisma.globalSnapshot.create({
      data: {
        takenAt,
        totalCCU: BigInt(totalCcu),
        peakCCU: BigInt(peak),
        trackedGames: tracked,
      },
    });
  }
  // refresh the materialized GameLatest table the website reads from
  try {
    const n = await rebuildGameLatest();
    console.log(`[collect:materialize] GameLatest=${n}`);
  } catch (e) {
    console.warn("[collect:materialize] GameLatest failed", e);
  }
  // persist endpoint health so the website's /health page can show it
  try {
    await setMeta("fetchHealth", JSON.stringify(getFetchStats()));
  } catch {
    /* non-fatal */
  }
  await setMeta("lastGamesPass", takenAt.toISOString());
}

/**
 * Rank the most recent snapshot of each game by CCU. Works regardless of the
 * exact per-row takenAt by selecting each game's latest snapshot.
 */
async function computeRanksLatest(): Promise<void> {
  const games = await prisma.game.findMany({ select: { universeId: true, genre: true } });
  const rows = await prisma.gameSnapshot.findMany({
    distinct: ["gameId"],
    orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
    select: { id: true, gameId: true, playing: true },
  });
  rows.sort((a, b) => b.playing - a.playing);
  const genreMap = new Map(games.map((g) => [g.universeId, g.genre] as const));

  let overall = 0;
  const genreCounters = new Map<string, number>();
  const updates = [];

  for (const s of rows) {
    overall++;
    const genre = genreMap.get(s.gameId) ?? "Unknown";
    const gRank = (genreCounters.get(genre) ?? 0) + 1;
    genreCounters.set(genre, gRank);
    updates.push(
      prisma.gameSnapshot.update({
        where: { id: s.id },
        data: { rankOverall: overall, rankInGenre: gRank },
      })
    );
  }

  // Execute in batches to maximize transaction throughput in SQLite
  const chunkSize = 200;
  for (let i = 0; i < updates.length; i += chunkSize) {
    await prisma.$transaction(updates.slice(i, i + chunkSize));
  }

  console.log(`[collect:ranks] ranked ${rows.length} games`);
}

/** Discovery pass (own cron): grow the catalog by inserting new game stubs. */
export async function runDiscoveryPass(): Promise<void> {
  await collectDiscovery();
  await setMeta("lastDiscovery", new Date().toISOString());
}

/** Fast pass: refresh only the top games by CCU + rebuild GameLatest + global. */
export async function runHotGamesPass(): Promise<void> {
  const takenAt = new Date();
  const { tracked, totalCcu } = await collectGames({ hotOnly: true });
  if (tracked > 0) {
    try {
      await rebuildGameLatest();
    } catch (e) {
      console.warn("[collect:hot] materialize failed", e);
    }
    const prevPeak = await prisma.globalSnapshot.aggregate({ _max: { peakCCU: true } });
    // total CCU for the hot subset isn't platform-wide; keep the last full total
    // as the floor so the hero doesn't dip on a hot-only pass.
    const lastGlobal = await prisma.globalSnapshot.findFirst({ orderBy: { takenAt: "desc" } });
    const total = Math.max(totalCcu, Number(lastGlobal?.totalCCU ?? 0));
    const peak = Math.max(total, Number(prevPeak._max.peakCCU ?? 0));
    await prisma.globalSnapshot.create({
      data: {
        takenAt,
        totalCCU: BigInt(total),
        peakCCU: BigInt(peak),
        trackedGames: lastGlobal?.trackedGames ?? tracked,
      },
    });
  }
  await setMeta("lastHotPass", takenAt.toISOString());
}

export async function runUgcPass(): Promise<void> {
  await collectUgc();
  try {
    const n = await rebuildUgcLatest();
    console.log(`[collect:materialize] UgcLatest=${n}`);
  } catch (e) {
    console.warn("[collect:materialize] UgcLatest failed", e);
  }
  await setMeta("lastUgcPass", new Date().toISOString());
}

export async function runAvatarsPass(): Promise<void> {
  await collectAvatars();
  await setMeta("lastAvatarsPass", new Date().toISOString());
}

export async function runCooccurrencePass(): Promise<void> {
  await rebuildCooccurrence();
  // resolve metadata for the most-worn assets so avatar features are legible
  try {
    await resolveWornItems(250);
    await rebuildUgcLatest();
  } catch (e) {
    console.warn("[collect:resolve-worn] failed", e);
  }
  await setMeta("lastCooccurrencePass", new Date().toISOString());
}

// v2 pass runners
export async function runServersPass(): Promise<void> {
  await collectServers();
  await setMeta("lastServersPass", new Date().toISOString());
}

export async function runBadgesPass(): Promise<void> {
  await collectBadges();
  await setMeta("lastBadgesPass", new Date().toISOString());
}

export async function runMetaChangePass(): Promise<void> {
  await collectMetaChanges();
  await setMeta("lastMetaChangePass", new Date().toISOString());
}

export async function runLimitedValuesPass(): Promise<void> {
  await collectLimitedValues();
  await setMeta("lastLimitedValuesPass", new Date().toISOString());
}

export async function runBundlesPass(): Promise<void> {
  await collectBundles();
  await setMeta("lastBundlesPass", new Date().toISOString());
}

export async function runRolimonsSeedPass(): Promise<void> {
  await collectRolimonsLimiteds();
  await setMeta("lastRolimonsSeedPass", new Date().toISOString());
}

export async function runLimitedsDiscoveryPass(): Promise<void> {
  await collectLimitedsDiscovery();
  await setMeta("lastLimitedsDiscoveryPass", new Date().toISOString());
}

export async function runAlertsPass(): Promise<void> {
  await checkAnomalies();
  await checkWatchlistAlerts();
  await setMeta("lastAlertsPass", new Date().toISOString());
}

/** Full pass — used by manual refresh and the seed-on-empty boot. */
export async function runFullPass(): Promise<void> {
  // discover NEW games first so the games pass can pick up fresh stubs
  try { await runDiscoveryPass(); } catch (e) { console.warn("[full] discovery failed", e); }
  await runGamesPass();
  await runUgcPass();
  await runAvatarsPass();
  await runCooccurrencePass();
  // v2 — best-effort, don't block the core pass
  if (config.collector_v2.serversEnabled) {
    try { await runServersPass(); } catch (e) { console.warn("[full] servers failed", e); }
  }
  try { await runBadgesPass(); } catch (e) { console.warn("[full] badges failed", e); }
  try { await runMetaChangePass(); } catch (e) { console.warn("[full] meta failed", e); }
  try { await runLimitedValuesPass(); } catch (e) { console.warn("[full] limitedValues failed", e); }
  try { await runRolimonsSeedPass(); } catch (e) { console.warn("[full] rolimons seed failed", e); }
  try { await runLimitedsDiscoveryPass(); } catch (e) { console.warn("[full] limiteds discovery failed", e); }
  try { await runBundlesPass(); } catch (e) { console.warn("[full] bundles failed", e); }
  try { await runAlertsPass(); } catch (e) { console.warn("[full] alerts failed", e); }
}

/** Is the DB empty (no games yet)? Used to trigger the first pass on boot. */
export async function isDbEmpty(): Promise<boolean> {
  const n = await prisma.game.count();
  return n === 0;
}

// keep the unused import honest — computeRanks (exact timestamp variant) is
// still exported for tests / manual use.
export { computeRanks };
