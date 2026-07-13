import { getGameRows } from "@/lib/queries";
import { GamesTable } from "@/components/games-table";
import { EmptyState } from "@/components/common";

export const dynamic = "force-dynamic";

export default async function GamesPage() {
  const rows = await getGameRows();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">All Games</h1>
        <p className="text-sm text-muted-foreground">
          Every tracked game, fully sortable and filterable. Nothing gated.
        </p>
      </div>
      {rows.length ? (
        <GamesTable rows={rows} />
      ) : (
        <EmptyState title="No games yet" hint="Run the collector to populate data." />
      )}
    </div>
  );
}
