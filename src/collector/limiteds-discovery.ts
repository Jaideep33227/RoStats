import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import {
  searchCatalog,
  getCatalogItemDetails,
  getAssetThumbnails,
  getResaleData,
  ASSET_TYPE_NAMES,
} from "@/lib/roblox/api";

const SORT_MOST_FAVORITED = 3;
const SALES_TYPE_LIMITED = 2;

async function parallelMap<T, R>(items: T[], fn: (item: T) => Promise<R>, limit: number): Promise<R[]> {
  const results: R[] = new Array(items.length);
  for (let i = 0; i < items.length; i += limit) {
    const chunk = items.slice(i, i + limit);
    const chunkResults = await Promise.all(chunk.map(fn));
    for (let j = 0; j < chunkResults.length; j++) results[i + j] = chunkResults[j];
  }
  return results;
}

export async function collectLimitedsDiscovery(): Promise<{ discovered: number; added: number; catalog: number }> {
  const catalogBefore = await prisma.ugcItem.count({ where: { isLimited: true } });
  if (catalogBefore >= config.collector.catalogCap) {
    console.log(`[collect:limiteds-discovery] limiteds catalog at cap (${catalogBefore}) — skipping`);
    return { discovered: 0, added: 0, catalog: catalogBefore };
  }

  const conc = config.openCloud.hasKey ? 12 : 5;
  let totalDiscovered = 0;

  for (const cat of config.limitedsCategories) {
    try {
      const found = [];
      let cursor: string | undefined;
      while (found.length < config.collector.limitedsPerPass) {
        const { items, nextCursor } = await searchCatalog(
          cat.category,
          undefined,
          SORT_MOST_FAVORITED,
          30,
          cursor,
          SALES_TYPE_LIMITED,
        );
        found.push(...items);
        if (!nextCursor) break;
        cursor = nextCursor;
      }
      const slice = found.slice(0, config.collector.limitedsPerPass);
      if (!slice.length) continue;

      const details = await getCatalogItemDetails(slice);
      const thumbs = await getAssetThumbnails(details.map((d) => d.id));
      const takenAt = new Date();

      const resaleResults = await parallelMap(details, (d) => getResaleData(d.id).catch(() => null), conc);

      const itemsData = details.map((d, i) => {
        const isLimited = true;
        const assetTypeName =
          d.assetType != null ? ASSET_TYPE_NAMES[d.assetType] ?? `Type ${d.assetType}` : null;
        const resale = resaleResults[i];
        let rap: number | null = null;
        let lowestResale: number | null = null;
        let numSellers: number | null = null;
        let sales: number | null = null;
        if (resale) {
          rap = resale.recentAveragePrice ?? null;
          numSellers = resale.numberRemaining ?? null;
          sales = resale.sales ?? null;
          lowestResale = d.lowestPrice ?? null;
        }
        return { d, assetTypeName, rap, lowestResale, numSellers, sales };
      });

      for (const item of itemsData) {
        await prisma.ugcItem.upsert({
          where: { assetId: BigInt(item.d.id) },
          create: {
            assetId: BigInt(item.d.id),
            name: item.d.name,
            itemType: item.d.itemType,
            assetType: item.assetTypeName,
            category: cat.label,
            creatorName: item.d.creatorName ?? null,
            creatorId: item.d.creatorTargetId ? BigInt(item.d.creatorTargetId) : null,
            creatorType: item.d.creatorType ?? null,
            price: item.d.price ?? item.d.lowestPrice ?? null,
            isLimited: true,
            iconUrl: thumbs.get(item.d.id) ?? null,
            firstSeenAt: takenAt,
            lastSeenAt: takenAt,
          },
          update: {
            name: item.d.name,
            assetType: item.assetTypeName ?? undefined,
            category: cat.label,
            price: item.d.price ?? item.d.lowestPrice ?? undefined,
            isLimited: true,
            iconUrl: thumbs.get(item.d.id) ?? undefined,
            lastSeenAt: takenAt,
          },
        });
        totalDiscovered++;
      }

      await prisma.ugcSnapshot.createMany({
        data: itemsData.map(({ d, rap, lowestResale, numSellers, sales }) => ({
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

      console.log(`[collect:limiteds-discovery] ${cat.label}: ${details.length} items`);
    } catch (e) {
      console.warn(`[collect:limiteds-discovery] category ${cat.label} failed`, e);
    }
  }

  const catalog = await prisma.ugcItem.count({ where: { isLimited: true } });
  const totalAdded = catalog - catalogBefore;
  console.log(`[collect:limiteds-discovery] discovered ${totalDiscovered} limiteds · +${totalAdded} new · catalog ${catalog}`);
  return { discovered: totalDiscovered, added: totalAdded, catalog };
}