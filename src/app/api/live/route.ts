import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [latest, peak, games, topGainers, topRankMovers] = await Promise.all([
    prisma.globalSnapshot.findFirst({ orderBy: { takenAt: "desc" } }),
    prisma.globalSnapshot.aggregate({ _max: { peakCCU: true } }),
    prisma.gameLatest.count(),
    prisma.gameLatest.findMany({
      where: { change24hPct: { not: null } },
      orderBy: { change24hPct: "desc" },
      take: 5,
      select: {
        universeId: true,
        name: true,
        iconUrl: true,
        playing: true,
        change24hPct: true,
        estEarnings: true,
      },
    }),
    prisma.gameLatest.findMany({
      where: { rankChange24h: { not: null } },
      orderBy: { rankChange24h: "desc" },
      take: 5,
      select: {
        universeId: true,
        name: true,
        iconUrl: true,
        playing: true,
        rankChange24h: true,
        rankOverall: true,
      },
    }),
  ]);
  return NextResponse.json({
    totalCCU: latest ? Number(latest.totalCCU) : 0,
    peakCCU: Number(peak._max.peakCCU ?? 0),
    trackedGames: games,
    takenAt: latest?.takenAt ?? null,
    topGainers: topGainers.map((g) => ({
      universeId: Number(g.universeId),
      name: g.name,
      iconUrl: g.iconUrl,
      playing: g.playing,
      change24hPct: g.change24hPct,
      estEarnings: g.estEarnings,
    })),
    topRankMovers: topRankMovers.map((g) => ({
      universeId: Number(g.universeId),
      name: g.name,
      iconUrl: g.iconUrl,
      playing: g.playing,
      rankChange24h: g.rankChange24h,
      rankOverall: g.rankOverall,
    })),
  });
}
