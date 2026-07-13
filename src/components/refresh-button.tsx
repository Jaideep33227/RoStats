"use client";
import * as React from "react";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function RefreshButton({
  scope = "games",
  label,
}: {
  scope?: "games" | "ugc" | "avatars" | "full";
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/refresh?scope=${scope}`, { method: "POST" });
      const data = await res.json();
      setMsg(data.ok ? "Updated" : "Failed");
      if (data.ok) router.refresh();
    } catch {
      setMsg("Failed");
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(null), 3000);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={run} disabled={busy}>
      <RefreshCw className={busy ? "animate-spin" : ""} />
      {label ?? "Refresh"}
      {msg && <span className="ml-1 text-xs text-muted-foreground">{msg}</span>}
    </Button>
  );
}
