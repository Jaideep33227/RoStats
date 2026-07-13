"use client";
import * as React from "react";
import { MessageSquare, Tag, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const COLORS = ["#6366f1", "#34d399", "#f472b6", "#fbbf24", "#60a5fa", "#a78bfa"];

export function NotesAndTags({ refType, refId }: { refType: string; refId: number }) {
  const [note, setNote] = React.useState("");
  const [noteLoaded, setNoteLoaded] = React.useState(false);
  const [tags, setTags] = React.useState<{ id: number; label: string; color: string }[]>([]);
  const [newTag, setNewTag] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch(`/api/notes?refType=${refType}&refId=${refId}`)
      .then((r) => r.json())
      .then((d) => {
        setNote(d.note?.text ?? "");
        setNoteLoaded(true);
      });
    fetch(`/api/tags?refType=${refType}&refId=${refId}`)
      .then((r) => r.json())
      .then((d) => setTags(d.tags ?? []));
  }, [refType, refId]);

  const saveNote = async () => {
    setSaving(true);
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refType, refId, text: note }),
    });
    setSaving(false);
  };

  const addTag = async () => {
    if (!newTag.trim()) return;
    const color = COLORS[tags.length % COLORS.length];
    const r = await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refType, refId, label: newTag.trim(), color }),
    });
    const d = await r.json();
    if (d.ok) setTags([...tags, d.tag]);
    setNewTag("");
  };

  const removeTag = async (id: number) => {
    await fetch(`/api/tags?id=${id}`, { method: "DELETE" });
    setTags(tags.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <MessageSquare className="h-3.5 w-3.5" /> Personal notes & tags
      </div>
      {noteLoaded && (
        <div className="flex gap-2">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a personal note…"
            onBlur={saveNote}
            className="text-sm"
          />
          <Button variant="outline" size="sm" onClick={saveNote} disabled={saving}>
            Save
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <Tag className="h-3.5 w-3.5 text-muted-foreground" />
        {tags.map((t) => (
          <Badge key={t.id} style={{ backgroundColor: t.color + "22", color: t.color, borderColor: t.color + "44" }}>
            {t.label}
            <button onClick={() => removeTag(t.id)} className="ml-1">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        <div className="flex items-center gap-1">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag()}
            placeholder="Add tag"
            className="h-7 w-24 text-xs"
          />
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={addTag}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
