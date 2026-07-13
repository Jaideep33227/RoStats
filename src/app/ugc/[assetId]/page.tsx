import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUgcHistory, getWornWith, getAvatarsWearing } from "@/lib/queries-ugc";
import { UgcCharts } from "@/components/charts/ugc-charts";
import { StatTile } from "@/components/common";
import { WatchStar } from "@/components/watch-star";
import { NotesAndTags } from "@/components/notes-tags";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { compactNumber, robux } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function UgcDetailPage({
  params,
}: {
  params: Promise<{ assetId: string }>;
}) {
  const { assetId } = await params;
  const id = Number(assetId);
  if (!Number.isFinite(id)) notFound();

  const item = await prisma.ugcItem.findUnique({ where: { assetId: BigInt(id) } });
  if (!item) notFound();

  const [latest, history, wornWith, wearing] = await Promise.all([
    prisma.ugcSnapshot.findFirst({ where: { itemId: BigInt(id) }, orderBy: { takenAt: "desc" } }),
    getUgcHistory(id),
    getWornWith(id, 12),
    getAvatarsWearing(id, 18),
  ]);

  // v2: bundle breakdown
  let bundleItems: { assetId: number; name: string; iconUrl: string | null }[] = [];
  if (item.bundleItemIds) {
    try {
      const ids = JSON.parse(item.bundleItemIds) as number[];
      const items = await prisma.ugcItem.findMany({
        where: { assetId: { in: ids.map((i) => BigInt(i)) } },
      });
      bundleItems = items.map((i) => ({
        assetId: Number(i.assetId),
        name: i.name,
        iconUrl: i.iconUrl,
      }));
    } catch {}
  }

  // v2: similar items (same assetType, closest price)
  let similar: { assetId: number; name: string; iconUrl: string | null; price: number | null }[] = [];
  if (item.assetType) {
    const sameType = await prisma.ugcItem.findMany({
      where: {
        assetType: item.assetType,
        assetId: { not: item.assetId },
      },
      take: 12,
      orderBy: { lastSeenAt: "desc" },
    });
    similar = sameType.map((i) => ({
      assetId: Number(i.assetId),
      name: i.name,
      iconUrl: i.iconUrl,
      price: i.price,
    }));
  }

  const creatorHref =
    item.creatorId != null
      ? item.creatorType === "Group"
        ? `/groups/${item.creatorId}`
        : `/creators/${item.creatorId}`
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="mx-auto w-full max-w-xs">
          <Card className="overflow-hidden">
            <div className="aspect-square w-full bg-muted">
              {item.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.iconUrl} alt={item.name} className="h-full w-full object-contain" />
              )}
            </div>
          </Card>
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{item.name}</h1>
            {item.assetType && <Badge variant="secondary">{item.assetType}</Badge>}
            {item.isLimited && <Badge variant="warning">Limited</Badge>}
            {item.rare && <Badge variant="danger">Rare</Badge>}
            {item.projected && <Badge variant="success">Projected ↑</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            by{" "}
            {creatorHref ? (
              <Link href={creatorHref} className="text-primary hover:underline">
                {item.creatorName}
              </Link>
            ) : (
              item.creatorName ?? "Unknown"
            )}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Price" value={latest?.price != null ? robux(latest.price) : "—"} accent />
            <StatTile label="Favorites" value={compactNumber(latest?.favorites ?? 0)} />
            {item.isLimited && <StatTile label="RAP" value={latest?.rap != null ? robux(latest.rap) : "—"} />}
            {item.isLimited && (
              <StatTile label="Lowest resale" value={latest?.lowestResalePrice != null ? robux(latest.lowestResalePrice) : "—"} />
            )}
            {item.isLimited && <StatTile label="Sellers" value={compactNumber(latest?.numSellers ?? 0)} />}
            {latest?.salesEstimate != null && (
              <StatTile label="Sales (est.)" value={compactNumber(latest.salesEstimate)} sub="estimate" />
            )}
            {/* v2: value/demand/trend */}
            {item.value && <StatTile label="Value (est.)" value={item.value} sub="estimate" />}
            {item.demand && <StatTile label="Demand (est.)" value={item.demand} sub="estimate" />}
            {item.trend && <StatTile label="Trend (est.)" value={item.trend} sub="estimate" />}
          </div>
          <div className="mt-4 flex gap-2">
            <WatchStar kind="ugc" refId={id} label={item.name} />
            <Link
              href={`https://www.roblox.com/catalog/${id}`}
              target="_blank"
              className="text-sm text-primary hover:underline"
            >
              Buy on Roblox →
            </Link>
          </div>
        </div>
      </div>

      <NotesAndTags refType="ugc" refId={id} />

      {/* v2: Outfit recreator — shopping list */}
      {wearing.length > 0 && wornWith.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Outfit Recreator — Shopping List</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-muted-foreground">
              Items commonly paired with <strong>{item.name}</strong>. Click any item to view details or buy the original.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {/* The current item */}
              <div className="rounded-lg border-2 border-primary/50 p-2 text-center">
                {item.iconUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.iconUrl} alt="" className="mx-auto h-16 w-16 object-contain" />
                )}
                <div className="mt-1 truncate text-xs font-medium">{item.name}</div>
                <div className="text-[10px] text-muted-foreground">{item.price != null ? robux(item.price) : "—"}</div>
              </div>
              {wornWith.map((w) => (
                <Link key={w.assetId} href={`/ugc/${w.assetId}`} className="rounded-lg border border-border p-2 text-center hover:border-primary/50">
                  {w.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.iconUrl} alt="" className="mx-auto h-16 w-16 object-contain" />
                  )}
                  <div className="mt-1 truncate text-xs font-medium">{w.name}</div>
                  <div className="text-[10px] text-muted-foreground">{w.count} wear together</div>
                </Link>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              This is NOT a clone tool. These are the original items — click to view/buy on Roblox.
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <UgcCharts history={history} isLimited={item.isLimited} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Commonly worn with</CardTitle>
          </CardHeader>
          <CardContent>
            {wornWith.length ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {wornWith.map((w) => (
                  <Link key={w.assetId} href={`/ugc/${w.assetId}`} className="group">
                    <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                      {w.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={w.iconUrl} alt={w.name} className="h-full w-full object-contain" />
                      ) : null}
                    </div>
                    <div className="mt-1 truncate text-xs group-hover:text-primary">{w.name}</div>
                    <div className="text-[11px] text-muted-foreground">{w.count} together</div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Not enough avatar-sample data yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Avatars wearing this</CardTitle>
          </CardHeader>
          <CardContent>
            {wearing.length ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {wearing.map((u) => (
                  <Link key={u.userId} href={`/users/${u.userId}`} className="group text-center">
                    <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                      {u.fullBodyUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.fullBodyUrl} alt="" className="h-full w-full object-contain" />
                      ) : null}
                    </div>
                    <div className="mt-1 truncate text-[11px] group-hover:text-primary">
                      {u.username ?? u.userId}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No sampled avatars currently wear this item.
              </p>
            )}
            <p className="mt-3 text-[11px] text-muted-foreground">
              Based on a sample of avatars, not all of Roblox.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* v2: Bundle breakdown */}
      {bundleItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Bundle contents ({bundleItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
              {bundleItems.map((bi) => (
                <Link key={bi.assetId} href={`/ugc/${bi.assetId}`} className="group text-center">
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                    {bi.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={bi.iconUrl} alt="" className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11px] group-hover:text-primary">{bi.name}</div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* v2: Similar items */}
      {similar.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Similar items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
              {similar.map((s) => (
                <Link key={s.assetId} href={`/ugc/${s.assetId}`} className="group text-center">
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                    {s.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.iconUrl} alt="" className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11px] group-hover:text-primary">{s.name}</div>
                  <div className="text-[10px] text-muted-foreground">{s.price != null ? robux(s.price) : ""}</div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
