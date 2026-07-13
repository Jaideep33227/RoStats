import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [active, resolved] = await Promise.all([
    prisma.prediction.findMany({ where: { resolvedAt: null }, orderBy: { guessedAt: "desc" } }),
    prisma.prediction.findMany({ where: { resolvedAt: { not: null } }, orderBy: { resolvedAt: "desc" }, take: 20 }),
  ]);
  const correct = resolved.filter((p) => p.correct).length;
  return NextResponse.json({
    active,
    resolved,
    stats: { total: resolved.length, correct, rate: resolved.length ? (correct / resolved.length * 100) : 0 },
  });
}

export async function POST(req: NextRequest) {
  const { gameId, direction } = await req.json();
  if (!gameId || !direction) return NextResponse.json({ ok: false }, { status: 400 });

  const snap = await prisma.gameSnapshot.findFirst({
    where: { gameId: BigInt(gameId) },
    orderBy: { takenAt: "desc" },
  });

  const pred = await prisma.prediction.create({
    data: {
      gameId: BigInt(gameId),
      direction,
      ccuAtGuess: snap?.playing ?? 0,
    },
  });
  return NextResponse.json({ ok: true, id: pred.id });
}

// Resolve prediction
export async function PUT(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });

  const pred = await prisma.prediction.findUnique({ where: { id: Number(id) } });
  if (!pred || pred.resolvedAt) return NextResponse.json({ ok: false, error: "already resolved" });

  const snap = await prisma.gameSnapshot.findFirst({
    where: { gameId: BigInt(pred.gameId) },
    orderBy: { takenAt: "desc" },
  });
  const ccuNow = snap?.playing ?? 0;
  const wentUp = ccuNow > pred.ccuAtGuess;
  const correct = (pred.direction === "up" && wentUp) || (pred.direction === "down" && !wentUp);

  await prisma.prediction.update({
    where: { id: pred.id },
    data: { resolvedAt: new Date(), ccuAtResolve: ccuNow, correct },
  });
  return NextResponse.json({ ok: true, correct, ccuNow });
}
