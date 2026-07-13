"use client";
import * as React from "react";
import { useHideEstimates } from "@/lib/use-estimates";
import { cn } from "@/lib/utils";
import { confidenceLevel } from "@/lib/estimates";

export function DataTag({ kind, confidence, className }: { kind: "real" | "est"; confidence?: number; className?: string }) {
  const conf = confidence != null ? confidenceLevel(confidence) : null;
  return (
    <span className="ml-1 inline-flex items-center gap-0.5 align-middle">
      <span
        className={cn(
          "inline-flex items-center rounded px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
          kind === "real"
            ? "bg-emerald-500/15 text-emerald-400"
            : "bg-amber-500/15 text-amber-400",
          className,
        )}
        title={kind === "real" ? "Real — straight from Roblox's API" : "Estimated — modeled, not published by Roblox"}
      >
        {kind}
      </span>
      {conf && kind === "est" && (
        <span
          className={cn(
            "inline-flex items-center rounded px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
            conf === "high"
              ? "bg-emerald-500/10 text-emerald-500"
              : conf === "medium"
                ? "bg-amber-500/10 text-amber-500"
                : "bg-red-500/10 text-red-400",
          )}
          title={`Confidence: ${conf} (${confidence} snapshots)`}
        >
          {conf}
        </span>
      )}
    </span>
  );
}

export function EstValue({ confidence, children }: { confidence?: number; children: React.ReactNode }) {
  const [hide] = useHideEstimates();
  if (hide) return <span className="text-muted-foreground">— hidden</span>;
  return (
    <span>
      {children}
      <DataTag kind="est" confidence={confidence} />
    </span>
  );
}
