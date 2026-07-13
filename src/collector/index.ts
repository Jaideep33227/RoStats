import "dotenv/config";
import cron from "node-cron";
import { config } from "@/config";
import {
  runGamesPass,
  runDiscoveryPass,
  runHotGamesPass,
  runUgcPass,
  runAvatarsPass,
  runCooccurrencePass,
  runServersPass,
  runBadgesPass,
  runMetaChangePass,
  runLimitedValuesPass,
  runBundlesPass,
  runAlertsPass,
  runFullPass,
  runRolimonsSeedPass,
  runLimitedsDiscoveryPass,
  isDbEmpty,
} from "./run";
import { prisma } from "@/lib/prisma";

const ONCE = process.argv.includes("--once");

// Guard so overlapping cron ticks don't stampede the same pass.
const running = new Set<string>();
async function guarded(name: string, fn: () => Promise<void>) {
  if (running.has(name)) {
    console.log(`[collector] ${name} still running, skipping tick`);
    return;
  }
  running.add(name);
  const t = Date.now();
  try {
    await fn();
  } catch (e) {
    console.error(`[collector] ${name} crashed (continuing):`, e);
  } finally {
    running.delete(name);
    console.log(`[collector] ${name} done in ${((Date.now() - t) / 1000).toFixed(1)}s`);
  }
}

async function main() {
  console.log("=== RoStats collector ===");

  if (await isDbEmpty()) {
    console.log("[collector] DB empty — running an initial full pass…");
    await guarded("initial-full", runFullPass);
  }

  const limitedsCount = await prisma.ugcItem.count({ where: { isLimited: true } });
  if (limitedsCount < 10) {
    console.log(`[collector] limited items count is low (${limitedsCount}) — seeding from Rolimon's...`);
    await guarded("rolimons-seed", runRolimonsSeedPass);
  }
  // Also run limiteds discovery on boot if enabled and count is low
  if (config.collector.rolimonsSeedEnabled && limitedsCount < 50) {
    console.log(`[collector] running limiteds discovery pass on boot...`);
    await guarded("limiteds-discovery-boot", runLimitedsDiscoveryPass);
  }

  if (ONCE) {
    console.log("[collector] --once: running one full pass and exiting.");
    await guarded("once-full", runFullPass);
    console.log("[collector] done.");
    process.exit(0);
  }

  console.log("[collector] scheduling cron jobs (v1 + v2):");
  console.log(`  games (full):        ${config.collector.gamesCron}`);
  console.log(`  games (hot):         ${config.collector.hotGamesCron}`);
  console.log(`  ugc:                 ${config.collector.ugcCron}`);
  console.log(`  avatars:             ${config.collector.avatarsCron}`);
  console.log(`  co-occurrence:       ${config.collector.cooccurrenceCron}`);
  console.log(`  limiteds discovery:  ${config.collector.limitedsDiscoveryCron}`);
  console.log(`  servers:             ${config.collector_v2.serversCron}`);
  console.log(`  badges:              ${config.collector_v2.badgesCron}`);
  console.log(`  meta-changes:        ${config.collector_v2.metaChangeCron}`);
  console.log(`  limited-vals:        ${config.collector_v2.limitedValuesCron}`);
  console.log(`  bundles:             ${config.collector_v2.bundlesCron}`);

  // v2 schedules & other slow cron jobs
  if (config.collector_v2.serversEnabled) {
    cron.schedule(config.collector_v2.serversCron, () => guarded("servers", runServersPass));
  } else {
    console.log("  servers:       DISABLED (requires auth, set serversEnabled=true to try)");
  }
  cron.schedule(config.collector_v2.badgesCron, () => guarded("badges", runBadgesPass));
  cron.schedule(config.collector_v2.metaChangeCron, () => guarded("meta-changes", runMetaChangePass));
  cron.schedule(config.collector_v2.limitedValuesCron, () => guarded("limited-values", runLimitedValuesPass));
  cron.schedule(config.collector_v2.bundlesCron, () => guarded("bundles", runBundlesPass));
  cron.schedule(config.collector.cooccurrenceCron, () =>
    guarded("cooccurrence", runCooccurrencePass),
  );
  cron.schedule(config.collector.gamesCron, () => guarded("alerts", runAlertsPass));

  if (config.collector.aggressiveIntervalEnabled) {
    const delayMs = config.collector.aggressiveIntervalSec * 1000;
    console.log(`[collector] Aggressive mode active: running key loops every ${config.collector.aggressiveIntervalSec}s`);
    
    const runAggressive = (name: string, fn: () => Promise<void>) => {
      const tick = async () => {
        await guarded(name, fn);
        setTimeout(tick, delayMs);
      };
      tick();
    };

    runAggressive("games", runGamesPass);
    // run other discovery loops staggered/delayed so they don't block
    setTimeout(() => runAggressive("discovery", runDiscoveryPass), 500);
    setTimeout(() => runAggressive("ugc", runUgcPass), 1000);
    setTimeout(() => runAggressive("avatars", runAvatarsPass), 1500);
    setTimeout(() => runAggressive("limiteds-discovery", runLimitedsDiscoveryPass), 2000);
  } else {
    // Normal cron schedules for v1
    cron.schedule(config.collector.gamesCron, () => guarded("games", runGamesPass));
    cron.schedule(config.collector.discoveryCron, () => guarded("discovery", runDiscoveryPass));
    cron.schedule(config.collector.hotGamesCron, () => guarded("hot-games", runHotGamesPass));
    cron.schedule(config.collector.ugcCron, () => guarded("ugc", runUgcPass));
    cron.schedule(config.collector.avatarsCron, () => guarded("avatars", runAvatarsPass));
    cron.schedule(config.collector.limitedsDiscoveryCron, () => guarded("limiteds-discovery", runLimitedsDiscoveryPass));

    // run passes right away so we don't wait for the first cron tick
    await guarded("games", runGamesPass);
    void guarded("discovery", runDiscoveryPass);
    void guarded("avatars", runAvatarsPass);
    void guarded("limiteds-discovery", runLimitedsDiscoveryPass);
  }

  console.log("[collector] running. Ctrl+C to stop.");
}

main().catch((e) => {
  console.error("[collector] fatal:", e);
  process.exit(1);
});
