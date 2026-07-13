"use client";
import * as React from "react";
import Link from "next/link";
import { Users, Eye, ThumbsUp, DollarSign, TrendingUp, Clock } from "lucide-react";
import { ChangeBadge } from "@/components/common";
import { compactNumber, usd } from "@/lib/utils";
import type { GameRow } from "@/lib/queries";

type SortKey = "playing" | "change24hPct" | "estEarnings" | "visits" | "likeRatio" | "sessionMinutes";

const TABS: { key: SortKey; label: string; icon: React.ElementType }[] = [
  { key: "playing", label: "Popular", icon: Users },
  { key: "change24hPct", label: "Trending", icon: TrendingUp },
  { key: "estEarnings", label: "Top Earning", icon: DollarSign },
  { key: "sessionMinutes", label: "Session Time", icon: Clock },
  { key: "visits", label: "Most Visited", icon: Eye },
  { key: "likeRatio", label: "Best Rated", icon: ThumbsUp },
];

function rankBadge(rank: number) {
  if (rank === 1) return "bg-amber-400/25 text-amber-200 ring-1 ring-amber-400/60 shadow-glow-gold";
  if (rank === 2) return "bg-slate-300/20 text-slate-200 ring-1 ring-slate-300/50";
  if (rank === 3) return "bg-orange-500/25 text-orange-200 ring-1 ring-orange-500/60 shadow-glow";
  return "text-muted-foreground";
}

export function Leaderboard({ rows, limit = 25 }: { rows: GameRow[]; limit?: number }) {
  const [tab, setTab] = React.useState<SortKey>("playing");

  const sorted = React.useMemo(() => {
    const r = [...rows];
    if (tab === "likeRatio")
      return r
        .filter((x) => x.likeRatio != null && x.upVotes + x.downVotes > 100)
        .sort((a, b) => (b.likeRatio ?? 0) - (a.likeRatio ?? 0))
        .slice(0, limit);
    return r
      .sort((a, b) => ((b[tab] as number) ?? -Infinity) - ((a[tab] as number) ?? -Infinity))
      .slice(0, limit);
  }, [rows, tab, limit]);

  return (
    <div className="glass overflow-hidden rounded-2xl">
      {/* tab bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-border p-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
        <Link href="/games" className="ml-auto shrink-0 px-3 text-sm text-primary hover:underline">
          View all →
        </Link>
      </div>

      {/* rows */}
      <div className="divide-y divide-border/60">
        {sorted.map((r, i) => (
          <Link
            key={r.universeId}
            href={`/games/${r.universeId}`}
            className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/40"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tnum ${rankBadge(i + 1)}`}
            >
              {i + 1}
            </span>
            {r.iconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.iconUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="h-10 w-10 shrink-0 rounded-lg bg-muted" />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{r.name}</div>
              <div className="truncate text-xs text-muted-foreground">{r.creatorName}</div>
            </div>
            {/* primary metric for the active tab */}
            <div className="hidden w-24 text-right sm:block">
              {tab === "playing" && (
                <span className="flex items-center justify-end gap-1 text-sm font-semibold text-primary tnum">
                  <Users className="h-3.5 w-3.5" /> {compactNumber(r.playing)}
                </span>
              )}
              {tab === "change24hPct" && <ChangeBadge value={r.change24hPct} className="justify-end" />}
              {tab === "estEarnings" && (
                <span className="text-sm font-semibold tnum">
                  {r.estEarnings > 0 ? usd(r.estEarnings) : "—"}
                </span>
              )}
              {tab === "visits" && (
                <span className="text-sm font-semibold tnum">{compactNumber(r.visits)}</span>
              )}
              {tab === "likeRatio" && (
                <span className="text-sm font-semibold tnum text-emerald-400">
                  {r.likeRatio != null ? `${r.likeRatio.toFixed(1)}%` : "—"}
                </span>
              )}
              {tab === "sessionMinutes" && (
                <span className="text-sm font-semibold tnum">
                  {r.sessionMinutes != null ? `${r.sessionMinutes.toFixed(0)}m` : "—"}
                </span>
              )}
            </div>
            {/* secondary stats */}
            <div className="hidden w-20 text-right text-xs text-muted-foreground tnum md:block">
              {compactNumber(r.playing)} <span className="opacity-60">ccu</span>
            </div>
            <div className="hidden w-24 text-right text-xs text-muted-foreground tnum lg:block">
              {compactNumber(r.visits)} <span className="opacity-60">visits</span>
            </div>
            <div className="hidden w-16 text-right md:block">
              <ChangeBadge value={r.change24hPct} className="justify-end text-xs" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
