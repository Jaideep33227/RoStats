"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TimeSeriesChart } from "@/components/charts/time-series-chart";

type Pt = {
  t: number;
  price: number | null;
  favorites: number | null;
  rap: number | null;
  lowestResalePrice: number | null;
  numSellers: number | null;
};

export function UgcCharts({ history, isLimited }: { history: Pt[]; isLimited: boolean }) {
  return (
    <Tabs defaultValue="favorites">
      <TabsList>
        <TabsTrigger value="favorites">Favorites</TabsTrigger>
        <TabsTrigger value="price">Price</TabsTrigger>
        {isLimited && <TabsTrigger value="rap">RAP</TabsTrigger>}
        {isLimited && <TabsTrigger value="sellers">Sellers</TabsTrigger>}
      </TabsList>
      <TabsContent value="favorites">
        <TimeSeriesChart data={history} dataKey="favorites" label="Favorites" color="hsl(280 70% 65%)" />
      </TabsContent>
      <TabsContent value="price">
        <TimeSeriesChart data={history} dataKey="price" label="Price (R$)" color="hsl(152 70% 50%)" />
      </TabsContent>
      {isLimited && (
        <TabsContent value="rap">
          <TimeSeriesChart data={history} dataKey="rap" label="Recent Average Price (R$)" color="hsl(38 92% 55%)" />
        </TabsContent>
      )}
      {isLimited && (
        <TabsContent value="sellers">
          <TimeSeriesChart data={history} dataKey="numSellers" label="Sellers" color="hsl(210 90% 60%)" />
        </TabsContent>
      )}
    </Tabs>
  );
}
