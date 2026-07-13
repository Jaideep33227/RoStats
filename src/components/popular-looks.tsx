"use client";
import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { compactNumber } from "@/lib/utils";
import { PopularLook } from "@/lib/queries-ugc";

export function PopularLooks({ looks }: { looks: PopularLook[] }) {
  if (!looks.length) {
    return (
      <div className="text-center p-8 border border-dashed rounded-xl text-muted-foreground text-sm">
        No popular outfit combinations calculated yet. Let the collector sample more avatars.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {looks.map((look, i) => (
        <Card key={look.key} className="glass overflow-hidden flex flex-col h-full hover:border-primary/40 transition-colors duration-300">
          <div className="flex flex-col sm:flex-row h-full">
            {/* Left side: Avatar render */}
            <div className="relative w-full sm:w-2/5 aspect-[3/4] sm:aspect-auto bg-muted/20 flex items-center justify-center p-2 border-b sm:border-b-0 sm:border-r border-border/40">
              {look.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={look.avatarUrl}
                  alt={`Popular Look #${i + 1}`}
                  className="h-full w-full object-contain max-h-[260px] sm:max-h-none"
                />
              ) : (
                <div className="h-16 w-16 text-muted-foreground/30 flex items-center justify-center">
                  No Render
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-md bg-primary/90 text-primary-foreground px-2 py-0.5 text-xs font-semibold shadow-sm">
                Rank #{i + 1}
              </span>
            </div>

            {/* Right side: Look details & items */}
            <div className="p-4 flex-1 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-bold text-sm tracking-tight truncate">
                    Popular Outfit {i + 1}
                  </h3>
                  <span className="shrink-0 bg-accent text-accent-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                    {compactNumber(look.wearCount)} wearing
                  </span>
                </div>

                <div className="text-xs text-muted-foreground mb-3 truncate">
                  Sample: {look.sampleUsers.slice(0, 2).join(", ")}
                  {look.sampleUsers.length > 2 && "..."}
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground/75">
                    Outfit Items ({look.items.length})
                  </div>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {look.items.map((it) => (
                      <Link
                        key={it.assetId}
                        href={`/ugc/${it.assetId}`}
                        className="flex items-center gap-2 p-1.5 rounded-md hover:bg-muted/40 transition-colors group min-w-0"
                      >
                        <div className="h-7 w-7 rounded bg-muted/65 overflow-hidden shrink-0 flex items-center justify-center border border-border/40">
                          {it.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={it.iconUrl} alt={it.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-[8px] text-muted-foreground">UGC</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium truncate group-hover:text-primary transition-colors">
                            {it.name}
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {it.assetType}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
