import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getGameHistory, getGameUpdateEvents } from "@/lib/queries";
import {
  getLatestServerSnap,
  getGameBadgesLocal,
  getMetaHistory,
  getEngagementStats,
  getUpdateFrequency,
} from "@/lib/queries-v2";
import { GameCharts } from "@/components/charts/game-charts";
import { StatTile, ChangeBadge } from "@/components/common";
import { WatchStar } from "@/components/watch-star";
import { NotesAndTags } from "@/components/notes-tags";
import { StatCardButton } from "@/components/stat-card-button";
import { EstValue, DataTag } from "@/components/data-tag";
import { extractKeywords } from "@/lib/keywords";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  compactNumber,
  fullNumber,
  usd,
  robux,
  likeRatio,
  timeAgo,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ universeId: string }>;
}) {
  const { universeId } = await params;
  const id = Number(universeId);
  if (!Number.isFinite(id)) notFound();

  const game = await prisma.game.findUnique({ where: { universeId: BigInt(id) } });
  if (!game) notFound();

  const [latest, peak, history, events, gamepasses, serverSnap, badges, metaHistory, engagement, updateFreq] =
    await Promise.all([
      prisma.gameSnapshot.findFirst({
        where: { gameId: BigInt(id) },
        orderBy: { takenAt: "desc" },
      }),
      prisma.gameSnapshot.aggregate({
        where: { gameId: BigInt(id) },
        _max: { playing: true, visits: true },
      }),
      getGameHistory(id),
      getGameUpdateEvents(id),
      prisma.gamepass.findMany({ where: { gameId: BigInt(id) }, orderBy: { price: "desc" } }),
      getLatestServerSnap(id),
      getGameBadgesLocal(id),
      getMetaHistory(id),
      getEngagementStats(id),
      getUpdateFrequency(id),
    ]);

  const dayAgo = await prisma.gameSnapshot.findFirst({
    where: { gameId: BigInt(id), takenAt: { lte: new Date(Date.now() - 24 * 3600 * 1000) } },
    orderBy: { takenAt: "desc" },
  });
  const change24h =
    dayAgo && dayAgo.playing > 0 && latest
      ? ((latest.playing - dayAgo.playing) / dayAgo.playing) * 100
      : null;

  const snapshotCount = await prisma.gameSnapshot.count({ where: { gameId: BigInt(id) } });

  const lr = latest ? likeRatio(latest.upVotes, latest.downVotes) : null;
  const creatorHref =
    game.creatorId != null
      ? game.creatorType === "Group"
        ? `/groups/${game.creatorId}`
        : `/creators/${game.creatorId}`
      : null;

  const totalPassRevenueRobux = gamepasses.reduce((s, g) => s + (g.price ?? 0), 0);

  // v2 flags
  let devices: string[] = [];
  try {
    if (game.devices) devices = JSON.parse(game.devices);
  } catch {}

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        {game.iconUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={game.iconUrl} alt={game.name} className="h-24 w-24 rounded-xl object-cover" />
        )}
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{game.name}</h1>
            {game.genre && <Badge variant="secondary">{game.genre}</Badge>}
            {latest?.rankOverall && <Badge>Rank #{latest.rankOverall}</Badge>}
            {game.isVr && <Badge variant="muted">VR</Badge>}
            {game.hasVoiceChat && <Badge variant="muted">Voice Chat</Badge>}
            {game.isPaidAccess && <Badge variant="warning">Paid Access {game.price ? robux(game.price) : ""}</Badge>}
            {game.ageRating && <Badge variant="muted">{game.ageRating}</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            by{" "}
            {creatorHref ? (
              <Link href={creatorHref} className="text-primary hover:underline">
                {game.creatorName}
              </Link>
            ) : (
              game.creatorName
            )}
            {game.updated && <> · updated {timeAgo(game.updated)}</>}
            {devices.length > 0 && <> · {devices.join(", ")}</>}
          </p>
          {game.description && (
            <p className="mt-2 max-w-3xl whitespace-pre-line text-sm text-muted-foreground line-clamp-4">
              {game.description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <WatchStar kind="game" refId={id} label={game.name} />
            <StatCardButton
              title={game.name}
              subtitle={game.creatorName ? `by ${game.creatorName}` : undefined}
              filename={`rostats-${id}`}
              stats={[
                { label: "Players (CCU)", value: compactNumber(latest?.playing ?? 0) },
                { label: "Peak CCU", value: compactNumber(peak._max.playing ?? 0) },
                { label: "Visits", value: compactNumber(Number(latest?.visits ?? 0)) },
                { label: "Like ratio", value: lr != null ? `${lr.toFixed(0)}%` : "—" },
                { label: "Session (est.)", value: latest?.sessionMinutes != null ? `${latest.sessionMinutes.toFixed(0)}m` : "—" },
                { label: "Est. $/day", value: latest && latest.estEarnings > 0 ? usd(latest.estEarnings) : "—" },
              ]}
            />
            <Link
              href={`https://www.roblox.com/games/${game.rootPlaceId ?? ""}`}
              target="_blank"
              className="text-sm text-primary hover:underline"
            >
              Open on Roblox →
            </Link>
          </div>
        </div>
      </div>

      {/* notes & tags */}
      <NotesAndTags refType="game" refId={id} />

      {/* big stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label={<>Playing<DataTag kind="real" /></>}
          value={compactNumber(latest?.playing ?? 0)}
          sub={<ChangeBadge value={change24h} />}
          accent
        />
        <StatTile label="Peak CCU" value={compactNumber(peak._max.playing ?? 0)} />
        <StatTile label={<>Visits<DataTag kind="real" /></>} value={compactNumber(Number(latest?.visits ?? 0))} sub={fullNumber(Number(latest?.visits ?? 0))} />
        <StatTile label={<>Favorites<DataTag kind="real" /></>} value={compactNumber(latest?.favorites ?? 0)} />
        <StatTile
          label="Like ratio"
          value={lr != null ? `${lr.toFixed(1)}%` : "—"}
          sub={latest ? `${compactNumber(latest.upVotes)} / ${compactNumber(latest.downVotes)}` : undefined}
        />
        <StatTile
          label="Est. $/day"
          value={
            latest && latest.estEarnings > 0 ? <EstValue confidence={snapshotCount}>{usd(latest.estEarnings)}</EstValue> : "—"
          }
          sub={latest && latest.estEarningsRobux > 0 ? robux(latest.estEarningsRobux) + "/day" : "gamepass-based"}
        />
      </div>

      {/* v2: engagement row */}
      {engagement && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          <StatTile label="Avg CCU (24h)" value={compactNumber(engagement.avg)} />
          <StatTile
            label="Stickiness"
            value={`${engagement.stickiness}%`}
            sub="avg / peak"
          />
          <StatTile
            label="Session"
            value={
              latest?.sessionMinutes != null ? (
                <EstValue confidence={snapshotCount}>{`~${latest.sessionMinutes.toFixed(0)} min`}</EstValue>
              ) : (
                `~${engagement.estSessionMin} min`
              )
            }
            sub="Little's Law"
          />
          <StatTile
            label="Update freq"
            value={updateFreq.avgDaysBetween != null ? `~${updateFreq.avgDaysBetween}d` : "—"}
            sub={`${updateFreq.count} updates tracked`}
          />
          {serverSnap && (
            <>
              <StatTile label="Servers" value={compactNumber(serverSnap.serverCount)} />
              <StatTile
                label="Avg fill"
                value={`${(serverSnap.avgFillRate * 100).toFixed(0)}%`}
                sub={`${compactNumber(serverSnap.totalPlaying)} playing`}
              />
            </>
          )}
          {engagement.hasAnomaly && (
            <StatTile
              label="⚠ Anomaly"
              value={`±${engagement.maxHourlyChange}%`}
              sub="1h CCU change"
              accent
            />
          )}
        </div>
      )}

      {/* charts */}
      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <GameCharts history={history} events={events} />
        </CardContent>
      </Card>

      {/* v2: Badges section */}
      {badges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Badges ({badges.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {badges
                .sort((a, b) => a.winRate - b.winRate)
                .map((b) => (
                  <div key={b.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                    {b.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.iconUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{b.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.winRate.toFixed(1)}% win rate · {compactNumber(b.awarded)} awarded · {compactNumber(b.pastDay)}/day
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold tnum">{b.winRate.toFixed(1)}%</div>
                      <div className="text-[10px] text-muted-foreground">win rate</div>
                    </div>
                  </div>
                ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Sorted by win rate (rarest first). Win rate = % of all players who earned each badge.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* gamepasses */}
        <Card>
          <CardHeader>
            <CardTitle>
              Gamepasses{" "}
              <span className="text-sm font-normal text-muted-foreground">
                ({gamepasses.length})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {gamepasses.length ? (
              <ul className="divide-y divide-border">
                {gamepasses.map((g) => (
                  <li key={g.id.toString()} className="flex items-center justify-between py-2">
                    <span className="truncate text-sm">{g.name}</span>
                    <span className="tnum text-sm text-muted-foreground">{robux(g.price)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                No gamepasses recorded (only fetched for games above 200 CCU).
              </p>
            )}
            {totalPassRevenueRobux > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Combined gamepass catalog value: {robux(totalPassRevenueRobux)}. Revenue shown is an estimate.
              </p>
            )}
          </CardContent>
        </Card>

        {/* update events + meta changes */}
        <Card>
          <CardHeader>
            <CardTitle>Update history</CardTitle>
          </CardHeader>
          <CardContent>
            {(events.length > 0 || metaHistory.length > 1) ? (
              <ul className="max-h-72 space-y-2 overflow-auto">
                {events.length > 0 && [...events].reverse().map((e, i) => (
                  <li key={`ev-${i}`} className="flex items-center gap-2 text-sm">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span className="text-muted-foreground">{timeAgo(e.t)}</span>
                    <span>{e.note}</span>
                  </li>
                ))}
                {metaHistory.filter((m) => m.changeType && m.changeType !== "initial").map((m) => (
                  <li key={m.id} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 h-2 w-2 rounded-full bg-blue-400" />
                    <div>
                      <span className="text-muted-foreground">{timeAgo(m.takenAt)}</span>
                      <span className="ml-1">{m.changeType === "name" ? "Name changed" : m.changeType === "description" ? "Description changed" : m.changeType === "icon" ? "Icon changed" : "Multiple changes"}</span>
                      {m.changeType === "name" && m.name && (
                        <span className="ml-1 text-xs text-muted-foreground">→ "{m.name}"</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                No updates detected yet — these appear when the game's update timestamp or metadata changes.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* v2: Description SEO / keywords */}
      {game.description && (
        <Card>
          <CardHeader>
            <CardTitle>Description keywords</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {extractKeywords(game.description).map((kw, i) => (
                <Badge key={i} variant="muted">{kw}</Badge>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Top keywords extracted from the game description — useful for discoverability/SEO.
            </p>
          </CardContent>
        </Card>
      )}

      {/* v2: Icon/thumbnail gallery over time */}
      {metaHistory.filter((m) => m.iconUrl).length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Icon history</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 overflow-x-auto">
              {metaHistory
                .filter((m) => m.iconUrl)
                .reduce<typeof metaHistory>((acc, m) => {
                  if (!acc.length || acc[acc.length - 1].iconUrl !== m.iconUrl) acc.push(m);
                  return acc;
                }, [])
                .map((m) => (
                  <div key={m.id} className="shrink-0 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.iconUrl!} alt="" className="h-20 w-20 rounded-lg object-cover" />
                    <div className="mt-1 text-[10px] text-muted-foreground">{timeAgo(m.takenAt)}</div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

