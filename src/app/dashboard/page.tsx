import { getGameRows, getLatestGlobal } from "@/lib/queries";
import { getUgcRows, getMostWornItems } from "@/lib/queries-ugc";
import { getHiddenGems, getWeeklyRecap } from "@/lib/queries-v2";
import { GameRail } from "@/components/game-rail";
import { ItemRail } from "@/components/item-rail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkline } from "@/components/charts/sparkline";
import { ChangeBadge } from "@/components/common";
import { compactNumber, fullNumber, usd, timeAgo } from "@/lib/utils";
import { LayoutDashboard, TrendingUp, Users, Activity, Plus, ArrowUp, ArrowDown, Clock } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [rows, global, ugc, worn, gems, recap] = await Promise.all([
    getGameRows(),
    getLatestGlobal(),
    getUgcRows(),
    getMostWornItems(12),
    getHiddenGems(8),
    getWeeklyRecap(),
  ]);

  const byCcu = [...rows].sort((a, b) => b.playing - a.playing);
  const trending = [...rows]
    .filter((r) => r.change24hPct != null)
    .sort((a, b) => (b.change24hPct ?? 0) - (a.change24hPct ?? 0));
  const topRankMovers = [...rows]
    .filter((r) => r.rankChange24h != null && r.rankChange24h !== 0)
    .sort((a, b) => Math.abs(b.rankChange24h ?? 0) - Math.abs(a.rankChange24h ?? 0))
    .slice(0, 8);
  const topEarnings = [...rows].sort((a, b) => b.estEarnings - a.estEarnings).slice(0, 6);
  const lastCcu = global.spark.length > 1 ? global.spark[global.spark.length - 2]?.v : null;
  const ccuDelta = lastCcu != null ? global.totalCCU - lastCcu : null;

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 shadow-glow">
            <LayoutDashboard className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-xs text-muted-foreground">Real-time overview of your Roblox analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary shadow-glow" />
          </span>
          Live · updated {global.takenAt ? timeAgo(global.takenAt) : "—"}
        </div>
      </div>

      {/* Stats ribbon */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 opacity-20">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-primary blur-2xl" />
          </div>
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Live CCU</span>
            <Activity className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="flex items-end gap-2">
            <div className="text-3xl font-bold tnum gradient-text">{compactNumber(global.totalCCU)}</div>
            {ccuDelta != null && (
              <div className={`mb-1 flex items-center gap-0.5 text-xs font-medium ${ccuDelta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {ccuDelta >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                {ccuDelta >= 0 ? "+" : ""}{compactNumber(ccuDelta)}
              </div>
            )}
          </div>
          <Sparkline data={global.spark} height={40} />
        </Card>

        <Card className="p-4 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 opacity-20">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent-blue blur-2xl" />
          </div>
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Peak CCU</span>
            <TrendingUp className="h-3.5 w-3.5 text-accent-blue" />
          </div>
          <div className="text-3xl font-bold tnum">{compactNumber(global.peakCCU)}</div>
          <div className="mt-1 text-xs text-muted-foreground">All-time high</div>
        </Card>

        <Card className="p-4 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 opacity-20">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent-violet blur-2xl" />
          </div>
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Games Tracked</span>
            <Users className="h-3.5 w-3.5 text-accent-violet" />
          </div>
          <div className="text-3xl font-bold tnum">{compactNumber(global.trackedGames)}</div>
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Plus className="h-3 w-3 text-emerald-400" />
            <span className="text-emerald-400">{recap.newGames}</span> new this week
          </div>
        </Card>

        <Card className="p-4 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 opacity-20">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-accent-gold blur-2xl" />
          </div>
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">UGC Items</span>
            <svg className="h-3.5 w-3.5 text-accent-gold" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M7 1l1.5 3.5L12 5l-2.5 2.5.5 3.5L7 9.5 4 11l.5-3.5L2 5l3.5-.5z" fill="currentColor" opacity="0.8"/>
            </svg>
          </div>
          <div className="text-3xl font-bold tnum">{compactNumber(ugc.length)}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {ugc.filter(u => u.isLimited).length} limiteds tracked
          </div>
        </Card>
      </div>

      {/* Top movers row */}
      {topRankMovers.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-accent-fire/20 text-accent-fire text-xs">↑</span>
              Top Rank Movers
            </h2>
            <Link href="/trending" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
            {topRankMovers.map((r) => (
              <Link
                key={r.universeId}
                href={`/games/${r.universeId}`}
                className="group flex flex-col gap-2 rounded-xl border border-border/50 bg-card/60 p-3 backdrop-blur transition-all hover:border-primary/40 hover:bg-card hover:shadow-card-glow"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium group-hover:text-primary transition-colors">
                      {r.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground">#{r.rankOverall ?? "?"}</div>
                  </div>
                  {r.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.iconUrl} alt="" className="h-8 w-8 rounded-md object-cover shrink-0" />
                  )}
                </div>
                <ChangeBadge value={r.rankChange24h} suffix="" className="text-xs" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Trending games rail */}
      <GameRail title="🔥 Trending by CCU Change" href="/trending" rows={trending.slice(0, 18)} metric="change" />

      {/* Top by earnings */}
      <GameRail title="💰 Top by Estimated Earnings" href="/top?by=earnings" rows={topEarnings.slice(0, 12)} metric="earnings" />

      {/* Bottom row: hidden gems + most worn */}
      <div className="grid gap-6 lg:grid-cols-2">
        {gems.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Hidden Gems</CardTitle>
                <Link href="/discover" className="text-xs text-primary hover:underline">Discover more →</Link>
              </div>
              <p className="text-xs text-muted-foreground">High like ratio, relatively low CCU</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {gems.map((g) => (
                  <a
                    key={g.universeId}
                    href={`/games/${g.universeId}`}
                    className="group flex items-center gap-2.5 rounded-lg border border-border/50 p-2 transition-all hover:border-primary/40 hover:shadow-card-glow"
                  >
                    {g.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.iconUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
                    ) : (
                      <div className="h-9 w-9 rounded-lg bg-muted shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium group-hover:text-primary transition-colors">
                        {g.name}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <span>{g.likeRatio.toFixed(0)}% likes</span>
                        <span className="text-border/50">·</span>
                        <span className="tnum">{compactNumber(g.playing)} CCU</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {worn.filter((w) => w.known).length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Most-Worn Avatar Items</CardTitle>
                <Link href="/avatars" className="text-xs text-primary hover:underline">See all →</Link>
              </div>
              <p className="text-xs text-muted-foreground">From sampled avatars</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                {worn.filter((w) => w.known).slice(0, 6).map((m) => (
                  <a
                    key={m.assetId}
                    href={`/ugc/${m.assetId}`}
                    className="group flex flex-col items-center gap-1.5 rounded-lg border border-border/50 p-2.5 text-center transition-all hover:border-primary/40 hover:shadow-card-glow"
                  >
                    {m.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.iconUrl} alt="" className="h-10 w-10 rounded-lg object-contain" />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-muted" />
                    )}
                    <div className="w-full truncate text-[10px] font-medium leading-tight">{m.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {compactNumber(m.wearCount)} wearing
                    </div>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Quick tips */}
      <div className="rounded-xl border border-dashed border-border/60 bg-card/40 p-4 text-center">
        <p className="text-xs text-muted-foreground">
          Press{" "}
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd>
          {" "}to open the command palette — jump to any page instantly.
          Add games to{" "}
          <Link href="/watchlist" className="text-primary hover:underline">Watchlist</Link>
          {" "}to get alerted on threshold crosses.
        </p>
      </div>
    </div>
  );
}