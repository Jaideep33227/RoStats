/** Fast pipeline smoke test: discover a few games, fetch details, write rows. */
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import {
  getTrendingUniverseIds,
  getGameDetails,
  getGameVotes,
  getGameIcons,
  searchGames,
} from "../src/lib/roblox/api";

async function main() {
  const searchIds = await searchGames("simulator", 2);
  console.log(`searchGames("simulator", 2 pages): ${searchIds.length} ids`);
  const ids = (await getTrendingUniverseIds(8)).slice(0, 8);
  console.log("universe ids:", ids);
  const [details, votes, icons] = await Promise.all([
    getGameDetails(ids),
    getGameVotes(ids),
    getGameIcons(ids),
  ]);
  console.log(`details: ${details.length}, votes: ${votes.size}, icons: ${icons.size}`);
  for (const d of details.slice(0, 3)) {
    console.log(
      ` - ${d.name} | CCU ${d.playing} | visits ${d.visits} | icon ${icons.get(d.id) ? "yes" : "no"}`,
    );
  }
  // write one game + snapshot to prove DB layer
  if (details[0]) {
    const d = details[0];
    await prisma.game.upsert({
      where: { universeId: BigInt(d.id) },
      create: { universeId: BigInt(d.id), name: d.name, genre: d.genre },
      update: { name: d.name },
    });
    await prisma.gameSnapshot.create({
      data: { gameId: BigInt(d.id), playing: d.playing, visits: BigInt(d.visits) },
    });
    const count = await prisma.gameSnapshot.count();
    console.log(`DB write OK. gameSnapshot rows: ${count}`);
  }
  await prisma.$disconnect();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
