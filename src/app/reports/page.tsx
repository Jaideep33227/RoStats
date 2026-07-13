import Link from "next/link";
import { getWeeklyRecap, getGenreStats } from "@/lib/queries-v2";
import { getLatestGlobal as getGlobal } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatTile, ChangeBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { compactNumber, usd, pct } from "@/lib/utils";
import { BarChart3, Calendar, Globe } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [recap, genres, global] = await Promise.all([
    getWeeklyRecap(),
    getGenreStats(),
    getGlobal(),
  ]);

  const totalCcu = genres.reduce((s, g) => s + g.ccu, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BarChart3 className="h-6 w-6 text-primary" /> Reports
        </h1>
        <p className="text-sm text-muted-foreground">
          Weekly recaps, genre analysis, platform health.
        </p>
      </div>

      {/* Weekly Recap */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" /> Weekly Recap
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="New games this week" value={recap.newGames} accent />
            <StatTile label="Total tracked CCU" value={compactNumber(global.totalCCU)} />
            <StatTile label="Peak CCU" value={compactNumber(global.peakCCU)} />
            <StatTile label="Games tracked" value={global.trackedGames} />
          </div>

          {recap.topGainers.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Top gainers (7d CCU growth)</h3>
              <div className="space-y-1">
                {recap.topGainers.map((g) => (
                  <Link key={g.universeId} href={`/games/${g.universeId}`} className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent">
                    <div className="flex items-center gap-2">
                      {g.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.iconUrl} alt="" className="h-6 w-6 rounded" />
                      )}
                      <span className="text-sm">{g.name}</span>
                    </div>
                    <ChangeBadge value={g.changePct} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {recap.topEarners.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Top earners (est.)</h3>
              <div className="space-y-1">
                {recap.topEarners.map((g) => (
                  <Link key={g.universeId} href={`/games/${g.universeId}`} className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-accent">
                    <div className="flex items-center gap-2">
                      {g.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.iconUrl} alt="" className="h-6 w-6 rounded" />
                      )}
                      <span className="text-sm">{g.name}</span>
                    </div>
                    <span className="tnum text-sm">{usd(g.estEarnings)}/day</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Genre Market Share */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" /> Genre Market Share
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {genres.slice(0, 20).map((g) => {
              const pctVal = totalCcu > 0 ? (g.ccu / totalCcu) * 100 : 0;
              return (
                <div key={g.genre} className="flex items-center gap-3">
                  <span className="w-28 truncate text-sm font-medium">{g.genre}</span>
                  <div className="flex-1">
                    <div className="h-5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary/70"
                        style={{ width: `${Math.max(pctVal, 0.5)}%` }}
                      />
                    </div>
                  </div>
                  <span className="w-16 text-right tnum text-sm text-muted-foreground">
                    {pctVal.toFixed(1)}%
                  </span>
                  <span className="w-20 text-right tnum text-sm">{compactNumber(g.ccu)}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Share of total tracked CCU by genre. {genres.length} genres, {compactNumber(totalCcu)} total CCU.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
