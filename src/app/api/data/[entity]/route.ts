import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENTITIES: Record<string, { model: string; orderBy?: object }> = {
  games: { model: "game" },
  "game-snapshots": { model: "gameSnapshot", orderBy: { takenAt: "desc" } },
  "ugc-items": { model: "ugcItem" },
  "ugc-snapshots": { model: "ugcSnapshot", orderBy: { takenAt: "desc" } },
  users: { model: "robloxUser" },
  "outfit-snapshots": { model: "outfitSnapshot", orderBy: { takenAt: "desc" } },
  badges: { model: "badge" },
  "badge-snapshots": { model: "badgeSnapshot", orderBy: { takenAt: "desc" } },
  "server-snapshots": { model: "serverSnapshot", orderBy: { takenAt: "desc" } },
  "global-snapshots": { model: "globalSnapshot", orderBy: { takenAt: "desc" } },
  "meta-snapshots": { model: "gameMetaSnapshot", orderBy: { takenAt: "desc" } },
  "item-popularity": { model: "itemPopularity", orderBy: { wearCount: "desc" } },
  "item-cooccurrence": { model: "itemCooccurrence", orderBy: { count: "desc" } },
  collections: { model: "collection", orderBy: { createdAt: "desc" } },
  notes: { model: "note" },
  tags: { model: "tag" },
  predictions: { model: "prediction", orderBy: { guessedAt: "desc" } },
  watchlist: { model: "watchItem", orderBy: { createdAt: "desc" } },
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ entity: string }> },
) {
  const { entity } = await params;
  const cfg = ENTITIES[entity];
  if (!cfg)
    return NextResponse.json(
      { error: `Unknown entity "${entity}". Available: ${Object.keys(ENTITIES).join(", ")}` },
      { status: 400 },
    );

  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 100), 1000);
  const offset = Number(req.nextUrl.searchParams.get("offset") ?? 0);

  const model = prisma[cfg.model as keyof typeof prisma] as {
    findMany: (args: object) => Promise<unknown[]>;
    count: () => Promise<number>;
  };

  const [data, total] = await Promise.all([
    model.findMany({
      take: limit,
      skip: offset,
      ...(cfg.orderBy ? { orderBy: cfg.orderBy } : {}),
    }),
    model.count(),
  ]);

  return NextResponse.json({ data, total, limit, offset });
}
