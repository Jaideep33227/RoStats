import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import { getPublicServers } from "@/lib/roblox/api";

export async function collectServers(): Promise<{ games: number }> {
  const topGames = await prisma.game.findMany({
    select: { universeId: true, rootPlaceId: true },
    orderBy: { lastSeenAt: "desc" },
    take: config.collector_v2.topServersGames,
  });

  // filter to those with rootPlaceId
  const withPlace = topGames.filter((g) => g.rootPlaceId != null);
  const takenAt = new Date();
  let count = 0;

  for (const g of withPlace) {
    try {
      const { servers } = await getPublicServers(Number(g.rootPlaceId!), 100);
      if (!servers.length) continue;

      const totalPlaying = servers.reduce((s, sv) => s + sv.playing, 0);
      const totalMax = servers.reduce((s, sv) => s + sv.maxPlayers, 0);
      const avgFillRate = totalMax > 0 ? totalPlaying / totalMax : 0;

      await prisma.serverSnapshot.create({
        data: {
          gameId: g.universeId,
          takenAt,
          serverCount: servers.length,
          totalPlaying,
          avgFillRate: Math.round(avgFillRate * 1000) / 1000,
        },
      });
      count++;
    } catch (e) {
      console.warn(`[collect:servers] failed for ${g.universeId}`, e);
    }
  }
  console.log(`[collect:servers] wrote ${count} server snapshots`);
  return { games: count };
}
