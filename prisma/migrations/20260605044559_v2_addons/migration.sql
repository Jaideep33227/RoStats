-- AlterTable
ALTER TABLE "UgcSnapshot" ADD COLUMN "demand" TEXT;
ALTER TABLE "UgcSnapshot" ADD COLUMN "trend" TEXT;
ALTER TABLE "UgcSnapshot" ADD COLUMN "value" TEXT;
ALTER TABLE "UgcSnapshot" ADD COLUMN "volume" INTEGER;

-- CreateTable
CREATE TABLE "ServerSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "serverCount" INTEGER NOT NULL DEFAULT 0,
    "totalPlaying" INTEGER NOT NULL DEFAULT 0,
    "avgFillRate" REAL NOT NULL DEFAULT 0,
    "regions" TEXT,
    CONSTRAINT "ServerSnapshot_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Badge" (
    "id" BIGINT NOT NULL PRIMARY KEY,
    "gameId" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "iconUrl" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Badge_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BadgeSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "badgeId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "winRatePercentage" REAL NOT NULL DEFAULT 0,
    "awardedCount" BIGINT NOT NULL DEFAULT 0,
    "pastDayAwardedCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BadgeSnapshot_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GameMetaSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT,
    "description" TEXT,
    "iconUrl" TEXT,
    "changeType" TEXT,
    CONSTRAINT "GameMetaSnapshot_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CollectionItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "collectionId" INTEGER NOT NULL,
    "refType" TEXT NOT NULL,
    "refId" BIGINT NOT NULL,
    CONSTRAINT "CollectionItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Note" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "refType" TEXT NOT NULL,
    "refId" BIGINT NOT NULL,
    "text" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "refType" TEXT NOT NULL,
    "refId" BIGINT NOT NULL,
    "label" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#6366f1'
);

-- CreateTable
CREATE TABLE "SearchEvent" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "query" TEXT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Prediction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "direction" TEXT NOT NULL,
    "ccuAtGuess" INTEGER NOT NULL DEFAULT 0,
    "ccuAtResolve" INTEGER,
    "guessedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    "correct" BOOLEAN
);

-- CreateTable
CREATE TABLE "DiscordWebhook" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "url" TEXT NOT NULL,
    "label" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "DashboardWidget" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "config" TEXT NOT NULL DEFAULT '{}'
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Game" (
    "universeId" BIGINT NOT NULL PRIMARY KEY,
    "rootPlaceId" BIGINT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "creatorName" TEXT,
    "creatorId" BIGINT,
    "creatorType" TEXT,
    "genre" TEXT,
    "created" DATETIME,
    "updated" DATETIME,
    "iconUrl" TEXT,
    "thumbnailUrl" TEXT,
    "maxPlayers" INTEGER,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isVr" BOOLEAN NOT NULL DEFAULT false,
    "hasVoiceChat" BOOLEAN NOT NULL DEFAULT false,
    "isPaidAccess" BOOLEAN NOT NULL DEFAULT false,
    "price" INTEGER,
    "ageRating" TEXT,
    "devices" TEXT
);
INSERT INTO "new_Game" ("created", "creatorId", "creatorName", "creatorType", "description", "firstSeenAt", "genre", "iconUrl", "lastSeenAt", "maxPlayers", "name", "rootPlaceId", "thumbnailUrl", "universeId", "updated") SELECT "created", "creatorId", "creatorName", "creatorType", "description", "firstSeenAt", "genre", "iconUrl", "lastSeenAt", "maxPlayers", "name", "rootPlaceId", "thumbnailUrl", "universeId", "updated" FROM "Game";
DROP TABLE "Game";
ALTER TABLE "new_Game" RENAME TO "Game";
CREATE INDEX "Game_creatorId_idx" ON "Game"("creatorId");
CREATE INDEX "Game_genre_idx" ON "Game"("genre");
CREATE TABLE "new_UgcItem" (
    "assetId" BIGINT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "itemType" TEXT,
    "assetType" TEXT,
    "category" TEXT,
    "creatorName" TEXT,
    "creatorId" BIGINT,
    "creatorType" TEXT,
    "price" INTEGER,
    "isLimited" BOOLEAN NOT NULL DEFAULT false,
    "iconUrl" TEXT,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bundleItemIds" TEXT,
    "value" TEXT,
    "demand" TEXT,
    "trend" TEXT,
    "projected" BOOLEAN NOT NULL DEFAULT false,
    "rare" BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO "new_UgcItem" ("assetId", "assetType", "category", "creatorId", "creatorName", "creatorType", "firstSeenAt", "iconUrl", "isLimited", "itemType", "lastSeenAt", "name", "price") SELECT "assetId", "assetType", "category", "creatorId", "creatorName", "creatorType", "firstSeenAt", "iconUrl", "isLimited", "itemType", "lastSeenAt", "name", "price" FROM "UgcItem";
DROP TABLE "UgcItem";
ALTER TABLE "new_UgcItem" RENAME TO "UgcItem";
CREATE INDEX "UgcItem_assetType_idx" ON "UgcItem"("assetType");
CREATE INDEX "UgcItem_creatorId_idx" ON "UgcItem"("creatorId");
CREATE TABLE "new_WatchItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "refId" BIGINT NOT NULL,
    "label" TEXT,
    "threshold" REAL,
    "metric" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "alertType" TEXT,
    "discordSent" BOOLEAN NOT NULL DEFAULT false,
    "lastAlertAt" DATETIME
);
INSERT INTO "new_WatchItem" ("createdAt", "id", "kind", "label", "metric", "refId", "threshold") SELECT "createdAt", "id", "kind", "label", "metric", "refId", "threshold" FROM "WatchItem";
DROP TABLE "WatchItem";
ALTER TABLE "new_WatchItem" RENAME TO "WatchItem";
CREATE UNIQUE INDEX "WatchItem_kind_refId_key" ON "WatchItem"("kind", "refId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ServerSnapshot_gameId_takenAt_idx" ON "ServerSnapshot"("gameId", "takenAt");

-- CreateIndex
CREATE INDEX "ServerSnapshot_takenAt_idx" ON "ServerSnapshot"("takenAt");

-- CreateIndex
CREATE INDEX "Badge_gameId_idx" ON "Badge"("gameId");

-- CreateIndex
CREATE INDEX "BadgeSnapshot_badgeId_takenAt_idx" ON "BadgeSnapshot"("badgeId", "takenAt");

-- CreateIndex
CREATE INDEX "GameMetaSnapshot_gameId_takenAt_idx" ON "GameMetaSnapshot"("gameId", "takenAt");

-- CreateIndex
CREATE UNIQUE INDEX "CollectionItem_collectionId_refType_refId_key" ON "CollectionItem"("collectionId", "refType", "refId");

-- CreateIndex
CREATE UNIQUE INDEX "Note_refType_refId_key" ON "Note"("refType", "refId");

-- CreateIndex
CREATE INDEX "Tag_refType_refId_idx" ON "Tag"("refType", "refId");

-- CreateIndex
CREATE INDEX "SearchEvent_takenAt_idx" ON "SearchEvent"("takenAt");

-- CreateIndex
CREATE INDEX "Prediction_gameId_idx" ON "Prediction"("gameId");

-- CreateIndex
CREATE INDEX "Prediction_guessedAt_idx" ON "Prediction"("guessedAt");
