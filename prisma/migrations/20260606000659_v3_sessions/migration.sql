-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_GameSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "playing" INTEGER NOT NULL DEFAULT 0,
    "visits" BIGINT NOT NULL DEFAULT 0,
    "favorites" INTEGER NOT NULL DEFAULT 0,
    "upVotes" INTEGER NOT NULL DEFAULT 0,
    "downVotes" INTEGER NOT NULL DEFAULT 0,
    "estEarnings" REAL NOT NULL DEFAULT 0,
    "estEarningsRobux" REAL NOT NULL DEFAULT 0,
    "sessionMinutes" REAL,
    "rankOverall" INTEGER,
    "rankInGenre" INTEGER,
    CONSTRAINT "GameSnapshot_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_GameSnapshot" ("downVotes", "estEarnings", "favorites", "gameId", "id", "playing", "rankInGenre", "rankOverall", "takenAt", "upVotes", "visits") SELECT "downVotes", "estEarnings", "favorites", "gameId", "id", "playing", "rankInGenre", "rankOverall", "takenAt", "upVotes", "visits" FROM "GameSnapshot";
DROP TABLE "GameSnapshot";
ALTER TABLE "new_GameSnapshot" RENAME TO "GameSnapshot";
CREATE INDEX "GameSnapshot_gameId_takenAt_idx" ON "GameSnapshot"("gameId", "takenAt");
CREATE INDEX "GameSnapshot_takenAt_idx" ON "GameSnapshot"("takenAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
