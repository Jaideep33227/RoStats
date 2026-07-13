import { getUgcRows } from "@/lib/queries-ugc";
import { UgcBrowser } from "@/components/ugc-browser";
import { EmptyState } from "@/components/common";
import { RefreshButton } from "@/components/refresh-button";

export const dynamic = "force-dynamic";

export default async function UgcPage() {
  const rows = await getUgcRows();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">UGC & Catalog</h1>
          <p className="text-sm text-muted-foreground">
            Browse catalog items, trending favorites, sales estimates and limited price movers.
          </p>
        </div>
        <RefreshButton scope="ugc" label="Refresh UGC" />
      </div>
      {rows.length ? (
        <UgcBrowser rows={rows} />
      ) : (
        <EmptyState
          title="No UGC yet"
          hint="Run the collector (UGC is collected every 30 min, or hit Refresh UGC)."
        />
      )}
    </div>
  );
}
