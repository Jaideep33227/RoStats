-- CreateTable
CREATE TABLE "GameLatest" (
    "universeId" BIGINT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "creatorName" TEXT,
    "creatorId" BIGINT,
    "creatorType" TEXT,
    "genre" TEXT,
    "iconUrl" TEXT,
    "thumbnailUrl" TEXT,
    "playing" INTEGER NOT NULL DEFAULT 0,
    "visits" BIGINT NOT NULL DEFAULT 0,
    "favorites" INTEGER NOT NULL DEFAULT 0,
    "upVotes" INTEGER NOT NULL DEFAULT 0,
    "downVotes" INTEGER NOT NULL DEFAULT 0,
    "estEarnings" REAL NOT NULL DEFAULT 0,
    "estEarningsRobux" REAL NOT NULL DEFAULT 0,
    "sessionMinutes" REAL,
    "rankOverall" INTEGER,
    "change24hPct" REAL,
    "rankChange24h" INTEGER,
    "isNew" BOOLEAN NOT NULL DEFAULT false,
    "hype" INTEGER NOT NULL DEFAULT 0,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "UgcLatest" (
    "assetId" BIGINT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "assetType" TEXT,
    "category" TEXT,
    "creatorName" TEXT,
    "creatorId" BIGINT,
    "price" INTEGER,
    "isLimited" BOOLEAN NOT NULL DEFAULT false,
    "iconUrl" TEXT,
    "favorites" INTEGER,
    "rap" INTEGER,
    "lowestResalePrice" INTEGER,
    "numSellers" INTEGER,
    "salesEstimate" INTEGER,
    "favChange24h" INTEGER,
    "priceChange24h" REAL,
    "value" TEXT,
    "demand" TEXT,
    "trend" TEXT,
    "projected" BOOLEAN NOT NULL DEFAULT false,
    "rare" BOOLEAN NOT NULL DEFAULT false,
    "takenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "GameLatest_playing_idx" ON "GameLatest"("playing");

-- CreateIndex
CREATE INDEX "GameLatest_estEarnings_idx" ON "GameLatest"("estEarnings");

-- CreateIndex
CREATE INDEX "GameLatest_sessionMinutes_idx" ON "GameLatest"("sessionMinutes");

-- CreateIndex
CREATE INDEX "GameLatest_change24hPct_idx" ON "GameLatest"("change24hPct");

-- CreateIndex
CREATE INDEX "GameLatest_rankOverall_idx" ON "GameLatest"("rankOverall");

-- CreateIndex
CREATE INDEX "UgcLatest_favorites_idx" ON "UgcLatest"("favorites");

-- CreateIndex
CREATE INDEX "UgcLatest_isLimited_idx" ON "UgcLatest"("isLimited");
