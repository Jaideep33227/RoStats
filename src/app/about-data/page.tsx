import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Sparkles, KeyRound } from "lucide-react";
import { config } from "@/config";

export const metadata = { title: "How the numbers work — RoStats" };
export const dynamic = "force-dynamic";

export default function AboutDataPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">How the numbers work</h1>
        <p className="text-sm text-muted-foreground">
          RoStats is honest about what is measured vs. modeled. Here is exactly what every number
          means.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Real, live data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>These come straight from Roblox&apos;s public web API and are exact:</p>
          <div className="flex flex-wrap gap-2">
            {["Concurrent players (CCU)", "Total visits", "Favorites", "Likes / dislikes", "Gamepass prices", "Badges & win rates", "Creator / group info", "Catalog items & RAP"].map((x) => (
              <Badge key={x} variant="success">{x}</Badge>
            ))}
          </div>
          <p>
            We snapshot these on a schedule, so every chart and trend is built from real measured
            history — no made-up data.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" /> Estimated (modeled) data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            Roblox does <strong>not</strong> publish revenue or session time for any game — to
            anyone. Sites that show these numbers (including Rotrends) compute them from a model.
            RoStats does the same, and marks them with a small <Badge variant="muted">est.</Badge> tag.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Earnings (R$ / USD per day):</strong> modeled from the game&apos;s gamepass
              prices × a conversion rate driven by concurrent players, daily new visits, and
              estimated session length, netted of Roblox&apos;s 30% fee and converted to USD at the
              DevEx rate.
            </li>
            <li>
              <strong>Session time:</strong> modeled from player stickiness (average ÷ peak CCU) and
              how many concurrent players a game holds per incoming visit. It is a relative signal,
              not a stopwatch.
            </li>
            <li>
              <strong>Limited value / demand / trend:</strong> computed from resale price history and
              volume (Rolimons-style), labeled est.
            </li>
          </ul>
          <p>
            All model knobs live in <code>src/config.ts</code> so you can tune them.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Platform CCU</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The homepage &quot;Players online&quot; figure is the sum of live CCU across the games
          RoStats currently tracks (shown as &quot;across N tracked games&quot;). It is not the
          whole Roblox platform — it grows automatically as the collector indexes more games each
          pass.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-accent-blue" /> Open Cloud API key
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            Status:{" "}
            {config.openCloud.hasKey ? (
              <Badge variant="success">Connected</Badge>
            ) : (
              <Badge variant="muted">Not set</Badge>
            )}
          </div>
          <p>
            Paste a Roblox Open Cloud key into <code>ROBLOX_API_KEY</code> in <code>.env</code>, then
            restart the collector + server. It raises rate limits so RoStats can index more games
            (catalog cap <strong>{config.collector.catalogCap.toLocaleString()}</strong>,
            concurrency <strong>{config.http.concurrency}</strong>) and unlocks device/VR/voice/age
            flags via Open Cloud. It does <strong>not</strong> add real revenue, session time, or CCU.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
