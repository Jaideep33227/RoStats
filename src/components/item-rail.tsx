"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { compactNumber, robux } from "@/lib/utils";

export interface ItemCardData {
  assetId: number;
  name: string;
  assetType?: string | null;
  iconUrl?: string | null;
  price?: number | null;
  isLimited?: boolean;
  caption?: string | null;
}

export function ItemRail({
  title,
  href,
  items,
}: {
  title: string;
  href?: string;
  items: ItemCardData[];
}) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = React.useState(false);
  const [showRight, setShowRight] = React.useState(false);

  const updateArrows = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setShowLeft(el.scrollLeft > 8);
    setShowRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
  }, []);

  React.useEffect(() => {
    updateArrows();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [updateArrows]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -340 : 340, behavior: "smooth" });
  };

  if (!items.length) return null;

  return (
    <section className="group/rail relative">
      <div className="flex items-center justify-between mb-3">
        <SectionTitle title={title} href={href} />
        {href && (
          <a href={href} className="text-xs text-primary hover:underline opacity-0 group-hover/rail:opacity-100 transition-opacity">
            View all →
          </a>
        )}
      </div>

      <div className="relative">
        <button
          onClick={() => scroll("left")}
          className={`absolute left-0 top-0 bottom-6 z-10 flex items-center justify-center w-8 bg-gradient-to-r from-background to-transparent pl-1 transition-opacity duration-200 ${showLeft ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border/50 bg-card/90 backdrop-blur shadow-md hover:border-primary/40 hover:bg-card">
            <ChevronLeft className="h-3.5 w-3.5" />
          </div>
        </button>
        <button
          onClick={() => scroll("right")}
          className={`absolute right-0 top-0 bottom-6 z-10 flex items-center justify-center w-8 bg-gradient-to-l from-background to-transparent pr-1 transition-opacity duration-200 ${showRight ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border/50 bg-card/90 backdrop-blur shadow-md hover:border-primary/40 hover:bg-card">
            <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-2 scroll-fade-x"
          onScroll={updateArrows}
        >
          {items.map((it) => (
            <Link key={it.assetId} href={`/ugc/${it.assetId}`} className="shrink-0">
              <Card className="w-40 overflow-hidden transition-all duration-200 hover:border-primary/50 hover:shadow-card-glow hover:-translate-y-0.5">
                <div className="relative aspect-square w-full bg-muted">
                  {it.iconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.iconUrl} alt={it.name} className="h-full w-full object-contain" />
                  )}
                  {it.isLimited && (
                    <Badge variant="warning" className="absolute left-1.5 top-1.5">
                      Limited
                    </Badge>
                  )}
                </div>
                <div className="p-2.5">
                  <div className="truncate text-sm font-medium">{it.name}</div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="truncate">{it.assetType ?? ""}</span>
                    <span className="tnum">
                      {it.caption ?? (it.price != null ? robux(it.price) : "")}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}