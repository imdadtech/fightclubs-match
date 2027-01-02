-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "sparring" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Proposal" ADD COLUMN     "sparring" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "InterclubCall" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "place" VARCHAR(80) NOT NULL,
    "disciplines" "Discipline"[],
    "message" VARCHAR(1000) NOT NULL DEFAULT '',
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterclubCall_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterclubCallTarget" (
    "callId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,

    CONSTRAINT "InterclubCallTarget_pkey" PRIMARY KEY ("callId","clubId")
);

-- CreateTable
CREATE TABLE "InterclubCallResponse" (
    "id" TEXT NOT NULL,
    "callId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING',
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterclubCallResponse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InterclubCall_clubId_idx" ON "InterclubCall"("clubId");

-- CreateIndex
CREATE INDEX "InterclubCallTarget_clubId_idx" ON "InterclubCallTarget"("clubId");

-- CreateIndex
CREATE INDEX "InterclubCallResponse_clubId_idx" ON "InterclubCallResponse"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "InterclubCallResponse_callId_clubId_key" ON "InterclubCallResponse"("callId", "clubId");

-- AddForeignKey
ALTER TABLE "InterclubCall" ADD CONSTRAINT "InterclubCall_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubCallTarget" ADD CONSTRAINT "InterclubCallTarget_callId_fkey" FOREIGN KEY ("callId") REFERENCES "InterclubCall"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubCallTarget" ADD CONSTRAINT "InterclubCallTarget_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubCallResponse" ADD CONSTRAINT "InterclubCallResponse_callId_fkey" FOREIGN KEY ("callId") REFERENCES "InterclubCall"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubCallResponse" ADD CONSTRAINT "InterclubCallResponse_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
