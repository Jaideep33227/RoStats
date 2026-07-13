"use client";
import * as React from "react";
import Link from "next/link";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";

type Item = { href: string; label: string };
type Group = { label: string; href?: string; items?: Item[] };

const NAV: Group[] = [
  { label: "Home", href: "/" },
  {
    label: "Games",
    items: [
      { href: "/games", label: "All Games" },
      { href: "/top", label: "Top" },
      { href: "/trending", label: "Trending" },
      { href: "/compare", label: "Analyze (Compare)" },
      { href: "/scout", label: "Acquisition Scout" },
      { href: "/explore/keywords", label: "Keyword & Genre Trends" },
      { href: "/genres", label: "Genres" },
      { href: "/players", label: "Players / Creators" },
      { href: "/discover", label: "Hidden Gems" },
      { href: "/collections", label: "Collections" },
    ],
  },
  {
    label: "UGC",
    items: [
      { href: "/ugc", label: "Catalog" },
      { href: "/ugc/limiteds", label: "Limiteds & Values" },
      { href: "/avatars", label: "Avatars & Outfits" },
    ],
  },
  {
    label: "More",
    items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/reports", label: "Reports" },
      { href: "/leaderboards", label: "Leaderboards" },
      { href: "/predict", label: "Predict" },
      { href: "/calculators", label: "Calculators" },
      { href: "/watchlist", label: "Watchlist" },
      { href: "/api-docs", label: "Local API" },
      { href: "/health", label: "Endpoint Health" },
      { href: "/settings", label: "Settings" },
      { href: "/about-data", label: "How numbers work" },
    ],
  },
];

export function MainNav() {
  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {NAV.map((g) =>
        g.items ? (
          <Dropdown.Root key={g.label}>
            <Dropdown.Trigger className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground">
              {g.label}
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content
                align="start"
                sideOffset={6}
                className="z-50 min-w-[12rem] overflow-hidden rounded-lg border border-border bg-card p-1 shadow-xl"
              >
                {g.items.map((it) => (
                  <Dropdown.Item key={it.href} asChild>
                    <Link
                      href={it.href}
                      className="block cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:bg-accent focus:bg-accent"
                    >
                      {it.label}
                    </Link>
                  </Dropdown.Item>
                ))}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        ) : (
          <Link
            key={g.label}
            href={g.href!}
            className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {g.label}
          </Link>
        ),
      )}
    </nav>
  );
}

const FLAT_LINKS: Item[] = [
  { href: "/games", label: "Games" },
  { href: "/trending", label: "Trending" },
  { href: "/ugc", label: "UGC" },
  { href: "/ugc/limiteds", label: "Limiteds" },
  { href: "/avatars", label: "Avatars" },
  { href: "/compare", label: "Analyze" },
  { href: "/discover", label: "Discover" },
  { href: "/reports", label: "Reports" },
  { href: "/leaderboards", label: "Leaders" },
  { href: "/predict", label: "Predict" },
  { href: "/calculators", label: "Calc" },
  { href: "/watchlist", label: "Watch" },
];

export function MobileNav() {
  return (
    <nav className="container flex items-center gap-1 overflow-x-auto pb-2 lg:hidden">
      {FLAT_LINKS.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
