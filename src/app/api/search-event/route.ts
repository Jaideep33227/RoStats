import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { query } = await req.json();
  if (!query?.trim()) return NextResponse.json({ ok: false });
  await prisma.searchEvent.create({ data: { query: query.trim() } });
  return NextResponse.json({ ok: true });
}
