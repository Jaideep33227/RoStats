import { prisma } from "@/lib/prisma";
import { config } from "@/config";

/**
 * Rebuild ItemPopularity (how many sampled avatars wear each asset) and
 * ItemCooccurrence (how often any two assets are worn together) from the most
 * recent OutfitSnapshot per user within the lookback window.
 */
export async function rebuildCooccurrence(): Promise<void> {
  const since = new Date(
    Date.now() - config.collector.cooccurrenceLookbackHours * 3600 * 1000,
  );
  const snaps = await prisma.outfitSnapshot.findMany({
    where: { takenAt: { gte: since } },
    orderBy: { takenAt: "desc" },
    select: { userId: true, wornAssetIds: true, takenAt: true },
  });
  if (!snaps.length) {
    console.log("[collect:cooc] no recent outfits; skipping");
    return;
  }

  // latest outfit per user
  const latestByUser = new Map<string, number[]>();
  for (const s of snaps) {
    const key = s.userId.toString();
    if (latestByUser.has(key)) continue;
    try {
      latestByUser.set(key, JSON.parse(s.wornAssetIds) as number[]);
    } catch {
      /* skip malformed */
    }
  }

  const popularity = new Map<number, number>();
  const cooc = new Map<string, number>(); // "a:b" with a<b

  for (const worn of latestByUser.values()) {
    const unique = [...new Set(worn)].filter((x) => x > 0);
    for (const a of unique) popularity.set(a, (popularity.get(a) ?? 0) + 1);
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const a = Math.min(unique[i], unique[j]);
        const b = Math.max(unique[i], unique[j]);
        const key = `${a}:${b}`;
        cooc.set(key, (cooc.get(key) ?? 0) + 1);
      }
    }
  }

  // Rewrite tables transactionally.
  await prisma.$transaction([
    prisma.itemPopularity.deleteMany({}),
    prisma.itemCooccurrence.deleteMany({}),
  ]);

  const now = new Date();
  const popRows = [...popularity.entries()].map(([assetId, wearCount]) => ({
    assetId: BigInt(assetId),
    wearCount,
    updatedAt: now,
  }));
  for (let i = 0; i < popRows.length; i += 500) {
    await prisma.itemPopularity.createMany({ data: popRows.slice(i, i + 500) });
  }

  // Only persist pairs seen 2+ times to keep the table small/meaningful.
  const coocRows = [...cooc.entries()]
    .filter(([, count]) => count >= 2)
    .map(([key, count]) => {
      const [a, b] = key.split(":").map(Number);
      return { itemAId: BigInt(a), itemBId: BigInt(b), count };
    });
  for (let i = 0; i < coocRows.length; i += 500) {
    await prisma.itemCooccurrence.createMany({ data: coocRows.slice(i, i + 500) });
  }

  console.log(
    `[collect:cooc] popularity=${popRows.length} pairs=${coocRows.length} from ${latestByUser.size} avatars`,
  );
}
