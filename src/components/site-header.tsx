import Link from "next/link";
import { Activity } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { RefreshButton } from "@/components/refresh-button";
import { EstimateToggle } from "@/components/estimate-toggle";
import { MainNav, MobileNav } from "@/components/main-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50">
      <div className="container flex h-14 items-center gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent-blue text-primary-foreground shadow-lg shadow-primary/30">
            <Activity className="h-4 w-4" />
          </span>
          <span className="hidden gradient-text text-lg font-extrabold tracking-tight sm:inline">
            RoStats
          </span>
        </Link>
        <MainNav />
        <div className="ml-auto flex flex-1 items-center justify-end gap-2">
          <div className="hidden flex-1 justify-end md:flex">
            <GlobalSearch />
          </div>
          <RefreshButton scope="games" />
          <EstimateToggle />
          <ThemeToggle />
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
