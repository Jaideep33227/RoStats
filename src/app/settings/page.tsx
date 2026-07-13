import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { WebhookForm } from "./webhook-form";
import { WebhookList } from "./webhook-list";
import { Trash2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const webhooks = await prisma.discordWebhook.findMany({ orderBy: { createdAt: "desc" } });
  const hasApiKey = config.openCloud.hasKey;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Configure your RoStats instance.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Discord Webhooks</CardTitle>
          <CardDescription>
            Send anomaly and watchlist alerts to Discord. Leave blank to use the config file webhook URL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <WebhookForm />
          {webhooks.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No webhooks added yet.</p>
          ) : (
            <WebhookList webhooks={webhooks} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About your API keys</CardTitle>
          <CardDescription>
            Set these in your <code className="rounded bg-muted px-1 py-0.5 text-xs">.env.local</code> file.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-lg border border-border p-3">
              <div className="flex-1">
                <div className="font-medium">ROBLOX_API_KEY</div>
                <div className="text-xs text-muted-foreground">
                  Optional Roblox Open Cloud API key. Improves rate limits and unlocks additional endpoints. Get one from{" "}
                  <a href="https://create.roblox.com/open-cloud" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    create.roblox.com/open-cloud
                  </a>
                  .
                </div>
                <div className="mt-1.5 text-xs text-muted-foreground">
                  Current:{" "}
                  <span className="font-mono text-foreground">{hasApiKey ? "set" : "not set"}</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Restart the collector after changing .env.local for changes to take effect.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}