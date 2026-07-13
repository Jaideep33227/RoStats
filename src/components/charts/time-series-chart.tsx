"use client";
import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compactNumber } from "@/lib/utils";
import { LayoutGrid } from "lucide-react";

export interface SeriesPoint {
  t: number;
  [key: string]: number | null;
}

const RANGES = [
  { label: "1H", ms: 3600_000 },
  { label: "24H", ms: 24 * 3600_000 },
  { label: "7D", ms: 7 * 24 * 3600_000 },
  { label: "30D", ms: 30 * 24 * 3600_000 },
  { label: "ALL", ms: Infinity },
];

export function TimeSeriesChart({
  data,
  dataKey,
  label,
  color = "hsl(var(--primary))",
  events,
  height = 280,
  defaultRange = "24H",
  forecast = false,
}: {
  data: SeriesPoint[];
  dataKey: string;
  label: string;
  color?: string;
  events?: { t: number; note?: string | null }[];
  height?: number;
  defaultRange?: string;
  forecast?: boolean;
}) {
  const [range, setRange] = React.useState(defaultRange);
  const [showForecast, setShowForecast] = React.useState(false);
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const now = Date.now();

  const filtered = React.useMemo(() => {
    const r = RANGES.find((x) => x.label === range)!;
    const base = r.ms === Infinity ? data : data.filter((d) => d.t >= now - r.ms);
    if (!showForecast || base.length < 4) return base;

    const pts = base
      .map((d) => ({ x: d.t, y: Number(d[dataKey]) }))
      .filter((p) => isFinite(p.y));
    if (pts.length < 4) return base;
    const n = pts.length;
    const sx = pts.reduce((s, p) => s + p.x, 0);
    const sy = pts.reduce((s, p) => s + p.y, 0);
    const sxx = pts.reduce((s, p) => s + p.x * p.x, 0);
    const sxy = pts.reduce((s, p) => s + p.x * p.y, 0);
    const denom = n * sxx - sx * sx;
    if (denom === 0) return base;
    const slope = (n * sxy - sx * sy) / denom;
    const intercept = (sy - slope * sx) / n;

    const span = pts[pts.length - 1].x - pts[0].x;
    const steps = 6;
    const lastX = pts[pts.length - 1].x;
    const future: SeriesPoint[] = [];
    for (let i = 1; i <= steps; i++) {
      const x = lastX + (span * 0.25 * i) / steps;
      future.push({ t: x, _forecast: Math.max(0, slope * x + intercept) } as SeriesPoint);
    }
    const merged: SeriesPoint[] = base.map((d) => ({ ...d }));
    merged[merged.length - 1] = { ...merged[merged.length - 1], _forecast: Number(base[base.length - 1][dataKey]) };
    return [...merged, ...future];
  }, [data, range, now, showForecast, dataKey]);

  const id = React.useId().replace(/:/g, "");

  if (!data.length) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground"
        style={{ height }}
      >
        No history yet — let the collector run a few passes.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setView((v) => (v === "chart" ? "table" : "chart"))}
            className="mr-2 flex items-center gap-1.5 rounded px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Toggle chart / table view"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {view === "chart" ? "Table" : "Chart"}
          </button>
          {forecast && (
            <button
              onClick={() => setShowForecast((v) => !v)}
              className={`mr-1 rounded px-2 py-0.5 text-xs transition-colors ${
                showForecast ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent"
              }`}
              title="Toggle a simple linear growth projection"
            >
              Forecast
            </button>
          )}
          {RANGES.map((r) => (
            <button
              key={r.label}
              onClick={() => setRange(r.label)}
              className={`rounded px-2 py-0.5 text-xs transition-colors ${
                range === r.label
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {view === "chart" ? (
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={filtered} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              domain={["dataMin", "dataMax"]}
              scale="time"
              tickFormatter={(t) =>
                new Date(t).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                })
              }
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              minTickGap={40}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickFormatter={(v) => compactNumber(v)}
              width={48}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
              labelFormatter={(t) => new Date(Number(t)).toLocaleString()}
              formatter={(v: number) => [compactNumber(v), label]}
            />
            {events?.map((e, i) => (
              <ReferenceLine
                key={i}
                x={e.t}
                stroke="hsl(var(--warning))"
                strokeDasharray="4 2"
                strokeOpacity={0.7}
              />
            ))}
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              fill={`url(#grad-${id})`}
              isAnimationActive={false}
              connectNulls
            />
            {showForecast && (
              <Line
                type="monotone"
                dataKey="_forecast"
                stroke={color}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="glass-card rounded-lg overflow-auto max-h-72 scroll-fade-y">
          <table className="w-full caption-bottom text-sm">
            <thead className="border-b border-border/60">
              <tr>
                <th className="text-left text-xs font-medium text-muted-foreground py-1.5 px-2">Time</th>
                <th className="text-right text-xs font-medium text-muted-foreground py-1.5 px-2">{label}</th>
                {showForecast && <th className="text-right text-xs font-medium text-muted-foreground py-1.5 px-2">Forecast</th>}
              </tr>
            </thead>
            <tbody>
              {[...filtered].reverse().map((d, i) => (
                <tr key={i} className="border-b border-border/30">
                  <td className="text-xs font-mono text-muted-foreground py-1.5 px-2">
                    {new Date(d.t).toLocaleString()}
                  </td>
                  <td className="text-right text-xs font-semibold tnum py-1.5 px-2">
                    {d[dataKey] != null ? compactNumber(d[dataKey] as number) : "—"}
                  </td>
                  {showForecast && (
                    <td className="text-right text-xs text-muted-foreground tnum py-1.5 px-2">
                      {d._forecast != null ? compactNumber(d._forecast as number) : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {events && events.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          <span className="inline-block h-2 w-3 border-b-2 border-dashed border-amber-400 align-middle" />{" "}
          dashed lines mark detected game updates
        </p>
      )}
    </div>
  );
}