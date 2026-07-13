import Link from "next/link";
import { getLatestGlobal, getGameRows, getLastPassTimes } from "@/lib/queries";
import { getConnectedUser, getUserGoals } from "@/lib/queries-user";
import { Sparkline } from "@/components/charts/sparkline";
import { LiveCounter } from "@/components/live-counter";
import { ChangeBadge } from "@/components/common";
import { GameCardHover } from "@/components/game-card-hover";
import { ConnectedAccountWidget } from "@/components/connected-account-widget";
import { compactNumber, fullNumber, timeAgo } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Trophy,
  Flame,
  Sparkles,
  ArrowRight,
  Gauge,
  Layers,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [global, passes, rows, connectedUser, userGoals] = await Promise.all([
    getLatestGlobal(),
    getLastPassTimes(),
    getGameRows(),
    getConnectedUser(),
    getUserGoals(),
  ]);

  const byCcu = [...rows].sort((a, b) => b.playing - a.playing);
  const movers = [...rows]
    .filter((r) => r.rankChange24h != null && r.rankChange24h !== 0)
    .sort((a, b) => Math.abs(b.rankChange24h ?? 0) - Math.abs(a.rankChange24h ?? 0))
    .slice(0, 6);
  const trending = [...rows]
    .filter((r) => r.change24hPct != null)
    .sort((a, b) => (b.change24hPct ?? 0) - (a.change24hPct ?? 0))
    .slice(0, 10);

  const spark5m = global.spark.length > 5 ? global.spark[global.spark.length - 6]?.v : null;
  const ccuDelta = spark5m != null && spark5m > 0 ? ((global.totalCCU - spark5m) / spark5m) * 100 : null;

  return (
    <div className="space-y-6 page-enter">
      {/* ── Hero: live platform pulse ─────────────────────────── */}
      <section className="panel">
        <div className="flex flex-col gap-6 p-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="live-dot" />
              <span className="stat-label">Live platform CCU</span>
              <span className="chip">updated {global.takenAt ? timeAgo(global.takenAt) : "—"}</span>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <span className="font-mono text-5xl font-extrabold tracking-tight md:text-6xl">
                <LiveCounter value={global.totalCCU} />
              </span>
              {ccuDelta != null && (
                <span className={ccuDelta >= 0 ? "chip chip-up mb-2" : "chip chip-down mb-2"}>
                  {ccuDelta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {Math.abs(ccuDelta).toFixed(1)}% / 5m
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              players in tracked experiences right now
            </p>
          </div>
          <div className="h-20 w-full shrink-0 md:w-96">
            <Sparkline data={global.spark} height={80} color="#8b5cf6" />
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-px border-t border-border bg-border md:grid-cols-4">
          {[
            { icon: Gauge, label: "Peak CCU", value: fullNumber(global.peakCCU) },
            { icon: Layers, label: "Experiences tracked", value: fullNumber(global.trackedGames) },
            {
              icon: Flame,
              label: "Trending now",
              value: String(trending.filter((r) => (r.change24hPct ?? 0) > 0).length),
            },
            {
              icon: Sparkles,
              label: "New (24h)",
              value: String(rows.filter((r) => r.isNew).length),
            },
          ].map((kpi) => (
            <div key={kpi.label} className="flex items-center gap-3 bg-card px-5 py-4">
              <kpi.icon className="h-4 w-4 text-primary" />
              <div>
                <div className="stat-label">{kpi.label}</div>
                <div className="font-mono text-lg font-bold">{kpi.value}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Trending rail ─────────────────────────────────────── */}
      {trending.length > 0 && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Flame className="h-4 w-4 text-primary" /> Trending right now
            </h2>
            <Link href="/trending" className="chip hover:border-primary/40">
              view all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-5">
            <div className="flex gap-4 overflow-x-auto pb-1">
              {trending.map((r) => (
                <div key={r.universeId} className="w-40 shrink-0">
                  <GameCardHover r={r} metric="change" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Leaderboards + profile ────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top by CCU */}
            <section className="panel panel-hover">
              <div className="panel-header">
                <h2 className="panel-title">
                  <Trophy className="h-4 w-4" style={{ color: "hsl(38 95% 60%)" }} />
                  Top experiences
                </h2>
                <Link href="/top" className="chip hover:border-primary/40">
                  all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="p-3">
                {byCcu.slice(0, 6).map((r, i) => (
                  <Link
                    key={r.universeId}
                    href={`/games/${r.universeId}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-primary/5"
                  >
                    <span className={i < 3 ? "rank-pill rank-pill-top" : "rank-pill"}>{i + 1}</span>
                    {r.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover" />
                    ) : (
                      <div className="h-9 w-9 shrink-0 rounded-lg border border-border bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{r.name}</div>
                      <div className="truncate font-mono text-[10px] text-muted-foreground">
                        @{r.creatorName ?? "unknown"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-xs font-bold text-primary">{compactNumber(r.playing)}</div>
                      <ChangeBadge value={r.change24hPct} className="justify-end text-[9px] font-bold" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Rank movers */}
            <section className="panel panel-hover">
              <div className="panel-header">
                <h2 className="panel-title">
                  <TrendingUp className="h-4 w-4" style={{ color: "hsl(190 95% 60%)" }} />
                  Rank movers (24h)
                </h2>
                <Link href="/trending" className="chip hover:border-primary/40">
                  all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="p-3">
                {movers.length === 0 && (
                  <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                    No rank movement yet — needs 24h of snapshots.
                  </p>
                )}
                {movers.map((r) => (
                  <Link
                    key={r.universeId}
                    href={`/games/${r.universeId}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-primary/5"
                  >
                    {r.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover" />
                    ) : (
                      <div className="h-9 w-9 shrink-0 rounded-lg border border-border bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{r.name}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        #{r.rank24hAgo ?? "?"} → #{r.rankOverall ?? "?"}
                      </div>
                    </div>
                    <ChangeBadge value={r.rankChange24h} suffix="" className="shrink-0 text-xs font-bold" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* Profile / goals */}
        <div className="space-y-6">
          <ConnectedAccountWidget
            initialUser={connectedUser}
            initialGoals={userGoals}
            // top games only — serializing the full catalog (10k+ rows) into a
            // client component made the home page take 30s+ to stream
            trackedGames={byCcu.slice(0, 500).map((r) => ({ universeId: r.universeId, name: r.name }))}
          />
        </div>
      </div>
    </div>
  );
}
