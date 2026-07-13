"use client";
import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import {
  Search,
  Gamepad2,
  Shirt,
  User,
  Users,
  BarChart3,
  Calculator,
  Heart,
  Compass,
  Shuffle,
  X,
  Zap,
  TrendingUp,
  Clock,
} from "lucide-react";

type Result = {
  kind: string;
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  iconUrl?: string | null;
};

const QUICK_ACTIONS: Result[] = [
  { kind: "nav", id: "home", title: "Home", href: "/", subtitle: "Dashboard" },
  { kind: "nav", id: "games", title: "Trending", href: "/trending", subtitle: "Biggest movers" },
  { kind: "nav", id: "ugc", title: "Limiteds", href: "/ugc/limiteds", subtitle: "Best UGC values" },
  { kind: "nav", id: "roulette", title: "Roulette", href: "/discover/roulette", subtitle: "Random pick" },
];

const SHORTCUTS: Result[] = [
  { kind: "nav", id: "home", title: "Home", href: "/", subtitle: "Dashboard" },
  { kind: "nav", id: "games", title: "Games", href: "/games", subtitle: "All tracked games" },
  { kind: "nav", id: "trending", title: "Trending", href: "/trending", subtitle: "Biggest movers" },
  { kind: "nav", id: "ugc", title: "UGC & Catalog", href: "/ugc", subtitle: "Browse items" },
  { kind: "nav", id: "avatars", title: "Avatars", href: "/avatars", subtitle: "What people wear" },
  { kind: "nav", id: "compare", title: "Compare", href: "/compare", subtitle: "Side-by-side charts" },
  { kind: "nav", id: "genres", title: "Genres", href: "/genres", subtitle: "Browse by genre" },
  { kind: "nav", id: "calc", title: "Calculators", href: "/calculators", subtitle: "DevEx, tax, revenue" },
  { kind: "nav", id: "watchlist", title: "Watchlist", href: "/watchlist", subtitle: "Starred items" },
  { kind: "nav", id: "discover", title: "Discovery", href: "/discover", subtitle: "Hidden gems + roulette" },
  { kind: "nav", id: "reports", title: "Reports", href: "/reports", subtitle: "Weekly recap + state of Roblox" },
  { kind: "nav", id: "leaders", title: "Leaderboards", href: "/leaderboards", subtitle: "Creators + peak records" },
  { kind: "nav", id: "collections", title: "Collections", href: "/collections", subtitle: "Saved collections" },
  { kind: "nav", id: "dashboard", title: "Dashboard", href: "/dashboard", subtitle: "Custom widgets" },
  { kind: "nav", id: "predict", title: "Predict", href: "/predict", subtitle: "Trend guessing game" },
  { kind: "nav", id: "roulette", title: "Random Game", href: "/discover/roulette", subtitle: "Discovery roulette" },
];

const iconFor: Record<string, React.ElementType> = {
  game: Gamepad2, ugc: Shirt, user: User, group: Users, nav: Compass,
};

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<Result[]>([]);
  const [idx, setIdx] = React.useState(0);
  const router = useRouter();

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  React.useEffect(() => {
    if (!open) {
      setQ("");
      setResults([]);
      return;
    }
    if (!q.trim()) {
      setResults([...QUICK_ACTIONS, ...SHORTCUTS.slice(0, 6)]);
      setIdx(0);
    }
  }, [open, q]);

  React.useEffect(() => {
    if (!q.trim()) {
      setResults([...QUICK_ACTIONS, ...SHORTCUTS.slice(0, 6)]);
      setIdx(0);
      return;
    }
    const lower = q.toLowerCase();
    const navMatches = SHORTCUTS.filter(
      (s) => s.title.toLowerCase().includes(lower) || (s.subtitle?.toLowerCase().includes(lower)),
    );
    setResults(navMatches.slice(0, 4));
    setIdx(0);

    if (q.trim().length >= 2) {
      const t = setTimeout(async () => {
        try {
          const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
          const d = await r.json();
          const searchResults: Result[] = (d.results ?? []).map((sr: { kind: string; id: number; title: string; subtitle?: string; iconUrl?: string | null }) => ({
            kind: sr.kind,
            id: `${sr.kind}-${sr.id}`,
            title: sr.title,
            subtitle: sr.subtitle,
            href: sr.kind === "game" ? `/games/${sr.id}` : sr.kind === "ugc" ? `/ugc/${sr.id}` : sr.kind === "user" ? `/users/${sr.id}` : `/groups/${sr.id}`,
            iconUrl: sr.iconUrl,
          }));
          setResults([...QUICK_ACTIONS, ...navMatches.slice(0, 2), ...searchResults.slice(0, 6)]);
        } catch {}
      }, 200);
      return () => clearTimeout(t);
    }
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    if (q.trim().length >= 2) {
      fetch("/api/search-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q.trim() }),
      }).catch(() => {});
    }
    router.push(href);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[idx]) {
      go(results[idx].href);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm animate-in fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-[15%] z-50 w-full max-w-lg -translate-x-1/2 rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-glow-violet animate-in fade-in-0 zoom-in-95 page-enter">
          <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
            <Search className="h-5 w-5 text-primary" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Search games, items, or jump to a page…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
            </div>
          </div>
          {results.length > 0 && (
            <div className="max-h-80 overflow-auto p-1">
              {!q.trim() && (
                <div className="mb-1 px-3 pt-2">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Quick</span>
                </div>
              )}
              {results.map((r, i) => {
                const Icon = iconFor[r.kind] ?? BarChart3;
                return (
                  <button
                    key={r.id}
                    onClick={() => go(r.href)}
                    onMouseEnter={() => setIdx(i)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                      i === idx ? "bg-primary/10 border border-primary/20 shadow-glow" : "hover:bg-accent/60"
                    }`}
                  >
                    {r.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.iconUrl} alt="" className="h-8 w-8 rounded-lg object-cover shadow-sm" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{r.title}</span>
                      {r.subtitle && <span className="block truncate text-xs text-muted-foreground">{r.subtitle}</span>}
                    </span>
                    <span className={`text-[10px] uppercase tracking-wide ${i === idx ? "text-primary" : "text-muted-foreground"}`}>{r.kind}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="border-t border-border/60 px-4 py-2 text-[11px] text-muted-foreground">
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">↑↓</kbd> navigate ·{" "}
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> go ·{" "}
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> close
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
