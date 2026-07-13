import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const items = await prisma.watchItem.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({
    items: items.map((i) => ({ ...i, refId: i.refId.toString() })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { kind, refId, label, threshold, metric } = body ?? {};
  if (!kind || refId == null)
    return NextResponse.json({ ok: false, error: "kind and refId required" }, { status: 400 });
  const item = await prisma.watchItem.upsert({
    where: { kind_refId: { kind, refId: BigInt(refId) } },
    create: {
      kind,
      refId: BigInt(refId),
      label: label ?? null,
      threshold: threshold ?? null,
      metric: metric ?? (kind === "game" ? "playing" : "price"),
    },
    update: { label: label ?? undefined, threshold: threshold ?? undefined },
  });
  return NextResponse.json({ ok: true, item });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, threshold, label, metric } = body ?? {};
  if (!id) return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  const updateData: Record<string, unknown> = {};
  if (threshold !== undefined) updateData.threshold = threshold ?? null;
  if (label !== undefined) updateData.label = label ?? null;
  if (metric !== undefined) updateData.metric = metric ?? null;
  const item = await prisma.watchItem.update({ where: { id }, data: updateData });
  return NextResponse.json({ ok: true, item });
}

export async function DELETE(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind");
  const refId = req.nextUrl.searchParams.get("refId");
  if (!kind || !refId)
    return NextResponse.json({ ok: false, error: "kind and refId required" }, { status: 400 });
  await prisma.watchItem
    .delete({ where: { kind_refId: { kind, refId: BigInt(refId) } } })
    .catch(() => null);
  return NextResponse.json({ ok: true });
}
