import { getKeywordTrends, getGenreStats } from "@/lib/queries-v2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common";
import { compactNumber } from "@/lib/utils";
import { Search, Tag } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function KeywordExplorerPage() {
  const [keywords, genres] = await Promise.all([getKeywordTrends(80), getGenreStats()]);
  const maxCcu = keywords[0]?.ccu ?? 1;
  const totalGenreCcu = genres.reduce((s, g) => s + g.ccu, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Search className="h-6 w-6 text-primary" /> Keyword & Genre Trends
        </h1>
        <p className="text-sm text-muted-foreground">
          Which words and genres command the most concurrent players across tracked games — useful
          for spotting what themes are hot.
        </p>
      </div>

      {keywords.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-4 w-4" /> Top keywords by total CCU
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {keywords.map((k) => (
                <div key={k.keyword} className="flex items-center gap-3">
                  <span className="w-28 truncate text-sm font-medium">{k.keyword}</span>
                  <div className="flex-1">
                    <div className="h-4 rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary/70"
                        style={{ width: `${Math.max((k.ccu / maxCcu) * 100, 1)}%` }}
                      />
                    </div>
                  </div>
                  <span className="w-20 text-right tnum text-sm">{compactNumber(k.ccu)}</span>
                  <span className="hidden w-20 text-right text-xs text-muted-foreground sm:block">
                    {k.games} games
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState title="Not enough data yet" hint="Let the collector index more games." />
      )}

      {genres.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Genre momentum</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {genres.slice(0, 24).map((g) => (
                <Badge key={g.genre} variant="secondary">
                  {g.genre} · {compactNumber(g.ccu)} CCU ·{" "}
                  {totalGenreCcu > 0 ? ((g.ccu / totalGenreCcu) * 100).toFixed(0) : 0}%
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
