import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, ExternalLink, Copy, Check } from "lucide-react";
import { SetupClient } from "./setup-client";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const gameCount = await prisma.game.count();
  const limitedCount = await prisma.ugcItem.count({ where: { isLimited: true } });
  const webhookCount = await prisma.discordWebhook.count();
  const hasApiKey = config.openCloud.hasKey;

  const status = {
    apiKey: hasApiKey,
    gameCount,
    limitedCount,
    webhookCount,
    peakCCU: await prisma.globalSnapshot.aggregate({ _max: { peakCCU: true } }).then((r) => Number(r._max.peakCCU ?? 0)),
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Setup</h1>
        <p className="text-sm text-muted-foreground">Get RoStats running with full data.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              {status.apiKey ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
              <span>API Key</span>
            </div>
            <div className="flex items-center gap-2">
              {status.gameCount > 0 ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
              <span>{status.gameCount} games</span>
            </div>
            <div className="flex items-center gap-2">
              {status.limitedCount > 0 ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
              <span>{status.limitedCount} limiteds</span>
            </div>
            <div className="flex items-center gap-2">
              {status.peakCCU > 0 ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
              <span>Peak {status.peakCCU.toLocaleString()} CCU</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>1. Roblox API Key</CardTitle>
          <CardDescription>
            Optional but recommended for higher rate limits and better data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border border-border p-3 text-sm">
            <div className="font-medium">How to get your key:</div>
            <ol className="mt-2 space-y-1 text-xs text-muted-foreground">
              <li>1. Go to{" "}
                <a href="https://create.roblox.com/open-cloud" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  create.roblox.com/open-cloud <ExternalLink className="inline h-3 w-3" />
                </a>
              </li>
              <li>2. Create a new API key with any name</li>
              <li>3. Set the origin to your local address (e.g. http://localhost:3000)</li>
              <li>4. Add these permissions: <code className="rounded bg-muted px-1">cloud:games:read</code>, <code className="rounded bg-muted px-1">cloud:game-passes:read</code></li>
              <li>5. Copy the key and add it to <code className="rounded bg-muted px-1">.env.local</code></li>
            </ol>
          </div>
          <div className="rounded-lg bg-muted p-3 font-mono text-xs">
            ROBLOX_API_KEY=your_key_here
          </div>
          <p className="text-xs text-muted-foreground">
            Restart the collector after adding the key to <code className="rounded bg-muted px-1">.env.local</code>.
          </p>
          {hasApiKey ? (
            <div className="flex items-center gap-2 text-sm text-emerald-500">
              <CheckCircle className="h-4 w-4" /> API key is configured
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-amber-500">
              <XCircle className="h-4 w-4" /> No API key found — collector will use lower rate limits
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Discord Webhook (Optional)</CardTitle>
          <CardDescription>For anomaly and watchlist threshold alerts.</CardDescription>
        </CardHeader>
        <CardContent>
          {webhookCount > 0 ? (
            <div className="flex items-center gap-2 text-sm text-emerald-500">
              <CheckCircle className="h-4 w-4" /> {webhookCount} webhook{webhookCount !== 1 ? "s" : ""} configured
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No webhooks configured.{" "}
              <a href="/settings" className="text-primary hover:underline">Add one in Settings →</a>
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Start Collecting</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            In your project root, open two terminals and run:
          </p>
          <div className="rounded-lg bg-muted p-3 font-mono text-xs space-y-1">
            <div className="text-muted-foreground"># Terminal 1 — the web UI</div>
            <div>npm run dev</div>
            <div className="mt-2 text-muted-foreground"># Terminal 2 — the data collector</div>
            <div>npm run collect</div>
          </div>
          <p className="text-xs text-muted-foreground">
            The collector finds new games, refreshes stats, and crawls UGC on a continuous schedule. Data appears within a few minutes.
          </p>
        </CardContent>
      </Card>

      <SetupClient hasApiKey={hasApiKey} />
    </div>
  );
}