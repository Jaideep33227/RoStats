"use client";
import * as React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, X, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compactNumber, usd } from "@/lib/utils";

const COLORS = ["#34d399", "#60a5fa", "#f472b6", "#fbbf24", "#a78bfa"];

type CompareGame = {
  universeId: number;
  name: string;
  iconUrl: string | null;
  creatorName: string | null;
  points: { t: number; playing: number; visits: number; favorites: number; estEarnings: number }[];
  latest: { playing: number; visits: number; estEarnings: number } | null;
};

type SearchResult = { kind: string; id: number; title: string; subtitle?: string; iconUrl?: string | null };

const METRICS = [
  { key: "playing", label: "CCU" },
  { key: "visits", label: "Visits" },
  { key: "favorites", label: "Favorites" },
  { key: "estEarnings", label: "Est. $/day" },
] as const;

export default function ComparePage() {
  const [ids, setIds] = React.useState<number[]>([]);
  const [games, setGames] = React.useState<CompareGame[]>([]);
  const [metric, setMetric] = React.useState<(typeof METRICS)[number]["key"]>("playing");
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);

  React.useEffect(() => {
    if (!ids.length) {
      setGames([]);
      return;
    }
    fetch(`/api/compare?ids=${ids.join(",")}`)
      .then((r) => r.json())
      .then((d) => setGames(d.games ?? []));
  }, [ids]);

  React.useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const d = await r.json();
      setResults((d.results ?? []).filter((x: SearchResult) => x.kind === "game"));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const add = (id: number) => {
    if (ids.length >= 5 || ids.includes(id)) return;
    setIds([...ids, id]);
    setQ("");
    setResults([]);
  };
  const remove = (id: number) => setIds(ids.filter((x) => x !== id));

  // merge points into a single time-indexed dataset keyed by universeId
  const merged = React.useMemo(() => {
    const byT = new Map<number, Record<string, number>>();
    for (const g of games) {
      for (const p of g.points) {
        const row = byT.get(p.t) ?? { t: p.t };
        row[`g${g.universeId}`] = p[metric];
        byT.set(p.t, row);
      }
    }
    return [...byT.values()].sort((a, b) => a.t - b.t);
  }, [games, metric]);

  const fmt = (v: number) => (metric === "estEarnings" ? usd(v) : compactNumber(v));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Compare</h1>
        <p className="text-sm text-muted-foreground">
          Pick 2–5 games and chart them side by side. Add via search below.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a game to add…"
              className="pl-9"
              disabled={ids.length >= 5}
            />
            {results.length > 0 && (
              <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-lg border border-border bg-card shadow-xl">
                {results.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => add(r.id)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-accent"
                  >
                    {r.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-7 w-7 rounded" />
                    )}
                    <span className="truncate text-sm">{r.title}</span>
                    <Plus className="ml-auto h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {games.map((g, i) => (
              <span
                key={g.universeId}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 py-1 pl-1 pr-2 text-sm"
              >
                <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i] }} />
                {g.iconUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.iconUrl} alt="" className="h-5 w-5 rounded" />
                )}
                {g.name}
                <button onClick={() => remove(g.universeId)}>
                  <X className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                </button>
              </span>
            ))}
            {!ids.length && (
              <span className="text-sm text-muted-foreground">No games selected yet.</span>
            )}
          </div>
        </CardContent>
      </Card>

      {games.length > 0 && (
        <>
          <Tabs value={metric} onValueChange={(v) => setMetric(v as typeof metric)}>
            <TabsList>
              {METRICS.map((m) => (
                <TabsTrigger key={m.key} value={m.key}>
                  {m.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Card>
            <CardHeader>
              <CardTitle>{METRICS.find((m) => m.key === metric)?.label} over time</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={360}>
                <LineChart data={merged} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={["dataMin", "dataMax"]}
                    scale="time"
                    tickFormatter={(t) =>
                      new Date(t).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit" })
                    }
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    minTickGap={50}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={fmt}
                    width={56}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    labelFormatter={(t) => new Date(Number(t)).toLocaleString()}
                    formatter={(v: number, key) => [
                      fmt(v),
                      games.find((g) => `g${g.universeId}` === key)?.name ?? key,
                    ]}
                  />
                  <Legend
                    formatter={(key) => games.find((g) => `g${g.universeId}` === key)?.name ?? key}
                  />
                  {games.map((g, i) => (
                    <Line
                      key={g.universeId}
                      type="monotone"
                      dataKey={`g${g.universeId}`}
                      stroke={COLORS[i]}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g, i) => (
              <Card key={g.universeId} className="p-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i] }} />
                  <span className="truncate font-medium">{g.name}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">CCU</div>
                    <div className="tnum font-semibold">{compactNumber(g.latest?.playing ?? 0)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Visits</div>
                    <div className="tnum font-semibold">{compactNumber(g.latest?.visits ?? 0)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Est. $/day</div>
                    <div className="tnum font-semibold">
                      {g.latest && g.latest.estEarnings > 0 ? usd(g.latest.estEarnings) : "—"}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
