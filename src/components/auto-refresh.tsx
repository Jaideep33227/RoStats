"use client";
import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * Re-renders the current page's server components on an interval so tables,
 * rails and leaderboards reflect the collector's per-minute writes without a
 * manual reload. Pauses while the tab is hidden to save work.
 */
export function AutoRefresh({ intervalMs = 60_000 }: { intervalMs?: number }) {
  const router = useRouter();

  React.useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = setInterval(tick, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, intervalMs]);

  return null;
}
