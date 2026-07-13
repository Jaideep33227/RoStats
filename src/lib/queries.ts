import "server-only";
import { prisma } from "@/lib/prisma";
import { hypeScore } from "@/lib/estimates";
import { memoizeTTL } from "@/lib/cache";

export interface GameRow {
  universeId: number;
  name: string;
  creatorName: string | null;
  creatorId: number | null;
  creatorType: string | null;
  genre: string | null;
  iconUrl: string | null;
  thumbnailUrl: string | null;
  playing: number;
  visits: number;
  favorites: number;
  upVotes: number;
  downVotes: number;
  likeRatio: number | null;
  estEarnings: number;
  estEarningsRobux: number;
  sessionMinutes: number | null;
  rankOverall: number | null;
  takenAt: Date;
  // movement
  playing24hAgo: number | null;
  change24hPct: number | null;
  rank24hAgo: number | null;
  rankChange24h: number | null;
  isNew: boolean;
  hype: number;
}

const ratio = (up: number, down: number) =>
  up + down === 0 ? null : (up / (up + down)) * 100;

/**
 * Master game rows. Reads the tiny materialized GameLatest table (rebuilt by
 * the collector each pass) so this is a single fast indexed scan instead of a
 * distinct-scan over all snapshots. Falls back to building from snapshots if
 * GameLatest hasn't been populated yet. Cached 20s across requests.
 */
export const getGameRows = memoizeTTL(async (): Promise<GameRow[]> => {
  const latest = await prisma.gameLatest.findMany();
  if (!latest.length) return buildGameRows(); // first run before materialize
  return latest.map((g) => ({
    universeId: Number(g.universeId),
    name: g.name,
    creatorName: g.creatorName,
    creatorId: g.creatorId ? Number(g.creatorId) : null,
    creatorType: g.creatorType,
    genre: g.genre,
    iconUrl: g.iconUrl,
    thumbnailUrl: g.thumbnailUrl,
    playing: g.playing,
    visits: Number(g.visits),
    favorites: g.favorites,
    upVotes: g.upVotes,
    downVotes: g.downVotes,
    likeRatio: ratio(g.upVotes, g.downVotes),
    estEarnings: g.estEarnings,
    estEarningsRobux: g.estEarningsRobux,
    sessionMinutes: g.sessionMinutes,
    rankOverall: g.rankOverall,
    takenAt: g.takenAt,
    playing24hAgo: g.change24hPct != null ? Math.round(g.playing / (1 + g.change24hPct / 100)) : null,
    change24hPct: g.change24hPct,
    rank24hAgo: g.rankOverall != null && g.rankChange24h != null ? g.rankOverall + g.rankChange24h : null,
    rankChange24h: g.rankChange24h,
    isNew: g.isNew,
    hype: g.hype,
  }));
}, 20_000);

async function buildGameRows(): Promise<GameRow[]> {
  const now = Date.now();
  const dayCut = new Date(now - 24 * 3600 * 1000);
  const newCut = new Date(now - 24 * 3600 * 1000);

  const [games, latest, dayAgo] = await Promise.all([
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
  ]);

  const gameMap = new Map(games.map((g) => [g.universeId.toString(), g]));
  const dayMap = new Map(dayAgo.map((s) => [s.gameId.toString(), s]));

  const rows: GameRow[] = [];
  for (const s of latest) {
    const g = gameMap.get(s.gameId.toString());
    if (!g) continue;
    const prev = dayMap.get(s.gameId.toString());
    const change24hPct =
      prev && prev.playing > 0 ? ((s.playing - prev.playing) / prev.playing) * 100 : null;
    const rankChange24h =
      prev?.rankOverall != null && s.rankOverall != null
        ? prev.rankOverall - s.rankOverall // positive = climbed
        : null;
    rows.push({
      universeId: Number(g.universeId),
      name: g.name,
      creatorName: g.creatorName,
      creatorId: g.creatorId ? Number(g.creatorId) : null,
      creatorType: g.creatorType,
      genre: g.genre,
      iconUrl: g.iconUrl,
      thumbnailUrl: g.thumbnailUrl,
      playing: s.playing,
      visits: Number(s.visits),
      favorites: s.favorites,
      upVotes: s.upVotes,
      downVotes: s.downVotes,
      likeRatio: ratio(s.upVotes, s.downVotes),
      estEarnings: s.estEarnings,
      estEarningsRobux: s.estEarningsRobux ?? 0,
      sessionMinutes: s.sessionMinutes ?? null,
      rankOverall: s.rankOverall,
      takenAt: s.takenAt,
      playing24hAgo: prev?.playing ?? null,
      change24hPct,
      rank24hAgo: prev?.rankOverall ?? null,
      rankChange24h,
      isNew: g.firstSeenAt >= newCut,
      hype: hypeScore(s.playing, change24hPct ?? 0),
    });
  }
  return rows;
}

export interface SeriesPoint {
  t: number; // epoch ms
  playing: number;
  visits: number;
  favorites: number;
  upVotes: number;
  downVotes: number;
  estEarnings: number;
  estEarningsRobux: number;
  sessionMinutes: number | null;
  rankOverall: number | null;
}

export async function getGameHistory(
  universeId: number,
  sinceMs?: number,
): Promise<SeriesPoint[]> {
  const snaps = await prisma.gameSnapshot.findMany({
    where: {
      gameId: BigInt(universeId),
      ...(sinceMs ? { takenAt: { gte: new Date(sinceMs) } } : {}),
    },
    orderBy: { takenAt: "asc" },
  });
  return snaps.map((s) => ({
    t: s.takenAt.getTime(),
    playing: s.playing,
    visits: Number(s.visits),
    favorites: s.favorites,
    upVotes: s.upVotes,
    downVotes: s.downVotes,
    estEarnings: s.estEarnings,
    estEarningsRobux: s.estEarningsRobux ?? 0,
    sessionMinutes: s.sessionMinutes ?? null,
    rankOverall: s.rankOverall,
  }));
}

export async function getGameUpdateEvents(universeId: number) {
  const events = await prisma.gameUpdateEvent.findMany({
    where: { gameId: BigInt(universeId) },
    orderBy: { detectedAt: "asc" },
  });
  return events.map((e) => ({ t: e.detectedAt.getTime(), note: e.note }));
}

export async function getLatestGlobal() {
  const [latest, peak, series] = await Promise.all([
    prisma.globalSnapshot.findFirst({ orderBy: { takenAt: "desc" } }),
    prisma.globalSnapshot.aggregate({ _max: { peakCCU: true } }),
    prisma.globalSnapshot.findMany({
      orderBy: { takenAt: "desc" },
      take: 96,
    }),
  ]);
  return {
    totalCCU: latest ? Number(latest.totalCCU) : 0,
    peakCCU: Number(peak._max.peakCCU ?? 0),
    trackedGames: latest?.trackedGames ?? 0,
    takenAt: latest?.takenAt ?? null,
    spark: series
      .slice()
      .reverse()
      .map((s) => ({ t: s.takenAt.getTime(), v: Number(s.totalCCU) })),
  };
}

export async function getLastPassTimes() {
  const metas = await prisma.meta.findMany();
  const map: Record<string, string> = {};
  for (const m of metas) map[m.key] = m.value;
  return map;
}
