import Link from "next/link";
import { getGameRows } from "@/lib/queries";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChangeBadge, EmptyState } from "@/components/common";
import { compactNumber, usd } from "@/lib/utils";
import { Crosshair } from "lucide-react";

export const dynamic = "force-dynamic";

/**
 * Acquisition scout: a composite "worth a look" score combining fast growth,
 * strong like-ratio, and not-yet-huge CCU (more upside). Surfaces games that
 * an investor/dev might want to study or acquire before they blow up.
 */
export default async function ScoutPage() {
  const rows = await getGameRows();

  const scored = rows
    .map((r) => {
      const growth = Math.max(0, r.change24hPct ?? 0); // %
      const like = r.likeRatio ?? 0; // 0–100
      const votes = r.upVotes + r.downVotes;
      // upside: smaller games score higher (log-damped)
      const upside = r.playing > 0 ? Math.max(0, 4 - Math.log10(r.playing)) : 0; // ~4 at 1, ~0 at 10k+
      const credibility = Math.min(1, votes / 500);
      const score =
        (growth * 0.6 + (like - 70) * 0.8 + upside * 12 + r.hype * 0.5) * (0.4 + 0.6 * credibility);
      return { ...r, score: Math.round(score) };
    })
    .filter((r) => r.score > 0 && (r.likeRatio ?? 0) >= 70)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Crosshair className="h-6 w-6 text-primary" /> Acquisition Scout
        </h1>
        <p className="text-sm text-muted-foreground">
          A composite of growth, like-ratio, hype and upside (smaller = more runway). Surfaces games
          worth studying before they blow up. Score is heuristic — labeled est.
        </p>
      </div>

      {scored.length ? (
        <div className="space-y-1">
          {scored.map((r, i) => (
            <Link
              key={r.universeId}
              href={`/games/${r.universeId}`}
              className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/50"
            >
              <span className="w-8 text-right tnum text-sm text-muted-foreground">#{i + 1}</span>
              {r.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.iconUrl} alt="" className="h-9 w-9 rounded-md object-cover" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{r.creatorName}</span>
              </span>
              <Badge variant="default" className="tnum">Score {r.score}</Badge>
              <span className="hidden w-20 text-right tnum text-sm sm:block">{compactNumber(r.playing)} CCU</span>
              <span className="hidden w-16 text-right sm:block"><ChangeBadge value={r.change24hPct} className="justify-end text-xs" /></span>
              <span className="hidden w-14 text-right tnum text-sm text-emerald-400 md:block">
                {r.likeRatio != null ? `${r.likeRatio.toFixed(0)}%` : "—"}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="No candidates yet" hint="Needs a few collector passes to compute growth + ratios." />
      )}
    </div>
  );
}
