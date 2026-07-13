import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function RoulettePage() {
  const count = await prisma.game.count();
  if (count === 0) redirect("/discover");
  const skip = Math.floor(Math.random() * count);
  const game = await prisma.game.findFirst({ skip, select: { universeId: true } });
  if (!game) redirect("/discover");
  redirect(`/games/${game.universeId}`);
}
