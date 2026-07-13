"use client";
import * as React from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus } from "lucide-react";

export function WebhookForm() {
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [urlInput, setUrlInput] = React.useState("");
  const [labelInput, setLabelInput] = React.useState("");

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim(), label: labelInput.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({ title: "Failed", description: data.error ?? "Unknown error", variant: "destructive" });
        return;
      }
      setUrlInput("");
      setLabelInput("");
      toast({ title: "Webhook added" });
      window.location.reload();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={addWebhook} className="flex flex-col gap-3">
      <Input
        placeholder="https://discord.com/api/webhooks/..."
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        className="font-mono text-xs"
      />
      <div className="flex gap-2">
        <Input
          placeholder={'Label (optional, e.g. "alerts")'}
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
        />
        <Button type="submit" disabled={saving || !urlInput.trim()}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </div>
    </form>
  );
}