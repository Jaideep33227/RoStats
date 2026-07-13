"use client";
import { EyeOff, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHideEstimates } from "@/lib/use-estimates";

/** Header control to hide/show all modeled ("est.") numbers site-wide. */
export function EstimateToggle() {
  const [hide, set] = useHideEstimates();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => set(!hide)}
      title={hide ? "Estimates hidden — click to show" : "Hide estimated numbers"}
      aria-label="Toggle estimates"
    >
      {hide ? <EyeOff className="text-amber-400" /> : <Eye />}
    </Button>
  );
}
