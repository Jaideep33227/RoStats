import { prisma } from "@/lib/prisma";
import { getBundleDetails } from "@/lib/roblox/api";

export async function collectBundles(): Promise<{ updated: number }> {
  const bundles = await prisma.ugcItem.findMany({
    where: { itemType: "Bundle", bundleItemIds: null },
    take: 100,
  });
  let updated = 0;

  for (const b of bundles) {
    try {
      const details = await getBundleDetails(Number(b.assetId));
      if (!details?.items?.length) continue;
      const ids = details.items.map((i) => i.id);
      await prisma.ugcItem.update({
        where: { assetId: b.assetId },
        data: { bundleItemIds: JSON.stringify(ids) },
      });
      updated++;
    } catch (e) {
      console.warn(`[collect:bundles] failed for ${b.assetId}`, e);
    }
  }
  console.log(`[collect:bundles] resolved ${updated} bundles`);
  return { updated };
}
