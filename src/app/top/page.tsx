import { getGameRows } from "@/lib/queries";
import { GamesTable } from "@/components/games-table";
import { EmptyState } from "@/components/common";

export const dynamic = "force-dynamic";

const TITLES: Record<string, string> = {
  earnings: "Top by Estimated Earnings",
  likes: "Top by Likes",
  visits: "Top by Visits",
  ccu: "Top by CCU",
};

export default async function TopPage({
  searchParams,
}: {
  searchParams: Promise<{ by?: string }>;
}) {
  const { by = "ccu" } = await searchParams;
  const rows = await getGameRows();
  if (!rows.length)
    return <EmptyState title="No games yet" hint="Run the collector to populate data." />;

  const sorted = [...rows].sort((a, b) => {
    if (by === "earnings") return b.estEarnings - a.estEarnings;
    if (by === "likes") return (b.likeRatio ?? 0) - (a.likeRatio ?? 0);
    if (by === "visits") return b.visits - a.visits;
    return b.playing - a.playing;
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{TITLES[by] ?? TITLES.ccu}</h1>
      <GamesTable rows={sorted} />
    </div>
  );
}
