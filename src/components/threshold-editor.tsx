"use client";
import * as React from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, Edit3 } from "lucide-react";

export function ThresholdEditor({
  id,
  kind,
  refId,
  current,
  metric,
}: {
  id: number;
  kind: string;
  refId: bigint;
  current: number | null;
  metric?: string | null;
}) {
  const { toast } = useToast();
  const [editing, setEditing] = React.useState(false);
  const [value, setValue] = React.useState(current?.toString() ?? "");
  const [saving, setSaving] = React.useState(false);

  async function save() {
    setSaving(true);
    const threshold = value.trim() ? parseFloat(value) : null;
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, refId: refId.toString(), threshold, metric: metric ?? undefined }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok || !data.ok) {
      toast({ title: "Failed to save threshold", variant: "destructive" });
      return;
    }
    setEditing(false);
    toast({ title: "Threshold updated" });
  }

  function cancel() {
    setValue(current?.toString() ?? "");
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="group inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs transition-colors hover:bg-accent"
        title="Click to edit threshold"
      >
        <span className={current != null ? "text-foreground font-medium" : "text-muted-foreground italic"}>
          {current != null ? `${current.toLocaleString()} ${metric ?? (kind === "game" ? "CCU" : "R$")}` : "no threshold"}
        </span>
        <Edit3 className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); save(); }}
      className="inline-flex items-center gap-1"
    >
      <Input
        type="number"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-6 w-24 text-xs"
        placeholder="Value"
        autoFocus
      />
      <Button type="submit" variant="ghost" size="icon" className="h-6 w-6" disabled={saving}>
        <Check className="h-3 w-3 text-emerald-500" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={cancel}>
        <X className="h-3 w-3" />
      </Button>
    </form>
  );
}