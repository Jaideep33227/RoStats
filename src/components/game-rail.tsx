"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SectionTitle } from "@/components/common";
import type { GameRow } from "@/lib/queries";
import { GameCardHover } from "@/components/game-card-hover";

type Metric = "ccu" | "change" | "rank" | "earnings" | "likes" | "visits" | "session";

export function GameRail({
  title,
  href,
  rows,
  metric = "ccu",
}: {
  title: string;
  href?: string;
  rows: GameRow[];
  metric?: Metric;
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

  if (!rows.length) return null;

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
        {/* left arrow */}
        <button
          onClick={() => scroll("left")}
          className={`absolute left-0 top-0 bottom-6 z-10 flex items-center justify-center w-8 bg-gradient-to-r from-background to-transparent pl-1 transition-opacity duration-200 ${showLeft ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border/50 bg-card/90 backdrop-blur shadow-md hover:border-primary/40 hover:bg-card">
            <ChevronLeft className="h-3.5 w-3.5" />
          </div>
        </button>

        {/* right arrow */}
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
          className="scroll-fade-x flex gap-3 overflow-x-auto pb-2"
          onScroll={updateArrows}
        >
          {rows.map((r) => (
            <GameCardHover key={r.universeId} r={r} metric={metric} />
          ))}
        </div>
      </div>
    </section>
  );
}