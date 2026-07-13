import { NextResponse } from "next/server";
import { getLimitedRows } from "@/lib/queries-ugc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await getLimitedRows();
  // trim payload for the picker
  const items = rows.map((r) => ({
    assetId: r.assetId,
    name: r.name,
    iconUrl: r.iconUrl,
    rap: r.rap ?? r.valueNum,
    value: r.value,
  }));
  return NextResponse.json({ items });
}
