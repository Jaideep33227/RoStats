import { GlobalSearch } from "@/components/global-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { RefreshButton } from "@/components/refresh-button";
import { EstimateToggle } from "@/components/estimate-toggle";
import { MobileNav } from "@/components/main-nav";

export function TopBar() {
  return (
    <div className="sticky top-0 z-30 border-b border-white/5 bg-background/60 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <div className="flex flex-1 justify-start">
          <GlobalSearch />
        </div>
        <RefreshButton scope="games" />
        <EstimateToggle />
        <ThemeToggle />
      </div>
      {/* horizontal nav on small screens (sidebar is hidden there) */}
      <div className="lg:hidden">
        <MobileNav />
      </div>
    </div>
  );
}
