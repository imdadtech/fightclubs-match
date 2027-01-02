-- CreateEnum
CREATE TYPE "NewsCategory" AS ENUM ('RESULTS', 'COMPETITIONS', 'CLUB_LIFE', 'FEDERATIONS', 'HEALTH_RULES');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "NewsItem" (
    "id" TEXT NOT NULL,
    "clubId" TEXT,
    "title" VARCHAR(100) NOT NULL,
    "summary" VARCHAR(240) NOT NULL,
    "body" VARCHAR(5000) NOT NULL,
    "category" "NewsCategory" NOT NULL,
    "disciplines" "Discipline"[] DEFAULT ARRAY[]::"Discipline"[],
    "link" VARCHAR(300),
    "imageKey" TEXT,
    "imageType" TEXT,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NewsItem_clubId_idx" ON "NewsItem"("clubId");

-- CreateIndex
CREATE INDEX "NewsItem_pinned_createdAt_idx" ON "NewsItem"("pinned", "createdAt");

-- AddForeignKey
ALTER TABLE "NewsItem" ADD CONSTRAINT "NewsItem_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
