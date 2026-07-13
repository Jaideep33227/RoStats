# RoStats — AI Handoff & Project Context

> **READ THIS FIRST.** This file is the complete context document for this project. If you are an
> AI (or human) picking up this codebase cold, this tells you what the project is, why it exists,
> how every piece works, where every file lives, what is verified working, what is broken or weak,
> and what to build next. Trust this file over guesses; verify against the live DB when in doubt.

Last updated: 2026-06-12 (v7). Data counts below were measured against the live DB on that date.

---

## 1. What this project is

**RoStats is a local, single-user Roblox analytics + discovery website** — a self-hosted clone of
rotrends.com, plus features borrowed from RoMonitor Stats (badges) and Rolimons (limited-item
values/trading). It runs entirely on the owner's Windows machine. **There is no deployment, no
auth, no billing, no rate-limiting of the user, no tracking. Nothing is ever gated** — that is the
core product rule: every stat visible, no "pro" tier.

Two processes run side by side:
1. **The website** — Next.js (App Router), served at `http://localhost:3000`.
2. **The collector** — a Node/tsx cron daemon (`npm run collect`) that polls Roblox's public web
   APIs continuously and appends time-series snapshots to a local SQLite DB.

The owner's priorities (in their words, distilled): more games indexed, fast refresh, **real
numbers not fake ones** (anything modeled must be labeled "est." and groundable in real signals),
avatar/UGC "what are people wearing" features, and a premium glassy dark UI.

## 2. Tech stack

Next.js 15 (App Router) + TypeScript · Tailwind (custom glass theme) + shadcn-style components ·
Recharts · lucide-react · Prisma 6 + SQLite (WAL mode) · TanStack Query (lightly used) ·
node-cron · tsx. No external services whatsoever.

## 3. How to run

```bash
# Windows (double-click)
START-ROSTATS.bat      # builds + starts website (production) + collector + opens browser
setup.bat              # one-time: npm install + prisma migrate deploy + generate
start-server.bat       # website only, production mode (npm run build && npm run start)
start-server-dev.bat   # website only, dev mode w/ hot reload (slow first loads)
start-data.bat         # collector only

# Manual
npm install
npx prisma migrate dev
npm run build && npm run start   # website (production — use this, dev mode is slow)
npm run collect                  # collector (second terminal)
npm run collect:once             # one full pass then exit
```

`.env` holds `DATABASE_URL` (SQLite, `prisma/dev.db`) and optional `ROBLOX_API_KEY` (Open Cloud —
currently **empty/not set**; raises rate limits + caps when present, see §7).

## 4. Repository map (where everything lives)

```
src/config.ts                 ← EVERY tunable: crons, caps, model knobs, proxy host, API key flags.
                                Read this file first. HAS_API_KEY gates concurrency/caps.

src/lib/
  prisma.ts                   ← Prisma singleton + SQLite pragmas (WAL, busy_timeout) set on boot
  bigint.ts                   ← global BigInt→JSON patch (Roblox IDs are BigInt)
  cache.ts                    ← memoizeTTL() — per-process TTL cache for heavy queries
  utils.ts                    ← formatters (compactNumber/usd/robux/pct/timeAgo), toCsv, cn
  estimates.ts                ← ALL modeled numbers: earnings (ARPDAU+gamepass basket+genre mult),
                                session time (Little's Law: CCU ÷ visits-per-min), hype score,
                                confidenceLevel, DevEx/tax math
  keywords.ts                 ← keyword tokenizer/extractor (shared by game page + explorer)
  use-estimates.ts            ← client hook for the site-wide "hide estimates" toggle (localStorage)
  queries.ts                  ← GameRow master query (reads GameLatest), game history, global stats
  queries-ugc.ts              ← UGC rows (reads UgcLatest), limiteds, most-worn, worn-with,
                                avatars-wearing, UGC history
  queries-v2.ts               ← servers/badges/meta history, engagement, hidden gems, weekly recap,
                                genre stats, creator leaderboard, keyword trends, trending searches
  queries-creator.ts          ← creator/group portfolio aggregation
  roblox/
    robloxFetch.ts            ← THE outbound HTTP layer. Queue (semaphore), direct→roproxy fallback,
                                CSRF retry, exponential backoff, TTL response cache, per-label
                                health stats (getFetchStats), x-api-key injection for Open Cloud
    api.ts                    ← typed wrappers for every Roblox endpoint used (see §6)
    openCloud.ts              ← Open Cloud v2 universe/place wrappers (no-op without key)

src/collector/
  index.ts                    ← entry; cron registration; `guarded()` prevents overlapping passes
  run.ts                      ← pass runners (runGamesPass, runHotGamesPass, runUgcPass, …);
                                persists fetch-health + last-pass timestamps to Meta table
  games.ts                    ← discovery (DB + trending + creator catalogs + keyword search),
                                details/votes/icons fetch, gamepass fetch (budgeted), earnings +
                                session computation, Game/GameSnapshot/GameUpdateEvent writes
  ranks.ts                    ← rank computation (also computeRanksLatest in run.ts)
  materialize.ts              ← rebuilds GameLatest/UgcLatest after passes (KEY to site speed)
  ugc.ts                      ← catalog category sweep → UgcItem/UgcSnapshot
  avatars.ts                  ← samples user outfits (currently-wearing), crawls friends+followers
  cooccurrence.ts             ← rebuilds ItemPopularity + ItemCooccurrence from outfits
  resolve-worn.ts             ← resolves name/icon/type for most-worn assets (makes avatar UI legible)
  limited-values.ts           ← Rolimons-style value/demand/trend/projected/rare from resale data
  badges.ts                   ← badges + win-rate stats per game
  meta-changes.ts             ← detects name/description/icon changes → GameMetaSnapshot
  bundles.ts                  ← resolves bundle contents
  servers.ts                  ← live server list (DISABLED by default — endpoint needs auth, §8)
  discord.ts                  ← anomaly + watchlist-threshold alerts → Discord webhook

src/app/                      ← Next.js App Router pages (all dynamic, server components + client islands)
  page.tsx                    ← home: hero (live CCU), tabbed Leaderboard, rails
  games/page.tsx              ← master table  ·  games/[universeId]/page.tsx ← game detail
  trending/ top/ genres/      ← pre-filtered views
  compare/                    ← "Analyze": 2–5 games side-by-side (client)
  ugc/page.tsx                ← catalog browser  ·  ugc/[assetId]/ ← item detail
  ugc/limiteds/               ← Rolimons-style value list (value/demand/trend/deals)
  avatars/page.tsx            ← most-worn items  ·  avatars/builder/ ← outfit builder
  users/[userId]/             ← live user profile + currently-wearing + inventory value
  creators/[id]/ groups/[id]/ players/  ← creator portfolios + leaderboard
  discover/ (+roulette)       ← hidden gems, new&noteworthy, trending searches, random game
  scout/                      ← acquisition scout (composite growth/like/upside score)
  explore/keywords/           ← keyword & genre trend explorer
  reports/ leaderboards/      ← weekly recap, genre share; creator/peak leaderboards
  predict/                    ← CCU up/down guessing mini-game
  collections/ watchlist/ dashboard/ calculators/ (incl. trade calculator tab)
  health/                     ← endpoint success-rate monitor (reads Meta.fetchHealth)
  about-data/                 ← honest "real vs estimated" explainer + API key status
  api-docs/                   ← docs for the local REST API
  api/                        ← routes: search, refresh, compare, watchlist, notes, tags,
                                collections, predictions, presets, limiteds, search-event, status,
                                data/[entity] (paginated dump of ANY table — the local REST API)

src/components/
  ui/                         ← shadcn-style primitives (button/card/table/tabs/select/…)
                                Card = glassy (glass + glass-hover classes)
  site-header.tsx main-nav.tsx← glass header, grouped dropdown nav (Games/UGC/More)
  leaderboard.tsx             ← home tabbed leaderboard (Popular/Trending/Earning/Session/…)
  games-table.tsx             ← master table: sort/filter/pagination/watch-star/presets/export
  limiteds-table.tsx ugc-browser.tsx most-worn.tsx item-rail.tsx game-rail.tsx portfolio.tsx
  charts/                     ← time-series-chart (range toggle, event markers, forecast line),
                                game-charts, ugc-charts, sparkline
  live-counter.tsx            ← animated count-up + cosmetic drift (NOT real-time data)
  command-palette.tsx         ← Ctrl/Cmd-K search + nav
  data-tag.tsx                ← REAL/EST chips + EstValue wrapper (respects hide-estimates)
  estimate-toggle.tsx         ← header eye icon: hide all estimated numbers site-wide
  notes-tags.tsx watch-star.tsx refresh-button.tsx filter-presets.tsx export-button.tsx
  stat-card-button.tsx        ← PNG stat-card export (SVG→canvas)
  trade-calculator.tsx        ← Rolimons-style two-side RAP trade calc

prisma/schema.prisma          ← full schema; migrations in prisma/migrations/; DB at prisma/dev.db
*.bat                         ← Windows launchers (see §3)
```

## 5. Data model (Prisma, SQLite — append-only time series)

Core principle: **snapshots are append-only**; "latest" state is materialized.

- `Game` / `GameSnapshot` (every pass: playing/visits/favorites/votes/estEarnings/estEarningsRobux/
  sessionMinutes/rank) / `GameUpdateEvent` (update-timestamp changes) / `Gamepass` (real prices) /
  `GameMetaSnapshot` (name/desc/icon change history) / `Badge` + `BadgeSnapshot` (win rates)
- `UgcItem` / `UgcSnapshot` (price/favorites/RAP/resale + value/demand/trend) — UgcItem also holds
  bundleItemIds + limited flags (value/demand/trend/projected/rare)
- `RobloxUser` / `OutfitSnapshot` (wornAssetIds JSON) / `ItemPopularity` / `ItemCooccurrence`
  — the avatar sample (50k users)
- **`GameLatest` / `UgcLatest`** ← materialized one-row-per-entity tables rebuilt by the collector;
  **the website reads these, never scans snapshots**. This is why the site is fast. If these are
  stale/empty, run a collect pass or call `rebuildMaterialized()` in `src/collector/materialize.ts`.
- `GlobalSnapshot` (hero CCU series) · `Meta` (KV: last-pass times, fetchHealth JSON)
- Personal: `WatchItem`, `Collection(+Item)`, `Note`, `Tag`, `FilterPreset`, `Prediction`,
  `SearchEvent`, `DiscordWebhook`, `DashboardWidget`, `ServerSnapshot`

## 6. Roblox endpoints used (status as of 2026-06-12)

| Endpoint | Use | Status |
|---|---|---|
| `apis.roblox.com/explore-api/v1/get-sorts` + `get-sort-content` | trending discovery | ✅ works, no auth (~229 ids max, no pagination) |
| `games.roblox.com/v1/games?universeIds=` | details incl. **live CCU** | ✅ works — **max 50 ids/batch** (100 → 400 error) |
| `games.roblox.com/v1/games/votes` | likes/dislikes | ✅ works (50/batch) |
| `games.roblox.com/v2/users/{id}/games`, `/v2/groups/{id}/games` | creator catalogs (discovery expansion) | ✅ works |
| `apis.roblox.com/search-api/omni-search` | keyword game search (discovery) | ✅ works |
| `apis.roblox.com/game-passes/v1/universes/{id}/game-passes` | gamepass list | ✅ works (the OLD `games.roblox.com/v1/games/{id}/game-passes` is **DEAD — 404**) |
| `apis.roblox.com/game-passes/v1/game-passes/{id}/product-info` | gamepass price (`PriceInRobux`) | ✅ works |
| `thumbnails.roblox.com/*` (icons, thumbs, avatars, headshots) | images | ✅ works |
| `catalog.roblox.com/v1/search/items` + POST `catalog/items/details` | UGC sweep (POST needs CSRF — handled) | ✅ works |
| `economy.roblox.com/v1/assets/{id}/resale-data` | limited resale/RAP | ✅ works |
| `avatar.roblox.com/v1/users/{id}/currently-wearing`, `/avatar`, `/outfits` | avatar sample | ✅ works (429s under load — collector paces) |
| `users.roblox.com/*`, `friends.roblox.com/*`, `groups.roblox.com/v1/groups/{id}` | users/friends/groups | ✅ works |
| `games.roblox.com/v1/games/{placeId}/servers/Public` | live server list | ❌ **403 without auth — collector disabled** (`serversEnabled:false`) |
| `thumbnails.roblox.com/v1/assets-thumbnail-3d` | 3D item preview | ❌ 403 — fell back to 2D |
| `apis.roblox.com/developer-products/*` | dev products | ❌ 404 — not collected |
| `apis.roblox.com/cloud/v2/universes/{id}` (Open Cloud) | device/VR/voice/age flags | ⚠️ wired, only runs with `ROBLOX_API_KEY` (not set) |

All calls go through `robloxFetch`: never throws, logs + records per-label health (visible at
`/health`), auto-falls-back to `roproxy.com` mirror on 403/429/trust-check, caches GETs by TTL.

## 7. The numbers: real vs estimated (CRITICAL context)

The owner cares intensely about numbers not being "fake". The contract:
- **REAL (straight from API):** CCU (`playing`), visits, favorites, likes/dislikes, gamepass
  prices, RAP/resale, badges/win-rates, creator info. Tagged `REAL` (green chip) in UI.
- **ESTIMATED (modeled — Roblox publishes these to NO ONE; Rotrends estimates too):**
  - **Earnings** = ARPDAU base (`earnings.robuxPerCcuPerDay` × CCU × session factor × genre
    multiplier) + real-gamepass-basket component; net 30% fee → USD at DevEx rate. `estimates.ts`.
  - **Session time** = Little's Law: `CCU ÷ (visitsPerDay/1440)`, clamped 5–38 min, light
    stickiness blend after ≥6 snapshots. Varies genuinely per game (~160 distinct values).
  - Limited value/demand/trend/projected/rare (from resale price+volume).
  - Tagged `EST` (amber chip); header eye-icon toggle hides all estimates site-wide
    (`use-estimates.ts`, localStorage `rostats_hideEstimates`).
- Hero CCU = sum across **tracked** games, labeled "across N tracked games" — NOT platform-wide.
- `/about-data` page explains all of this to the user.

## 8. Feature status — verified against live DB (2026-06-12)

Live data counts: **1,367 games** (growing every minute), 692,926 game snapshots, 2,076 gamepasses
(1,366 with real prices), 6,814 UGC items, 50,000 sampled users, 53,262 outfit snapshots, 57,856
item-popularity rows, 94,598 co-occurrence pairs, 5,547 badges (146k snapshots), 1,883 meta
snapshots, 5,382 update events.

### ✅ Working (verified)
- Collector: all passes run on cron (games full + hot top-200 + UGC **every minute**, back-to-back
  via `guarded()`; avatars 2-min; co-occurrence+resolve-worn hourly; badges 2h; meta 6h;
  limited-values hourly; bundles 12h). Catalog grows each pass (cap 3,000 no-key / 20,000 with key).
- Home (hero + tabbed leaderboard + rails), games table (sort/filter/CSV+JSON export/saved views/
  watch-star), game detail (charts w/ update markers + forecast line, real gamepasses w/ prices,
  badges w/ win rates, engagement/stickiness, meta-change history, icon history, keywords,
  notes/tags, stat-card PNG export), trending/top/genres.
- Compare (2–5 games), scout, keyword explorer, hidden gems, roulette, reports (weekly recap,
  genre share), leaderboards, players/creators/groups portfolios.
- UGC catalog browser, UGC item detail ("commonly worn with" + "avatars wearing this" + bundle
  contents + similar items), most-worn avatars page, **outfit builder**, user profiles
  (currently-wearing + worn-limited value).
- Real/EST tagging + hide-estimates toggle; Ctrl/Cmd-K command palette; `/health` endpoint monitor;
  `/about-data`; local REST API (`/api/data/{entity}`) + `/api-docs`; calculators incl. trade calc;
  predict mini-game; collections/watchlist/notes/tags/presets (all functional, just unused so far).
- Performance: production server boots ~1s; site reads materialized tables; WAL mode (set on the
  DB file + re-asserted in prisma.ts); 20–30s TTL caches on heavy aggregates.

### ⚠️ Weak / partially working
- **Limiteds: only 5 items flagged** → `/ugc/limiteds` and the trade calculator are nearly empty.
  Cause: the catalog sweep rarely hits limiteds; needs a dedicated limiteds discovery pass
  (e.g. catalog search with limited filters, or seed from a known-limiteds list).
- Home page is the heaviest render (~3–6s under collector load); everything else 0.4–3s.
- `LiveCounter` drift is **cosmetic** — pages don't auto-refresh; data updates on reload only.
- Session/earnings confidence: `confidenceLevel()` exists but is only loosely surfaced in UI.
- Avatar sample population capped at 50k (`userCrawlCap`) — fine, but sampling rotates slowly
  through 50k users at 80/2min (~21h full rotation).
- 1-min continuous crawl **without an API key risks 429s** over time — watch `/health`; raise
  intervals in `config.ts` or add `ROBLOX_API_KEY` if endpoints degrade.

### ❌ Not working / disabled (and why)
- **Live server browser** — Roblox 403s the public-servers endpoint without auth.
  `collector/servers.ts` exists but `serversEnabled:false`. Only 2 ancient rows in DB.
- **3D item previews** — endpoint 403s; UI uses 2D images.
- **Dev products** — no public endpoint found (404).
- **Discord alerts** — code works (`collector/discord.ts`) but **no webhook configured**
  (config `discordWebhookUrl` empty, `DiscordWebhook` table empty), so nothing fires.
- **Open Cloud enrichment** (VR/voice/devices/age flags) — wired but dormant: no API key in `.env`.
- Unbuilt (planned v5 P2–P4, still pending): real auto-refresh/live polling (`/api/live`), in-app
  notification center + bell, chart zoom/brush + annotations, normalized compare, portfolio
  tracker, accent/theme picker, API-key setup wizard, embeddable widgets, DB backup/restore, PWA.

## 9. Improvement backlog (prioritized, with pointers)

1. **Fix limiteds discovery** (biggest gap): dedicated pass searching catalog for collectibles
   (`catalog.roblox.com` limited filters) or seed list → `collector/limited-values.ts` already
   computes value/demand/trend once items exist.
2. **Real auto-refresh**: tiny `/api/live` route (global CCU + top movers) + 30s client poll
   feeding `LiveCounter` real values. Plan exists (v5-P2 in plan file).
3. **In-app notification center**: `Notification` model + header bell; reuse anomaly/threshold
   logic in `collector/discord.ts`. (v5-P2.)
4. **Home page render diet**: split rails into Suspense islands or trim payload (~1MB HTML).
5. **Surface confidence**: show low/med/high next to every EST value (`confidenceLevel` ready).
6. **Chart zoom/brush + annotations** (v5-P3); normalized + creator compare; portfolio tracker.
7. **Discord setup UI**: a settings field writing to `DiscordWebhook` table (code path ready).
8. **Accent picker, `/setup` key wizard, `/embed/game/[id]`, `/api/backup`, PWA** (v5-P4).
9. **Earnings calibration**: per-genre multipliers are hand-set in `config.ts` — could be tuned
   against known public revenue anecdotes; add monthly/all-time rollups.
10. **Avatar sampling depth**: prioritize re-sampling users wearing trending items; track outfit
    *changes* over time per user (data already in OutfitSnapshot).

## 10. Gotchas & hard-won lessons (DO NOT re-learn these the hard way)

- **Stop all RoStats node processes before `prisma migrate dev`** — the dev server/collector hold
  the SQLite lock and the query-engine DLL on Windows; migration times out / EPERM otherwise.
  Kill via: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? CommandLine -match RoStats | % { Stop-Process -Id $_.ProcessId -Force }`
- **SQLite PRAGMAs that return rows** (journal_mode, busy_timeout) must use `$queryRawUnsafe`,
  NOT `$executeRawUnsafe` (throws "Execute returned results").
- **games API batch limit is 50** universeIds (100 → HTTP 400 "Too many universe IDs").
- 404 from gamepass/badge endpoints often means "entity has none", not endpoint death —
  `robloxFetch` silences 404s and `/servers/` 403s deliberately.
- `tailwind.config.ts` must use ESM `import` for plugins — `require()` crashes Next's ESM loader
  intermittently on Windows (`ReferenceError: require is not defined`).
- `$host` is a reserved read-only variable in PowerShell scripts.
- BigInt: all Roblox IDs are BigInt in Prisma; `lib/bigint.ts` patches JSON serialization globally
  — import it (layout.tsx and prisma.ts already do).
- Endpoints CHANGE. When something breaks, check `/health` first, then probe alternates and update
  `lib/roblox/api.ts`. Always fail soft (log, return null/[]), never crash a pass.
- The site reads `GameLatest`/`UgcLatest` — if pages look empty/stale, the materialize step is the
  first suspect (`collector/materialize.ts`, runs at end of games/ugc passes).

## 11. Owner's standing rules

1. Nothing gated/hidden — every stat visible, no login, no pro tier.
2. Estimates must be labeled (`EST` chip) and hideable; real data tagged `REAL`.
3. Local + single-user only; polite scraping (queue/backoff/caching); personal use.
4. All magic numbers live in `src/config.ts`.
5. Don't build: clothing copy/re-upload tools (content theft) or per-user server locators
   (stalking risk). Aggregate server data only.
6. Verify endpoints at build time; adapt and log, never hard-crash.
