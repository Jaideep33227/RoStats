import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-8">
      {/* Hero with stats ribbon */}
      <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-6">
        <div className="mb-4">
          <Skeleton className="h-6 w-48 mb-2" />
          <div className="flex items-baseline gap-3">
            <Skeleton className="h-16 w-48" />
            <Skeleton className="h-5 w-20" />
          </div>
          <Skeleton className="h-4 w-80 mt-2" />
        </div>
        <Skeleton className="h-[72px] w-full" />
        {/* stats ribbon */}
        <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-4 divide-x divide-white/5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2 px-3 first:pl-0">
              <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
              <div className="space-y-1">
                <Skeleton className="h-2.5 w-12" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <div className="glass rounded-2xl p-4 space-y-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-8 w-8 rounded-md" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="flex items-center gap-8">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rails */}
      <RailSkeleton />
      <RailSkeleton />
    </div>
  );
}

function RailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="flex gap-3 overflow-hidden pb-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="shrink-0 w-44 glass-card rounded-xl overflow-hidden p-3 space-y-3">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}