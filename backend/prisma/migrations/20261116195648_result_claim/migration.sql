-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateTable
CREATE TABLE "ResultClaim" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "ResultClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ResultClaim_proposalId_idx" ON "ResultClaim"("proposalId");

-- CreateIndex
CREATE INDEX "ResultClaim_status_idx" ON "ResultClaim"("status");

-- AddForeignKey
ALTER TABLE "ResultClaim" ADD CONSTRAINT "ResultClaim_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultClaim" ADD CONSTRAINT "ResultClaim_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
