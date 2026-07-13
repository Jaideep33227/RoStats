"use client";
import * as React from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";

export function RemoveItemButton({ collectionId, itemId }: { collectionId: number; itemId: number }) {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);

  async function remove() {
    setLoading(true);
    const res = await fetch(`/api/collections/${collectionId}/items?itemId=${itemId}`, { method: "DELETE" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok || !data.ok) {
      toast({ title: "Failed to remove", variant: "destructive" });
      return;
    }
    toast({ title: "Removed from collection" });
    window.location.reload();
  }

  return (
    <Button variant="ghost" size="icon" onClick={remove} disabled={loading} className="text-muted-foreground hover:text-destructive shrink-0">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </Button>
  );
}