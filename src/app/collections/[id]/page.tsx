import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trash2 } from "lucide-react";
import { RemoveItemButton } from "./remove-item-button";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const collectionId = Number(id);
  if (!Number.isFinite(collectionId)) notFound();

  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    include: { items: { orderBy: { id: "desc" } } },
  });
  if (!collection) notFound();

  const gameIds = collection.items
    .filter((i) => i.refType === "game")
    .map((i) => i.refId);
  const ugcIds = collection.items
    .filter((i) => i.refType === "ugc")
    .map((i) => i.refId);

  const [games, ugcItems] = await Promise.all([
    gameIds.length
      ? prisma.game.findMany({ where: { universeId: { in: gameIds } } })
      : [],
    ugcIds.length
      ? prisma.ugcItem.findMany({ where: { assetId: { in: ugcIds } } })
      : [],
  ]);

  const gameMap = new Map(games.map((g) => [g.universeId.toString(), g]));
  const ugcMap = new Map(ugcItems.map((i) => [i.assetId.toString(), i]));

  const gameItems = collection.items
    .filter((i) => i.refType === "game")
    .map((i) => ({ item: i, game: gameMap.get(i.refId.toString()) }))
    .filter((x) => x.game != null);
  const ugcItemsList = collection.items
    .filter((i) => i.refType === "ugc")
    .map((i) => ({ item: i, ugc: ugcMap.get(i.refId.toString()) }))
    .filter((x) => x.ugc != null);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/collections">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{collection.name}</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="muted">{collection.kind}</Badge>
            {collection.items.length} items
          </div>
        </div>
      </div>

      {collection.items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">This collection is empty.</p>
          <Link href="/games" className="mt-2 inline-block text-sm text-primary hover:underline">
            Browse games →
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {gameItems.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">Games</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {gameItems.map(({ item, game }) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                    {game?.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={game.iconUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link href={`/games/${item.refId}`} className="truncate text-sm font-medium hover:underline">
                        {game?.name ?? `Game ${item.refId}`}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {game?.genre ?? "game"}
                      </div>
                    </div>
                    <RemoveItemButton collectionId={collectionId} itemId={item.id} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {ugcItemsList.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">Items</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ugcItemsList.map(({ item, ugc }) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                    {ugc?.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ugc.iconUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link href={`/ugc/${item.refId}`} className="truncate text-sm font-medium hover:underline">
                        {ugc?.name ?? `Item ${item.refId}`}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {ugc?.price != null ? `${ugc.price.toLocaleString()} R$` : ""}
                        {ugc?.isLimited && <Badge variant="muted" className="ml-1">Limited</Badge>}
                      </div>
                    </div>
                    <RemoveItemButton collectionId={collectionId} itemId={item.id} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}