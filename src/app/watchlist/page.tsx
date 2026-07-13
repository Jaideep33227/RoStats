import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common";
import { compactNumber, robux } from "@/lib/utils";
import { WatchlistGrid } from "@/components/watchlist-grid";
import { Watch } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const items = await prisma.watchItem.findMany({ orderBy: { createdAt: "desc" } });
  if (!items.length)
    return (
      <div className="space-y-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Watch className="h-6 w-6 text-primary" /> Watchlist
        </h1>
        <EmptyState
          title="Nothing watched yet"
          hint="Star a game or UGC item on its detail page to track it here. Set a threshold to get Discord alerts when it crosses your target."
        />
      </div>
    );

  const gameItems = items.filter((w) => w.kind === "game");
  const ugcItems = items.filter((w) => w.kind === "ugc");

  const [gameRows, ugcRows] = await Promise.all([
    gameItems.length
      ? prisma.game.findMany({
          where: { universeId: { in: gameItems.map((w) => w.refId) } },
          select: { universeId: true, name: true, iconUrl: true },
        })
      : Promise.resolve([]),
    ugcItems.length
      ? prisma.ugcItem.findMany({
          where: { assetId: { in: ugcItems.map((w) => w.refId) } },
          select: { assetId: true, name: true, iconUrl: true, price: true },
        })
      : Promise.resolve([]),
  ]);

  const gameMap = new Map(gameRows.map((g) => [g.universeId.toString(), g]));
  const ugcMap = new Map(ugcRows.map((i) => [i.assetId.toString(), i]));

  const gameSnaps = await Promise.all(
    gameItems.map((w) =>
      prisma.gameSnapshot.findFirst({
        where: { gameId: w.refId },
        orderBy: { takenAt: "desc" },
        select: { playing: true },
      }),
    ),
  );

  const ugcSnaps = await Promise.all(
    ugcItems.map((w) =>
      prisma.ugcSnapshot.findFirst({
        where: { itemId: w.refId },
        orderBy: { takenAt: "desc" },
        select: { price: true },
      }),
    ),
  );

  const rows = items.map((w, idx) => {
    if (w.kind === "game") {
      const game = gameMap.get(w.refId.toString());
      const snap = gameSnaps[idx];
      const current = snap?.playing ?? 0;
      return {
        id: w.id,
        kind: w.kind,
        refId: w.refId.toString(),
        label: w.label,
        threshold: w.threshold,
        metric: w.metric,
        title: w.label ?? game?.name ?? `Game ${w.refId}`,
        iconUrl: game?.iconUrl ?? null,
        href: `/games/${w.refId}`,
        current,
        display: `${compactNumber(current)} CCU`,
        crossed: w.threshold != null && current >= w.threshold,
      };
    } else {
      const item = ugcMap.get(w.refId.toString());
      const snap = ugcSnaps[idx];
      const current = snap?.price ?? item?.price ?? 0;
      return {
        id: w.id,
        kind: w.kind,
        refId: w.refId.toString(),
        label: w.label,
        threshold: w.threshold,
        metric: w.metric,
        title: w.label ?? item?.name ?? `Item ${w.refId}`,
        iconUrl: item?.iconUrl ?? null,
        href: `/ugc/${w.refId}`,
        current,
        display: robux(current),
        crossed: w.threshold != null && current >= w.threshold,
      };
    }
  });

  const gameCount = rows.filter((r) => r.kind === "game").length;
  const ugcCount = rows.filter((r) => r.kind === "ugc").length;
  const alertCount = rows.filter((r) => r.crossed).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Watch className="h-6 w-6 text-primary" /> Watchlist
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {gameCount} game{gameCount !== 1 ? "s" : ""} · {ugcCount} item{ugcCount !== 1 ? "s" : ""} ·{" "}
            {alertCount > 0 ? (
              <span className="text-emerald-400">{alertCount} with crossed threshold</span>
            ) : (
              "no threshold alerts yet"
            )}
          </p>
        </div>
        <Card className="glass-card px-4 py-2 text-center">
          <div className="text-lg font-bold tnum gradient-text">{rows.length}</div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">tracked</div>
        </Card>
      </div>

      <WatchlistGrid rows={rows} />

      <Card className="glass-card p-4">
        <h2 className="text-sm font-semibold mb-2">How thresholds work</h2>
        <p className="text-xs text-muted-foreground space-y-1">
          Click the threshold value on any card to edit it. When a game crosses your CCU target
          or an item crosses your price target, Discord alerts fire (if configured in Settings).
          Click the <span className="text-muted-foreground">🗑️</span> to remove an item.
        </p>
      </Card>
    </div>
  );
}