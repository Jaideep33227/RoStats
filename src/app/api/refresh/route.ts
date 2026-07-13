import { NextRequest, NextResponse } from "next/server";
import { runGamesPass, runUgcPass, runAvatarsPass, runFullPass } from "@/collector/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get("scope") ?? "games";
  const t = Date.now();
  try {
    if (scope === "ugc") await runUgcPass();
    else if (scope === "avatars") await runAvatarsPass();
    else if (scope === "full") await runFullPass();
    else await runGamesPass();
    return NextResponse.json({
      ok: true,
      scope,
      seconds: Math.round((Date.now() - t) / 1000),
    });
  } catch (e) {
    console.error("[api/refresh] failed", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}
