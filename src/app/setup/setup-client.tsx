"use client";
import * as React from "react";
import { useToast } from "@/components/ui/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ExternalLink } from "lucide-react";

export function SetupClient({ hasApiKey }: { hasApiKey: boolean }) {
  const { toast } = useToast();
  const [testingKey, setTestingKey] = React.useState(false);

  async function testApiKey() {
    setTestingKey(true);
    try {
      const res = await fetch("/api/status");
      const data = await res.json();
      if (res.ok && data.ok) {
        toast({ title: "Collector is running", description: `Games: ${data.gameCount ?? 0}, UGC: ${data.ugcCount ?? 0}` });
      } else {
        toast({ title: "Collector not running", description: data.error ?? "Start `npm run collect` in terminal 2", variant: "destructive" });
      }
    } catch {
      toast({ title: "Collector not reachable", description: "Is `npm run collect` running in terminal 2?", variant: "destructive" });
    } finally {
      setTestingKey(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>4. Verify Everything Works</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="secondary" onClick={testApiKey} disabled={testingKey}>
          {testingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Test Collector Status
        </Button>
        <p className="text-xs text-muted-foreground">
          Checks if the collector process is running and reachable.
        </p>
      </CardContent>
    </Card>
  );
}