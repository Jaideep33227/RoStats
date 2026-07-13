import Link from "next/link";
import { getCreatorLeaderboard } from "@/lib/queries-v2";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common";
import { compactNumber, usd } from "@/lib/utils";
import { Users2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const creators = await getCreatorLeaderboard(100);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Users2 className="h-6 w-6 text-primary" /> Players & Creators
        </h1>
        <p className="text-sm text-muted-foreground">
          Biggest developers and groups by total reach across the games we track.
        </p>
      </div>
      {creators.length ? (
        <div className="space-y-1">
          {creators.map((c, i) => (
            <Link
              key={c.creatorId}
              href={c.creatorType === "Group" ? `/groups/${c.creatorId}` : `/creators/${c.creatorId}`}
              className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/50"
            >
              <span className="w-8 text-right tnum text-sm text-muted-foreground">#{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="truncate text-sm font-medium">{c.name}</span>{" "}
                <Badge variant="muted" className="ml-1">{c.creatorType}</Badge>
              </span>
              <span className="w-24 text-right tnum text-sm font-semibold text-primary">{compactNumber(c.totalCcu)} CCU</span>
              <span className="hidden w-24 text-right tnum text-sm text-muted-foreground sm:block">{compactNumber(c.totalVisits)} visits</span>
              <span className="hidden w-16 text-right tnum text-sm text-muted-foreground md:block">{c.gameCount} games</span>
              <span className="hidden w-24 text-right tnum text-sm md:block">{usd(c.totalEarnings)}/d</span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="No creators yet" hint="Run the collector to populate game + creator data." />
      )}
    </div>
  );
}
