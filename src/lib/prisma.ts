import { PrismaClient } from "@prisma/client";
import "./bigint"; // ensure BigInt JSON serialization is patched everywhere prisma is used

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.PRISMA_LOG ? ["query", "warn", "error"] : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// SQLite tuning: WAL lets readers (the website) run concurrently with the
// collector's writes instead of blocking on a single lock. busy_timeout makes
// any remaining contention wait politely instead of throwing. Run once per
// process; WAL persists on the DB file so this is idempotent.
const tunedKey = "__rostatsSqliteTuned" as const;
const g = globalForPrisma as unknown as Record<string, boolean>;
if (!g[tunedKey]) {
  g[tunedKey] = true;
  void (async () => {
    try {
      // PRAGMAs can return a row (journal_mode, busy_timeout) -> use queryRaw
      // for all of them; executeRaw rejects statements that return results.
      await prisma.$queryRawUnsafe("PRAGMA journal_mode=WAL;");
      await prisma.$queryRawUnsafe("PRAGMA busy_timeout=10000;");
      await prisma.$queryRawUnsafe("PRAGMA synchronous=NORMAL;");
      await prisma.$queryRawUnsafe("PRAGMA wal_autocheckpoint=1000;");
    } catch {
      /* non-fatal */
    }
  })();
}
