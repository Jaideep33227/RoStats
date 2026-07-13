import "server-only";
import { prisma } from "@/lib/prisma";
import { config } from "@/config";

// ---------------------------------------------------------------------------
// Servers
// ---------------------------------------------------------------------------
export async function getServerHistory(universeId: number) {
  return prisma.serverSnapshot.findMany({
    where: { gameId: BigInt(universeId) },
    orderBy: { takenAt: "asc" },
  });
}

export async function getLatestServerSnap(universeId: number) {
  return prisma.serverSnapshot.findFirst({
    where: { gameId: BigInt(universeId) },
    orderBy: { takenAt: "desc" },
  });
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
export async function getGameBadgesLocal(universeId: number) {
  const badges = await prisma.badge.findMany({
    where: { gameId: BigInt(universeId) },
    include: {
      snapshots: { orderBy: { takenAt: "desc" }, take: 1 },
    },
  });
  return badges.map((b) => {
    const s = b.snapshots[0];
    return {
      id: Number(b.id),
      name: b.name,
      description: b.description,
      iconUrl: b.iconUrl,
      enabled: b.enabled,
      winRate: s?.winRatePercentage ?? 0,
      awarded: Number(s?.awardedCount ?? 0),
      pastDay: s?.pastDayAwardedCount ?? 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Meta change history
// ---------------------------------------------------------------------------
export async function getMetaHistory(universeId: number) {
  return prisma.gameMetaSnapshot.findMany({
    where: { gameId: BigInt(universeId) },
    orderBy: { takenAt: "desc" },
    take: 50,
  });
}

// ---------------------------------------------------------------------------
// Engagement / stickiness / session time
// ---------------------------------------------------------------------------
export async function getEngagementStats(universeId: number) {
  const id = BigInt(universeId);
  const snaps = await prisma.gameSnapshot.findMany({
    where: { gameId: id },
    orderBy: { takenAt: "desc" },
    take: 288, // ~24h at 5-min intervals
    select: { playing: true, visits: true, upVotes: true, downVotes: true, takenAt: true },
  });
  if (!snaps.length) return null;

  const ccus = snaps.map((s) => s.playing);
  const peak = Math.max(...ccus);
  const avg = ccus.reduce((a, b) => a + b, 0) / ccus.length;
  const stickiness = avg > 0 ? Math.round((avg / peak) * 100) : 0;

  // Sentiment over time
  const sentiment = snaps
    .filter((s) => s.upVotes + s.downVotes > 0)
    .map((s) => ({
      t: s.takenAt.getTime(),
      ratio: (s.upVotes / (s.upVotes + s.downVotes)) * 100,
    }));

  // Session time estimate
  const latest = snaps[0];
  const totalVisits = Number(latest.visits);
  const estSessionMin = config.sessionEstimate.avgSessionMinutes;

  // Anomaly check: biggest hourly CCU change
  let maxHourlyChange = 0;
  for (let i = 0; i < ccus.length - 12 && i < ccus.length; i++) {
    const prev = ccus[i + 12]; // ~1 hour ago
    if (prev && prev > 0) {
      const pctChange = Math.abs(((ccus[i] - prev) / prev) * 100);
      maxHourlyChange = Math.max(maxHourlyChange, pctChange);
    }
  }
  const hasAnomaly = maxHourlyChange >= config.collector_v2.anomalyCcuPct;

  return {
    peak,
    avg: Math.round(avg),
    stickiness,
    estSessionMin,
    sentiment,
    hasAnomaly,
    maxHourlyChange: Math.round(maxHourlyChange),
  };
}

// ---------------------------------------------------------------------------
// Update frequency
// ---------------------------------------------------------------------------
export async function getUpdateFrequency(universeId: number) {
  const events = await prisma.gameUpdateEvent.findMany({
    where: { gameId: BigInt(universeId) },
    orderBy: { detectedAt: "desc" },
    take: 50,
  });
  if (events.length < 2) return { count: events.length, avgDaysBetween: null };
  const gaps: number[] = [];
  for (let i = 0; i < events.length - 1; i++) {
    gaps.push(events[i].detectedAt.getTime() - events[i + 1].detectedAt.getTime());
  }
  const avgMs = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return { count: events.length, avgDaysBetween: Math.round(avgMs / 86400000 * 10) / 10 };
}

// ---------------------------------------------------------------------------
// Notes, Tags
// ---------------------------------------------------------------------------
export async function getNote(refType: string, refId: number) {
  return prisma.note.findUnique({
    where: { refType_refId: { refType, refId: BigInt(refId) } },
  });
}

export async function getTags(refType: string, refId: number) {
  return prisma.tag.findMany({
    where: { refType, refId: BigInt(refId) },
  });
}

// ---------------------------------------------------------------------------
// Predictions
// ---------------------------------------------------------------------------
export async function getActivePredictions() {
  return prisma.prediction.findMany({
    where: { resolvedAt: null },
    orderBy: { guessedAt: "desc" },
  });
}

export async function getPredictionStats() {
  const all = await prisma.prediction.findMany({ where: { resolvedAt: { not: null } } });
  const correct = all.filter((p) => p.correct).length;
  return { total: all.length, correct, rate: all.length > 0 ? (correct / all.length * 100) : 0 };
}

// ---------------------------------------------------------------------------
// Hidden gems
// ---------------------------------------------------------------------------
export async function getHiddenGems(limit = 30) {
  const c = config.hiddenGems;
  // get latest snapshot per game with the criteria
  const games = await prisma.game.findMany({
    select: { universeId: true, name: true, iconUrl: true, genre: true, creatorName: true },
  });
  const snaps = await prisma.gameSnapshot.findMany({
    distinct: ["gameId"],
    orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
    where: { playing: { lte: c.maxCcu } },
  });
  const results = [];
  for (const s of snaps) {
    const total = s.upVotes + s.downVotes;
    if (total < c.minVotes) continue;
    const ratio = (s.upVotes / total) * 100;
    if (ratio < c.minLikeRatioPct) continue;
    const game = games.find((g) => g.universeId === s.gameId);
    if (!game) continue;
    results.push({
      universeId: Number(game.universeId),
      name: game.name,
      iconUrl: game.iconUrl,
      genre: game.genre,
      creatorName: game.creatorName,
      playing: s.playing,
      likeRatio: ratio,
      upVotes: s.upVotes,
      downVotes: s.downVotes,
    });
  }
  return results
    .sort((a, b) => b.likeRatio - a.likeRatio)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Weekly recap data
// ---------------------------------------------------------------------------
export async function getWeeklyRecap() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

  // Games that appeared this week
  const newGames = await prisma.game.count({
    where: { firstSeenAt: { gte: weekAgo } },
  });

  // Biggest CCU gainers
  const latestSnaps = await prisma.gameSnapshot.findMany({
    distinct: ["gameId"],
    orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
  });
  const weekAgoSnaps = await prisma.gameSnapshot.findMany({
    where: { takenAt: { lte: weekAgo } },
    distinct: ["gameId"],
    orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
  });
  const prevMap = new Map(weekAgoSnaps.map((s) => [s.gameId.toString(), s]));

  const games = await prisma.game.findMany({
    select: { universeId: true, name: true, iconUrl: true },
  });
  const gameMap = new Map(games.map((g) => [g.universeId.toString(), g]));

  const movers = latestSnaps
    .map((s) => {
      const prev = prevMap.get(s.gameId.toString());
      const g = gameMap.get(s.gameId.toString());
      if (!prev || prev.playing === 0 || !g) return null;
      return {
        universeId: Number(g.universeId),
        name: g.name,
        iconUrl: g.iconUrl,
        playing: s.playing,
        prevPlaying: prev.playing,
        changePct: ((s.playing - prev.playing) / prev.playing) * 100,
        estEarnings: s.estEarnings,
      };
    })
    .filter((m): m is NonNullable<typeof m> => !!m)
    .sort((a, b) => b.changePct - a.changePct);

  const topEarners = [...movers].sort((a, b) => b.estEarnings - a.estEarnings);

  return {
    weekStart: weekAgo,
    newGames,
    topGainers: movers.slice(0, 10),
    topLosers: movers.slice(-10).reverse(),
    topEarners: topEarners.slice(0, 10),
  };
}

// ---------------------------------------------------------------------------
// Genre stats for treemap / state-of-genre
// ---------------------------------------------------------------------------
export async function getGenreStats() {
  const games = await prisma.gameLatest.findMany({
    select: { genre: true, playing: true, visits: true, estEarnings: true },
  });
  const genres = new Map<string, { count: number; ccu: number; visits: number; earnings: number }>();
  for (const g of games) {
    const genre = g.genre || "Unknown";
    const e = genres.get(genre) ?? { count: 0, ccu: 0, visits: 0, earnings: 0 };
    e.count++;
    e.ccu += g.playing;
    e.visits += Number(g.visits);
    e.earnings += g.estEarnings;
    genres.set(genre, e);
  }
  return [...genres.entries()]
    .map(([genre, stats]) => ({ genre, ...stats }))
    .sort((a, b) => b.ccu - a.ccu);
}

// ---------------------------------------------------------------------------
// Creator leaderboards
// ---------------------------------------------------------------------------
export async function getCreatorLeaderboard(limit = 30) {
  const games = await prisma.gameLatest.findMany({
    select: {
      creatorName: true, creatorId: true, creatorType: true,
      playing: true, visits: true, estEarnings: true,
    },
  });

  const creators = new Map<string, {
    name: string;
    creatorId: number;
    creatorType: string;
    totalCcu: number;
    totalVisits: number;
    totalEarnings: number;
    gameCount: number;
  }>();

  for (const g of games) {
    if (!g.creatorId) continue;
    const key = g.creatorId.toString();
    const e = creators.get(key) ?? {
      name: g.creatorName ?? "Unknown",
      creatorId: Number(g.creatorId),
      creatorType: g.creatorType ?? "User",
      totalCcu: 0,
      totalVisits: 0,
      totalEarnings: 0,
      gameCount: 0,
    };
    e.totalCcu += g.playing;
    e.totalVisits += Number(g.visits);
    e.totalEarnings += g.estEarnings;
    e.gameCount++;
    creators.set(key, e);
  }

  return [...creators.values()]
    .sort((a, b) => b.totalCcu - a.totalCcu)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Keyword trend explorer — which title/description words command the most CCU
// ---------------------------------------------------------------------------
export async function getKeywordTrends(limit = 60) {
  const { tokenize } = await import("@/lib/keywords");
  const games = await prisma.game.findMany({
    select: { universeId: true, name: true, description: true, genre: true },
  });
  const snaps = await prisma.gameLatest.findMany({
    select: { universeId: true, playing: true },
  });
  const ccuMap = new Map(snaps.map((s) => [s.universeId.toString(), s.playing]));

  const agg = new Map<string, { ccu: number; games: number }>();
  for (const g of games) {
    const ccu = ccuMap.get(g.universeId.toString()) ?? 0;
    const tokens = new Set(tokenize(`${g.name} ${g.description ?? ""}`));
    for (const t of tokens) {
      const e = agg.get(t) ?? { ccu: 0, games: 0 };
      e.ccu += ccu;
      e.games += 1;
      agg.set(t, e);
    }
  }
  return [...agg.entries()]
    .map(([keyword, v]) => ({ keyword, ccu: v.ccu, games: v.games }))
    .filter((k) => k.games >= 2)
    .sort((a, b) => b.ccu - a.ccu)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Trending searches from SearchEvent
// ---------------------------------------------------------------------------
export async function getTrendingSearches(limit = 10) {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const events = await prisma.searchEvent.findMany({
    where: { takenAt: { gte: since } },
  });
  const counts = new Map<string, number>();
  for (const e of events) {
    const q = e.query.toLowerCase().trim();
    counts.set(q, (counts.get(q) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([query, count]) => ({ query, count }));
}
