import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common";
import { timeAgo } from "@/lib/utils";
import { Activity } from "lucide-react";

export const dynamic = "force-dynamic";

type Stat = {
  ok: number;
  fail: number;
  lastStatus: number;
  lastError?: string;
  viaProxy: number;
  lastAt: number;
};

export default async function HealthPage() {
  const meta = await prisma.meta.findUnique({ where: { key: "fetchHealth" } });
  let stats: Record<string, Stat> = {};
  try {
    if (meta) stats = JSON.parse(meta.value);
  } catch {}

  const rows = Object.entries(stats)
    .map(([label, s]) => {
      const total = s.ok + s.fail;
      const rate = total > 0 ? (s.ok / total) * 100 : 0;
      return { label, ...s, total, rate };
    })
    .sort((a, b) => a.rate - b.rate);

  const healthy = rows.filter((r) => r.rate >= 95).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Activity className="h-6 w-6 text-primary" /> Endpoint Health
        </h1>
        <p className="text-sm text-muted-foreground">
          Live success rate of every Roblox endpoint the collector calls. When Roblox changes or
          blocks an endpoint, it shows up here first.
        </p>
      </div>

      {rows.length ? (
        <>
          <div className="text-sm text-muted-foreground">
            {healthy}/{rows.length} endpoints healthy ·{" "}
            {meta ? `updated ${timeAgo(new Date(Math.max(...rows.map((r) => r.lastAt))))}` : ""}
          </div>
          <div className="space-y-1">
            {rows.map((r) => (
              <Card key={r.label} className="flex items-center gap-3 p-3">
                <Badge
                  variant={r.rate >= 95 ? "success" : r.rate >= 60 ? "warning" : "danger"}
                  className="w-16 justify-center tnum"
                >
                  {r.rate.toFixed(0)}%
                </Badge>
                <span className="w-44 truncate font-mono text-sm">{r.label}</span>
                <span className="flex-1 text-xs text-muted-foreground">
                  {r.ok} ok · {r.fail} fail · {r.viaProxy} via proxy
                  {r.fail > 0 && r.lastError ? ` · last: ${r.lastError.slice(0, 60)}` : ""}
                </span>
                <span className="tnum text-xs text-muted-foreground">HTTP {r.lastStatus}</span>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title="No health data yet"
          hint="The collector records endpoint stats each games pass. Let it run one pass, then refresh."
        />
      )}
    </div>
  );
}
