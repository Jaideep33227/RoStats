import { getCreatorPortfolio } from "@/lib/queries-creator";
import { getGroupInfo } from "@/lib/roblox/api";
import { Portfolio } from "@/components/portfolio";
import { compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gid = Number(id);
  const [info, p] = await Promise.all([getGroupInfo(gid), getCreatorPortfolio(gid)]);
  const name = info?.name ?? p.creatorName;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{name}</h1>
        <p className="text-sm text-muted-foreground">
          Group portfolio
          {info?.memberCount != null && <> · {compactNumber(info.memberCount)} members</>}
        </p>
        {info?.description && (
          <p className="mt-2 max-w-3xl whitespace-pre-line text-sm text-muted-foreground line-clamp-3">
            {info.description}
          </p>
        )}
      </div>
      <Portfolio {...p} />
    </div>
  );
}
