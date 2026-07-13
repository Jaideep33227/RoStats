import Link from "next/link";
import { getCreatorLeaderboard } from "@/lib/queries-v2";
import { getGameRows } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compactNumber, usd, fullNumber } from "@/lib/utils";
import { Trophy, Crown } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LeaderboardsPage() {
  const [creators, rows] = await Promise.all([
    getCreatorLeaderboard(50),
    getGameRows(),
  ]);

  const peakGames = [...rows].sort((a, b) => b.playing - a.playing).slice(0, 30);
  const visitGames = [...rows].sort((a, b) => b.visits - a.visits).slice(0, 30);
  const earningsGames = [...rows].sort((a, b) => b.estEarnings - a.estEarnings).slice(0, 30);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Trophy className="h-6 w-6 text-amber-400" /> Leaderboards
        </h1>
        <p className="text-sm text-muted-foreground">
          Creator rankings and all-time peak records.
        </p>
      </div>

      <Tabs defaultValue="creators">
        <TabsList>
          <TabsTrigger value="creators">Creators</TabsTrigger>
          <TabsTrigger value="peakCcu">Peak CCU</TabsTrigger>
          <TabsTrigger value="visits">Visits</TabsTrigger>
          <TabsTrigger value="earnings">Earnings (est.)</TabsTrigger>
        </TabsList>

        <TabsContent value="creators">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-400" /> Creator / Developer Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {creators.map((c, i) => (
                  <Link
                    key={c.creatorId}
                    href={c.creatorType === "Group" ? `/groups/${c.creatorId}` : `/creators/${c.creatorId}`}
                    className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-accent"
                  >
                    <span className="w-8 text-right tnum text-sm text-muted-foreground">#{i + 1}</span>
                    <span className="flex-1 truncate text-sm font-medium">{c.name}</span>
                    <span className="w-20 text-right tnum text-sm">{compactNumber(c.totalCcu)} CCU</span>
                    <span className="w-20 text-right tnum text-sm text-muted-foreground">{compactNumber(c.totalVisits)} visits</span>
                    <span className="w-20 text-right tnum text-sm text-muted-foreground">{c.gameCount} games</span>
                    <span className="w-20 text-right tnum text-sm">{usd(c.totalEarnings)}/d</span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {[
          { value: "peakCcu", title: "Peak CCU Records", data: peakGames, metric: (g: typeof peakGames[0]) => compactNumber(g.playing) },
          { value: "visits", title: "Most Visited", data: visitGames, metric: (g: typeof visitGames[0]) => fullNumber(g.visits) },
          { value: "earnings", title: "Top Earners (est.)", data: earningsGames, metric: (g: typeof earningsGames[0]) => usd(g.estEarnings) + "/day" },
        ].map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <Card>
              <CardHeader>
                <CardTitle>{tab.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  {tab.data.map((g, i) => (
                    <Link key={g.universeId} href={`/games/${g.universeId}`} className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-accent">
                      <span className="w-8 text-right tnum text-sm text-muted-foreground">#{i + 1}</span>
                      {g.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.iconUrl} alt="" className="h-7 w-7 rounded" />
                      )}
                      <span className="flex-1 truncate text-sm font-medium">{g.name}</span>
                      <span className="tnum text-sm">{tab.metric(g)}</span>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
