-- CreateEnum
CREATE TYPE "ProposalWinner" AS ENUM ('FROM', 'TO', 'DRAW');

-- AlterTable
ALTER TABLE "Proposal" ADD COLUMN     "resultAt" TIMESTAMP(3),
ADD COLUMN     "resultDiscipline" "Discipline",
ADD COLUMN     "winner" "ProposalWinner";
