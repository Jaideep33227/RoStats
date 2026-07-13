import { prisma } from "@/lib/prisma";

/**
 * After the latest snapshots are written, assign rankOverall (by CCU) and
 * rankInGenre to each game's most-recent snapshot. This drives all the
 * trending/movers lists without depending on Roblox's own ranking endpoint.
 */
export async function computeRanks(takenAt: Date): Promise<void> {
  const snaps = await prisma.gameSnapshot.findMany({
    where: { takenAt },
    select: { id: true, gameId: true, playing: true },
    orderBy: { playing: "desc" },
  });
  if (!snaps.length) return;

  const games = await prisma.game.findMany({
    where: { universeId: { in: snaps.map((s) => s.gameId) } },
    select: { universeId: true, genre: true },
  });
  const genreMap = new Map<bigint, string | null>();
  for (const g of games) genreMap.set(g.universeId, g.genre);

  let overall = 0;
  const genreCounters = new Map<string, number>();
  for (const s of snaps) {
    overall++;
    const genre = genreMap.get(s.gameId) ?? "Unknown";
    const gRank = (genreCounters.get(genre) ?? 0) + 1;
    genreCounters.set(genre, gRank);
    await prisma.gameSnapshot.update({
      where: { id: s.id },
      data: { rankOverall: overall, rankInGenre: gRank },
    });
  }
  console.log(`[collect:ranks] ranked ${snaps.length} games`);
}
