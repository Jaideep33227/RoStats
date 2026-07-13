import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const route = req.nextUrl.searchParams.get("route") ?? undefined;
  const presets = await prisma.filterPreset.findMany({
    where: route ? { route } : undefined,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ presets });
}

export async function POST(req: NextRequest) {
  const { name, route, query } = await req.json();
  if (!name || !route) return NextResponse.json({ ok: false }, { status: 400 });
  const preset = await prisma.filterPreset.create({
    data: { name, route, query: JSON.stringify(query ?? {}) },
  });
  return NextResponse.json({ ok: true, preset });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  await prisma.filterPreset.delete({ where: { id: Number(id) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
