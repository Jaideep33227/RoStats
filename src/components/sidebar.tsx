"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, Home, Trophy, TrendingUp, BarChart3, FolderHeart, Grid3x3,
  Users2, Crosshair, Search, Sparkles, Shirt, Gem, UserSquare2, Wand2,
  FileBarChart, Medal, Target, Calculator, Star, LayoutDashboard, Code2,
  HeartPulse, Info, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: React.ElementType };
type Section = { title?: string; items: Item[] };

const NAV: Section[] = [
  {
    items: [
      { href: "/", label: "Home", icon: Home },
      { href: "/connected", label: "Profile Tracker", icon: UserSquare2 },
    ]
  },
  {
    title: "Games",
    items: [
      { href: "/top", label: "Top", icon: Trophy },
      { href: "/trending", label: "Trending", icon: TrendingUp },
      { href: "/games", label: "Analyze", icon: BarChart3 },
      { href: "/collections", label: "Collections", icon: FolderHeart },
      { href: "/genres", label: "Genres", icon: Grid3x3 },
      { href: "/players", label: "Players", icon: Users2 },
      { href: "/scout", label: "Scout", icon: Crosshair },
      { href: "/explore/keywords", label: "Keywords", icon: Search },
      { href: "/discover", label: "Hidden Gems", icon: Sparkles },
    ],
  },
  {
    title: "UGC",
    items: [
      { href: "/ugc", label: "Catalog", icon: Shirt },
      { href: "/ugc/limiteds", label: "Limiteds", icon: Gem },
      { href: "/avatars", label: "Avatars", icon: UserSquare2 },
    ],
  },
  {
    title: "More",
    items: [
      { href: "/reports", label: "Reports", icon: FileBarChart },
      { href: "/leaderboards", label: "Leaderboards", icon: Medal },
      { href: "/predict", label: "Predict", icon: Target },
      { href: "/calculators", label: "Calculators", icon: Calculator },
      { href: "/watchlist", label: "Watchlist", icon: Star },
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/api-docs", label: "Local API", icon: Code2 },
      { href: "/health", label: "Health", icon: HeartPulse },
      { href: "/about-data", label: "About Data", icon: Info },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col overflow-y-auto border-r border-border bg-card/40 backdrop-blur-md px-3 py-4 lg:flex">
      <Link href="/" className="mb-5 flex items-center gap-2.5 px-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--primary))] text-primary-foreground">
          <Activity className="h-4 w-4" />
        </span>
        <span className="font-display text-xl font-bold tracking-tight">RoStats</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-5">
        {NAV.map((section, i) => (
          <div key={i}>
            {section.title && (
              <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {section.title}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {section.items.map((it) => {
                const active =
                  it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
                const Icon = it.icon;
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    className={cn("nav-item", active && "active")}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 truncate">{it.label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}