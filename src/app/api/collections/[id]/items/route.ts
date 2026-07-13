import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { refType, refId } = await req.json();
  if (!refType || refId == null) return NextResponse.json({ ok: false }, { status: 400 });
  const item = await prisma.collectionItem.create({
    data: { collectionId: Number(id), refType, refId: BigInt(refId) },
  });
  return NextResponse.json({ ok: true, item });
}

export async function DELETE(req: NextRequest) {
  const itemId = req.nextUrl.searchParams.get("itemId");
  if (!itemId) return NextResponse.json({ ok: false }, { status: 400 });
  await prisma.collectionItem.delete({ where: { id: Number(itemId) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
