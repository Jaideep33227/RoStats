import { prisma } from "../lib/prisma";

async function main() {
  const userCount = await prisma.robloxUser.count();
  const snapshotCount = await prisma.outfitSnapshot.count();
  const popCount = await prisma.itemPopularity.count();
  const ugcCount = await prisma.ugcItem.count();
  
  console.log(`Roblox Users: ${userCount}`);
  console.log(`Outfit Snapshots: ${snapshotCount}`);
  console.log(`Item Popularity Rows: ${popCount}`);
  console.log(`UGC Items: ${ugcCount}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(console.error);
