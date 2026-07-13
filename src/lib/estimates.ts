import { config } from "@/config";

/** USD per 1 Robux, derived from the configured DevEx batch rate. */
export function usdPerRobux(): number {
  return config.devex.usdPerBatch / config.devex.robuxPerBatch;
}

export function robuxToUsd(robux: number): number {
  return robux * usdPerRobux();
}

/** Robux you keep after the 30% marketplace fee. */
export function afterTax(robux: number): number {
  return robux * (1 - config.marketplaceFeeRate);
}
/** Robux you must price at to net `target` after tax. */
export function beforeTax(target: number): number {
  return target / (1 - config.marketplaceFeeRate);
}

/**
 * Estimate average session length in minutes from the signals we actually have.
 * Roblox does not expose session time; neither does anyone else — this is a
 * transparent proxy (labelled "est." in the UI).
 *
 * Idea: stickier games (high avg/peak ratio) and games with high CCU relative
 * to their daily new-visit velocity tend to hold players longer. We map a
 * "retention factor" onto a sane minute band [baseMin, baseMax].
 */
/**
 * Average session length via Little's Law — the identity real analytics use:
 *   average concurrent users (L) = arrival rate (λ) × average time in system (W)
 * so   W ≈ L / λ  =  CCU / (new visits per minute).
 *
 * Both inputs are REAL measured values (live CCU + 24h visit delta), so this
 * varies genuinely per game instead of clustering at a flat number. Clamped to
 * a sane band. `stickiness` only nudges the result when we have enough history.
 */
export function estimateSessionMinutes(opts: {
  playing: number;
  visitsPerDay: number; // new visits in the last 24h (>=0)
  stickiness?: number; // avg/peak ratio, 0–1 (minor blend)
  snapshotCount?: number;
}): number {
  const { playing, visitsPerDay, stickiness, snapshotCount } = opts;
  const s = config.sessionEstimate;
  if (playing <= 0) return 0;

  const arrivalsPerMin = visitsPerDay > 0 ? visitsPerDay / 1440 : 0;
  // Little's Law core. If we have no visit velocity yet, fall back to baseline.
  let minutes = arrivalsPerMin > 0 ? playing / arrivalsPerMin : s.avgSessionMinutes;

  // Light blend with stickiness once enough history exists (stickier ⇒ longer).
  if ((snapshotCount ?? 0) >= s.minSnapshotsForStickiness && stickiness != null) {
    minutes = minutes * (0.85 + 0.3 * stickiness);
  }

  // Clamp to a believable band.
  minutes = Math.max(s.minSessionMinutes, Math.min(s.maxSessionMinutes, minutes));
  return Math.round(minutes * 10) / 10;
}

/** Coarse confidence in an estimate, by how much history backs it. */
export function confidenceLevel(snapshotCount: number): "low" | "medium" | "high" {
  if (snapshotCount >= 48) return "high"; // ~4h+ at 5-min cadence
  if (snapshotCount >= 12) return "medium";
  return "low";
}

/**
 * Daily-earnings estimate. Returns both gross Robux/day and net USD/day.
 * Always labelled "est." in the UI.
 *
 * Model: daily monetised actions scale with concurrent players (CCU drives
 * spend) and with how long players stay (longer sessions ⇒ more purchases).
 * We multiply by the average gamepass basket value, net the 30% fee, and
 * convert to USD via the DevEx rate. A small visit-based floor captures
 * one-time purchases on first play.
 */
export function estimateDailyEarnings(opts: {
  playing: number;
  visitsPerDay: number;
  gamepassPrices: number[];
  sessionMinutes?: number;
  genre?: string | null;
}): { robuxPerDay: number; usdPerDay: number } {
  const { playing, visitsPerDay, gamepassPrices, sessionMinutes, genre } = opts;
  const e = config.earnings;
  if (playing <= 0) return { robuxPerDay: 0, usdPerDay: 0 };

  // Longer sessions ⇒ more spend. Normalise around a 20-min baseline.
  const sessionFactor = sessionMinutes ? Math.min(2.5, sessionMinutes / 20) : 1;
  // Per-genre monetisation multiplier (default 1.0).
  const genreMult = (genre && e.genreMultipliers[genre]) || 1;

  // Base ARPDAU model — works for every game, no gamepass list required.
  let grossRobux =
    (playing * e.robuxPerCcuPerDay * sessionFactor + visitsPerDay * e.robuxPerVisit) * genreMult;

  // If we DO have gamepass prices, blend in a basket-driven component so games
  // with pricey passes read a little higher.
  if (gamepassPrices.length) {
    const avgPrice = gamepassPrices.reduce((a, b) => a + b, 0) / gamepassPrices.length;
    const basketSales = playing * e.salesPerCcuPerDay * sessionFactor;
    grossRobux += basketSales * avgPrice;
  }

  const netRobux = afterTax(grossRobux);
  return { robuxPerDay: Math.round(grossRobux), usdPerDay: robuxToUsd(netRobux) };
}

/** Back-compat shim used by older call sites — returns USD/day only. */
export function estimateDailyEarningsUsd(opts: {
  playing: number;
  visits: number;
  gamepassPrices: number[];
}): number {
  return estimateDailyEarnings({
    playing: opts.playing,
    visitsPerDay: opts.visits * config.earnings.visitsConversion * 0.0001,
    gamepassPrices: opts.gamepassPrices,
  }).usdPerDay;
}

/**
 * Hype score: flags small games growing fast. 0–100ish.
 * growthPct24h is the % change in CCU vs ~24h ago.
 */
export function hypeScore(playing: number, growthPct24h: number): number {
  if (playing > config.hype.smallGameCcuCeiling) return 0;
  if (growthPct24h < config.hype.minGrowthPct24h) return 0;
  // reward growth, lightly reward being tiny (more runway)
  const smallnessBoost =
    1 + (config.hype.smallGameCcuCeiling - playing) / config.hype.smallGameCcuCeiling;
  return Math.round(Math.min(100, growthPct24h * 0.5 * smallnessBoost));
}
