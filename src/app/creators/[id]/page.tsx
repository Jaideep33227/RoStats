import { getCreatorPortfolio } from "@/lib/queries-creator";
import { Portfolio } from "@/components/portfolio";

export const dynamic = "force-dynamic";

export default async function CreatorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cid = Number(id);
  const p = await getCreatorPortfolio(cid);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{p.creatorName}</h1>
        <p className="text-sm text-muted-foreground">Creator portfolio · aggregate reach</p>
      </div>
      <Portfolio {...p} />
    </div>
  );
}
