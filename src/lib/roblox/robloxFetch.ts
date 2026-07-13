import { config } from "@/config";

// ---------------------------------------------------------------------------
// Outbound request queue (concurrency cap + tiny delay) — polite scraping.
// ---------------------------------------------------------------------------
class Semaphore {
  private active = 0;
  private waiters: (() => void)[] = [];
  constructor(private readonly max: number) {}

  async acquire() {
    if (this.active < this.max) {
      this.active++;
      return;
    }
    await new Promise<void>((resolve) => this.waiters.push(resolve));
    this.active++;
  }
  release() {
    this.active--;
    const next = this.waiters.shift();
    if (next) next();
  }
}

const semaphore = new Semaphore(config.http.concurrency);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Simple in-memory TTL cache. Each process (site / collector) has its own.
// ---------------------------------------------------------------------------
type CacheEntry = { value: unknown; expires: number };
const cache = new Map<string, CacheEntry>();

function cacheGet<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}
function cacheSet(key: string, value: unknown, ttl: number) {
  cache.set(key, { value, expires: Date.now() + ttl });
}

// ---------------------------------------------------------------------------
// Endpoint health stats (per label) — powers the /health page.
// ---------------------------------------------------------------------------
export interface FetchStat {
  ok: number;
  fail: number;
  lastStatus: number;
  lastError?: string;
  viaProxy: number;
  lastAt: number;
}
const fetchStats = new Map<string, FetchStat>();

function recordStat(label: string, ok: boolean, status: number, viaProxy: boolean, err?: string) {
  const s =
    fetchStats.get(label) ?? { ok: 0, fail: 0, lastStatus: 0, viaProxy: 0, lastAt: 0 };
  if (ok) s.ok++;
  else {
    s.fail++;
    s.lastError = err;
  }
  if (viaProxy) s.viaProxy++;
  s.lastStatus = status;
  s.lastAt = Date.now();
  fetchStats.set(label, s);
}

export function getFetchStats(): Record<string, FetchStat> {
  return Object.fromEntries(fetchStats);
}

// ---------------------------------------------------------------------------
// CSRF token cache (per host). Roblox returns it on a 403 to a state-changing
// request; we capture and resend it.
// ---------------------------------------------------------------------------
let csrfToken: string | null = null;

function toProxy(url: string): string {
  return url.replace(
    new RegExp(`(^https?://[^/]*?)${config.directHost.replace(".", "\\.")}`),
    `$1${config.proxyHost}`,
  );
}

function looksBlocked(status: number, body: string): boolean {
  if (status === 403 || status === 429) return true;
  if (status >= 500) return true;
  // Roblox "Trust check failed" sometimes comes back 200/400 with this text.
  return /trust check failed|challenge|cloudflare/i.test(body);
}

export interface RobloxFetchOptions {
  method?: "GET" | "POST";
  body?: unknown;
  ttl?: number; // cache GETs for this many ms (0 = no cache)
  // Force proxy from the start (some endpoints always block direct).
  preferProxy?: boolean;
  label?: string; // for logging
}

export interface RobloxResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  viaProxy: boolean;
  error?: string;
}

/**
 * Resilient Roblox fetch:
 *  - queue + concurrency cap + delay
 *  - GET response caching by URL+body
 *  - direct host first, automatic roproxy fallback on block
 *  - CSRF capture/retry for POST
 *  - exponential backoff on 429/5xx
 *  - never throws; returns a structured result and logs failures
 */
export async function robloxFetch<T = unknown>(
  url: string,
  opts: RobloxFetchOptions = {},
): Promise<RobloxResult<T>> {
  const method = opts.method ?? "GET";
  const cacheKey =
    method === "GET" ? url : `${method}:${url}:${JSON.stringify(opts.body ?? null)}`;
  const ttl = opts.ttl ?? 0;

  if (method === "GET" && ttl > 0) {
    const cached = cacheGet<RobloxResult<T>>(cacheKey);
    if (cached) return cached;
  }

  await semaphore.acquire();
  try {
    if (config.http.minDelayMs) await sleep(config.http.minDelayMs);

    let useProxy = opts.preferProxy ?? false;
    let lastStatus = 0;
    let lastErr = "";

    for (let attempt = 0; attempt <= config.http.maxRetries; attempt++) {
      const target = useProxy ? toProxy(url) : url;
      const headers: Record<string, string> = {
        "User-Agent": config.http.userAgent,
        Accept: "application/json",
      };
      // Attach the Open Cloud API key only on official cloud endpoints.
      if (config.openCloud.hasKey && url.includes("apis.roblox.com/cloud")) {
        headers["x-api-key"] = config.openCloud.apiKey;
      }
      if (method === "POST") {
        headers["Content-Type"] = "application/json";
        if (csrfToken) headers["X-CSRF-TOKEN"] = csrfToken;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.http.timeoutMs);
      try {
        const res = await fetch(target, {
          method,
          headers,
          body: method === "POST" ? JSON.stringify(opts.body ?? {}) : undefined,
          signal: controller.signal,
        });
        clearTimeout(timer);
        lastStatus = res.status;

        // Capture CSRF token whenever Roblox hands one out.
        const tok = res.headers.get("x-csrf-token");
        if (tok) {
          csrfToken = tok;
          // A 403 purely for a missing CSRF token: retry immediately, same host.
          if (res.status === 403 && method === "POST" && attempt === 0) {
            continue;
          }
        }

        const text = await res.text();

        if (res.ok) {
          let data: T | null = null;
          try {
            data = text ? (JSON.parse(text) as T) : null;
          } catch {
            data = text as unknown as T;
          }
          const result: RobloxResult<T> = {
            ok: true,
            status: res.status,
            data,
            viaProxy: useProxy,
          };
          if (opts.label) recordStat(opts.label, true, res.status, useProxy);
          if (method === "GET" && ttl > 0) cacheSet(cacheKey, result, ttl);
          return result;
        }

        // Not ok -> decide whether to flip to proxy and/or back off.
        if (looksBlocked(res.status, text)) {
          if (!useProxy) {
            useProxy = true; // flip to mirror and retry without counting as backoff
            continue;
          }
          if (res.status === 429 || res.status >= 500) {
            await sleep(config.http.backoffBaseMs * Math.pow(2, attempt));
            continue;
          }
        }

        lastErr = `HTTP ${res.status} ${text.slice(0, 160)}`;
        // Non-retryable (e.g. 400/404) — give up.
        break;
      } catch (e) {
        clearTimeout(timer);
        lastErr = e instanceof Error ? e.message : String(e);
        // network/timeout: try proxy, then back off
        if (!useProxy) {
          useProxy = true;
          continue;
        }
        await sleep(config.http.backoffBaseMs * Math.pow(2, attempt));
      }
    }

    // 404 = "entity has none of X" (e.g. no gamepasses), 403 on /servers = auth required.
    // 400 on /resale-data = Roblox asset doesn't exist or isn't limited-edition — expected.
    const quiet =
      lastStatus === 404 ||
      (lastStatus === 403 && url.includes("/servers/")) ||
      (lastStatus === 400 && url.includes("/resale-data"));
    if (opts.label) recordStat(opts.label, false, lastStatus, useProxy, lastErr);
    if (!quiet) {
      console.warn(
        `[robloxFetch] FAILED ${opts.label ?? ""} ${url} :: ${lastStatus} ${lastErr}`,
      );
    }
    return { ok: false, status: lastStatus, data: null, viaProxy: useProxy, error: lastErr };
  } finally {
    semaphore.release();
  }
}

/** Convenience: returns data or null. */
export async function robloxGet<T>(url: string, ttl = 0, label?: string) {
  const r = await robloxFetch<T>(url, { ttl, label });
  return r.ok ? r.data : null;
}
