import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import { getResaleData } from "@/lib/roblox/api";

const thresholds = config.limitedValues.demandThresholds;

function computeDemand(volume: number, rap: number): string {
  if (rap <= 0) return "Normal";
  const ratio = volume / rap;
  if (ratio >= thresholds.amazing) return "Amazing";
  if (ratio >= thresholds.high) return "High";
  if (ratio >= thresholds.normal) return "Normal";
  if (ratio >= thresholds.low) return "Low";
  return "Terrible";
}

function computeTrend(history: { value: number }[]): string {
  if (history.length < 3) return "Stable";
  const recent = history.slice(-5);
  const first = recent[0].value;
  const last = recent[recent.length - 1].value;
  if (first <= 0) return "Stable";
  const pctChange = ((last - first) / first) * 100;
  if (pctChange > 10) return "Raising";
  if (pctChange < -10) return "Lowering";
  return "Stable";
}

export async function collectLimitedValues(): Promise<{ updated: number }> {
  const limiteds = await prisma.ugcItem.findMany({ where: { isLimited: true } });
  let updated = 0;

  for (const item of limiteds) {
    try {
      const resale = await getResaleData(Number(item.assetId));
      if (!resale) continue;

      const rap = resale.recentAveragePrice ?? 0;
      const volume = resale.sales ?? 0;
      const demand = computeDemand(volume, rap);
      const trend = computeTrend(resale.priceDataPoints ?? []);
      const projected =
        trend === "Raising" &&
        resale.priceDataPoints?.length > 3 &&
        ((resale.priceDataPoints.at(-1)?.value ?? 0) -
          (resale.priceDataPoints.at(-3)?.value ?? 0)) /
          Math.max(1, resale.priceDataPoints.at(-3)?.value ?? 1) >
          config.limitedValues.projectedGrowthPct / 100;
      const rare = volume < config.limitedValues.rareVolumeThreshold;

      const value =
        rap > 100000
          ? "Very High"
          : rap > 10000
            ? "High"
            : rap > 1000
              ? "Medium"
              : "Low";

      await prisma.ugcItem.update({
        where: { assetId: item.assetId },
        data: { value, demand, trend, projected, rare },
      });

      // Also store on the latest snapshot
      const latestSnap = await prisma.ugcSnapshot.findFirst({
        where: { itemId: item.assetId },
        orderBy: { takenAt: "desc" },
      });
      if (latestSnap) {
        await prisma.ugcSnapshot.update({
          where: { id: latestSnap.id },
          data: { volume, value, demand, trend },
        });
      }
      updated++;
    } catch (e) {
      console.warn(`[collect:limitedValues] failed for ${item.assetId}`, e);
    }
  }
  console.log(`[collect:limitedValues] updated ${updated} limited items`);
  return { updated };
}
