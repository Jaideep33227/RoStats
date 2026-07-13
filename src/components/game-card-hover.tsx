"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ChangeBadge } from "@/components/common";
import { compactNumber, usd } from "@/lib/utils";
import type { GameRow } from "@/lib/queries";

type Metric = "ccu" | "change" | "rank" | "earnings" | "likes" | "visits" | "session";

function metricNode(r: GameRow, metric: Metric) {
  switch (metric) {
    case "change":
      return <ChangeBadge value={r.change24hPct} />;
    case "rank":
      return <ChangeBadge value={r.rankChange24h} suffix="" />;
    case "session":
      return (
        <span className="tnum text-sm">
          {r.sessionMinutes != null ? `${r.sessionMinutes.toFixed(0)}m session` : "—"}
        </span>
      );
    case "earnings":
      return <span className="tnum text-sm">{r.estEarnings > 0 ? usd(r.estEarnings) : "—"}</span>;
    case "likes":
      return (
        <span className="tnum text-sm">
          {r.likeRatio != null ? `${r.likeRatio.toFixed(0)}% likes` : "—"}
        </span>
      );
    case "visits":
      return <span className="tnum text-sm text-muted-foreground">{compactNumber(r.visits)} visits</span>;
    default:
      return (
        <span className="tnum text-sm font-medium text-[hsl(var(--color-up))]">
          {compactNumber(r.playing)} playing
        </span>
      );
  }
}

export function GameCardHover({
  r,
  metric = "ccu",
}: {
  r: GameRow;
  metric?: Metric;
}) {
  const [hovering, setHovering] = React.useState(false);

  return (
    <div className="relative shrink-0">
      <Link
        href={`/games/${r.universeId}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        className="block"
      >
        <Card className="w-[120px] overflow-hidden transition-all duration-200 hover:border-primary/40 cursor-pointer group">
          <div className="relative aspect-square w-full bg-muted">
            {(r.thumbnailUrl || r.iconUrl) && (
              <img
                src={r.thumbnailUrl ?? r.iconUrl ?? ""}
                alt={r.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            )}
          </div>
          <div className="p-2">
            <div className="truncate text-xs font-medium leading-tight">{r.name}</div>
            <div className="truncate text-[10px] text-muted-foreground">{r.creatorName}</div>
            <div className="mt-1">{metricNode(r, metric)}</div>
          </div>
        </Card>
      </Link>

      {hovering && (
        <div
          className="absolute left-0 top-full z-50 mt-2 w-[280px] rounded-xl border border-border bg-card shadow-lg page-enter"
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
        >
          <div className="p-4 space-y-4">
            <div className="flex items-start gap-3">
              {r.iconUrl && (
                <img src={r.iconUrl} alt="" className="h-12 w-12 rounded-lg object-cover shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{r.name}</div>
                <div className="truncate text-xs text-muted-foreground">{r.creatorName}</div>
                {r.genre && (
                  <span className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {r.genre}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <div className="font-mono text-sm font-bold text-[hsl(var(--color-up))]">
                  {compactNumber(r.playing)}
                </div>
                <div className="text-[10px] text-muted-foreground">CCU</div>
              </div>
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <div className="font-mono text-sm font-bold">
                  {r.rankOverall != null ? `#${r.rankOverall}` : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground">Rank</div>
              </div>
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <ChangeBadge value={r.change24hPct} className="justify-center" />
                <div className="text-[10px] text-muted-foreground">24h</div>
              </div>
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <div className="font-mono text-sm font-bold text-[hsl(var(--color-earnings))]">
                  {r.estEarnings > 0 ? usd(r.estEarnings) : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground">$/day</div>
              </div>
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <div className="font-mono text-sm font-bold text-muted-foreground">
                  {r.likeRatio != null ? `${r.likeRatio.toFixed(0)}%` : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground">likes</div>
              </div>
              <div className="rounded-md bg-muted/50 p-2 text-center">
                <ChangeBadge value={r.rankChange24h} suffix=" rank" className="justify-center" />
                <div className="text-[10px] text-muted-foreground">move</div>
              </div>
            </div>

            {r.sessionMinutes != null && (
              <div className="text-xs text-muted-foreground text-center">
                ~{r.sessionMinutes.toFixed(0)} min avg session
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}