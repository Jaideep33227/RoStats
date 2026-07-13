import * as React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn, pct } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function ChangeBadge({
  value,
  className,
  suffix = "%",
}: {
  value: number | null | undefined;
  className?: string;
  suffix?: string;
}) {
  if (value == null || !isFinite(value))
    return <span className={cn("text-muted-foreground", className)}>—</span>;
  const up = value > 0.0001;
  const down = value < -0.0001;
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 tnum font-medium",
        up && "text-emerald-400",
        down && "text-red-400",
        !up && !down && "text-muted-foreground",
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {suffix === "%" ? pct(value) : `${value > 0 ? "+" : ""}${value}${suffix}`}
    </span>
  );
}

export function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-2xl font-semibold tnum", accent && "text-primary")}>
        {value}
      </div>
      {sub != null && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </Card>
  );
}

export function SectionTitle({
  title,
  href,
  action,
}: {
  title: string;
  href?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {action}
      {href && (
        <a href={href} className="text-sm text-primary hover:underline">
          View all →
        </a>
      )}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <Card className="flex flex-col items-center justify-center gap-1 p-10 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </Card>
  );
}
