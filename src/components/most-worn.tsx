"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { compactNumber } from "@/lib/utils";

export type WornItem = {
  assetId: number;
  wearCount: number;
  name: string;
  assetType: string | null;
  iconUrl: string | null;
  avatarUrl?: string | null;
};

export function MostWorn({ items }: { items: WornItem[] }) {
  const [type, setType] = React.useState("all");
  const types = React.useMemo(
    () => [...new Set(items.map((i) => i.assetType).filter(Boolean))].sort() as string[],
    [items],
  );
  const filtered = type === "all" ? items : items.filter((i) => i.assetType === type);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-52">
            <SelectValue placeholder="Item type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All item types</SelectItem>
            {types.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{filtered.length} items</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {filtered.map((it, i) => (
          <Link key={it.assetId} href={`/ugc/${it.assetId}`}>
            <Card className="overflow-hidden transition-colors hover:border-primary/50">
              <div className="relative aspect-[3/4] w-full bg-muted/30 p-2 flex items-center justify-center">
                {(it.avatarUrl || it.iconUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={it.avatarUrl || it.iconUrl!}
                    alt={it.name}
                    className="h-full w-full object-contain"
                  />
                )}
                <span className="absolute left-1.5 top-1.5 rounded-md bg-background/80 px-1.5 text-xs font-medium tnum">
                  #{i + 1}
                </span>
              </div>
              <div className="p-2.5">
                <div className="truncate text-sm font-medium">{it.name}</div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="truncate">{it.assetType ?? ""}</span>
                  <span className="tnum">{compactNumber(it.wearCount)} wearing</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
