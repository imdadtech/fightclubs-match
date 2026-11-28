-- CreateEnum
CREATE TYPE "AgeCategory" AS ENUM ('MINIME', 'CADET', 'JUNIOR', 'SENIOR');

-- CreateTable
CREATE TABLE "Interclub" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "date" DATE NOT NULL,
    "maxWeightGapKg" DOUBLE PRECISION NOT NULL,
    "maxFightGap" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Interclub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterclubClub" (
    "id" TEXT NOT NULL,
    "interclubId" TEXT NOT NULL,
    "clubId" TEXT,
    "name" VARCHAR(80) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "InterclubClub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterclubBoxer" (
    "id" TEXT NOT NULL,
    "interclubId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "fighterId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "ageCategory" "AgeCategory" NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "fights" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterclubBoxer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sparring" (
    "id" TEXT NOT NULL,
    "interclubId" TEXT NOT NULL,
    "boxerAId" TEXT NOT NULL,
    "boxerBId" TEXT NOT NULL,
    "validatedAt" TIMESTAMP(3),
    "coachChoice" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sparring_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Interclub_clubId_idx" ON "Interclub"("clubId");

-- CreateIndex
CREATE INDEX "InterclubClub_interclubId_idx" ON "InterclubClub"("interclubId");

-- CreateIndex
CREATE INDEX "InterclubBoxer_interclubId_idx" ON "InterclubBoxer"("interclubId");

-- CreateIndex
CREATE INDEX "InterclubBoxer_participantId_idx" ON "InterclubBoxer"("participantId");

-- CreateIndex
CREATE UNIQUE INDEX "Sparring_boxerAId_key" ON "Sparring"("boxerAId");

-- CreateIndex
CREATE UNIQUE INDEX "Sparring_boxerBId_key" ON "Sparring"("boxerBId");

-- CreateIndex
CREATE INDEX "Sparring_interclubId_idx" ON "Sparring"("interclubId");

-- AddForeignKey
ALTER TABLE "Interclub" ADD CONSTRAINT "Interclub_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubClub" ADD CONSTRAINT "InterclubClub_interclubId_fkey" FOREIGN KEY ("interclubId") REFERENCES "Interclub"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubClub" ADD CONSTRAINT "InterclubClub_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubBoxer" ADD CONSTRAINT "InterclubBoxer_interclubId_fkey" FOREIGN KEY ("interclubId") REFERENCES "Interclub"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterclubBoxer" ADD CONSTRAINT "InterclubBoxer_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "InterclubClub"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sparring" ADD CONSTRAINT "Sparring_interclubId_fkey" FOREIGN KEY ("interclubId") REFERENCES "Interclub"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sparring" ADD CONSTRAINT "Sparring_boxerAId_fkey" FOREIGN KEY ("boxerAId") REFERENCES "InterclubBoxer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sparring" ADD CONSTRAINT "Sparring_boxerBId_fkey" FOREIGN KEY ("boxerBId") REFERENCES "InterclubBoxer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
