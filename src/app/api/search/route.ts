import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { searchUsers, getUserHeadshots, getGroupInfo } from "@/lib/roblox/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  type R = {
    kind: "game" | "ugc" | "user" | "group";
    id: number;
    title: string;
    subtitle?: string;
    iconUrl?: string | null;
  };
  const results: R[] = [];

  // Local: games + ugc by name (LIKE is case-insensitive for ASCII in SQLite)
  const [games, ugc] = await Promise.all([
    prisma.game.findMany({
      where: { name: { contains: q } },
      take: 6,
      orderBy: { lastSeenAt: "desc" },
    }),
    prisma.ugcItem.findMany({
      where: { name: { contains: q } },
      take: 6,
      orderBy: { lastSeenAt: "desc" },
    }),
  ]);
  for (const g of games)
    results.push({
      kind: "game",
      id: Number(g.universeId),
      title: g.name,
      subtitle: g.creatorName ?? undefined,
      iconUrl: g.iconUrl,
    });
  for (const u of ugc)
    results.push({
      kind: "ugc",
      id: Number(u.assetId),
      title: u.name,
      subtitle: u.assetType ?? undefined,
      iconUrl: u.iconUrl,
    });

  // Live: users (best effort)
  try {
    const users = await searchUsers(q, 5);
    if (users.length) {
      const heads = await getUserHeadshots(users.map((u) => u.id));
      for (const u of users)
        results.push({
          kind: "user",
          id: u.id,
          title: u.displayName || u.name,
          subtitle: `@${u.name}`,
          iconUrl: heads.get(u.id) ?? null,
        });
    }
  } catch {
    /* ignore */
  }

  // Numeric query -> maybe a group id
  if (/^\d+$/.test(q)) {
    try {
      const group = await getGroupInfo(Number(q));
      if (group)
        results.push({
          kind: "group",
          id: group.id,
          title: group.name,
          subtitle: `${group.memberCount?.toLocaleString()} members`,
        });
    } catch {
      /* ignore */
    }
  }

  return NextResponse.json({ results });
}
