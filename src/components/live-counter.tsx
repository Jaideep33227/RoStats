"use client";
import * as React from "react";

/**
 * Animated, "live"-feeling number. On mount it counts up from a lower value to
 * `value`; optionally it then drifts by a tiny random amount each second so the
 * hero feels alive between collector updates (the underlying real value only
 * changes when the collector writes a fresh snapshot — the drift is cosmetic
 * and stays within ±driftPct of the real value).
 */
export function LiveCounter({
  value,
  drift = false,
  driftPct = 0.001,
  className,
  format = (n: number) => Math.round(n).toLocaleString(),
}: {
  value: number;
  drift?: boolean;
  driftPct?: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const [display, setDisplay] = React.useState(value);
  const rafRef = React.useRef<number | null>(null);

  // count-up animation when `value` changes
  React.useEffect(() => {
    const from = display;
    const to = value;
    const dur = 800;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // cosmetic drift
  React.useEffect(() => {
    if (!drift) return;
    const id = setInterval(() => {
      const span = Math.max(1, value * driftPct);
      setDisplay(value + (Math.random() - 0.5) * 2 * span);
    }, 1000);
    return () => clearInterval(id);
  }, [drift, value, driftPct]);

  return <span className={className}>{format(display)}</span>;
}
