import { prisma } from "@/lib/prisma";
import { config } from "@/config";
import {
  getUsernamesToIds,
  getCurrentlyWearing,
  getFriends,
  getFollowers,
  getUserInfo,
  getUserHeadshots,
  getUserAvatars,
} from "@/lib/roblox/api";

/** Ensure the seed usernames exist as RobloxUsers (runs cheaply each pass). */
export async function seedAvatarPopulation(): Promise<void> {
  const count = await prisma.robloxUser.count();
  if (count > 0) return; // already seeded; crawl handles growth
  const seeds = config.avatarSeedUsernames;
  if (!seeds.length) return;
  console.log(`[collect:avatars] seeding ${seeds.length} users…`);
  const resolved = await getUsernamesToIds([...seeds]);
  for (const u of resolved) {
    await prisma.robloxUser.upsert({
      where: { userId: BigInt(u.id) },
      create: { userId: BigInt(u.id), username: u.name, isSeed: true },
      update: { username: u.name, isSeed: true },
    });
  }
}

/**
 * One avatar pass:
 *  - pick a batch of least-recently-sampled users
 *  - fetch currently-wearing -> OutfitSnapshot
 *  - refresh headshot/avatar render + username if missing
 *  - crawl friends of a couple users to grow the population (up to cap)
 */
export async function collectAvatars(): Promise<{ sampled: number }> {
  await seedAvatarPopulation();

  const batchSize = config.collector.avatarBatchSize;
  const batch = await prisma.robloxUser.findMany({
    orderBy: [{ lastSampledAt: { sort: "asc", nulls: "first" } }],
    take: batchSize,
  });
  if (!batch.length) return { sampled: 0 };

  const takenAt = new Date();
  const ids = batch.map((u) => Number(u.userId));

  // refresh thumbnails in bulk (cached, slow-changing)
  const [headshots, renders] = await Promise.all([
    getUserHeadshots(ids),
    getUserAvatars(ids),
  ]);

  let sampled = 0;
  for (const u of batch) {
    const uid = Number(u.userId);
    try {
      const worn = await getCurrentlyWearing(uid);
      if (worn.length) {
        await prisma.outfitSnapshot.create({
          data: { userId: u.userId, takenAt, wornAssetIds: JSON.stringify(worn) },
        });
      }
      // fill in username/displayName if we never resolved it
      let username = u.username;
      let displayName = u.displayName;
      if (!username) {
        const info = await getUserInfo(uid);
        username = info?.name ?? null;
        displayName = info?.displayName ?? null;
      }
      await prisma.robloxUser.update({
        where: { userId: u.userId },
        data: {
          username: username ?? undefined,
          displayName: displayName ?? undefined,
          headshotUrl: headshots.get(uid) ?? undefined,
          fullBodyUrl: renders.get(uid) ?? undefined,
          lastSampledAt: takenAt,
        },
      });
      sampled++;
    } catch (e) {
      console.warn(`[collect:avatars] sample failed for ${uid}`, e);
    }
  }

  // grow population: crawl friends AND followers of a few users in the batch
  const cap = config.collector.userCrawlCap;
  let population = await prisma.robloxUser.count();
  let added = 0;
  if (population < cap) {
    for (const seed of batch.slice(0, config.collector.avatarCrawlPerPass)) {
      if (population >= cap) break;
      try {
        const [friends, followers] = await Promise.all([
          getFriends(Number(seed.userId)),
          getFollowers(Number(seed.userId), 100),
        ]);
        const people = [...friends, ...followers];
        for (const f of people) {
          if (population >= cap) break;
          const res = await prisma.robloxUser.upsert({
            where: { userId: BigInt(f.id) },
            create: { userId: BigInt(f.id), username: f.name, displayName: f.displayName },
            update: {},
          });
          // upsert doesn't tell us if it was new; count cheaply every ~25
          if (++added % 25 === 0) population = await prisma.robloxUser.count();
        }
      } catch {
        /* ignore crawl errors */
      }
    }
    population = await prisma.robloxUser.count();
  }

  console.log(`[collect:avatars] sampled ${sampled} avatars (pop ${population}, +${added} crawled)`);
  return { sampled };
}
