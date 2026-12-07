-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('GALA', 'TOURNAMENT', 'STAGE', 'OTHER');

-- CreateTable
CREATE TABLE "ClubEvent" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "type" "EventType" NOT NULL,
    "discipline" "Discipline",
    "eventDate" DATE NOT NULL,
    "place" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000) NOT NULL DEFAULT '',
    "link" VARCHAR(300),
    "poster" BYTEA,
    "posterType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClubEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClubEvent_clubId_idx" ON "ClubEvent"("clubId");

-- CreateIndex
CREATE INDEX "ClubEvent_eventDate_idx" ON "ClubEvent"("eventDate");

-- AddForeignKey
ALTER TABLE "ClubEvent" ADD CONSTRAINT "ClubEvent_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

