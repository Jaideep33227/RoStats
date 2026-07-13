"use client";
import * as React from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Trash2, Loader2 } from "lucide-react";

type Webhook = { id: number; url: string; label: string | null; enabled: boolean; createdAt: string | Date };

export function WebhookList({ webhooks }: { webhooks: Webhook[] }) {
  const { toast } = useToast();
  const [list, setList] = React.useState(webhooks);
  const [toggling, setToggling] = React.useState<number | null>(null);

  async function toggleWebhook(id: number, enabled: boolean) {
    setToggling(id);
    const res = await fetch(`/api/webhooks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const data = await res.json();
    setToggling(null);
    if (!res.ok || !data.ok) {
      toast({ title: "Failed to update", variant: "destructive" });
      return;
    }
    setList((prev) => prev.map((w) => (w.id === id ? { ...w, enabled } : w)));
  }

  async function deleteWebhook(id: number) {
    const res = await fetch(`/api/webhooks/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      toast({ title: "Failed to delete", variant: "destructive" });
      return;
    }
    setList((prev) => prev.filter((w) => w.id !== id));
    toast({ title: "Webhook deleted" });
  }

  function maskUrl(url: string) {
    try {
      const u = new URL(url);
      const path = u.pathname;
      if (path.length > 20) return u.origin + path.slice(0, 15) + "..." + path.slice(-8);
      return url;
    } catch {
      return url.slice(0, 40) + (url.length > 40 ? "..." : "");
    }
  }

  return (
    <ul className="space-y-2">
      {list.map((wh) => (
        <li key={wh.id} className="flex items-center justify-between rounded-lg border border-border p-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => toggleWebhook(wh.id, !wh.enabled)}
              disabled={toggling === wh.id}
              className="shrink-0 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              {toggling === wh.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : wh.enabled ? (
                <CheckCircle className="h-4 w-4 text-emerald-500" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{wh.label ?? "Webhook"}</span>
                {!wh.enabled && <Badge variant="muted">disabled</Badge>}
              </div>
              <p className="truncate font-mono text-xs text-muted-foreground">{maskUrl(wh.url)}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => deleteWebhook(wh.id)}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}