/**
 * Typed wrappers around the Roblox public web APIs we use.
 * Everything goes through robloxFetch (queue + proxy fallback + cache).
 * All endpoints are "verify at build time" — failures are logged, not thrown.
 */
import { config } from "@/config";
import { robloxFetch, robloxGet } from "./robloxFetch";

const c = config.cache;

// chunk helper for batch endpoints
export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// ---------------------------------------------------------------------------
// Charts / discovery — explore-api drives our trending lists.
// ---------------------------------------------------------------------------
export interface ExploreSort {
  sortId: string;
  sortDisplayName: string;
  contentType: string; // "Games" | "Filters" | ...
  games?: ExploreGame[];
}
export interface ExploreGame {
  universeId: number;
  rootPlaceId?: number;
  name: string;
  playerCount?: number;
  totalUpVotes?: number;
  totalDownVotes?: number;
}

export async function getExploreSorts(sessionId = "rostats"): Promise<ExploreSort[]> {
  const data = await robloxGet<{ sorts: ExploreSort[] }>(
    `https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=${sessionId}`,
    c.sorts,
    "get-sorts",
  );
  return data?.sorts?.filter((s) => s.contentType === "Games") ?? [];
}

export async function getSortContent(
  sortId: string,
  sessionId = "rostats",
): Promise<ExploreGame[]> {
  const data = await robloxGet<{ games: ExploreGame[] }>(
    `https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=${sessionId}&sortId=${encodeURIComponent(
      sortId,
    )}`,
    c.sorts,
    `sort-content:${sortId}`,
  );
  return data?.games ?? [];
}

/** Collect a deduped universe-id set from all "Games" sorts. */
export async function getTrendingUniverseIds(limit: number): Promise<number[]> {
  const sorts = await getExploreSorts();
  const ids = new Set<number>();
  for (const s of sorts) {
    if (ids.size >= limit) break;
    const games = s.games?.length ? s.games : await getSortContent(s.sortId);
    for (const g of games) {
      if (g.universeId) ids.add(g.universeId);
      if (ids.size >= limit) break;
    }
  }
  return [...ids].slice(0, limit);
}

// ---------------------------------------------------------------------------
// Creator game catalogs (used to expand discovery far beyond the charts)
// ---------------------------------------------------------------------------
interface CreatorGame {
  id: number; // universeId
  name: string;
  rootPlace?: { id: number };
}
export async function getCreatorGames(
  creatorType: "User" | "Group",
  creatorId: number,
  maxPages = 2,
): Promise<number[]> {
  const base =
    creatorType === "Group"
      ? `https://games.roblox.com/v2/groups/${creatorId}/games`
      : `https://games.roblox.com/v2/users/${creatorId}/games`;
  const ids: number[] = [];
  let cursor: string | undefined;
  let pages = 0;
  while (pages < maxPages) {
    const url = `${base}?accessFilter=Public&limit=50&sortOrder=Desc${cursor ? `&cursor=${cursor}` : ""}`;
    const data = await robloxGet<{ data: CreatorGame[]; nextPageCursor: string | null }>(
      url,
      c.gameDetails,
      "creator-games",
    );
    for (const g of data?.data ?? []) if (g.id) ids.push(g.id);
    cursor = data?.nextPageCursor ?? undefined;
    if (!cursor) break;
    pages++;
  }
  return ids;
}

/**
 * Search games by keyword via the public omni-search API. Returns universe ids.
 * NOTE: omni-search silently returns [] unless verticalType=game and session
 * ids are sent — the old pageType=Games form is dead.
 */
export async function searchGames(keyword: string, pages = 1): Promise<number[]> {
  const ids: number[] = [];
  const sid = crypto.randomUUID();
  let pageToken: string | undefined;
  for (let i = 0; i < pages; i++) {
    const url = `https://apis.roblox.com/search-api/omni-search?verticalType=game&searchQuery=${encodeURIComponent(
      keyword,
    )}&globalSessionId=${sid}&sessionId=${sid}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const data = await robloxGet<{
      searchResults: { contents: { universeId?: number }[] }[];
      nextPageToken?: string | null;
    }>(url, c.sorts, "omni-search");
    for (const group of data?.searchResults ?? [])
      for (const item of group.contents ?? []) if (item.universeId) ids.push(item.universeId);
    pageToken = data?.nextPageToken ?? undefined;
    if (!pageToken) break;
  }
  return ids;
}

// ---------------------------------------------------------------------------
// Game details / votes
// ---------------------------------------------------------------------------
export interface GameDetail {
  id: number;
  rootPlaceId: number;
  name: string;
  description: string | null;
  creator: { id: number; name: string; type: string };
  playing: number;
  visits: number;
  maxPlayers: number;
  created: string;
  updated: string;
  genre: string;
  favoritedCount: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const BATCH_DELAY_MS = 120; // small delay between batches to stay under rate limits

export async function getGameDetails(universeIds: number[]): Promise<GameDetail[]> {
  const out: GameDetail[] = [];
  // games endpoint caps universeIds per request (rejects 100), 50 is safe.
  const batches = chunk(universeIds, 50);
  for (let i = 0; i < batches.length; i++) {
    const data = await robloxGet<{ data: GameDetail[] }>(
      `https://games.roblox.com/v1/games?universeIds=${batches[i].join(",")}`,
      c.gameDetails,
      "game-details",
    );
    if (data?.data) out.push(...data.data);
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return out;
}

export interface GameVotes {
  id: number;
  upVotes: number;
  downVotes: number;
}
export async function getGameVotes(universeIds: number[]): Promise<Map<number, GameVotes>> {
  const map = new Map<number, GameVotes>();
  const batches = chunk(universeIds, 50);
  for (let i = 0; i < batches.length; i++) {
    const data = await robloxGet<{ data: GameVotes[] }>(
      `https://games.roblox.com/v1/games/votes?universeIds=${batches[i].join(",")}`,
      c.votes,
      "game-votes",
    );
    for (const v of data?.data ?? []) map.set(v.id, v);
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return map;
}

export async function getUniverseIdFromPlace(placeId: number): Promise<number | null> {
  const data = await robloxGet<{ universeId: number }>(
    `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    c.gameDetails,
    "place->universe",
  );
  return data?.universeId ?? null;
}

// ---------------------------------------------------------------------------
// Gamepasses
// ---------------------------------------------------------------------------
export interface GamePass {
  id: number;
  name: string;
  price: number | null;
}

interface CloudGamePass {
  id: number;
  productId?: number;
  name: string;
  isForSale?: boolean;
}

/** Price for a single gamepass via the product-info endpoint (PriceInRobux). */
export async function getGamepassPrice(gamePassId: number): Promise<number | null> {
  const data = await robloxGet<{ PriceInRobux: number | null; IsForSale?: boolean }>(
    `https://apis.roblox.com/game-passes/v1/game-passes/${gamePassId}/product-info`,
    c.gamepasses,
    "gamepass-price",
  );
  return data?.PriceInRobux ?? null;
}

/**
 * List a game's gamepasses (modern Open-Cloud-style endpoint; the old
 * games.roblox.com path is dead). Resolves each pass's price via product-info.
 * `priceLimit` caps how many prices we look up (price calls are 1-per-pass).
 */
export async function getGamepasses(universeId: number, priceLimit = 20): Promise<GamePass[]> {
  const passes: CloudGamePass[] = [];
  let cursor: string | undefined;
  let pages = 0;
  while (pages < 5) {
    const url = `https://apis.roblox.com/game-passes/v1/universes/${universeId}/game-passes?count=100${cursor ? `&cursor=${cursor}` : ""}`;
    const data = await robloxGet<{ gamePasses: CloudGamePass[]; nextPageToken: string | null }>(
      url,
      c.gamepasses,
      "gamepasses",
    );
    for (const p of data?.gamePasses ?? []) passes.push(p);
    cursor = data?.nextPageToken ?? undefined;
    if (!cursor) break;
    pages++;
  }

  // Resolve prices for the for-sale passes (capped).
  const out: GamePass[] = [];
  let priced = 0;
  for (const p of passes) {
    let price: number | null = null;
    if (p.isForSale !== false && priced < priceLimit) {
      price = await getGamepassPrice(p.id);
      priced++;
    }
    out.push({ id: p.id, name: p.name, price });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Thumbnails
// ---------------------------------------------------------------------------
interface ThumbResp {
  data: { targetId: number; imageUrl: string; state: string }[];
}
async function thumbMap(url: string, ttl: number, label: string) {
  const data = await robloxGet<ThumbResp>(url, ttl, label);
  const map = new Map<number, string>();
  for (const t of data?.data ?? []) if (t.imageUrl) map.set(t.targetId, t.imageUrl);
  return map;
}

export async function getGameIcons(universeIds: number[]) {
  const map = new Map<number, string>();
  const batches = chunk(universeIds, 100);
  for (let i = 0; i < batches.length; i++) {
    const m = await thumbMap(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${batches[i].join(
        ",",
      )}&size=512x512&format=Png`,
      c.icons,
      "game-icons",
    );
    m.forEach((v, k) => map.set(k, v));
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return map;
}

export async function getGameThumbnails(universeIds: number[]) {
  // multiget returns nested per-universe arrays; grab first thumb each.
  const map = new Map<number, string>();
  const batches = chunk(universeIds, 100);
  for (let i = 0; i < batches.length; i++) {
    const data = await robloxGet<{
      data: { universeId: number; thumbnails: { imageUrl: string }[] }[];
    }>(
      `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${batches[i].join(
        ",",
      )}&size=768x432&format=Png`,
      c.thumbnails,
      "game-thumbs",
    );
    for (const d of data?.data ?? [])
      if (d.thumbnails?.[0]?.imageUrl) map.set(d.universeId, d.thumbnails[0].imageUrl);
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return map;
}

export async function getAssetThumbnails(assetIds: number[]) {
  const map = new Map<number, string>();
  const batches = chunk(assetIds, 100);
  for (let i = 0; i < batches.length; i++) {
    const m = await thumbMap(
      `https://thumbnails.roblox.com/v1/assets?assetIds=${batches[i].join(
        ",",
      )}&size=420x420&format=Png`,
      c.thumbnails,
      "asset-thumbs",
    );
    m.forEach((v, k) => map.set(k, v));
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return map;
}

export async function getUserHeadshots(userIds: number[]) {
  const map = new Map<number, string>();
  const batches = chunk(userIds, 100);
  for (let i = 0; i < batches.length; i++) {
    const m = await thumbMap(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${batches[i].join(
        ",",
      )}&size=150x150&format=Png`,
      c.thumbnails,
      "headshots",
    );
    m.forEach((v, k) => map.set(k, v));
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }
  return map;
}

export async function getUserAvatars(userIds: number[]) {
  const map = new Map<number, string>();
  for (const batch of chunk(userIds, 100)) {
    const m = await thumbMap(
      `https://thumbnails.roblox.com/v1/users/avatar?userIds=${batch.join(
        ",",
      )}&size=420x420&format=Png`,
      c.thumbnails,
      "avatar-renders",
    );
    m.forEach((v, k) => map.set(k, v));
  }
  return map;
}

// ---------------------------------------------------------------------------
// Catalog / UGC
// ---------------------------------------------------------------------------
export interface CatalogSearchItem {
  id: number;
  itemType: string; // "Asset" | "Bundle"
}
export async function searchCatalog(
  category: string,
  subcategory: string | undefined,
  sortType: number,
  limit = 30,
  cursor?: string,
  salesTypeFilter?: number, // 2 = Limited items (verified working)
): Promise<{ items: CatalogSearchItem[]; nextCursor: string | null }> {
  const params = new URLSearchParams({
    Category: category,
    SortType: String(sortType),
    Limit: String(limit),
  });
  if (subcategory) params.set("Subcategory", subcategory);
  if (cursor) params.set("Cursor", cursor);
  if (salesTypeFilter != null) params.set("salesTypeFilter", String(salesTypeFilter));
  const data = await robloxGet<{
    data: CatalogSearchItem[];
    nextPageCursor: string | null;
  }>(
    `https://catalog.roblox.com/v1/search/items?${params.toString()}`,
    c.catalogDetails,
    "catalog-search",
  );
  return { items: data?.data ?? [], nextCursor: data?.nextPageCursor ?? null };
}

export interface CatalogItemDetail {
  id: number;
  itemType: string;
  assetType?: number; // numeric asset type id
  name: string;
  creatorName?: string;
  creatorTargetId?: number;
  creatorType?: string;
  price?: number;
  lowestPrice?: number;
  favoriteCount?: number;
  itemRestrictions?: string[]; // includes "Limited"/"LimitedUnique" etc.
}

/** POST batch details — needs CSRF; robloxFetch handles the token dance. */
export async function getCatalogItemDetails(
  items: CatalogSearchItem[],
): Promise<CatalogItemDetail[]> {
  const out: CatalogItemDetail[] = [];
  for (const batch of chunk(items, 120)) {
    const r = await robloxFetch<{ data: CatalogItemDetail[] }>(
      "https://catalog.roblox.com/v1/catalog/items/details",
      { method: "POST", body: { items: batch }, label: "catalog-details" },
    );
    if (r.ok && r.data?.data) out.push(...r.data.data);
  }
  return out;
}

export interface ResaleData {
  assetStock: number | null;
  recentAveragePrice: number;
  originalPrice: number | null;
  priceDataPoints: { value: number; date: string }[];
  numberRemaining: number | null;
  sales: number;
}
export async function getResaleData(assetId: number): Promise<ResaleData | null> {
  return robloxGet<ResaleData>(
    `https://economy.roblox.com/v1/assets/${assetId}/resale-data`,
    c.resaleData,
    "resale-data",
  );
}

// Numeric AssetTypeId -> friendly label (the ones we care about for UGC).
export const ASSET_TYPE_NAMES: Record<number, string> = {
  2: "T-Shirt",
  8: "Hat",
  11: "Shirt",
  12: "Pants",
  17: "Head",
  18: "Face",
  19: "Gear",
  41: "Hair",
  42: "Face Accessory",
  43: "Neck",
  44: "Shoulder",
  45: "Front",
  46: "Back",
  47: "Waist",
  64: "T-Shirt Accessory",
  65: "Shirt Accessory",
  66: "Pants Accessory",
  67: "Jacket Accessory",
  68: "Sweater Accessory",
  69: "Shorts Accessory",
  72: "Dress Skirt Accessory",
  76: "Eyebrow Accessory",
  77: "Eyelash Accessory",
};

// ---------------------------------------------------------------------------
// Users / avatars
// ---------------------------------------------------------------------------
export interface UserInfo {
  id: number;
  name: string;
  displayName: string;
  description?: string;
  created?: string;
}
export async function getUserInfo(userId: number): Promise<UserInfo | null> {
  return robloxGet<UserInfo>(
    `https://users.roblox.com/v1/users/${userId}`,
    c.userInfo,
    "user-info",
  );
}

export async function searchUsers(keyword: string, limit = 25) {
  const data = await robloxGet<{ data: UserInfo[] }>(
    `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(
      keyword,
    )}&limit=${limit}`,
    60 * 1000,
    "user-search",
  );
  return data?.data ?? [];
}

export async function getUsernamesToIds(usernames: string[]) {
  const r = await robloxFetch<{ data: { id: number; name: string }[] }>(
    "https://users.roblox.com/v1/usernames/users",
    { method: "POST", body: { usernames, excludeBannedUsers: false }, label: "username->id" },
  );
  return r.data?.data ?? [];
}

export async function getCurrentlyWearing(userId: number): Promise<number[]> {
  const data = await robloxGet<{ assetIds: number[] }>(
    `https://avatar.roblox.com/v1/users/${userId}/currently-wearing`,
    c.avatarWearing,
    "currently-wearing",
  );
  return data?.assetIds ?? [];
}

export interface AvatarConfig {
  assets: { id: number; name: string; assetType: { id: number; name: string } }[];
  bodyColors: Record<string, number>;
  scales: Record<string, number>;
  playerAvatarType: string;
}
export async function getAvatarConfig(userId: number): Promise<AvatarConfig | null> {
  return robloxGet<AvatarConfig>(
    `https://avatar.roblox.com/v1/users/${userId}/avatar`,
    c.avatarWearing,
    "avatar-config",
  );
}

export interface Outfit {
  id: number;
  name: string;
  isEditable: boolean;
}
export async function getUserOutfits(userId: number): Promise<Outfit[]> {
  const data = await robloxGet<{ data: Outfit[] }>(
    `https://avatar.roblox.com/v1/users/${userId}/outfits?page=1&itemsPerPage=50`,
    c.userInfo,
    "outfits",
  );
  return data?.data ?? [];
}

export async function getFriends(userId: number): Promise<UserInfo[]> {
  const data = await robloxGet<{ data: UserInfo[] }>(
    `https://friends.roblox.com/v1/users/${userId}/friends`,
    c.userInfo,
    "friends",
  );
  return data?.data ?? [];
}

export async function getFollowers(userId: number, limit = 100): Promise<UserInfo[]> {
  const data = await robloxGet<{ data: UserInfo[] }>(
    `https://friends.roblox.com/v1/users/${userId}/followers?limit=${limit}&sortOrder=Desc`,
    c.userInfo,
    "followers",
  );
  return data?.data ?? [];
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------
export interface GroupInfo {
  id: number;
  name: string;
  description: string;
  memberCount: number;
  owner?: { userId: number; username: string };
}
export async function getGroupInfo(groupId: number): Promise<GroupInfo | null> {
  return robloxGet<GroupInfo>(
    `https://groups.roblox.com/v1/groups/${groupId}`,
    c.userInfo,
    "group-info",
  );
}

// ---------------------------------------------------------------------------
// v2: Live servers
// ---------------------------------------------------------------------------
export interface ServerInstance {
  id: string;
  maxPlayers: number;
  playing: number;
  fps: number;
  ping: number;
}
export async function getPublicServers(
  placeId: number,
  limit = 100,
): Promise<{ servers: ServerInstance[]; total: number }> {
  const servers: ServerInstance[] = [];
  let cursor: string | undefined;
  let pages = 0;
  while (pages < 5) {
    const url = `https://games.roblox.com/v1/games/${placeId}/servers/Public?limit=${Math.min(limit, 100)}${cursor ? `&cursor=${cursor}` : ""}`;
    const data = await robloxGet<{
      data: ServerInstance[];
      nextPageCursor: string | null;
    }>(url, 30 * 1000, "servers");
    if (data?.data) servers.push(...data.data);
    cursor = data?.nextPageCursor ?? undefined;
    if (!cursor) break;
    pages++;
  }
  return { servers, total: servers.length };
}

// ---------------------------------------------------------------------------
// v2: Badges
// ---------------------------------------------------------------------------
export interface BadgeInfo {
  id: number;
  name: string;
  description: string;
  displayName: string;
  enabled: boolean;
  iconImageId: number;
  statistics: {
    winRatePercentage: number;
    awardedCount: number;
    pastDayAwardedCount: number;
  };
}
export async function getGameBadges(universeId: number): Promise<BadgeInfo[]> {
  const badges: BadgeInfo[] = [];
  let cursor: string | undefined;
  let pages = 0;
  while (pages < 10) {
    const url = `https://badges.roblox.com/v1/universes/${universeId}/badges?limit=100${cursor ? `&cursor=${cursor}` : ""}&sortOrder=Desc`;
    const data = await robloxGet<{
      data: BadgeInfo[];
      nextPageCursor: string | null;
    }>(url, c.gamepasses, "badges");
    if (data?.data) badges.push(...data.data);
    cursor = data?.nextPageCursor ?? undefined;
    if (!cursor) break;
    pages++;
  }
  return badges;
}

// ---------------------------------------------------------------------------
// v2: Bundle details
// ---------------------------------------------------------------------------
export interface BundleDetail {
  id: number;
  name: string;
  description: string;
  bundleType: string;
  items: { id: number; name: string; type: string }[];
}
export async function getBundleDetails(bundleId: number): Promise<BundleDetail | null> {
  return robloxGet<BundleDetail>(
    `https://catalog.roblox.com/v1/bundles/${bundleId}/details`,
    c.catalogDetails,
    "bundle-details",
  );
}

// ---------------------------------------------------------------------------
// v2: Multi-angle 2D thumbnails (fallback for 3D which is 403)
// ---------------------------------------------------------------------------
export async function getAssetThumbnailAngles(assetId: number) {
  const sizes = ["420x420", "150x150"];
  const urls: string[] = [];
  for (const size of sizes) {
    const data = await robloxGet<{
      data: { imageUrl: string; state: string }[];
    }>(
      `https://thumbnails.roblox.com/v1/assets?assetIds=${assetId}&size=${size}&format=Png`,
      c.thumbnails,
      "asset-thumb-angle",
    );
    if (data?.data?.[0]?.imageUrl) urls.push(data.data[0].imageUrl);
  }
  return urls;
}
