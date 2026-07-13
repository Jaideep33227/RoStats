import { getGameRows } from "@/lib/queries";
import { GamesTable } from "@/components/games-table";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/common";
import { compactNumber, robux } from "@/lib/utils";
import { GenreCharts } from "@/components/charts/genre-charts";

export const dynamic = "force-dynamic";

export default async function GenresPage() {
  const rows = await getGameRows();
  if (!rows.length)
    return <EmptyState title="No games yet" hint="Run the collector to populate data." />;

  const totalPlatformCcu = rows.reduce((sum, r) => sum + r.playing, 0);

  const byGenre = new Map<
    string,
    {
      count: number;
      ccu: number;
      earningsRobux: number;
      totalSession: number;
      sessionCount: number;
    }
  >();

  for (const r of rows) {
    const g = r.genre || "Unknown";
    const e = byGenre.get(g) ?? {
      count: 0,
      ccu: 0,
      earningsRobux: 0,
      totalSession: 0,
      sessionCount: 0,
    };
    e.count++;
    e.ccu += r.playing;
    e.earningsRobux += r.estEarningsRobux;
    if (r.sessionMinutes != null) {
      e.totalSession += r.sessionMinutes;
      e.sessionCount++;
    }
    byGenre.set(g, e);
  }

  const genreData = [...byGenre.entries()]
    .map(([genre, e]) => ({
      genre,
      count: e.count,
      ccu: e.ccu,
      earningsRobux: e.earningsRobux,
      avgSession: e.sessionCount > 0 ? e.totalSession / e.sessionCount : 18,
    }))
    .sort((a, b) => b.ccu - a.ccu);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Genre Analysis</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide market share, monetization, and retention metrics broken down by Roblox genres.
        </p>
      </div>

      {/* Visual Recharts Section */}
      <GenreCharts data={genreData} />

      {/* Genre Grid Breakdown */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {genreData.map((g) => {
          const share = totalPlatformCcu > 0 ? (g.ccu / totalPlatformCcu) * 100 : 0;
          return (
            <Card key={g.genre} className="p-4 flex flex-col justify-between h-32">
              <div>
                <div className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                  {g.genre}
                </div>
                <div className="mt-1 text-2xl font-bold tnum text-primary">
                  {compactNumber(g.ccu)}
                </div>
              </div>
              <div className="flex justify-between items-end text-xs text-muted-foreground">
                <span>{g.count} games</span>
                <span className="font-medium text-foreground">{share.toFixed(1)}% share</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Detail Breakdown Table */}
      <Card>
        <div className="p-5 border-b border-white/5">
          <h2 className="text-base font-semibold">Genre Performance Summary</h2>
        </div>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02] text-xs font-semibold text-muted-foreground uppercase">
                <th className="p-4">Genre</th>
                <th className="p-4 text-right">Games</th>
                <th className="p-4 text-right">Live CCU</th>
                <th className="p-4 text-right">CCU Share</th>
                <th className="p-4 text-right">Est. Daily Earnings</th>
                <th className="p-4 text-right">Avg Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {genreData.map((g) => {
                const share = totalPlatformCcu > 0 ? (g.ccu / totalPlatformCcu) * 100 : 0;
                return (
                  <tr key={g.genre} className="hover:bg-white/[0.01] transition-colors">
                    <td className="p-4 font-semibold">{g.genre}</td>
                    <td className="p-4 text-right tnum text-muted-foreground">{g.count}</td>
                    <td className="p-4 text-right tnum font-medium text-primary">
                      {compactNumber(g.ccu)}
                    </td>
                    <td className="p-4 text-right tnum text-muted-foreground">
                      {share.toFixed(1)}%
                    </td>
                    <td className="p-4 text-right tnum text-emerald-400">
                      {robux(g.earningsRobux)}
                    </td>
                    <td className="p-4 text-right tnum text-muted-foreground">
                      {g.avgSession.toFixed(1)} min
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Games Browser</h2>
        <GamesTable rows={rows} />
      </div>
    </div>
  );
}

