"use client";
import * as React from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WatchStar({
  kind,
  refId,
  label,
}: {
  kind: "game" | "ugc";
  refId: number;
  label: string;
}) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    fetch("/api/watchlist")
      .then((r) => r.json())
      .then((d) =>
        setOn(
          (d.items ?? []).some(
            (i: { kind: string; refId: number }) => i.kind === kind && Number(i.refId) === refId,
          ),
        ),
      )
      .catch(() => {});
  }, [kind, refId]);

  const toggle = async () => {
    if (on) {
      await fetch(`/api/watchlist?kind=${kind}&refId=${refId}`, { method: "DELETE" });
      setOn(false);
    } else {
      await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, refId, label }),
      });
      setOn(true);
    }
  };

  return (
    <Button variant={on ? "secondary" : "outline"} size="sm" onClick={toggle}>
      <Star className={on ? "fill-amber-400 text-amber-400" : ""} />
      {on ? "Watching" : "Watch"}
    </Button>
  );
}
