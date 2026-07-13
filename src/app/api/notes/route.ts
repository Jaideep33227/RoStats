import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const refType = req.nextUrl.searchParams.get("refType") ?? "";
  const refId = req.nextUrl.searchParams.get("refId") ?? "";
  if (!refType || !refId) return NextResponse.json({ note: null });
  const note = await prisma.note.findUnique({
    where: { refType_refId: { refType, refId: BigInt(refId) } },
  });
  return NextResponse.json({ note });
}

export async function POST(req: NextRequest) {
  const { refType, refId, text } = await req.json();
  if (!refType || refId == null) return NextResponse.json({ ok: false }, { status: 400 });
  const note = await prisma.note.upsert({
    where: { refType_refId: { refType, refId: BigInt(refId) } },
    create: { refType, refId: BigInt(refId), text: text ?? "" },
    update: { text: text ?? "", updatedAt: new Date() },
  });
  return NextResponse.json({ ok: true, note });
}
