/**
 * Prisma seed hook. RoStats fills its data from the live collector, not from
 * static seed rows — so this just confirms the DB is reachable. The first real
 * data load happens automatically:
 *   - `npm run collect` runs a full pass when the DB is empty, and
 *   - the website triggers a background pass on first request to an empty DB.
 */
import { prisma } from "../src/lib/prisma";

async function main() {
  const games = await prisma.game.count();
  console.log(
    `[seed] DB reachable. ${games} games tracked. ` +
      `Run \`npm run collect\` to populate live data.`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
