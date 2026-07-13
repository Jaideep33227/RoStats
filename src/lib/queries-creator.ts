import "server-only";
import { prisma } from "@/lib/prisma";

/** Aggregate a creator's portfolio (games + UGC) from local data. */
export async function getCreatorPortfolio(creatorId: number) {
  const cid = BigInt(creatorId);
  const games = await prisma.game.findMany({ where: { creatorId: cid } });
  const items = await prisma.ugcItem.findMany({ where: { creatorId: cid } });

  // latest snapshot per game for reach
  const latest = games.length
    ? await prisma.gameSnapshot.findMany({
        where: { gameId: { in: games.map((g) => g.universeId) } },
        distinct: ["gameId"],
        orderBy: [{ gameId: "asc" }, { takenAt: "desc" }],
      })
    : [];
  const snapMap = new Map(latest.map((s) => [s.gameId.toString(), s]));

  let totalCcu = 0;
  let totalVisits = 0;
  let totalEarnings = 0;
  const gameRows = games.map((g) => {
    const s = snapMap.get(g.universeId.toString());
    totalCcu += s?.playing ?? 0;
    totalVisits += Number(s?.visits ?? 0);
    totalEarnings += s?.estEarnings ?? 0;
    return {
      universeId: Number(g.universeId),
      name: g.name,
      iconUrl: g.iconUrl,
      genre: g.genre,
      playing: s?.playing ?? 0,
      visits: Number(s?.visits ?? 0),
      estEarnings: s?.estEarnings ?? 0,
    };
  });
  gameRows.sort((a, b) => b.playing - a.playing);

  const itemRows = items.map((i) => ({
    assetId: Number(i.assetId),
    name: i.name,
    assetType: i.assetType,
    iconUrl: i.iconUrl,
    price: i.price,
    isLimited: i.isLimited,
  }));

  const creatorName =
    games[0]?.creatorName ?? items[0]?.creatorName ?? `Creator ${creatorId}`;

  return { creatorName, gameRows, itemRows, totalCcu, totalVisits, totalEarnings };
}
