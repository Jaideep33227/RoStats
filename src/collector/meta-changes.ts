import { prisma } from "@/lib/prisma";

export async function collectMetaChanges(): Promise<{ changes: number }> {
  const games = await prisma.game.findMany({
    select: { universeId: true, name: true, description: true, iconUrl: true },
  });

  const takenAt = new Date();
  let changes = 0;

  for (const g of games) {
    const prev = await prisma.gameMetaSnapshot.findFirst({
      where: { gameId: g.universeId },
      orderBy: { takenAt: "desc" },
    });

    if (!prev) {
      await prisma.gameMetaSnapshot.create({
        data: {
          gameId: g.universeId,
          takenAt,
          name: g.name,
          description: g.description,
          iconUrl: g.iconUrl,
          changeType: "initial",
        },
      });
      changes++;
      continue;
    }

    const changed: string[] = [];
    if (prev.name !== g.name) changed.push("name");
    if (prev.description !== g.description) changed.push("description");
    if (prev.iconUrl !== g.iconUrl) changed.push("icon");

    if (changed.length) {
      await prisma.gameMetaSnapshot.create({
        data: {
          gameId: g.universeId,
          takenAt,
          name: g.name,
          description: g.description,
          iconUrl: g.iconUrl,
          changeType: changed.length > 1 ? "multiple" : changed[0],
        },
      });
      changes++;
    }
  }
  console.log(`[collect:meta] detected ${changes} meta changes`);
  return { changes };
}
