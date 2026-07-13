import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ ok: false, error: "invalid id" }, { status: 400 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, error: "body required" }, { status: 400 });
  }
  const updateData: Record<string, unknown> = {};
  if (typeof body.enabled === "boolean") updateData.enabled = body.enabled;
  if (typeof body.label === "string") updateData.label = body.label.trim() || null;
  if (typeof body.url === "string" && body.url.trim()) {
    try { new URL(body.url.trim()); updateData.url = body.url.trim(); } catch { /* skip */ }
  }
  const webhook = await prisma.discordWebhook.update({ where: { id: numId }, data: updateData });
  return NextResponse.json({ ok: true, webhook });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ ok: false, error: "invalid id" }, { status: 400 });
  }
  await prisma.discordWebhook.delete({ where: { id: numId } });
  return NextResponse.json({ ok: true });
}