import { prisma } from "../lib/prisma";

async function main() {
  console.log("Fetching ignored items (body parts, animations, moods)...");
  const ignoredItems = await prisma.ugcItem.findMany({
    where: {
      OR: [
        { assetType: { in: ["Torso", "Right Arm", "Left Arm", "Left Leg", "Right Leg", "Head", "Animation"] } },
        { assetType: { startsWith: "Type 2" } }, // Body parts: Torso (27), Arms (28, 29)
        { assetType: { startsWith: "Type 3" } }, // Body parts: Legs (30, 31)
        { assetType: { startsWith: "Type 4" } }, // Animations: Climb (48), Hair (41 - keep Hair!)
        { assetType: { startsWith: "Type 5" } }, // Animations: Fall (50), Idle (51), Jump (52), Run (53), Swim (54), Walk (55)
        { assetType: { startsWith: "Type 7" } }, // Moods/Heads: Eyebrow (76), Eyelash (77 - keep!), Mood (78), Head (79)
      ]
    },
    select: { assetId: true, name: true, assetType: true }
  });

  // Filter out Hair (41) and Eyebrow/Eyelash (76, 77) from the ignored set
  const ignoredSet = new Set<number>();
  for (const item of ignoredItems) {
    const assetType = item.assetType;
    if (assetType === "Hair" || assetType === "Eyebrow Accessory" || assetType === "Eyelash Accessory") {
      continue;
    }
    ignoredSet.add(Number(item.assetId));
  }

  console.log(`Loaded ${ignoredSet.size} ignored asset IDs.`);

  console.log("Fetching latest outfit snapshots...");
  const snaps = await prisma.outfitSnapshot.findMany({
    orderBy: { takenAt: "desc" },
    take: 20000,
    select: { userId: true, wornAssetIds: true }
  });

  console.log(`Loaded ${snaps.length} snapshots.`);

  // Get the latest snapshot per user
  const latestByUser = new Map<string, string>();
  for (const s of snaps) {
    const key = s.userId.toString();
    if (!latestByUser.has(key)) {
      latestByUser.set(key, s.wornAssetIds);
    }
  }

  console.log(`Unique recently sampled users: ${latestByUser.size}`);

  // Group by outfit configuration (filtered & sorted asset IDs)
  const outfitGroups = new Map<string, {
    wornAssetIds: number[];
    userIds: string[];
  }>();

  for (const [userId, wornAssetIdsStr] of latestByUser.entries()) {
    try {
      const ids = JSON.parse(wornAssetIdsStr) as number[];
      // Filter out ignored items (body parts, animations, moods)
      const filteredIds = ids.filter(id => !ignoredSet.has(id) && id > 0);
      // Normalize: sort and deduplicate
      const normalizedIds = [...new Set(filteredIds)].sort((a, b) => a - b);
      
      // We only care about outfits that actually have clothes/accessories
      if (normalizedIds.length === 0) continue;

      const key = JSON.stringify(normalizedIds);

      if (!outfitGroups.has(key)) {
        outfitGroups.set(key, {
          wornAssetIds: normalizedIds,
          userIds: [],
        });
      }

      outfitGroups.get(key)!.userIds.push(userId);
    } catch (e) {
      // ignore
    }
  }

  // Sort groups by count descending
  const sortedOutfits = [...outfitGroups.entries()]
    .map(([key, data]) => ({
      key,
      count: data.userIds.length,
      wornAssetIds: data.wornAssetIds,
      userIds: data.userIds,
    }))
    .sort((a, b) => b.count - a.count);

  console.log("\n=== TOP 20 MOST POPULAR OUTFIT COMBINATIONS (FILTERED) ===");
  for (let i = 0; i < Math.min(20, sortedOutfits.length); i++) {
    const outfit = sortedOutfits[i];
    console.log(`\nRank #${i + 1}: Worn by ${outfit.count} users`);
    console.log(`Assets (${outfit.wornAssetIds.length}): ${outfit.wornAssetIds.join(", ")}`);
    
    // Fetch user details for a few users in this outfit group
    const sampleUserIds = outfit.userIds.slice(0, 3).map(BigInt);
    const users = await prisma.robloxUser.findMany({
      where: { userId: { in: sampleUserIds } },
      select: { username: true, fullBodyUrl: true }
    });
    console.log(`Sample users:`, users.map(u => u.username).join(", "));
    console.log(`Sample avatar URL:`, users.find(u => u.fullBodyUrl)?.fullBodyUrl || "None");

    // Fetch details of items in this outfit
    const items = await prisma.ugcItem.findMany({
      where: { assetId: { in: outfit.wornAssetIds.map(BigInt) } },
      select: { name: true, assetType: true }
    });
    console.log(`Items in outfit:`);
    items.forEach(it => console.log(`  - ${it.name} (${it.assetType})`));
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(console.error);
