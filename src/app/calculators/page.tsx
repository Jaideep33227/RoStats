"use client";
import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { config } from "@/config";
import { usdPerRobux, afterTax, beforeTax } from "@/lib/estimates";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TradeCalculator } from "@/components/trade-calculator";

const usdPerR = usdPerRobux();

function Field({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <Input
          value={value}
          inputMode="numeric"
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </div>
    </label>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="tnum font-semibold">{value}</span>
    </div>
  );
}

const fmtUsd = (n: number) =>
  new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
const fmtR = (n: number) => `R$ ${new Intl.NumberFormat("en").format(Math.round(n))}`;

export default function CalculatorsPage() {
  // DevEx
  const [robuxIn, setRobuxIn] = React.useState("100000");
  const robuxNum = Number(robuxIn) || 0;

  // Tax (both directions)
  const [grossPrice, setGrossPrice] = React.useState("1000");
  const grossNum = Number(grossPrice) || 0;
  const [netWanted, setNetWanted] = React.useState("700");
  const netNum = Number(netWanted) || 0;

  // Gamepass revenue
  const [gpPrice, setGpPrice] = React.useState("199");
  const [gpSales, setGpSales] = React.useState("500");
  const gpPriceNum = Number(gpPrice) || 0;
  const gpSalesNum = Number(gpSales) || 0;
  const gpGross = gpPriceNum * gpSalesNum;
  const gpNet = afterTax(gpGross);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Calculators</h1>
        <p className="text-sm text-muted-foreground">
          Pure math. DevEx rate ({config.devex.robuxPerBatch.toLocaleString()} R$ = $
          {config.devex.usdPerBatch}) and the {config.marketplaceFeeRate * 100}% marketplace fee are
          set in <code>config.ts</code>.
        </p>
      </div>

      <Tabs defaultValue="money">
        <TabsList>
          <TabsTrigger value="money">Robux / DevEx / Revenue</TabsTrigger>
          <TabsTrigger value="trade">Trade Calculator</TabsTrigger>
        </TabsList>
        <TabsContent value="trade">
          <TradeCalculator />
        </TabsContent>
        <TabsContent value="money">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>DevEx — Robux → USD</CardTitle>
            <CardDescription>Cash-out value of your Robux.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="Robux" value={robuxIn} onChange={setRobuxIn} suffix="R$" />
            <Result label="USD (DevEx)" value={fmtUsd(robuxNum * usdPerR)} />
            <Result label="Rate" value={`$${(usdPerR * 1000).toFixed(2)} / 1k R$`} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Marketplace tax</CardTitle>
            <CardDescription>30% fee, both directions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="List price" value={grossPrice} onChange={setGrossPrice} suffix="R$" />
            <Result label="You keep (after 30%)" value={fmtR(afterTax(grossNum))} />
            <Result label="≈ USD kept" value={fmtUsd(afterTax(grossNum) * usdPerR)} />
            <div className="my-2 border-t border-border" />
            <Field label="I want to net" value={netWanted} onChange={setNetWanted} suffix="R$" />
            <Result label="List price needed" value={fmtR(beforeTax(netNum))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gamepass revenue</CardTitle>
            <CardDescription>Price × sales → net after tax.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="Gamepass price" value={gpPrice} onChange={setGpPrice} suffix="R$" />
            <Field label="Sales" value={gpSales} onChange={setGpSales} />
            <Result label="Gross" value={fmtR(gpGross)} />
            <Result label="Net (after 30%)" value={fmtR(gpNet)} />
            <Result label="≈ USD (DevEx)" value={fmtUsd(gpNet * usdPerR)} />
          </CardContent>
        </Card>
      </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
