import { prisma } from "@/lib/prisma";
import { rebuildUgcLatest } from "./materialize";

function mapDemand(val: number): string | null {
  if (val === 0) return "Terrible";
  if (val === 1) return "Low";
  if (val === 2) return "Normal";
  if (val === 3) return "High";
  if (val === 4) return "Amazing";
  return null;
}

function mapTrend(val: number): string | null {
  if (val === 0) return "Lowering";
  if (val === 1) return "Stable";
  if (val === 2) return "Raising";
  if (val === 3) return "Fluctuating";
  return null;
}

export async function collectRolimonsLimiteds(): Promise<{ discovered: number; seeded: number }> {
  console.log("[collect:rolimons] Fetching limited items list from Rolimon's...");
  let discovered = 0;
  let seeded = 0;

  try {
    const res = await fetch("https://api.rolimons.com/items/v1/itemdetails");
    if (!res.ok) {
      console.warn(`[collect:rolimons] HTTP error ${res.status} from Rolimon's API`);
      return { discovered, seeded };
    }

    const data = (await res.json()) as { success: boolean; items: Record<string, any[]> };
    if (!data.success || !data.items) {
      console.warn("[collect:rolimons] API responded with success=false or missing items");
      return { discovered, seeded };
    }

    const itemIds = Object.keys(data.items);
    discovered = itemIds.length;
    console.log(`[collect:rolimons] Discovered ${discovered} limited items. Seeding/updating...`);

    const takenAt = new Date();

    for (const idStr of itemIds) {
      const assetId = BigInt(idStr);
      const item = data.items[idStr];
      const name = item[0] as string;
      const rap = item[2] as number;
      const valueVal = item[3] as number;
      const demandVal = item[5] as number;
      const trendVal = item[6] as number;
      const projectedVal = item[7] as number;
      const rareVal = item[9] as number;

      const demand = mapDemand(demandVal);
      const trend = mapTrend(trendVal);
      const projected = projectedVal === 1;
      const rare = rareVal === 1;
      const value = valueVal > 0 ? valueVal.toLocaleString() : null;

      // Upsert into UgcItem
      await prisma.ugcItem.upsert({
        where: { assetId },
        create: {
          assetId,
          name,
          itemType: "Asset",
          isLimited: true,
          price: rap,
          value,
          demand,
          trend,
          projected,
          rare,
          firstSeenAt: takenAt,
          lastSeenAt: takenAt,
        },
        update: {
          name,
          price: rap,
          value,
          demand,
          trend,
          projected,
          rare,
          lastSeenAt: takenAt,
        },
      });

      // Create UgcSnapshot
      await prisma.ugcSnapshot.create({
        data: {
          itemId: assetId,
          takenAt,
          price: rap,
          rap,
          value,
          demand,
          trend,
          lowestResalePrice: rap,
        },
      });

      seeded++;
    }

    console.log(`[collect:rolimons] Successfully seeded ${seeded} limiteds in DB.`);

    // Rebuild UgcLatest materialized table
    const latestCount = await rebuildUgcLatest();
    console.log(`[collect:rolimons] Materialized UgcLatest count: ${latestCount}`);

  } catch (error) {
    console.error("[collect:rolimons] Fatal error during crawl:", error);
  }

  return { discovered, seeded };
}
