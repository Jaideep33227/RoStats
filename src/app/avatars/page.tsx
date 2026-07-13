import { prisma } from "@/lib/prisma";
import { getLatestSampledAvatars, getMostWornItems, getPopularLooks } from "@/lib/queries-ugc";
import { EmptyState, StatTile } from "@/components/common";
import { RefreshButton } from "@/components/refresh-button";
import { compactNumber } from "@/lib/utils";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MostWorn } from "@/components/most-worn";
import { PopularLooks } from "@/components/popular-looks";

export const dynamic = "force-dynamic";

export default async function AvatarsPage() {
  const [worn, popularLooks, sampledAvatars, userCount, outfitCount, sampledUsers] = await Promise.all([
    getMostWornItems(120),
    getPopularLooks(30),
    getLatestSampledAvatars(60),
    prisma.robloxUser.count(),
    prisma.outfitSnapshot.count(),
    prisma.robloxUser.count({ where: { lastSampledAt: { not: null } } }),
  ]);
  const knownWorn = worn.filter((w) => w.known);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Avatars & Outfits</h1>
          <p className="text-sm text-muted-foreground">
            What sampled avatars are wearing right now. This is a sample of {compactNumber(sampledUsers)}{" "}
            avatars, not all of Roblox.
          </p>
        </div>
        <RefreshButton scope="avatars" label="Sample more" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Users in population" value={compactNumber(userCount)} />
        <StatTile label="Avatars sampled" value={compactNumber(sampledUsers)} accent />
        <StatTile label="Outfit snapshots" value={compactNumber(outfitCount)} />
        <StatTile label="Latest Avatars" value={compactNumber(sampledAvatars.length)} />
      </div>

      <Tabs defaultValue="popular-outfits" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="popular-outfits">Popular Outfits ({popularLooks.length})</TabsTrigger>
          <TabsTrigger value="most-worn">Most-worn Items</TabsTrigger>
          <TabsTrigger value="sampled">Sampled Avatars ({sampledAvatars.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="popular-outfits" className="space-y-4">
          <div>
            <h2 className="mb-3 text-lg font-semibold">Popular Outfit Looks</h2>
            <p className="mb-4 text-xs text-muted-foreground">
              These are the most common clothing and accessory combinations worn by Roblox users in our sampled population.
            </p>
            <PopularLooks looks={popularLooks} />
          </div>
        </TabsContent>

        <TabsContent value="most-worn" className="space-y-4">
          <div>
            <h2 className="mb-3 text-lg font-semibold">Most-worn Items</h2>
            <p className="mb-4 text-xs text-muted-foreground">
              Click on any item to view its details, price charts, and the list of user avatars wearing it.
            </p>
            {knownWorn.length ? (
              <MostWorn items={knownWorn} />
            ) : (
              <EmptyState
                title="No items ranked yet"
                hint="Sample more avatars or let the collector run to compile wear trends."
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="sampled">
          <div>
            <h2 className="mb-4 text-lg font-semibold">Latest Sampled Avatars</h2>
            {sampledAvatars.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {sampledAvatars.map((user) => (
                  <Link key={user.userId} href={`/users/${user.userId}`} className="group">
                    <Card className="glass glass-hover overflow-hidden transition-all duration-300 hover:border-primary/50 flex flex-col items-center p-3 text-center h-full">
                      <div className="relative aspect-[3/4] w-full bg-muted/20 rounded-xl overflow-hidden flex items-center justify-center p-2">
                        {user.fullBodyUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={user.fullBodyUrl}
                            alt={user.username}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="h-16 w-16 text-muted-foreground/45" />
                        )}
                      </div>
                      <div className="mt-3 w-full min-w-0">
                        <div className="truncate text-sm font-semibold">{user.displayName}</div>
                        <div className="truncate text-xs text-muted-foreground">@{user.username}</div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No avatar sample yet"
                hint="The collector samples avatars continuously. Hit 'Sample more' or let it run."
              />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

