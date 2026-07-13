import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getHiddenGems, getTrendingSearches } from "@/lib/queries-v2";
import { getGameRows } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common";
import { compactNumber } from "@/lib/utils";
import { Compass, Shuffle, Search, Sparkles, ThumbsUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const [gems, trending, rows] = await Promise.all([
    getHiddenGems(24),
    getTrendingSearches(10),
    getGameRows(),
  ]);

  // New & noteworthy: games first seen in last 48h
  const now = Date.now();
  const newGames = rows
    .filter((r) => r.isNew && r.playing > 10)
    .sort((a, b) => b.playing - a.playing)
    .slice(0, 12);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Compass className="h-6 w-6 text-primary" /> Discovery
          </h1>
          <p className="text-sm text-muted-foreground">
            Find your next favorite game. Hidden gems, roulette, trending searches.
          </p>
        </div>
        <Button asChild variant="outline" size="lg">
          <Link href="/discover/roulette">
            <Shuffle /> Random Game
          </Link>
        </Button>
      </div>

      {/* Hidden gems */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" /> Hidden Gems
          </CardTitle>
        </CardHeader>
        <CardContent>
          {gems.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {gems.map((g) => (
                <Link key={g.universeId} href={`/games/${g.universeId}`}>
                  <div className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50">
                    {g.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.iconUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{g.name}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="tnum">{compactNumber(g.playing)} CCU</span>
                        <span className="flex items-center gap-0.5 text-emerald-400">
                          <ThumbsUp className="h-3 w-3" /> {g.likeRatio.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No hidden gems found" hint="Let the collector run longer to build up enough data." />
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            High like-ratio (&gt;85%) but low CCU (&lt;500) — undiscovered good games.
          </p>
        </CardContent>
      </Card>

      {/* New & noteworthy */}
      {newGames.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>New & Noteworthy Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {newGames.map((g) => (
                <Link key={g.universeId} href={`/games/${g.universeId}`}>
                  <div className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50">
                    {g.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.iconUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{g.name}</div>
                      <div className="text-xs text-muted-foreground tnum">{compactNumber(g.playing)} playing</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trending searches */}
      {trending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-4 w-4" /> Trending Searches
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {trending.map((s) => (
                <Badge key={s.query} variant="secondary">
                  {s.query} ({s.count})
                </Badge>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Based on your own search history (last 7 days).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
