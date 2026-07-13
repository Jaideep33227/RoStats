/**
 * RoStats central config — every magic number lives here.
 * Single-user, local only. Tweak freely.
 */

// Optional Roblox Open Cloud API key. Paste yours into .env as ROBLOX_API_KEY.
// It only buys higher/reliable rate limits + a few endpoints that block
// anonymous calls — NOT real revenue/session/CCU. Everything works without it.
const ROBLOX_API_KEY = process.env.ROBLOX_API_KEY ?? "";
const HAS_API_KEY = ROBLOX_API_KEY.trim().length > 0;

export const config = {
  // ---- Roblox proxy fallback ----------------------------------------------
  // When a direct *.roblox.com call returns 403/429/trust-check, robloxFetch
  // automatically retries against this mirror host. Swap if roproxy dies.
  proxyHost: "roproxy.com",
  directHost: "roblox.com",

  // ---- Open Cloud (official API key) --------------------------------------
  openCloud: {
    apiKey: ROBLOX_API_KEY,
    hasKey: HAS_API_KEY,
    baseUrl: "https://apis.roblox.com/cloud/v2",
  },

  // ---- Outbound request behaviour -----------------------------------------
  http: {
    // With an API key we can safely run more concurrent calls.
    concurrency: HAS_API_KEY ? 30 : 12, // high concurrency to drive 50K games/min throughput
    minDelayMs: HAS_API_KEY ? 15 : 40, // small delay between dequeues
    maxRetries: 4,
    backoffBaseMs: 800, // exponential backoff base on 429/5xx
    timeoutMs: 20000,
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) RoStats/1.0 (+local analytics)",
  },

  // ---- Response cache TTLs (ms) -------------------------------------------
  cache: {
    gameDetails: 60 * 1000, // live-ish
    votes: 60 * 1000,
    icons: 24 * 60 * 60 * 1000, // slow
    thumbnails: 24 * 60 * 60 * 1000,
    gamepasses: 6 * 60 * 60 * 1000,
    catalogDetails: 6 * 60 * 60 * 1000,
    userInfo: 24 * 60 * 60 * 1000,
    avatarWearing: 30 * 60 * 1000,
    resaleData: 60 * 60 * 1000,
    sorts: 5 * 60 * 1000,
  },

  // ---- Collector schedule (cron expressions) ------------------------------
  // Every-minute cadence: the `guarded` wrapper skips a tick if the previous
  // pass is still running, so these effectively run *continuously* back-to-back
  // to crawl as many games/UGC as possible. (Heavy without an API key — higher
  // 429 risk; a key makes this safe. Raise intervals if you get rate-limited.)
  collector: {
    gamesCron: "* * * * *", // every min — rotating refresh of stalest games
    discoveryCron: "* * * * *", // every min — discover + stub NEW games (no per-pass cap)
    hotGamesCron: "30 * * * *", // every min at :30 — top games stay near-live (staggered)
    popularGamesCron: "*/2 * * * *", // every 2 min — fast-track for top 1K games
    ugcCron: "* * * * *", // every min — continuous UGC crawl
    avatarsCron: "*/2 * * * *", // continuous small batches
    cooccurrenceCron: "0 * * * *", // hourly
    globalCron: "*/5 * * * *",
    limitedsDiscoveryCron: "*/3 * * * *", // every 3 min — dedicated limiteds crawl

    // Rotating-refresh model so the catalog scales to millions of games:
    //  - discovery finds NEW universe ids each pass and inserts them as stubs
    //  - the full pass refreshes a bounded ROTATING slice (stalest first), so a
    //    huge catalog stays per-minute feasible. Over many passes everything cycles.
    catalogCap: 2000000, // max Game rows we keep (2M target)
    aggressiveIntervalEnabled: HAS_API_KEY && process.env.AGGRESSIVE_COLLECTOR !== "false", // defaults to true only with API key
    aggressiveIntervalSec: parseInt(process.env.AGGRESSIVE_INTERVAL_SEC ?? "1", 10), // defaults to 1s
    discoveryCap: 100000, // max NEW ids added per discovery pass (no cap effectively)
    refreshBatchSize: 50000, // games whose live stats we refresh per full pass (50K/min = 40min full cycle)
    creatorCrawlPages: 8, // pages of each creator's catalog to crawl
    creatorsPerDiscoveryPass: 400, // creators crawled per discovery pass (rotating slice)
    searchPagesPerKeyword: 5, // omni-search pages per keyword
    hotGamesCount: 2000, // top games refreshed on the fast cron (keeps top 2K near-live)
    popularGamesCount: 5000, // games in the popular fast-track pass
    gamepassBudgetPerPass: 200, // max games we fetch gamepasses for per pass (cost cap)
    ugcPerCategory: 200, // items per catalog category per pass
    gamepassEnabled: true, // modern apis.roblox.com/game-passes endpoint works
    gamepassCcuFloor: 30, // only fetch passes for games above this CCU (cost control)
    avatarBatchSize: 80, // users sampled per avatar pass
    avatarCrawlPerPass: 4, // users whose friends+followers we crawl each pass
    userCrawlCap: 50000, // max RobloxUser population
    cooccurrenceLookbackHours: 72,
    limitedsPerPass: 500, // max limited items to process per limiteds discovery pass
    limitedsDiscoveryCap: 3000, // max NEW limited ids added per limiteds discovery pass
    rolimonsSeedEnabled: true, // seed limiteds from Rolimons API on boot if count low
  },

  // ---- Avatar sample seed --------------------------------------------------
  // Paste usernames here. The collector resolves them to userIds, samples
  // their outfits, and crawls their friends/followers outward up to the cap.
  avatarSeedUsernames: [
    "Roblox", "builderman", "Shedletsky", "Hikaru_Tutorials", "TheRustyHero",
    "Sorcus", "AliceMagic", "DotConner", "Roblox_RTC", "InceptionTime",
    "Reesemcblox", "andrewbereza", "Matt_Dusek", "Khanovich", "Loleris",
    "BadccVoid", "asimo3089", "KonekoKitten", "Tlss22", "DenisDaily",
    "Flamingo", "MeganPlays", "LinkMon99", "PinkLeaf", "SubZeroExtabit",
  ],

  // ---- Calculators ---------------------------------------------------------
  devex: {
    // Reference: R$30,000 = $105 USD. Stored as USD per Robux.
    robuxPerBatch: 30000,
    usdPerBatch: 105,
  },
  marketplaceFeeRate: 0.3, // Roblox takes 30%

  // ---- Earnings estimation knobs ------------------------------------------
  // Rough, transparent heuristic — always labelled "est." in the UI.
  // Roblox no longer exposes a gamepass list endpoint reliably, so the base
  // model is ARPDAU-style: average daily Robux spent per concurrent player.
  earnings: {
    // Average gross Robux per concurrent player per day (the main lever).
    robuxPerCcuPerDay: 11,
    // Extra Robux per new daily visit (first-play purchases).
    robuxPerVisit: 0.05,
    // If gamepass prices ARE available, nudge the estimate by their basket.
    salesPerCcuPerDay: 0.04,
    // Fraction of cumulative visits counted as "today" when we lack a delta.
    visitsConversion: 0.0006,
    // Per-genre monetisation multipliers (simulators/tycoons monetise harder
    // than e.g. social/showcase). Applied to the ARPDAU base. Default 1.0.
    genreMultipliers: {
      Simulator: 1.4,
      "Tycoon": 1.35,
      RPG: 1.2,
      Fighting: 1.1,
      Adventure: 1.0,
      Sports: 1.0,
      Horror: 0.85,
      Obby: 0.7,
      Social: 0.55,
      Building: 0.8,
    } as Record<string, number>,
  },

  // ---- Hype score ----------------------------------------------------------
  hype: {
    smallGameCcuCeiling: 5000, // only flag games under this CCU
    minGrowthPct24h: 25, // and growing at least this fast
  },

  // ---- v2: Additional collector schedules ----------------------------------
  collector_v2: {
    serversEnabled: false,        // requires auth; disabled by default
    serversCron: "*/10 * * * *",  // every 10 min (only runs if serversEnabled)
    badgesCron: "0 */2 * * *",    // every 2 hours
    metaChangeCron: "0 */6 * * *",// every 6 hours
    limitedValuesCron: "0 * * * *",// hourly
    bundlesCron: "0 */12 * * *",  // twice a day
    topServersGames: 100,         // only fetch servers for top N games by CCU
    anomalyCcuPct: 40,            // flag CCU changes of ±40% in an hour
  },

  // ---- v2: Discord webhook URL (empty = disabled) --------------------------
  discordWebhookUrl: "",

  // ---- v2: Limited value heuristic thresholds ------------------------------
  limitedValues: {
    demandThresholds: {
      amazing: 0.8,
      high: 0.5,
      normal: 0.2,
      low: 0.05,
    },
    rareVolumeThreshold: 5,
    projectedGrowthPct: 15,
  },

  // ---- v2/v3: Session time estimate ---------------------------------------
  sessionEstimate: {
    avgSessionMinutes: 18, // fallback baseline used until we have enough history
    minSessionMinutes: 5,
    maxSessionMinutes: 38,
    minSnapshotsForStickiness: 6, // below this, don't trust avg/peak (avoids skew)
  },

  // ---- v2: Hidden gems finder ---------------------------------------------
  hiddenGems: {
    maxCcu: 500,
    minLikeRatioPct: 85,
    minVotes: 50,
  },

  // ---- v2: Catalog categories --------------------------------------------
  // Category IDs per Roblox catalog API. salesTypeFilter 2 = Limiteds.
  catalogCategories: [
    { label: "Accessories", category: "11" },
    { label: "Clothing", category: "3" },
    { label: "Body Parts", category: "4" },
    { label: "Bundles", category: "8" },
    { label: "Limiteds — Accessories", category: "11", salesTypeFilter: 2 },
    { label: "Limiteds — All", category: "1", salesTypeFilter: 2 },
  ] as { label: string; category: string; salesTypeFilter?: number }[],

  // ---- v2: Limiteds discovery categories --------------------------------
  // Same categories but ALL with salesTypeFilter=2 (limited items only).
  limitedsCategories: [
    { label: "Accessories", category: "11" },
    { label: "Clothing", category: "3" },
    { label: "Body Parts", category: "4" },
    { label: "Bundles", category: "8" },
    { label: "All Limiteds", category: "1" },
  ] as { label: string; category: string }[],
} as const;

export type AppConfig = typeof config;
