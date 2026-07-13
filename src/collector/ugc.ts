import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import {
  searchCatalog,
  getCatalogItemDetails,
  getAssetThumbnails,
  getResaleData,
  ASSET_TYPE_NAMES,
  type CatalogSearchItem,
} from "@/lib/roblox/api";

const SORT_MOST_FAVORITED = 3;

const CONCURRENCY = config.openCloud.hasKey ? 12 : 5;

async function parallelMap<T, R>(items: T[], fn: (item: T) => Promise<R>, limit: number): Promise<R[]> {
  const results: R[] = new Array(items.length);
  for (let i = 0; i < items.length; i += limit) {
    const chunk = items.slice(i, i + limit);
    const chunkResults = await Promise.all(chunk.map(fn));
    for (let j = 0; j < chunkResults.length; j++) results[i + j] = chunkResults[j];
  }
  return results;
}

export async function collectUgc(): Promise<{ items: number }> {
  let total = 0;
  for (const cat of config.catalogCategories) {
    try {
      const found: CatalogSearchItem[] = [];
      let cursor: string | undefined;
      while (found.length < config.collector.ugcPerCategory) {
        const { items, nextCursor } = await searchCatalog(
          cat.category,
          undefined,
          SORT_MOST_FAVORITED,
          30,
          cursor,
          cat.salesTypeFilter,
        );
        found.push(...items);
        if (!nextCursor) break;
        cursor = nextCursor;
      }
      const slice = found.slice(0, config.collector.ugcPerCategory);
      if (!slice.length) continue;

      const details = await getCatalogItemDetails(slice);
      const thumbs = await getAssetThumbnails(details.map((d) => d.id));
      const takenAt = new Date();

      const resaleResults = await parallelMap(
        details.filter((d) => cat.salesTypeFilter === 2 || d.itemRestrictions?.some((r) => /Limited/i.test(r))),
        (d) => getResaleData(d.id).catch(() => null),
        CONCURRENCY,
      );

      let resaleIdx = 0;
      const upserts = details.map((d) => {
        const isLimited =
          cat.salesTypeFilter === 2 || !!d.itemRestrictions?.some((r) => /Limited/i.test(r));
        const assetTypeName =
          d.assetType != null ? ASSET_TYPE_NAMES[d.assetType] ?? `Type ${d.assetType}` : null;
        let rap: number | null = null;
        let lowestResale: number | null = null;
        let numSellers: number | null = null;
        let sales: number | null = null;
        if (isLimited) {
          const resale = resaleResults[resaleIdx++];
          if (resale) {
            rap = resale.recentAveragePrice ?? null;
            numSellers = resale.numberRemaining ?? null;
            sales = resale.sales ?? null;
            lowestResale = d.lowestPrice ?? null;
          }
        }
        return { d, isLimited, assetTypeName, rap, lowestResale, numSellers, sales };
      });

      for (const { d, isLimited, assetTypeName, rap, lowestResale, numSellers, sales } of upserts) {
        await prisma.ugcItem.upsert({
          where: { assetId: BigInt(d.id) },
          create: {
            assetId: BigInt(d.id),
            name: d.name,
            itemType: d.itemType,
            assetType: assetTypeName,
            category: cat.label,
            creatorName: d.creatorName ?? null,
            creatorId: d.creatorTargetId ? BigInt(d.creatorTargetId) : null,
            creatorType: d.creatorType ?? null,
            price: d.price ?? d.lowestPrice ?? null,
            isLimited,
            iconUrl: thumbs.get(d.id) ?? null,
            firstSeenAt: takenAt,
            lastSeenAt: takenAt,
          },
          update: {
            name: d.name,
            assetType: assetTypeName ?? undefined,
            category: cat.label,
            price: d.price ?? d.lowestPrice ?? undefined,
            isLimited,
            iconUrl: thumbs.get(d.id) ?? undefined,
            lastSeenAt: takenAt,
          },
        });
        total++;
      }

      await prisma.ugcSnapshot.createMany({
        data: upserts.map(({ d, isLimited, rap, lowestResale, numSellers, sales }) => ({
          itemId: BigInt(d.id),
          takenAt,
          price: d.price ?? d.lowestPrice ?? null,
          favorites: d.favoriteCount ?? null,
          lowestResalePrice: lowestResale,
          rap,
          numSellers,
          salesEstimate: sales,
        })),
      });

      console.log(`[collect:ugc] ${cat.label}: ${details.length} items`);
    } catch (e) {
      console.warn(`[collect:ugc] category ${cat.label} failed`, e);
    }
  }
  console.log(`[collect:ugc] wrote ${total} UGC snapshots`);
  return { items: total };
}
