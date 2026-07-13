"use client";
import * as React from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compactNumber, robux, toCsv } from "@/lib/utils";
import type { UgcRow } from "@/lib/queries-ugc";

const SORTS = [
  { key: "favorites", label: "Most Favorited" },
  { key: "favChange24h", label: "Trending (favs gained)" },
  { key: "salesEstimate", label: "Sales (est.)" },
  { key: "priceChange24h", label: "Price movers" },
  { key: "price", label: "Price" },
  { key: "newest", label: "Newest" },
] as const;

export function UgcBrowser({ rows }: { rows: UgcRow[] }) {
  const [sort, setSort] = React.useState<string>("favorites");
  const [q, setQ] = React.useState("");
  const [type, setType] = React.useState("all");
  const [limitedOnly, setLimitedOnly] = React.useState(false);

  const types = React.useMemo(
    () => [...new Set(rows.map((r) => r.assetType).filter(Boolean))].sort() as string[],
    [rows],
  );

  const filtered = React.useMemo(() => {
    let r = rows;
    if (q) r = r.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()) || x.creatorName?.toLowerCase().includes(q.toLowerCase()));
    if (type !== "all") r = r.filter((x) => x.assetType === type);
    if (limitedOnly) r = r.filter((x) => x.isLimited);
    const val = (x: UgcRow) => {
      switch (sort) {
        case "favChange24h":
          return x.favChange24h ?? -Infinity;
        case "salesEstimate":
          return x.salesEstimate ?? -Infinity;
        case "priceChange24h":
          return x.priceChange24h ?? -Infinity;
        case "price":
          return x.price ?? -Infinity;
        case "newest":
          return x.takenAt.valueOf?.() ?? 0;
        default:
          return x.favorites ?? -Infinity;
      }
    };
    return [...r].sort((a, b) => (val(b) as number) - (val(a) as number));
  }, [rows, q, type, limitedOnly, sort]);

  const exportCsv = () => {
    const csv = toCsv(
      filtered.map((r) => ({
        assetId: r.assetId,
        name: r.name,
        type: r.assetType ?? "",
        creator: r.creatorName ?? "",
        price: r.price ?? "",
        favorites: r.favorites ?? "",
        rap: r.rap ?? "",
        limited: r.isLimited,
      })),
    );
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rostats-ugc.csv";
    a.click();
  };

  return (
    <div className="space-y-4">
      <Tabs value={sort} onValueChange={setSort}>
        <TabsList className="flex-wrap">
          {SORTS.map((s) => (
            <TabsTrigger key={s.key} value={s.key}>
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Filter by name or creator…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {types.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={limitedOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setLimitedOnly((v) => !v)}
        >
          Limited only
        </Button>
        <span className="text-sm text-muted-foreground">{filtered.length} items</span>
        <Button variant="outline" size="sm" className="ml-auto" onClick={exportCsv}>
          <Download /> CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {filtered.slice(0, 120).map((it) => (
          <Link key={it.assetId} href={`/ugc/${it.assetId}`}>
            <Card className="overflow-hidden transition-colors hover:border-primary/50">
              <div className="relative aspect-square w-full bg-muted">
                {it.iconUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.iconUrl} alt={it.name} className="h-full w-full object-contain" />
                )}
                {it.isLimited && (
                  <Badge variant="warning" className="absolute left-1.5 top-1.5">
                    Limited
                  </Badge>
                )}
              </div>
              <div className="p-2.5">
                <div className="truncate text-sm font-medium">{it.name}</div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="truncate">{it.assetType ?? ""}</span>
                  <span className="tnum">
                    {sort === "favorites" || sort === "favChange24h"
                      ? `${compactNumber(it.favorites ?? 0)} ♥`
                      : it.price != null
                        ? robux(it.price)
                        : ""}
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
      {filtered.length > 120 && (
        <p className="text-center text-sm text-muted-foreground">
          Showing first 120 of {filtered.length}. Use filters to narrow down.
        </p>
      )}
    </div>
  );
}
