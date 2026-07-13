import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/common";
import { compactNumber, usd, robux } from "@/lib/utils";

type GameRow = {
  universeId: number;
  name: string;
  iconUrl: string | null;
  genre: string | null;
  playing: number;
  visits: number;
  estEarnings: number;
};
type ItemRow = {
  assetId: number;
  name: string;
  assetType: string | null;
  iconUrl: string | null;
  price: number | null;
  isLimited: boolean;
};

export function Portfolio({
  gameRows,
  itemRows,
  totalCcu,
  totalVisits,
  totalEarnings,
}: {
  gameRows: GameRow[];
  itemRows: ItemRow[];
  totalCcu: number;
  totalVisits: number;
  totalEarnings: number;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Games" value={gameRows.length} />
        <StatTile label="Total CCU" value={compactNumber(totalCcu)} accent />
        <StatTile label="Total visits" value={compactNumber(totalVisits)} />
        <StatTile label="Est. $/day" value={totalEarnings > 0 ? usd(totalEarnings) : "—"} sub="estimate" />
      </div>

      {gameRows.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Games</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {gameRows.map((g) => (
              <Link key={g.universeId} href={`/games/${g.universeId}`}>
                <Card className="flex items-center gap-3 p-3 transition-colors hover:border-primary/50">
                  {g.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.iconUrl} alt="" className="h-12 w-12 rounded-md object-cover" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{g.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {compactNumber(g.playing)} playing
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {itemRows.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">UGC items</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
            {itemRows.map((it) => (
              <Link key={it.assetId} href={`/ugc/${it.assetId}`}>
                <Card className="overflow-hidden transition-colors hover:border-primary/50">
                  <div className="relative aspect-square w-full bg-muted">
                    {it.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.iconUrl} alt="" className="h-full w-full object-contain" />
                    )}
                    {it.isLimited && (
                      <Badge variant="warning" className="absolute left-1 top-1">
                        Ltd
                      </Badge>
                    )}
                  </div>
                  <div className="p-2">
                    <div className="truncate text-xs font-medium">{it.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {it.price != null ? robux(it.price) : it.assetType}
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {gameRows.length === 0 && itemRows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nothing tracked for this creator yet. They may not have any games/items in the tracked
          set.
        </p>
      )}
    </div>
  );
}
