-- CreateEnum
CREATE TYPE "AnnouncementKind" AS ENUM ('SEEK', 'OFFER');

-- CreateEnum
CREATE TYPE "AnnouncementStatus" AS ENUM ('ACTIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "AnnouncementCloseReason" AS ENUM ('FOUND', 'CANCELLED', 'OTHER', 'EXPIRED');

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "kind" "AnnouncementKind" NOT NULL,
    "fighterId" TEXT,
    "discipline" "Discipline" NOT NULL,
    "weightClassKg" DOUBLE PRECISION NOT NULL,
    "fightDate" DATE NOT NULL,
    "place" VARCHAR(80) NOT NULL,
    "minFights" INTEGER,
    "maxFights" INTEGER,
    "minWins" INTEGER,
    "maxLosses" INTEGER,
    "purse" VARCHAR(80),
    "message" VARCHAR(1000) NOT NULL DEFAULT '',
    "status" "AnnouncementStatus" NOT NULL DEFAULT 'ACTIVE',
    "closeReason" "AnnouncementCloseReason",
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnnouncementTarget" (
    "announcementId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnouncementTarget_pkey" PRIMARY KEY ("announcementId","clubId")
);

-- CreateTable
CREATE TABLE "AnnouncementResponse" (
    "id" TEXT NOT NULL,
    "announcementId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "fighterId" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING',
    "seenAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "proposalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnouncementResponse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Announcement_clubId_status_idx" ON "Announcement"("clubId", "status");

-- CreateIndex
CREATE INDEX "Announcement_status_fightDate_idx" ON "Announcement"("status", "fightDate");

-- CreateIndex
CREATE INDEX "AnnouncementTarget_clubId_idx" ON "AnnouncementTarget"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "AnnouncementResponse_proposalId_key" ON "AnnouncementResponse"("proposalId");

-- CreateIndex
CREATE INDEX "AnnouncementResponse_clubId_idx" ON "AnnouncementResponse"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "AnnouncementResponse_announcementId_fighterId_key" ON "AnnouncementResponse"("announcementId", "fighterId");

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_fighterId_fkey" FOREIGN KEY ("fighterId") REFERENCES "Fighter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementTarget" ADD CONSTRAINT "AnnouncementTarget_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementTarget" ADD CONSTRAINT "AnnouncementTarget_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementResponse" ADD CONSTRAINT "AnnouncementResponse_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementResponse" ADD CONSTRAINT "AnnouncementResponse_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementResponse" ADD CONSTRAINT "AnnouncementResponse_fighterId_fkey" FOREIGN KEY ("fighterId") REFERENCES "Fighter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementResponse" ADD CONSTRAINT "AnnouncementResponse_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
