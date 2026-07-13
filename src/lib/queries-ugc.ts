import "server-only";
import { prisma } from "@/lib/prisma";
import { memoizeTTL } from "@/lib/cache";

export interface UgcRow {
  assetId: number;
  name: string;
  assetType: string | null;
  category: string | null;
  creatorName: string | null;
  creatorId: number | null;
  price: number | null;
  isLimited: boolean;
  iconUrl: string | null;
  favorites: number | null;
  rap: number | null;
  lowestResalePrice: number | null;
  numSellers: number | null;
  salesEstimate: number | null;
  takenAt: Date;
  favChange24h: number | null;
  priceChange24h: number | null;
}

/** UGC rows from the materialized UgcLatest table. */
export const getUgcRows = async (take?: number, skip?: number): Promise<UgcRow[]> => {
  const latest = await prisma.ugcLatest.findMany({
    take,
    skip,
  });
  return latest.map((u) => ({
    assetId: Number(u.assetId),
    name: u.name,
    assetType: u.assetType,
    category: u.category,
    creatorName: u.creatorName,
    creatorId: u.creatorId ? Number(u.creatorId) : null,
    price: u.price,
    isLimited: u.isLimited,
    iconUrl: u.iconUrl,
    favorites: u.favorites,
    rap: u.rap,
    lowestResalePrice: u.lowestResalePrice,
    numSellers: u.numSellers,
    salesEstimate: u.salesEstimate,
    takenAt: u.takenAt,
    favChange24h: u.favChange24h,
    priceChange24h: u.priceChange24h,
  }));
};

export interface LimitedRow {
  assetId: number;
  name: string;
  assetType: string | null;
  iconUrl: string | null;
  price: number | null;
  rap: number | null;
  value: string | null;
  demand: string | null;
  trend: string | null;
  projected: boolean;
  rare: boolean;
  numSellers: number | null;
  lowestResalePrice: number | null;
  valueNum: number; // numeric value for sorting/deals (uses rap as proxy)
  dealPct: number | null; // (rap - lowest) / rap — positive = under-priced
}

/** Rolimons-style limited value list from UgcLatest (cached 30s). */
export const getLimitedRows = memoizeTTL(async (): Promise<LimitedRow[]> => {
  const items = await prisma.ugcLatest.findMany({ where: { isLimited: true } });
  return items.map((it) => {
    const rap = it.rap ?? null;
    const lowest = it.lowestResalePrice ?? null;
    const dealPct = rap && lowest && rap > 0 ? ((rap - lowest) / rap) * 100 : null;
    return {
      assetId: Number(it.assetId),
      name: it.name,
      assetType: it.assetType,
      iconUrl: it.iconUrl,
      price: it.price,
      rap,
      value: it.value,
      demand: it.demand,
      trend: it.trend,
      projected: it.projected,
      rare: it.rare,
      numSellers: it.numSellers,
      lowestResalePrice: lowest,
      valueNum: rap ?? it.price ?? 0,
      dealPct,
    };
  });
}, 30_000);

export async function getUgcHistory(assetId: number) {
  const snaps = await prisma.ugcSnapshot.findMany({
    where: { itemId: BigInt(assetId) },
    orderBy: { takenAt: "asc" },
  });
  return snaps.map((s) => ({
    t: s.takenAt.getTime(),
    price: s.price,
    favorites: s.favorites,
    rap: s.rap,
    lowestResalePrice: s.lowestResalePrice,
    numSellers: s.numSellers,
  }));
}

export const ALLOWED_UGC_ASSET_TYPES = new Set([
  "T-Shirt",
  "Shirt",
  "Pants",
  "Hat",
  "Hair",
  "Face Accessory",
  "Neck",
  "Shoulder",
  "Front",
  "Back",
  "Waist",
  "Gear",
  "Face",
  "T-Shirt Accessory",
  "Shirt Accessory",
  "Pants Accessory",
  "Jacket Accessory",
  "Sweater Accessory",
  "Shorts Accessory",
  "Dress Skirt Accessory",
  "Eyebrow Accessory",
  "Eyelash Accessory",
]);

/** Most-worn items in the avatar sample, optionally filtered by asset type. */
export async function getMostWornItems(limit = 60, assetType?: string) {
  // Query a much larger slice because we will filter out default body parts/animations
  const pop = await prisma.itemPopularity.findMany({
    orderBy: { wearCount: "desc" },
    take: limit * 8,
  });
  if (!pop.length) return [];
  const ids = pop.map((p) => p.assetId);
  const items = await prisma.ugcItem.findMany({ where: { assetId: { in: ids } } });
  const itemMap = new Map(items.map((i) => [i.assetId.toString(), i]));
  
  // Fetch one representative avatar for each item
  const recentSnaps = await prisma.outfitSnapshot.findMany({
    orderBy: { takenAt: "desc" },
    take: 1200,
    include: { user: { select: { fullBodyUrl: true } } },
  });
  
  const avatarMap = new Map<number, string>();
  for (const snap of recentSnaps) {
    if (!snap.user?.fullBodyUrl) continue;
    try {
      const wornIds = JSON.parse(snap.wornAssetIds) as number[];
      for (const w of wornIds) {
        if (!avatarMap.has(w)) {
          avatarMap.set(w, snap.user.fullBodyUrl);
        }
      }
    } catch {
      // ignore
    }
  }

  const out = pop
    .map((p) => {
      const it = itemMap.get(p.assetId.toString());
      return {
        assetId: Number(p.assetId),
        wearCount: p.wearCount,
        name: it?.name ?? `Asset ${p.assetId}`,
        assetType: it?.assetType ?? null,
        iconUrl: it?.iconUrl ?? null,
        avatarUrl: avatarMap.get(Number(p.assetId)) ?? null,
        price: it?.price ?? null,
        known: !!it,
      };
    })
    .filter((x) => {
      if (!x.known || !x.assetType) return false;
      if (assetType && x.assetType !== assetType) return false;
      return ALLOWED_UGC_ASSET_TYPES.has(x.assetType);
    })
    .slice(0, limit);
  return out;
}

export interface PopularLook {
  key: string;
  wearCount: number;
  avatarUrl: string | null;
  items: {
    assetId: number;
    name: string;
    assetType: string | null;
    iconUrl: string | null;
  }[];
  sampleUsers: string[];
}

/** Group recently sampled users by identical combinations of clothing/accessories. */
export async function getPopularLooks(limit = 30): Promise<PopularLook[]> {
  // Get ignored items (body parts, animations, moods) to normalize the outfit combinations
  const ignoredItems = await prisma.ugcItem.findMany({
    where: {
      OR: [
        { assetType: { in: ["Torso", "Right Arm", "Left Arm", "Left Leg", "Right Leg", "Head", "Animation"] } },
        { assetType: { startsWith: "Type 2" } },
        { assetType: { startsWith: "Type 3" } },
        { assetType: { startsWith: "Type 4" } },
        { assetType: { startsWith: "Type 5" } },
        { assetType: { startsWith: "Type 7" } },
      ]
    },
    select: { assetId: true, name: true, assetType: true }
  });

  const ignoredSet = new Set<number>();
  for (const item of ignoredItems) {
    const assetType = item.assetType;
    if (assetType === "Hair" || assetType === "Eyebrow Accessory" || assetType === "Eyelash Accessory") {
      continue;
    }
    ignoredSet.add(Number(item.assetId));
  }

  // Fetch the latest 15,000 outfit snapshots
  const snaps = await prisma.outfitSnapshot.findMany({
    orderBy: { takenAt: "desc" },
    take: 15000,
    select: { userId: true, wornAssetIds: true }
  });

  // Latest snapshot per user
  const latestByUser = new Map<string, string>();
  for (const s of snaps) {
    const key = s.userId.toString();
    if (!latestByUser.has(key)) {
      latestByUser.set(key, s.wornAssetIds);
    }
  }

  // Group by filtered look
  const lookGroups = new Map<string, {
    wornAssetIds: number[];
    userIds: string[];
  }>();

  for (const [userId, wornAssetIdsStr] of latestByUser.entries()) {
    try {
      const ids = JSON.parse(wornAssetIdsStr) as number[];
      const filteredIds = ids.filter(id => !ignoredSet.has(id) && id > 0);
      const normalizedIds = [...new Set(filteredIds)].sort((a, b) => a - b);
      if (normalizedIds.length === 0) continue;

      const key = JSON.stringify(normalizedIds);
      if (!lookGroups.has(key)) {
        lookGroups.set(key, { wornAssetIds: normalizedIds, userIds: [] });
      }
      lookGroups.get(key)!.userIds.push(userId);
    } catch {
      // ignore
    }
  }

  // Sort and limit
  const sorted = [...lookGroups.entries()]
    .map(([key, data]) => ({
      key,
      count: data.userIds.length,
      wornAssetIds: data.wornAssetIds,
      userIds: data.userIds,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

  if (!sorted.length) return [];

  // Fetch all unique item IDs from these looks
  const allItemIds = [...new Set(sorted.flatMap(s => s.wornAssetIds))];
  const items = await prisma.ugcItem.findMany({
    where: { assetId: { in: allItemIds.map(BigInt) } },
    select: { assetId: true, name: true, assetType: true, iconUrl: true }
  });
  const itemMap = new Map(items.map(i => [Number(i.assetId), i]));

  // Fetch representative users
  const allUserIdsToFetch = sorted.map(s => BigInt(s.userIds[0]));
  const users = await prisma.robloxUser.findMany({
    where: { userId: { in: allUserIdsToFetch } },
    select: { userId: true, username: true, fullBodyUrl: true }
  });
  const userMap = new Map(users.map(u => [u.userId.toString(), u]));

  return sorted.map(s => {
    const representativeUser = userMap.get(s.userIds[0]);
    const lookItems = s.wornAssetIds.map(id => {
      const it = itemMap.get(id);
      return {
        assetId: id,
        name: it?.name ?? `Item ${id}`,
        assetType: it?.assetType ?? null,
        iconUrl: it?.iconUrl ?? null,
      };
    });

    return {
      key: s.key,
      wearCount: s.count,
      avatarUrl: representativeUser?.fullBodyUrl ?? null,
      items: lookItems,
      sampleUsers: s.userIds.map(uid => userMap.get(uid)?.username).filter((x): x is string => !!x),
    };
  });
}


/** Items most commonly worn together with the given asset. */
export async function getWornWith(assetId: number, limit = 12) {
  const a = BigInt(assetId);
  const pairs = await prisma.itemCooccurrence.findMany({
    where: { OR: [{ itemAId: a }, { itemBId: a }] },
    orderBy: { count: "desc" },
    take: limit,
  });
  const otherIds = pairs.map((p) => (p.itemAId === a ? p.itemBId : p.itemAId));
  if (!otherIds.length) return [];
  const items = await prisma.ugcItem.findMany({ where: { assetId: { in: otherIds } } });
  const itemMap = new Map(items.map((i) => [i.assetId.toString(), i]));
  return pairs.map((p) => {
    const other = p.itemAId === a ? p.itemBId : p.itemAId;
    const it = itemMap.get(other.toString());
    return {
      assetId: Number(other),
      count: p.count,
      name: it?.name ?? `Asset ${other}`,
      assetType: it?.assetType ?? null,
      iconUrl: it?.iconUrl ?? null,
      known: !!it,
    };
  });
}

/** Sampled users currently wearing a given asset (for galleries). */
export async function getAvatarsWearing(assetId: number, limit = 18) {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const snaps = await prisma.outfitSnapshot.findMany({
    where: { takenAt: { gte: since } },
    orderBy: { takenAt: "desc" },
    include: { user: true },
    take: 2000,
  });
  const seen = new Set<string>();
  const matches: { userId: number; username: string | null; fullBodyUrl: string | null }[] = [];
  for (const s of snaps) {
    const key = s.userId.toString();
    if (seen.has(key)) continue;
    let worn: number[] = [];
    try {
      worn = JSON.parse(s.wornAssetIds);
    } catch {
      continue;
    }
    if (worn.includes(assetId)) {
      seen.add(key);
      matches.push({
        userId: Number(s.userId),
        username: s.user.username,
        fullBodyUrl: s.user.fullBodyUrl,
      });
    }
    if (matches.length >= limit) break;
  }
  return matches;
}

export async function getLatestSampledAvatars(limit = 60) {
  const users = await prisma.robloxUser.findMany({
    where: {
      lastSampledAt: { not: null },
      username: { not: null },
      fullBodyUrl: { not: null },
    },
    orderBy: { lastSampledAt: "desc" },
    take: limit,
  });
  return users.map((u) => ({
    userId: Number(u.userId),
    username: u.username!,
    displayName: u.displayName ?? u.username!,
    headshotUrl: u.headshotUrl,
    fullBodyUrl: u.fullBodyUrl!,
    lastSampledAt: u.lastSampledAt,
  }));
}

