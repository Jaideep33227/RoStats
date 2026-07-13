"use client";
import * as React from "react";
import { ChevronDown, TrendingUp, Users } from "lucide-react";
import { LiveCounter } from "@/components/live-counter";
import { compactNumber } from "@/lib/utils";

type LiveData = {
  totalCCU: number;
  peakCCU: number;
  trackedGames: number;
  takenAt: string | null;
  topGainers: { universeId: number; name: string; iconUrl: string | null; playing: number; change24hPct: number | null; estEarnings: number | null }[];
  topRankMovers: { universeId: number; name: string; iconUrl: string | null; playing: number; rankChange24h: number | null; rankOverall: number | null }[];
};

export function LiveHero({ initial }: { initial: number }) {
  const [value, setValue] = React.useState(initial);
  const [live, setLive] = React.useState<LiveData | null>(null);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const r = await fetch("/api/live", { cache: "no-store" });
        const d: LiveData = await r.json();
        if (alive) {
          if (typeof d.totalCCU === "number" && d.totalCCU > 0) setValue(d.totalCCU);
          setLive(d);
        }
      } catch { /* keep last value */ }
    };
    poll();
    const id = setInterval(poll, 25_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <div className="relative">
      <span className="inline-flex items-baseline gap-3">
        <LiveCounter value={value} drift driftPct={0.0004} />
        <span className="relative flex h-3 w-3 self-center" title="Live — updates every minute">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-primary shadow-glow" />
        </span>
      </span>

      {live && (live.topGainers.length > 0 || live.topRankMovers.length > 0) && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="ml-3 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <Users className="h-3.5 w-3.5" />
          <span>{live.trackedGames} games</span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}

      {live && expanded && (
        <div className="absolute left-0 top-full z-20 mt-3 w-72 rounded-xl border border-border bg-card/95 backdrop-blur-xl p-3 shadow-xl page-enter">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Top Gainers</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          {live.topGainers.length === 0 ? (
            <p className="text-xs text-muted-foreground">No gainers yet.</p>
          ) : (
            <ul className="space-y-2">
              {live.topGainers.slice(0, 5).map((g) => (
                <li key={g.universeId} className="flex items-center gap-2.5">
                  {g.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.iconUrl} alt="" className="h-7 w-7 rounded-md object-cover" />
                  ) : (
                    <div className="h-7 w-7 rounded-md bg-muted shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">{g.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {compactNumber(g.playing)} CCU
                    </div>
                  </div>
                  {g.change24hPct != null && (
                    <span className={`text-xs font-semibold tnum ${g.change24hPct > 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {g.change24hPct > 0 ? "+" : ""}{g.change24hPct.toFixed(1)}%
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
