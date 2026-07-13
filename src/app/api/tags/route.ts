import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const refType = req.nextUrl.searchParams.get("refType") ?? "";
  const refId = req.nextUrl.searchParams.get("refId") ?? "";
  if (!refType || !refId) return NextResponse.json({ tags: [] });
  const tags = await prisma.tag.findMany({ where: { refType, refId: BigInt(refId) } });
  return NextResponse.json({ tags });
}

export async function POST(req: NextRequest) {
  const { refType, refId, label, color } = await req.json();
  if (!refType || refId == null || !label) return NextResponse.json({ ok: false }, { status: 400 });
  const tag = await prisma.tag.create({
    data: { refType, refId: BigInt(refId), label, color: color ?? "#6366f1" },
  });
  return NextResponse.json({ ok: true, tag });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  await prisma.tag.delete({ where: { id: Number(id) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
