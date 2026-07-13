import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGameHistory } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const idsParam = req.nextUrl.searchParams.get("ids") ?? "";
  const ids = idsParam
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n))
    .slice(0, 5);
  if (!ids.length) return NextResponse.json({ games: [] });

  const games = await prisma.game.findMany({
    where: { universeId: { in: ids.map((i) => BigInt(i)) } },
  });
  const gMap = new Map(games.map((g) => [Number(g.universeId), g]));

  const out = [];
  for (const id of ids) {
    const g = gMap.get(id);
    if (!g) continue;
    const history = await getGameHistory(id);
    out.push({
      universeId: id,
      name: g.name,
      iconUrl: g.iconUrl,
      creatorName: g.creatorName,
      points: history.map((h) => ({
        t: h.t,
        playing: h.playing,
        visits: h.visits,
        favorites: h.favorites,
        estEarnings: h.estEarnings,
      })),
      latest: history.at(-1) ?? null,
    });
  }
  return NextResponse.json({ games: out });
}
