import { prisma } from "@/lib/prisma";
import { getGameBadges, getAssetThumbnails } from "@/lib/roblox/api";

export async function collectBadges(): Promise<{ total: number }> {
  const games = await prisma.game.findMany({
    select: { universeId: true },
    orderBy: { lastSeenAt: "desc" },
    take: 200,
  });

  const takenAt = new Date();
  let total = 0;

  for (const g of games) {
    try {
      const badges = await getGameBadges(Number(g.universeId));
      if (!badges.length) continue;

      const iconIds = badges.map((b) => b.iconImageId).filter(Boolean);
      const thumbs = iconIds.length ? await getAssetThumbnails(iconIds) : new Map();

      for (const b of badges) {
        await prisma.badge.upsert({
          where: { id: BigInt(b.id) },
          create: {
            id: BigInt(b.id),
            gameId: g.universeId,
            name: b.displayName || b.name,
            description: b.description ?? null,
            iconUrl: thumbs.get(b.iconImageId) ?? null,
            enabled: b.enabled,
          },
          update: {
            name: b.displayName || b.name,
            enabled: b.enabled,
          },
        });

        if (b.statistics) {
          await prisma.badgeSnapshot.create({
            data: {
              badgeId: BigInt(b.id),
              takenAt,
              winRatePercentage: b.statistics.winRatePercentage ?? 0,
              awardedCount: BigInt(b.statistics.awardedCount ?? 0),
              pastDayAwardedCount: b.statistics.pastDayAwardedCount ?? 0,
            },
          });
        }
        total++;
      }
    } catch (e) {
      console.warn(`[collect:badges] failed for ${g.universeId}`, e);
    }
  }
  console.log(`[collect:badges] wrote ${total} badge snapshots`);
  return { total };
}
