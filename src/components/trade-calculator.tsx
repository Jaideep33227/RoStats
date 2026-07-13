"use client";
import * as React from "react";
import { Plus, X, ArrowLeftRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { robux } from "@/lib/utils";

type Limited = { assetId: number; name: string; iconUrl: string | null; rap: number; value: string | null };

function Side({
  title,
  items,
  pool,
  onAdd,
  onRemove,
}: {
  title: string;
  items: Limited[];
  pool: Limited[];
  onAdd: (l: Limited) => void;
  onRemove: (id: number) => void;
}) {
  const [q, setQ] = React.useState("");
  const matches = q.trim().length >= 2
    ? pool.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
    : [];
  const total = items.reduce((s, i) => s + (i.rap || 0), 0);

  return (
    <Card className="flex-1">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{title}</span>
          <span className="tnum text-sm text-primary">{robux(total)}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a limited…" />
          {matches.length > 0 && (
            <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-xl">
              {matches.map((m) => (
                <button
                  key={m.assetId}
                  onClick={() => { onAdd(m); setQ(""); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-accent"
                >
                  {m.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.iconUrl} alt="" className="h-7 w-7 rounded bg-muted object-contain" />
                  )}
                  <span className="flex-1 truncate text-sm">{m.name}</span>
                  <span className="tnum text-xs text-muted-foreground">{robux(m.rap)}</span>
                  <Plus className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-2">
          {items.map((i) => (
            <div key={i.assetId} className="flex items-center gap-2 rounded-md border border-border p-2">
              {i.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.iconUrl} alt="" className="h-8 w-8 rounded bg-muted object-contain" />
              )}
              <span className="flex-1 truncate text-sm">{i.name}</span>
              <span className="tnum text-xs text-muted-foreground">{robux(i.rap)}</span>
              <button onClick={() => onRemove(i.assetId)}><X className="h-4 w-4 text-muted-foreground hover:text-foreground" /></button>
            </div>
          ))}
          {!items.length && <p className="text-sm text-muted-foreground">No items yet.</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function TradeCalculator() {
  const [pool, setPool] = React.useState<Limited[]>([]);
  const [left, setLeft] = React.useState<Limited[]>([]);
  const [right, setRight] = React.useState<Limited[]>([]);

  React.useEffect(() => {
    fetch("/api/limiteds").then((r) => r.json()).then((d) => setPool(d.items ?? []));
  }, []);

  const lt = left.reduce((s, i) => s + (i.rap || 0), 0);
  const rt = right.reduce((s, i) => s + (i.rap || 0), 0);
  const diff = rt - lt;
  const verdict = Math.abs(diff) < Math.max(1, lt * 0.02)
    ? { label: "Fair trade", variant: "muted" as const }
    : diff > 0
      ? { label: `You gain ${robux(diff)}`, variant: "success" as const }
      : { label: `You lose ${robux(-diff)}`, variant: "danger" as const };

  if (!pool.length) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        No limiteds tracked yet — the trade calculator needs limited RAP data. Let the collector run.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-stretch gap-3 md:flex-row">
        <Side title="You give" items={left} pool={pool} onAdd={(l) => setLeft([...left, l])} onRemove={(id) => setLeft(left.filter((x) => x.assetId !== id))} />
        <div className="flex items-center justify-center">
          <ArrowLeftRight className="h-6 w-6 text-muted-foreground" />
        </div>
        <Side title="You receive" items={right} pool={pool} onAdd={(l) => setRight([...right, l])} onRemove={(id) => setRight(right.filter((x) => x.assetId !== id))} />
      </div>
      <div className="flex items-center justify-center gap-3">
        <span className="text-sm text-muted-foreground">Verdict (by RAP):</span>
        <Badge variant={verdict.variant} className="text-sm">{verdict.label}</Badge>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Compares total RAP of each side. Value is an estimate — use judgment on demand & rarity.
      </p>
    </div>
  );
}
