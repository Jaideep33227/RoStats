"use client";
import * as React from "react";
import { TrendingUp, TrendingDown, Check, X, Trophy, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { compactNumber } from "@/lib/utils";

type Prediction = {
  id: number;
  gameId: number;
  direction: string;
  ccuAtGuess: number;
  ccuAtResolve: number | null;
  correct: boolean | null;
  guessedAt: string;
  resolvedAt: string | null;
};

type Stats = { total: number; correct: number; rate: number };
type SearchResult = { kind: string; id: number; title: string; iconUrl?: string | null };

export default function PredictPage() {
  const [active, setActive] = React.useState<Prediction[]>([]);
  const [resolved, setResolved] = React.useState<Prediction[]>([]);
  const [stats, setStats] = React.useState<Stats>({ total: 0, correct: 0, rate: 0 });
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);

  const load = async () => {
    const d = await fetch("/api/predictions").then((r) => r.json());
    setActive(d.active ?? []);
    setResolved(d.resolved ?? []);
    setStats(d.stats ?? { total: 0, correct: 0, rate: 0 });
  };

  React.useEffect(() => { load(); }, []);

  React.useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const d = await r.json();
      setResults((d.results ?? []).filter((x: SearchResult) => x.kind === "game"));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const predict = async (gameId: number, direction: "up" | "down") => {
    await fetch("/api/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId, direction }),
    });
    setQ("");
    setResults([]);
    load();
  };

  const resolve = async (id: number) => {
    await fetch("/api/predictions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Trophy className="h-6 w-6 text-amber-400" /> Predict the Trend
        </h1>
        <p className="text-sm text-muted-foreground">
          Pick a game and guess if its CCU will go up or down. Resolve later to check.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4 text-center">
          <div className="text-3xl font-bold tnum">{stats.total}</div>
          <div className="text-xs text-muted-foreground">Total predictions</div>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-3xl font-bold tnum text-emerald-400">{stats.correct}</div>
          <div className="text-xs text-muted-foreground">Correct</div>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-3xl font-bold tnum">{stats.rate.toFixed(0)}%</div>
          <div className="text-xs text-muted-foreground">Accuracy</div>
        </Card>
      </div>

      {/* Make a prediction */}
      <Card>
        <CardHeader>
          <CardTitle>New Prediction</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a game…" className="pl-9" />
            {results.length > 0 && (
              <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-lg border border-border bg-card shadow-xl">
                {results.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 px-3 py-2">
                    {r.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-7 w-7 rounded" />
                    )}
                    <span className="flex-1 truncate text-sm">{r.title}</span>
                    <Button size="sm" variant="outline" onClick={() => predict(r.id, "up")}>
                      <TrendingUp className="text-emerald-400" /> Up
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => predict(r.id, "down")}>
                      <TrendingDown className="text-red-400" /> Down
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Active */}
      {active.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Active Predictions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {active.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <div className="text-sm">
                  Game {p.gameId} — guessed{" "}
                  <Badge variant={p.direction === "up" ? "success" : "danger"}>
                    {p.direction === "up" ? "↑ Up" : "↓ Down"}
                  </Badge>
                  {" "}at {compactNumber(p.ccuAtGuess)} CCU
                </div>
                <Button size="sm" onClick={() => resolve(p.id)}>Resolve now</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recent Results</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {resolved.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
                {p.correct ? <Check className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-red-400" />}
                Game {p.gameId}: guessed {p.direction}, was {compactNumber(p.ccuAtGuess)} → {compactNumber(p.ccuAtResolve ?? 0)}
                <Badge variant={p.correct ? "success" : "danger"}>{p.correct ? "Correct" : "Wrong"}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
