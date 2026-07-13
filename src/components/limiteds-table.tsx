"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, Download } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compactNumber, robux, toCsv } from "@/lib/utils";
import type { LimitedRow } from "@/lib/queries-ugc";

const demandColor: Record<string, "danger" | "muted" | "default" | "success" | "warning"> = {
  Terrible: "danger",
  Low: "muted",
  Normal: "default",
  High: "success",
  Amazing: "warning",
};

export function LimitedsTable({ rows }: { rows: LimitedRow[] }) {
  const [view, setView] = React.useState<"all" | "deals" | "projected" | "rare">("all");
  const [sort, setSort] = React.useState<"valueNum" | "rap" | "dealPct" | "numSellers">("valueNum");
  const [q, setQ] = React.useState("");

  const filtered = React.useMemo(() => {
    let r = rows;
    if (q) r = r.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()));
    if (view === "deals") r = r.filter((x) => (x.dealPct ?? 0) > 5);
    if (view === "projected") r = r.filter((x) => x.projected);
    if (view === "rare") r = r.filter((x) => x.rare);
    return [...r].sort((a, b) => ((b[sort] as number) ?? -Infinity) - ((a[sort] as number) ?? -Infinity));
  }, [rows, q, view, sort]);

  const exportCsv = () => {
    const csv = toCsv(filtered.map((r) => ({
      assetId: r.assetId, name: r.name, value: r.value ?? "", rap: r.rap ?? "",
      demand: r.demand ?? "", trend: r.trend ?? "", projected: r.projected, rare: r.rare,
      lowest: r.lowestResalePrice ?? "", sellers: r.numSellers ?? "",
    })));
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rostats-limiteds.csv";
    a.click();
  };

  const SortHead = ({ k, label }: { k: typeof sort; label: string }) => (
    <TableHead className="text-right">
      <button onClick={() => setSort(k)} className="ml-auto inline-flex items-center gap-1 hover:text-foreground">
        {label} <ArrowUpDown className="h-3 w-3 opacity-50" />
      </button>
    </TableHead>
  );

  return (
    <div className="space-y-3">
      <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
        <TabsList>
          <TabsTrigger value="all">All Limiteds</TabsTrigger>
          <TabsTrigger value="deals">Best Deals</TabsTrigger>
          <TabsTrigger value="projected">Projected</TabsTrigger>
          <TabsTrigger value="rare">Rare</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex items-center gap-2">
        <Input placeholder="Filter by name…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <span className="text-sm text-muted-foreground">{filtered.length} items</span>
        <Button variant="outline" size="sm" className="ml-auto" onClick={exportCsv}><Download /> CSV</Button>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <SortHead k="valueNum" label="Value (est.)" />
              <SortHead k="rap" label="RAP" />
              <TableHead className="text-right">Demand</TableHead>
              <TableHead className="text-right">Trend</TableHead>
              <SortHead k="dealPct" label="Deal" />
              <SortHead k="numSellers" label="Sellers" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.slice(0, 200).map((r) => (
              <TableRow key={r.assetId}>
                <TableCell>
                  <Link href={`/ugc/${r.assetId}`} className="flex items-center gap-3">
                    {r.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-9 w-9 rounded-md object-contain bg-muted" />
                    ) : <div className="h-9 w-9 rounded-md bg-muted" />}
                    <span className="min-w-0">
                      <span className="block max-w-[220px] truncate font-medium hover:text-primary">{r.name}</span>
                      <span className="flex gap-1">
                        {r.projected && <Badge variant="success" className="px-1.5 py-0 text-[10px]">Projected</Badge>}
                        {r.rare && <Badge variant="danger" className="px-1.5 py-0 text-[10px]">Rare</Badge>}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="text-right tnum font-medium">{r.value ?? robux(r.valueNum)}</TableCell>
                <TableCell className="text-right tnum text-muted-foreground">{r.rap != null ? robux(r.rap) : "—"}</TableCell>
                <TableCell className="text-right">
                  {r.demand ? <Badge variant={demandColor[r.demand] ?? "muted"}>{r.demand}</Badge> : "—"}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {r.trend === "Raising" ? <span className="text-emerald-400">↑ Raising</span>
                    : r.trend === "Lowering" ? <span className="text-red-400">↓ Lowering</span>
                    : <span className="text-muted-foreground">Stable</span>}
                </TableCell>
                <TableCell className="text-right tnum">
                  {r.dealPct != null && r.dealPct > 0 ? <span className="text-emerald-400">-{r.dealPct.toFixed(0)}%</span> : "—"}
                </TableCell>
                <TableCell className="text-right tnum text-muted-foreground">{r.numSellers != null ? compactNumber(r.numSellers) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Value, demand, trend, projected and rare flags are <strong>estimates</strong> computed from
        resale price history and volume (Rolimons-style). RAP and sellers are real.
      </p>
    </div>
  );
}
