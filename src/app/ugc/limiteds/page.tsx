import { getLimitedRows } from "@/lib/queries-ugc";
import { LimitedsTable } from "@/components/limiteds-table";
import { EmptyState } from "@/components/common";
import { RefreshButton } from "@/components/refresh-button";

export const dynamic = "force-dynamic";

export default async function LimitedsPage() {
  const rows = await getLimitedRows();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Limiteds & Values</h1>
          <p className="text-sm text-muted-foreground">
            Rolimons-style value list — value, demand, trend, RAP, projected/rare flags, and best deals.
          </p>
        </div>
        <RefreshButton scope="ugc" label="Refresh UGC" />
      </div>
      {rows.length ? (
        <LimitedsTable rows={rows} />
      ) : (
        <EmptyState
          title="No limiteds tracked yet"
          hint="The collector pulls limited resale data hourly. Let it run, or hit Refresh UGC, then check back."
        />
      )}
    </div>
  );
}
