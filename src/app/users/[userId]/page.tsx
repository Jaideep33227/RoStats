import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getUserInfo,
  getUserHeadshots,
  getUserAvatars,
  getCurrentlyWearing,
  getUserOutfits,
  getAssetThumbnails,
} from "@/lib/roblox/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function UserPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const id = Number(userId);
  if (!Number.isFinite(id)) notFound();

  const [info, heads, renders, worn, outfits] = await Promise.all([
    getUserInfo(id),
    getUserHeadshots([id]),
    getUserAvatars([id]),
    getCurrentlyWearing(id),
    getUserOutfits(id),
  ]);
  if (!info) notFound();

  // resolve worn item names/thumbs (DB first, thumbnails for the rest)
  const [knownItems, thumbs] = await Promise.all([
    prisma.ugcItem.findMany({ where: { assetId: { in: worn.map((w) => BigInt(w)) } } }),
    getAssetThumbnails(worn),
  ]);
  const nameMap = new Map(knownItems.map((i) => [Number(i.assetId), i.name]));

  // Inventory value (est.): sum RAP of worn items that are known limiteds.
  const wornLimiteds = knownItems.filter((i) => i.isLimited);
  let inventoryRap = 0;
  if (wornLimiteds.length) {
    const snapsRap = await prisma.ugcSnapshot.findMany({
      where: { itemId: { in: wornLimiteds.map((i) => i.assetId) } },
      distinct: ["itemId"],
      orderBy: [{ itemId: "asc" }, { takenAt: "desc" }],
      select: { rap: true, price: true },
    });
    inventoryRap = snapsRap.reduce((s, x) => s + (x.rap ?? x.price ?? 0), 0);
  }

  // worn-over-time history if we've sampled this user
  const snaps = await prisma.outfitSnapshot.findMany({
    where: { userId: BigInt(id) },
    orderBy: { takenAt: "desc" },
    take: 10,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {renders.get(id) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={renders.get(id)} alt="" className="h-40 w-40 rounded-xl bg-muted object-contain" />
        )}
        <div className="flex items-center gap-3">
          {heads.get(id) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heads.get(id)} alt="" className="h-14 w-14 rounded-full bg-muted" />
          )}
          <div>
            <h1 className="text-2xl font-bold">{info.displayName}</h1>
            <p className="text-sm text-muted-foreground">@{info.name}</p>
            <Link
              href={`https://www.roblox.com/users/${id}/profile`}
              target="_blank"
              className="text-sm text-primary hover:underline"
            >
              Open on Roblox →
            </Link>
            {inventoryRap > 0 && (
              <p className="mt-1 text-sm">
                <span className="text-muted-foreground">Worn limited value (est.):</span>{" "}
                <span className="font-semibold tnum text-primary">R$ {inventoryRap.toLocaleString()}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Currently wearing ({worn.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {worn.length ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-8">
              {worn.map((aid) => (
                <Link key={aid} href={`/ugc/${aid}`} className="group">
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                    {thumbs.get(aid) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbs.get(aid)} alt="" className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11px] group-hover:text-primary">
                    {nameMap.get(aid) ?? aid}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Nothing returned" hint="The avatar endpoint returned no worn items." />
          )}
        </CardContent>
      </Card>

      {outfits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Saved outfits ({outfits.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {outfits.map((o) => (
                <span key={o.id} className="rounded-full border border-border px-3 py-1 text-sm">
                  {o.name}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {snaps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Worn over time (sampled)</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {snaps.map((s) => {
                let count = 0;
                try {
                  count = (JSON.parse(s.wornAssetIds) as number[]).length;
                } catch {}
                return (
                  <li key={s.id} className="flex justify-between text-muted-foreground">
                    <span>{timeAgo(s.takenAt)}</span>
                    <span>{count} items</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
