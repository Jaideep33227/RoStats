import { prisma } from "../lib/prisma";

async function main() {
  const pop = await prisma.itemPopularity.findMany({
    orderBy: { wearCount: "desc" },
    take: 50,
  });

  const ids = pop.map((p) => p.assetId);
  const items = await prisma.ugcItem.findMany({
    where: { assetId: { in: ids } },
  });
  const itemMap = new Map(items.map((i) => [i.assetId.toString(), i]));

  console.log("=== TOP 50 POPULAR ITEMS ===");
  for (let i = 0; i < pop.length; i++) {
    const p = pop[i];
    const it = itemMap.get(p.assetId.toString());
    console.log(
      `#${i + 1}: ID ${p.assetId} - Name: "${it?.name ?? 'Unknown'}" - Type: "${it?.assetType ?? 'Unknown'}" - Worn: ${p.wearCount}`
    );
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(console.error);
