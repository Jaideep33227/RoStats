"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThresholdEditor } from "@/components/threshold-editor";
import { compactNumber, robux } from "@/lib/utils";
import { Trash2 } from "lucide-react";

type WatchRow = {
  id: number;
  kind: string;
  refId: string;
  label: string | null;
  threshold: number | null;
  metric: string | null;
  title: string;
  iconUrl: string | null;
  href: string;
  current: number;
  display: string;
  crossed: boolean;
};

export function WatchlistGrid({ rows }: { rows: WatchRow[] }) {
  const [items, setItems] = React.useState(rows);

  async function removeItem(id: number) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const res = await fetch(`/api/watchlist?kind=${item.kind}&refId=${item.refId}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
    }
  }

  if (!items.length) {
    return (
      <div className="glass-card rounded-xl p-8 text-center">
        <p className="text-muted-foreground">Nothing watched yet.</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Star a game or UGC item on its detail page to track it here.
        </p>
        <Link href="/games" className="mt-3 inline-block text-sm text-primary hover:underline">
          Browse games →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((r) => (
        <Card key={r.id} className="glass-card p-3 transition-all hover:border-primary/30">
          <div className="flex items-start gap-3">
            <Link href={r.href} className="shrink-0">
              {r.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.iconUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                  <span className="text-lg">{r.kind === "game" ? "🎮" : "👕"}</span>
                </div>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <Link href={r.href} className="truncate text-sm font-medium hover:underline">
                  {r.title}
                </Link>
                <Badge variant="muted" className="shrink-0">{r.kind}</Badge>
              </div>
              <div className="mt-0.5 text-sm font-semibold tnum text-primary">{r.display}</div>
              <div className="mt-1 flex items-center justify-between">
                <ThresholdEditor
                  id={r.id}
                  kind={r.kind}
                  refId={BigInt(r.refId)}
                  current={r.threshold}
                  metric={r.metric}
                />
                <button
                  onClick={() => removeItem(r.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-2"
                  title="Remove from watchlist"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {r.threshold != null && (
                <div className="mt-0.5">
                  {r.crossed ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 live-pulse inline-block" />
                      crossed {r.kind === "game" ? compactNumber(r.threshold) + " CCU" : robux(r.threshold)}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {r.kind === "game" ? compactNumber(r.threshold) + " CCU target" : robux(r.threshold) + " target"}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}