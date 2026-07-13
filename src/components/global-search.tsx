"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, Gamepad2, Shirt, User, Users } from "lucide-react";
import { Input } from "@/components/ui/input";

type Result = {
  kind: "game" | "ugc" | "user" | "group";
  id: number;
  title: string;
  subtitle?: string;
  iconUrl?: string | null;
};

const iconFor = {
  game: Gamepad2,
  ugc: Shirt,
  user: User,
  group: Users,
};
const hrefFor = (r: Result) =>
  r.kind === "game"
    ? `/games/${r.id}`
    : r.kind === "ugc"
      ? `/ugc/${r.id}`
      : r.kind === "user"
        ? `/users/${r.id}`
        : `/groups/${r.id}`;

export function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<Result[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const boxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const go = (r: Result) => {
    setOpen(false);
    setQ("");
    router.push(hrefFor(r));
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        placeholder="Search games, items, users, groups…"
        className="pl-9"
      />
      {loading && (
        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}
      {open && results.length > 0 && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-lg border border-border bg-card shadow-xl">
          {results.map((r) => {
            const Icon = iconFor[r.kind];
            return (
              <button
                key={`${r.kind}-${r.id}`}
                onClick={() => go(r)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent"
              >
                {r.iconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.iconUrl} alt="" className="h-8 w-8 rounded-md object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  {r.subtitle && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {r.subtitle}
                    </span>
                  )}
                </span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {r.kind}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
