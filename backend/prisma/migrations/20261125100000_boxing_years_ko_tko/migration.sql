-- AlterTable
ALTER TABLE "Fighter" ADD COLUMN     "boxingYears" INTEGER;

-- AlterTable
ALTER TABLE "FighterRecord" ADD COLUMN     "koWins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tkoWins" INTEGER NOT NULL DEFAULT 0;
