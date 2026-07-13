import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Local API — RoStats" };

const ENTITIES = [
  "games", "game-snapshots", "ugc-items", "ugc-snapshots", "users",
  "outfit-snapshots", "badges", "badge-snapshots", "server-snapshots",
  "global-snapshots", "meta-snapshots", "item-popularity", "item-cooccurrence",
  "collections", "notes", "tags", "predictions", "watchlist",
];

const ENDPOINTS: { method: string; path: string; desc: string }[] = [
  { method: "GET", path: "/api/data/{entity}?limit=100&offset=0", desc: "Paginated dump of any tracked entity (see list below)." },
  { method: "GET", path: "/api/search?q=...", desc: "Search games, UGC, users, groups." },
  { method: "GET", path: "/api/compare?ids=1,2,3", desc: "Time-series for up to 5 games." },
  { method: "GET", path: "/api/limiteds", desc: "All tracked limiteds with RAP & value." },
  { method: "GET/POST/DELETE", path: "/api/watchlist", desc: "Manage the watchlist." },
  { method: "GET/POST", path: "/api/notes", desc: "Read/write a note for an entity." },
  { method: "GET/POST/DELETE", path: "/api/tags", desc: "Manage tags for an entity." },
  { method: "GET/POST/DELETE", path: "/api/collections", desc: "Manage collections." },
  { method: "GET/POST/PUT", path: "/api/predictions", desc: "Trend-prediction game." },
  { method: "POST", path: "/api/refresh?scope=games|ugc|avatars|full", desc: "Trigger a collection pass." },
];

export default function ApiDocsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Local REST API</h1>
        <p className="text-sm text-muted-foreground">
          Every byte RoStats collects is queryable as JSON at <code>http://localhost:3000/api/…</code>.
          No auth — it&apos;s your local machine. Build whatever you want on top.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Endpoints</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {ENDPOINTS.map((e) => (
              <div key={e.path} className="flex flex-col gap-1 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:gap-3">
                <Badge variant="muted" className="w-fit font-mono text-[10px]">{e.method}</Badge>
                <code className="text-xs">{e.path}</code>
                <span className="text-xs text-muted-foreground sm:ml-auto">{e.desc}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Data entities</CardTitle></CardHeader>
        <CardContent>
          <p className="mb-2 text-sm text-muted-foreground">
            Use any of these with <code>/api/data/&#123;entity&#125;</code>:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ENTITIES.map((e) => (
              <a key={e} href={`/api/data/${e}?limit=20`} target="_blank" rel="noreferrer">
                <Badge variant="secondary" className="cursor-pointer hover:bg-secondary/70">{e}</Badge>
              </a>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Example: <code>/api/data/games?limit=50&amp;offset=0</code> returns
            <code> {"{ data, total, limit, offset }"}</code>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
