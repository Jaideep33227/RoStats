import { getGameRows } from "@/lib/queries";
import { GameRail } from "@/components/game-rail";
import { GamesTable } from "@/components/games-table";
import { EmptyState } from "@/components/common";
import { Flame } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TrendingPage() {
  const rows = await getGameRows();
  if (!rows.length)
    return <EmptyState title="No games yet" hint="Run the collector to populate data." />;

  const trending = [...rows]
    .filter((r) => r.change24hPct != null)
    .sort((a, b) => (b.change24hPct ?? 0) - (a.change24hPct ?? 0));
  const movers = [...rows]
    .filter((r) => r.rankChange24h != null)
    .sort((a, b) => (b.rankChange24h ?? 0) - (a.rankChange24h ?? 0));
  const hype = [...rows].filter((r) => r.hype > 0).sort((a, b) => b.hype - a.hype);

  return (
    <div className="space-y-8 page-enter">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          <span className="grad-text">Trending</span>
        </h1>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Flame className="h-3.5 w-3.5 text-primary" />
          Momentum across the catalog — CCU growth, rank movement, and breakout small games.
        </p>
      </header>

      {hype.length > 0 && (
        <GameRail title="🚀 Hype — small games growing fast" rows={hype.slice(0, 18)} metric="change" />
      )}
      <GameRail title="Biggest 24h CCU gain" rows={trending.slice(0, 18)} metric="change" />
      <GameRail title="Top rank movers" rows={movers.slice(0, 18)} metric="rank" />

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">All games by 24h growth</h2>
        </div>
        <div className="p-4">
          <GamesTable rows={trending} />
        </div>
      </section>
    </div>
  );
}
