-- CreateTable
CREATE TABLE "Game" (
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
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "GameSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "playing" INTEGER NOT NULL DEFAULT 0,
    "visits" BIGINT NOT NULL DEFAULT 0,
    "favorites" INTEGER NOT NULL DEFAULT 0,
    "upVotes" INTEGER NOT NULL DEFAULT 0,
    "downVotes" INTEGER NOT NULL DEFAULT 0,
    "estEarnings" REAL NOT NULL DEFAULT 0,
    "rankOverall" INTEGER,
    "rankInGenre" INTEGER,
    CONSTRAINT "GameSnapshot_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GameUpdateEvent" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" BIGINT NOT NULL,
    "detectedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedTo" DATETIME NOT NULL,
    "note" TEXT,
    CONSTRAINT "GameUpdateEvent_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Gamepass" (
    "id" BIGINT NOT NULL PRIMARY KEY,
    "gameId" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER,
    "iconUrl" TEXT,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Gamepass_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("universeId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UgcItem" (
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
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "UgcSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "itemId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "price" INTEGER,
    "favorites" INTEGER,
    "lowestResalePrice" INTEGER,
    "rap" INTEGER,
    "numSellers" INTEGER,
    "salesEstimate" INTEGER,
    CONSTRAINT "UgcSnapshot_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "UgcItem" ("assetId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RobloxUser" (
    "userId" BIGINT NOT NULL PRIMARY KEY,
    "username" TEXT,
    "displayName" TEXT,
    "headshotUrl" TEXT,
    "fullBodyUrl" TEXT,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSampledAt" DATETIME,
    "isSeed" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "OutfitSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" BIGINT NOT NULL,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "wornAssetIds" TEXT NOT NULL,
    CONSTRAINT "OutfitSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "RobloxUser" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemCooccurrence" (
    "itemAId" BIGINT NOT NULL,
    "itemBId" BIGINT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("itemAId", "itemBId")
);

-- CreateTable
CREATE TABLE "ItemPopularity" (
    "assetId" BIGINT NOT NULL PRIMARY KEY,
    "wearCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "GlobalSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalCCU" BIGINT NOT NULL DEFAULT 0,
    "peakCCU" BIGINT NOT NULL DEFAULT 0,
    "trackedGames" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "WatchItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "refId" BIGINT NOT NULL,
    "label" TEXT,
    "threshold" REAL,
    "metric" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Meta" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "Game_creatorId_idx" ON "Game"("creatorId");

-- CreateIndex
CREATE INDEX "Game_genre_idx" ON "Game"("genre");

-- CreateIndex
CREATE INDEX "GameSnapshot_gameId_takenAt_idx" ON "GameSnapshot"("gameId", "takenAt");

-- CreateIndex
CREATE INDEX "GameSnapshot_takenAt_idx" ON "GameSnapshot"("takenAt");

-- CreateIndex
CREATE INDEX "GameUpdateEvent_gameId_detectedAt_idx" ON "GameUpdateEvent"("gameId", "detectedAt");

-- CreateIndex
CREATE INDEX "Gamepass_gameId_idx" ON "Gamepass"("gameId");

-- CreateIndex
CREATE INDEX "UgcItem_assetType_idx" ON "UgcItem"("assetType");

-- CreateIndex
CREATE INDEX "UgcItem_creatorId_idx" ON "UgcItem"("creatorId");

-- CreateIndex
CREATE INDEX "UgcSnapshot_itemId_takenAt_idx" ON "UgcSnapshot"("itemId", "takenAt");

-- CreateIndex
CREATE INDEX "UgcSnapshot_takenAt_idx" ON "UgcSnapshot"("takenAt");

-- CreateIndex
CREATE INDEX "RobloxUser_lastSampledAt_idx" ON "RobloxUser"("lastSampledAt");

-- CreateIndex
CREATE INDEX "OutfitSnapshot_userId_takenAt_idx" ON "OutfitSnapshot"("userId", "takenAt");

-- CreateIndex
CREATE INDEX "OutfitSnapshot_takenAt_idx" ON "OutfitSnapshot"("takenAt");

-- CreateIndex
CREATE INDEX "ItemCooccurrence_itemAId_idx" ON "ItemCooccurrence"("itemAId");

-- CreateIndex
CREATE INDEX "ItemCooccurrence_itemBId_idx" ON "ItemCooccurrence"("itemBId");

-- CreateIndex
CREATE INDEX "ItemPopularity_wearCount_idx" ON "ItemPopularity"("wearCount");

-- CreateIndex
CREATE INDEX "GlobalSnapshot_takenAt_idx" ON "GlobalSnapshot"("takenAt");

-- CreateIndex
CREATE UNIQUE INDEX "WatchItem_kind_refId_key" ON "WatchItem"("kind", "refId");
