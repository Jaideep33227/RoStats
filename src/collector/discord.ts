import { prisma } from "@/lib/prisma";
import { config } from "@/config";

async function getWebhookUrl(): Promise<string | null> {
  if (config.discordWebhookUrl) return config.discordWebhookUrl;
  const row = await prisma.discordWebhook.findFirst({ where: { enabled: true } });
  return row?.url ?? null;
}

export async function sendDiscordAlert(title: string, description: string, color = 0x34d399) {
  const url = await getWebhookUrl();
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title,
            description,
            color,
            footer: { text: "RoStats Alert" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
  } catch (e) {
    console.warn("[discord] webhook failed", e);
  }
}

export async function checkAnomalies(): Promise<void> {
  const threshold = config.collector_v2.anomalyCcuPct;
  const hourAgo = new Date(Date.now() - 3600 * 1000);
  // Only check watched games + top 20 by CCU (not every game — avoids DB contention)
  const watched = await prisma.watchItem.findMany({ where: { kind: "game" } });
  const watchedIds = watched.map((w) => w.refId);
  const topGames = await prisma.game.findMany({
    select: { universeId: true, name: true },
    where: { universeId: { in: watchedIds } },
  });
  const topByRecent = await prisma.game.findMany({
    select: { universeId: true, name: true },
    orderBy: { lastSeenAt: "desc" },
    take: 20,
  });
  const gameMap = new Map([...topGames, ...topByRecent].map((g) => [g.universeId, g]));
  const games = [...gameMap.values()];

  for (const g of games) {
    const [latest, hourPrev] = await Promise.all([
      prisma.gameSnapshot.findFirst({
        where: { gameId: g.universeId },
        orderBy: { takenAt: "desc" },
      }),
      prisma.gameSnapshot.findFirst({
        where: { gameId: g.universeId, takenAt: { lte: hourAgo } },
        orderBy: { takenAt: "desc" },
      }),
    ]);
    if (!latest || !hourPrev || hourPrev.playing === 0) continue;

    const changePct =
      ((latest.playing - hourPrev.playing) / hourPrev.playing) * 100;

    if (Math.abs(changePct) >= threshold) {
      const dir = changePct > 0 ? "spike" : "drop";
      const emoji = changePct > 0 ? "📈" : "📉";
      await sendDiscordAlert(
        `${emoji} CCU ${dir}: ${g.name}`,
        `**${latest.playing.toLocaleString()}** players (${changePct > 0 ? "+" : ""}${changePct.toFixed(1)}% in 1h)`,
        changePct > 0 ? 0x34d399 : 0xef4444,
      );
    }
  }
}

export async function checkWatchlistAlerts(): Promise<void> {
  const items = await prisma.watchItem.findMany({
    where: { threshold: { not: null } },
  });

  for (const w of items) {
    if (w.threshold == null) continue;
    let current = 0;

    if (w.kind === "game") {
      const snap = await prisma.gameSnapshot.findFirst({
        where: { gameId: w.refId },
        orderBy: { takenAt: "desc" },
      });
      current = snap?.playing ?? 0;
    } else {
      const snap = await prisma.ugcSnapshot.findFirst({
        where: { itemId: w.refId },
        orderBy: { takenAt: "desc" },
      });
      current = snap?.price ?? 0;
    }

    const crossed = current >= w.threshold;
    if (crossed && !w.discordSent) {
      await sendDiscordAlert(
        `🎯 Threshold crossed: ${w.label ?? w.refId}`,
        `${w.kind} ${w.metric ?? "value"}: **${current.toLocaleString()}** (threshold: ${w.threshold.toLocaleString()})`,
        0xfbbf24,
      );
      await prisma.watchItem.update({
        where: { id: w.id },
        data: { discordSent: true, lastAlertAt: new Date() },
      });
    } else if (!crossed && w.discordSent) {
      await prisma.watchItem.update({
        where: { id: w.id },
        data: { discordSent: false },
      });
    }
  }
}
