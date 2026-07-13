import { prisma } from "@/lib/prisma";
import {
  getCatalogItemDetails,
  getAssetThumbnails,
  ASSET_TYPE_NAMES,
} from "@/lib/roblox/api";

/**
 * The avatar sample records raw worn asset IDs. Many of those assets aren't in
 * UgcItem yet, so "most-worn", "commonly worn with" and "avatars wearing this"
 * show bare IDs. This resolves metadata (name/type/creator/price/icon) for the
 * most-worn unresolved assets so those features are legible.
 */
export async function resolveWornItems(limit = 200): Promise<{ resolved: number }> {
  // Most-worn assets by popularity that we don't yet have a name for.
  const pop = await prisma.itemPopularity.findMany({
    orderBy: { wearCount: "desc" },
    take: limit * 3,
  });
  if (!pop.length) return { resolved: 0 };

  const known = await prisma.ugcItem.findMany({
    where: { assetId: { in: pop.map((p) => p.assetId) } },
    select: { assetId: true, name: true },
  });
  const knownSet = new Set(known.filter((k) => k.name).map((k) => k.assetId.toString()));

  const toResolve = pop
    .filter((p) => !knownSet.has(p.assetId.toString()))
    .slice(0, limit)
    .map((p) => Number(p.assetId));
  if (!toResolve.length) {
    console.log("[collect:resolve-worn] nothing new to resolve");
    return { resolved: 0 };
  }

  const details = await getCatalogItemDetails(
    toResolve.map((id) => ({ id, itemType: "Asset" })),
  );
  const thumbs = await getAssetThumbnails(toResolve);
  const takenAt = new Date();
  let resolved = 0;

  for (const d of details) {
    const assetTypeName =
      d.assetType != null ? ASSET_TYPE_NAMES[d.assetType] ?? `Type ${d.assetType}` : null;
    await prisma.ugcItem.upsert({
      where: { assetId: BigInt(d.id) },
      create: {
        assetId: BigInt(d.id),
        name: d.name,
        itemType: d.itemType ?? "Asset",
        assetType: assetTypeName,
        category: "Worn (sampled)",
        creatorName: d.creatorName ?? null,
        creatorId: d.creatorTargetId ? BigInt(d.creatorTargetId) : null,
        creatorType: d.creatorType ?? null,
        price: d.price ?? d.lowestPrice ?? null,
        isLimited: !!d.itemRestrictions?.some((r) => /Limited/i.test(r)),
        iconUrl: thumbs.get(d.id) ?? null,
        firstSeenAt: takenAt,
        lastSeenAt: takenAt,
      },
      update: {
        name: d.name,
        assetType: assetTypeName ?? undefined,
        creatorName: d.creatorName ?? undefined,
        price: d.price ?? d.lowestPrice ?? undefined,
        iconUrl: thumbs.get(d.id) ?? undefined,
        lastSeenAt: takenAt,
      },
    });
    resolved++;
  }
  console.log(`[collect:resolve-worn] resolved ${resolved} worn-item metadata`);
  return { resolved };
}
