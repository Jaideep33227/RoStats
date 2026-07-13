"use client";
import * as React from "react";
import Link from "next/link";
import { Plus, Trash2, Folder, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common";
import { useToast } from "@/components/ui/toast";
import { Loader2 } from "lucide-react";

type Collection = {
  id: number;
  name: string;
  kind: string;
  createdAt: string;
  items: { id: number; refType: string; refId: number }[];
};

export default function CollectionsPage() {
  const { toast } = useToast();
  const [collections, setCollections] = React.useState<Collection[]>([]);
  const [name, setName] = React.useState("");
  const [kind, setKind] = React.useState("games");
  const [creating, setCreating] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/collections").then((r) => r.json()).then((d) => setCollections(d.collections ?? []));
  }, []);

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), kind }),
    });
    setName("");
    setCreating(false);
    const r = await fetch("/api/collections").then((r) => r.json());
    setCollections(r.collections ?? []);
    toast({ title: "Collection created" });
  };

  const del = async (id: number) => {
    await fetch(`/api/collections?id=${id}`, { method: "DELETE" });
    setCollections(collections.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Folder className="h-6 w-6 text-primary" /> Collections
        </h1>
        <p className="text-sm text-muted-foreground">
          Curated lists of games, items, or looks. Star items on detail pages to save them here.
        </p>
      </div>

      <Card>
        <CardContent className="flex items-center gap-2 pt-5">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Collection name" className="max-w-xs" />
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="games">Games</SelectItem>
              <SelectItem value="items">Items</SelectItem>
              <SelectItem value="looks">Looks</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={create} disabled={creating || !name.trim()}>
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create
          </Button>
        </CardContent>
      </Card>

      {collections.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <Link key={c.id} href={`/collections/${c.id}`}>
              <Card className="p-4 transition-colors hover:border-primary/50">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{c.name}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="muted">{c.kind}</Badge>
                      {c.items.length} item{c.items.length !== 1 ? "s" : ""}
                      {c.items.length > 0 && <ArrowRight className="h-3 w-3 ml-auto" />}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.preventDefault(); del(c.id); }}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="No collections yet" hint="Create a collection above, then star games or items on their detail pages to save them here." />
      )}
    </div>
  );
}
