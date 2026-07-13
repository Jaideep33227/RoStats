import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const webhooks = await prisma.discordWebhook.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ ok: true, webhooks });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.url !== "string" || !body.url.trim()) {
    return NextResponse.json({ ok: false, error: "url is required" }, { status: 400 });
  }
  const url = body.url.trim();
  try {
    new URL(url);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid URL" }, { status: 400 });
  }
  if (!url.includes("discord.com/api/webhooks/") && !url.includes("discord.com/api/integrations/")) {
    return NextResponse.json({ ok: false, error: "Must be a valid Discord webhook URL" }, { status: 400 });
  }
  const label = typeof body.label === "string" ? body.label.trim() : null;
  const webhook = await prisma.discordWebhook.create({
    data: { url, label: label || null, enabled: true },
  });
  return NextResponse.json({ ok: true, webhook });
}