-- AlterTable
ALTER TABLE "InterclubBoxer" ADD COLUMN     "memberId" TEXT;

-- AlterTable
ALTER TABLE "InterclubCallResponse" ADD COLUMN     "fighterIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "memberIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "participantId" TEXT;

-- AlterTable
ALTER TABLE "Member" ADD COLUMN     "birthDate" DATE,
ADD COLUMN     "sex" "Sex",
ADD COLUMN     "weightKg" DOUBLE PRECISION;
