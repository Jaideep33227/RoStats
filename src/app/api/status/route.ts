import { NextResponse } from "next/server";
import { config } from "@/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Read-only status of optional integrations (no secrets leaked). */
export async function GET() {
  return NextResponse.json({
    openCloud: {
      enabled: config.openCloud.hasKey,
      topGamesCount: config.collector.catalogCap,
      concurrency: config.http.concurrency,
    },
  });
}
