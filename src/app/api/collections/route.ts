import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const collections = await prisma.collection.findMany({
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ collections });
}

export async function POST(req: NextRequest) {
  const { name, kind, items } = await req.json();
  if (!name) return NextResponse.json({ ok: false }, { status: 400 });
  const col = await prisma.collection.create({
    data: {
      name,
      kind: kind ?? "games",
      items: items?.length
        ? {
            create: items.map((i: { refType: string; refId: number }) => ({
              refType: i.refType,
              refId: BigInt(i.refId),
            })),
          }
        : undefined,
    },
  });
  return NextResponse.json({ ok: true, id: col.id });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  await prisma.collection.delete({ where: { id: Number(id) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
