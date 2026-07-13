import "server-only";

/**
 * Tiny per-process TTL memoizer for expensive server-side reads. The collector
 * only updates the DB every few minutes, so caching aggregate queries for
 * 30–60s keeps navigation snappy without showing stale data.
 *
 * Wraps a zero-arg async function; the same wrapped fn shares one cache slot.
 */
export function memoizeTTL<T>(fn: () => Promise<T>, ttlMs: number): () => Promise<T> {
  let cache: { at: number; value: T } | null = null;
  let inflight: Promise<T> | null = null;
  return async () => {
    if (cache && Date.now() - cache.at < ttlMs) return cache.value;
    if (inflight) return inflight; // dedupe concurrent callers
    inflight = (async () => {
      try {
        const value = await fn();
        cache = { at: Date.now(), value };
        return value;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  };
}
