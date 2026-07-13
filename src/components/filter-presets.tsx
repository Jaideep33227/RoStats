"use client";
import * as React from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Bookmark, Save, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Preset = { id: number; name: string; route: string; query: string };

/**
 * Saved "views" for a table: serialise the current filter/sort state to a
 * named preset and recall it later. `query` is any JSON-serialisable object;
 * `onApply` receives the parsed object back.
 */
export function FilterPresets<T extends Record<string, unknown>>({
  route,
  current,
  onApply,
}: {
  route: string;
  current: T;
  onApply: (q: T) => void;
}) {
  const [presets, setPresets] = React.useState<Preset[]>([]);
  const [name, setName] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(() => {
    fetch(`/api/presets?route=${encodeURIComponent(route)}`)
      .then((r) => r.json())
      .then((d) => setPresets(d.presets ?? []))
      .catch(() => {});
  }, [route]);

  React.useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await fetch("/api/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), route, query: current }),
    });
    setName("");
    setSaving(false);
    load();
  };

  const remove = async (id: number) => {
    await fetch(`/api/presets?id=${id}`, { method: "DELETE" });
    setPresets((p) => p.filter((x) => x.id !== id));
  };

  const apply = (p: Preset) => {
    try {
      onApply(JSON.parse(p.query) as T);
    } catch {
      /* ignore malformed */
    }
  };

  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <Button variant="outline" size="sm">
          <Bookmark /> Views <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="end"
          sideOffset={6}
          className="z-50 w-64 overflow-hidden rounded-lg border border-border bg-card p-2 shadow-xl"
        >
          <div className="mb-2 flex gap-1">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              placeholder="Save current view as…"
              className="h-8 text-xs"
            />
            <Button size="icon" className="h-8 w-8 shrink-0" onClick={save} disabled={saving}>
              <Save className="h-3.5 w-3.5" />
            </Button>
          </div>
          {presets.length ? (
            <div className="max-h-56 space-y-0.5 overflow-auto">
              {presets.map((p) => (
                <div key={p.id} className="flex items-center gap-1 rounded-md px-1 hover:bg-accent">
                  <button
                    onClick={() => apply(p)}
                    className="flex-1 truncate px-2 py-1.5 text-left text-sm"
                  >
                    {p.name}
                  </button>
                  <button onClick={() => remove(p.id)} className="p-1 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-2 py-1 text-xs text-muted-foreground">No saved views yet.</p>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
