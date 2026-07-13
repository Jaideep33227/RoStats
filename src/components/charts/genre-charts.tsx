"use client";
import * as React from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compactNumber, robux } from "@/lib/utils";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent-blue))",
  "hsl(var(--accent-violet))",
  "hsl(var(--accent-gold))",
  "hsl(var(--accent-fire))",
  "#a855f7",
  "#ec4899",
  "#3b82f6",
  "#14b8a6",
  "#f59e0b",
];

interface GenreData {
  genre: string;
  count: number;
  ccu: number;
  earningsRobux: number;
  avgSession: number;
}

export function GenreCharts({ data }: { data: GenreData[] }) {
  const pieData = React.useMemo(() => {
    const sorted = [...data].sort((a, b) => b.ccu - a.ccu);
    const top = sorted.slice(0, 5);
    const otherCcu = sorted.slice(5).reduce((sum, item) => sum + item.ccu, 0);
    if (otherCcu > 0) {
      top.push({
        genre: "Others",
        count: sorted.slice(5).reduce((sum, item) => sum + item.count, 0),
        ccu: otherCcu,
        earningsRobux: sorted.slice(5).reduce((sum, item) => sum + item.earningsRobux, 0),
        avgSession: sorted.slice(5).reduce((sum, item) => sum + item.avgSession, 0) / sorted.slice(5).length,
      });
    }
    return top.map((item) => ({ name: item.genre, value: item.ccu }));
  }, [data]);

  const barData = React.useMemo(() => {
    return [...data]
      .sort((a, b) => b.earningsRobux - a.earningsRobux)
      .slice(0, 8)
      .map((item) => ({
        name: item.genre,
        Earnings: item.earningsRobux,
        Session: Math.round(item.avgSession),
      }));
  }, [data]);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* CCU Share */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">CCU Market Share</CardTitle>
        </CardHeader>
        <CardContent className="flex h-[300px] items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(10, 15, 30, 0.9)",
                  borderColor: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "12px",
                  color: "#fff",
                }}
                formatter={(value: number) => [compactNumber(value), "Players Online"]}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                wrapperStyle={{ fontSize: "12px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Monetization & Playtime */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Top Genres by Daily Robux (est.)</CardTitle>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
              <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
              <YAxis
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                tickFormatter={(v) => compactNumber(v)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(10, 15, 30, 0.9)",
                  borderColor: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "12px",
                  color: "#fff",
                }}
                formatter={(value: number, name: string) => [
                  name === "Earnings" ? robux(value) : `${value} mins`,
                  name === "Earnings" ? "Est. Earnings" : "Avg Playtime",
                ]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Earnings" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Earnings" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
