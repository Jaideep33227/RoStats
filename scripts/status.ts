import { prisma } from "../src/lib/prisma";

async function main() {
  const games = await prisma.game.count();
  const ugc = await prisma.ugcItem.count();
  const limiteds = await prisma.ugcItem.count({ where: { isLimited: true } });
  const stubs = await prisma.game.count({ where: { name: { startsWith: "Universe " } } });
  const newest = await prisma.game.findMany({
    orderBy: { firstSeenAt: "desc" },
    take: 3,
    select: { name: true, firstSeenAt: true },
  });
  const cursor = await prisma.meta.findUnique({ where: { key: "seqScanCursor" } });
  const snaps = await prisma.gameSnapshot.count();
  console.log("=== PROJECT DB STATUS ===");
  console.log(`Games tracked: ${games}`);
  console.log(`  (unrefreshed stubs: ${stubs})`);
  console.log(`Game snapshots: ${snaps}`);
  console.log(`Newest games (firstSeenAt):`);
  for (const g of newest) console.log(`  ${g.firstSeenAt.toISOString()}  ${g.name}`);
  console.log(`Sequential scan cursor: ${cursor?.value ?? "(none)"}`);
  console.log(`UGC items tracked: ${ugc}`);
  console.log(`Limited items: ${limiteds}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
