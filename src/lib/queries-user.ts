import { prisma } from "@/lib/prisma";
import { robloxGet, robloxFetch } from "@/lib/roblox/robloxFetch";
import { getGameIcons } from "@/lib/roblox/api";

export interface ConnectedUserGame {
  universeId: number;
  name: string;
  playing: number;
  visits: number;
  iconUrl: string | null;
}

export interface ConnectedUser {
  username: string;
  userId: number;
  displayName: string;
  headshotUrl: string;
  currentlyWearing: number[];
  inventoryValue: number; // RAP of currently worn items
  lastUpdated: string;
  games: ConnectedUserGame[];
}

export interface UserGoal {
  id: string;
  title: string;
  kind: "rap" | "ccu" | "visits" | "custom";
  target: number;
  current: number;
  deadline?: string;
  completed: boolean;
  gameId?: string;
  gameName?: string;
}

/** Get connected user and compute live inventory RAP value. */
export async function getConnectedUser(): Promise<ConnectedUser | null> {
  try {
    const meta = await prisma.meta.findUnique({ where: { key: "connectedUser" } });
    if (!meta) return null;
    const user = JSON.parse(meta.value);

    // 1. Fetch what they are currently wearing
    const wearingData = await robloxGet<{ assetIds: number[] }>(
      `https://avatar.roblox.com/v1/users/${user.userId}/currently-wearing`,
      120000, // cache 2 min
      "user-wearing"
    );
    const assetIds = wearingData?.assetIds ?? [];

    // 2. Fetch RAP from UgcLatest for currently worn items
    let inventoryValue = 0;
    if (assetIds.length > 0) {
      const items = await prisma.ugcLatest.findMany({
        where: { assetId: { in: assetIds.map(BigInt) } },
        select: { rap: true }
      });
      inventoryValue = items.reduce((acc, cur) => acc + (cur.rap ?? 0), 0);
    }

    // 3. Fetch public games created by this user
    const gamesData = await robloxGet<{ data: { id: number; name: string }[] }>(
      `https://games.roblox.com/v2/users/${user.userId}/games?accessFilter=Public&limit=50`,
      300000, // cache 5 min
      "user-games"
    );
    const rawGames = gamesData?.data ?? [];
    
    let userGames: ConnectedUserGame[] = [];
    if (rawGames.length > 0) {
      const universeIds = rawGames.map(g => g.id);
      const detailsData = await robloxGet<{ data: { id: number; playing: number; visits: number; name: string }[] }>(
        `https://games.roblox.com/v1/games?universeIds=${universeIds.slice(0, 32).join(",")}`,
        60000, // cache 1 min
        "user-games-details"
      );
      const details = detailsData?.data ?? [];
      
      const iconsMap = await getGameIcons(universeIds.slice(0, 32));
      
      userGames = details.map(d => ({
        universeId: d.id,
        name: d.name,
        playing: d.playing ?? 0,
        visits: d.visits ?? 0,
        iconUrl: iconsMap.get(d.id) || null
      }));
    }

    return {
      ...user,
      currentlyWearing: assetIds,
      inventoryValue,
      games: userGames,
      lastUpdated: new Date().toISOString()
    };
  } catch (e) {
    console.error("[queries-user] Failed to get connected user:", e);
    return null;
  }
}

/** Resolve username -> details, then save to Meta K/V. */
export async function setConnectedUser(username: string): Promise<ConnectedUser | null> {
  try {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      await prisma.meta.delete({ where: { key: "connectedUser" } }).catch(() => {});
      return null;
    }

    // 1. Resolve User ID using the POST usernames endpoint
    const postRes = await robloxFetch<{ data: { id: number; name: string; displayName: string }[] }>(
      "https://users.roblox.com/v1/usernames/users",
      {
        method: "POST",
        body: { usernames: [cleanUsername], excludeBannedUsers: false },
        label: "user-resolve"
      }
    );
    const resolved = postRes.ok && postRes.data?.data?.[0] ? postRes.data.data[0] : null;
    if (!resolved) return null;

    // 2. Resolve Headshot
    const thumbData = await robloxGet<{ data: { imageUrl: string }[] }>(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${resolved.id}&size=150x150&format=Png&isCircular=false`,
      0,
      "user-headshot"
    );
    const headshotUrl = thumbData?.data?.[0]?.imageUrl ?? "https://tr.rbxcdn.com/30day-avatarheadshot/150/150/AvatarHeadshot/Png/isCircular=false";

    const userObj = {
      username: resolved.name,
      userId: resolved.id,
      displayName: resolved.displayName,
      headshotUrl
    };

    await prisma.meta.upsert({
      where: { key: "connectedUser" },
      create: { key: "connectedUser", value: JSON.stringify(userObj) },
      update: { value: JSON.stringify(userObj) }
    });

    return {
      ...userObj,
      currentlyWearing: [],
      inventoryValue: 0,
      games: [],
      lastUpdated: new Date().toISOString()
    };
  } catch (e) {
    console.error("[queries-user] Failed to set connected user:", e);
    return null;
  }
}

/** Get user goals. */
export async function getUserGoals(): Promise<UserGoal[]> {
  try {
    const meta = await prisma.meta.findUnique({ where: { key: "userGoals" } });
    if (!meta) return [];
    const goals = JSON.parse(meta.value) as UserGoal[];

    // Auto-sync current values for CCU/Visits/RAP goals
    const connectedMeta = await prisma.meta.findUnique({ where: { key: "connectedUser" } });
    let inventoryValue = 0;
    if (connectedMeta) {
      const user = JSON.parse(connectedMeta.value);
      // Fetch currently wearing to compute RAP
      const wearingData = await robloxGet<{ assetIds: number[] }>(
        `https://avatar.roblox.com/v1/users/${user.userId}/currently-wearing`,
        120000, // cache 2 min
        "user-wearing"
      );
      const assetIds = wearingData?.assetIds ?? [];
      if (assetIds.length > 0) {
        const items = await prisma.ugcLatest.findMany({
          where: { assetId: { in: assetIds.map(BigInt) } },
          select: { rap: true }
        });
        inventoryValue = items.reduce((acc, cur) => acc + (cur.rap ?? 0), 0);
      }
    }

    // Fetch details for any game-linked goals
    const gameIds = goals.filter(g => g.gameId).map(g => BigInt(g.gameId!));
    const games = gameIds.length > 0 
      ? await prisma.gameLatest.findMany({ where: { universeId: { in: gameIds } } })
      : [];
    const gameMap = new Map(games.map(g => [g.universeId.toString(), g]));

    return goals.map(g => {
      let current = g.current;
      let gameName = g.gameName;
      if (g.kind === "rap") {
        current = inventoryValue;
      } else if (g.gameId) {
        const game = gameMap.get(g.gameId);
        if (game) {
          gameName = game.name;
          if (g.kind === "ccu") current = game.playing;
          if (g.kind === "visits") current = Number(game.visits);
        }
      }
      return {
        ...g,
        current,
        gameName,
        completed: g.target > 0 ? current >= g.target : g.completed
      };
    });
  } catch (e) {
    console.error("[queries-user] Failed to get user goals:", e);
    return [];
  }
}

/** Save user goals. */
export async function setUserGoals(goals: UserGoal[]): Promise<UserGoal[]> {
  try {
    await prisma.meta.upsert({
      where: { key: "userGoals" },
      create: { key: "userGoals", value: JSON.stringify(goals) },
      update: { value: JSON.stringify(goals) }
    });
    return goals;
  } catch {
    return [];
  }
}
