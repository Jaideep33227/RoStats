"use client";
import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TimeSeriesChart } from "@/components/charts/time-series-chart";

type Pt = {
  t: number;
  playing: number;
  visits: number;
  favorites: number;
  upVotes: number;
  downVotes: number;
  estEarnings: number;
  rankOverall: number | null;
};

export function GameCharts({
  history,
  events,
}: {
  history: Pt[];
  events: { t: number; note?: string | null }[];
}) {
  const likeData = history.map((h) => ({
    t: h.t,
    likeRatio:
      h.upVotes + h.downVotes > 0 ? (h.upVotes / (h.upVotes + h.downVotes)) * 100 : null,
  }));
  const rankData = history.map((h) => ({ t: h.t, rankOverall: h.rankOverall }));

  return (
    <Tabs defaultValue="ccu">
      <TabsList>
        <TabsTrigger value="ccu">CCU</TabsTrigger>
        <TabsTrigger value="visits">Visits</TabsTrigger>
        <TabsTrigger value="favorites">Favorites</TabsTrigger>
        <TabsTrigger value="likes">Likes %</TabsTrigger>
        <TabsTrigger value="rank">Rank</TabsTrigger>
      </TabsList>
      <TabsContent value="ccu">
        <TimeSeriesChart data={history} dataKey="playing" label="Concurrent players" events={events} forecast />
      </TabsContent>
      <TabsContent value="visits">
        <TimeSeriesChart data={history} dataKey="visits" label="Total visits" color="hsl(210 90% 60%)" events={events} />
      </TabsContent>
      <TabsContent value="favorites">
        <TimeSeriesChart data={history} dataKey="favorites" label="Favorites" color="hsl(280 70% 65%)" events={events} />
      </TabsContent>
      <TabsContent value="likes">
        <TimeSeriesChart data={likeData} dataKey="likeRatio" label="Like ratio %" color="hsl(152 70% 50%)" events={events} />
      </TabsContent>
      <TabsContent value="rank">
        <TimeSeriesChart data={rankData} dataKey="rankOverall" label="Overall rank (lower is better)" color="hsl(38 92% 55%)" events={events} />
      </TabsContent>
    </Tabs>
  );
}
