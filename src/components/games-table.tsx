"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, Download, Star } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChangeBadge } from "@/components/common";
import { ExportButton } from "@/components/export-button";
import { FilterPresets } from "@/components/filter-presets";
import { compactNumber, usd } from "@/lib/utils";
import type { GameRow } from "@/lib/queries";

type SortKey =
  | "rankOverall"
  | "playing"
  | "change24hPct"
  | "visits"
  | "likeRatio"
  | "estEarnings"
  | "sessionMinutes"
  | "rankChange24h";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "playing", label: "CCU", align: "right" },
  { key: "change24hPct", label: "24h", align: "right" },
  { key: "rankChange24h", label: "Rank Δ", align: "right" },
  { key: "visits", label: "Visits", align: "right" },
  { key: "likeRatio", label: "Likes", align: "right" },
  { key: "sessionMinutes", label: "Session", align: "right" },
  { key: "estEarnings", label: "Est. $/day", align: "right" },
];

export function GamesTable({
  rows,
  pageSize = 50,
  showFilters = true,
}: {
  rows: GameRow[];
  pageSize?: number;
  showFilters?: boolean;
}) {
  const [sort, setSort] = React.useState<SortKey>("playing");
  const [dir, setDir] = React.useState<"asc" | "desc">("desc");
  const [q, setQ] = React.useState("");
  const [genre, setGenre] = React.useState<string>("all");
  const [minCcu, setMinCcu] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [watch, setWatch] = React.useState<Set<number>>(new Set());

  React.useEffect(() => {
    fetch("/api/watchlist")
      .then((r) => r.json())
      .then((d) => {
        const s = new Set<number>();
        for (const it of d.items ?? []) if (it.kind === "game") s.add(Number(it.refId));
        setWatch(s);
      })
      .catch(() => {});
  }, []);

  const genres = React.useMemo(
    () => [...new Set(rows.map((r) => r.genre).filter(Boolean))].sort() as string[],
    [rows],
  );

  const filtered = React.useMemo(() => {
    let r = rows;
    if (q) r = r.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()) || x.creatorName?.toLowerCase().includes(q.toLowerCase()));
    if (genre !== "all") r = r.filter((x) => x.genre === genre);
    if (minCcu) r = r.filter((x) => x.playing >= Number(minCcu));
    const sorted = [...r].sort((a, b) => {
      const av = (a[sort] ?? -Infinity) as number;
      const bv = (b[sort] ?? -Infinity) as number;
      return dir === "asc" ? av - bv : bv - av;
    });
    return sorted;
  }, [rows, q, genre, minCcu, sort, dir]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize);

  React.useEffect(() => setPage(0), [q, genre, minCcu, sort, dir]);

  const toggleSort = (k: SortKey) => {
    if (sort === k) setDir(dir === "asc" ? "desc" : "asc");
    else {
      setSort(k);
      setDir("desc");
    }
  };

  const toggleWatch = async (id: number, name: string) => {
    const has = watch.has(id);
    const next = new Set(watch);
    if (has) {
      next.delete(id);
      await fetch(`/api/watchlist?kind=game&refId=${id}`, { method: "DELETE" });
    } else {
      next.add(id);
      await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "game", refId: id, label: name }),
      });
    }
    setWatch(next);
  };

  const exportRows = filtered.map((r) => ({
    rank: r.rankOverall ?? "",
    name: r.name,
    creator: r.creatorName ?? "",
    genre: r.genre ?? "",
    ccu: r.playing,
    change24hPct: r.change24hPct?.toFixed(2) ?? "",
    visits: r.visits,
    likeRatioPct: r.likeRatio?.toFixed(1) ?? "",
    sessionMinutes: r.sessionMinutes?.toFixed(0) ?? "",
    estEarningsUsdPerDay: r.estEarnings.toFixed(2),
    estEarningsRobuxPerDay: r.estEarningsRobux ?? "",
  }));

  // serialise current view for saved presets
  const currentView = { sort, dir, q, genre, minCcu };
  const applyView = (v: typeof currentView) => {
    setSort(v.sort ?? "playing");
    setDir(v.dir ?? "desc");
    setQ(v.q ?? "");
    setGenre(v.genre ?? "all");
    setMinCcu(v.minCcu ?? "");
  };

  return (
    <div className="space-y-3">
      {showFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Filter by name or creator…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Select value={genre} onValueChange={setGenre}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Genre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All genres</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Min CCU"
            value={minCcu}
            onChange={(e) => setMinCcu(e.target.value.replace(/\D/g, ""))}
            className="w-28"
            inputMode="numeric"
          />
          <span className="text-sm text-muted-foreground">{filtered.length} games</span>
          <div className="ml-auto flex items-center gap-2">
            <FilterPresets route="games" current={currentView} onApply={applyView} />
            <ExportButton rows={exportRows} filename="rostats-games" />
          </div>
        </div>
      )}

      <div className="glass overflow-hidden rounded-2xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Game</TableHead>
              <TableHead className="hidden md:table-cell">Genre</TableHead>
              {COLUMNS.map((c) => (
                <TableHead key={c.key} className={c.align === "right" ? "text-right" : ""}>
                  <button
                    onClick={() => toggleSort(c.key)}
                    className="ml-auto inline-flex items-center gap-1 hover:text-foreground"
                  >
                    {c.label}
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </button>
                </TableHead>
              ))}
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map((r) => (
              <TableRow key={r.universeId}>
                <TableCell className="tnum text-muted-foreground">{r.rankOverall ?? "—"}</TableCell>
                <TableCell>
                  <Link href={`/games/${r.universeId}`} className="flex items-center gap-3">
                    {r.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-9 w-9 rounded-md object-cover" />
                    ) : (
                      <div className="h-9 w-9 rounded-md bg-muted" />
                    )}
                    <span className="min-w-0">
                      <span className="block max-w-[260px] truncate font-medium hover:text-primary">
                        {r.name}
                      </span>
                      <span className="block max-w-[260px] truncate text-xs text-muted-foreground">
                        {r.creatorName}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                  {r.genre ?? "—"}
                </TableCell>
                <TableCell className="text-right tnum font-medium">
                  {compactNumber(r.playing)}
                </TableCell>
                <TableCell className="text-right">
                  <ChangeBadge value={r.change24hPct} className="justify-end" />
                </TableCell>
                <TableCell className="text-right">
                  <ChangeBadge value={r.rankChange24h} suffix="" className="justify-end" />
                </TableCell>
                <TableCell className="text-right tnum text-muted-foreground">
                  {compactNumber(r.visits)}
                </TableCell>
                <TableCell className="text-right tnum">
                  {r.likeRatio != null ? `${r.likeRatio.toFixed(0)}%` : "—"}
                </TableCell>
                <TableCell className="text-right tnum text-muted-foreground">
                  {r.sessionMinutes != null ? `${r.sessionMinutes.toFixed(0)}m` : "—"}
                </TableCell>
                <TableCell className="text-right tnum text-muted-foreground">
                  {r.estEarnings > 0 ? usd(r.estEarnings) : "—"}
                </TableCell>
                <TableCell>
                  <button onClick={() => toggleWatch(r.universeId, r.name)} title="Watch">
                    <Star
                      className={`h-4 w-4 ${
                        watch.has(r.universeId)
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Prev
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} / {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
