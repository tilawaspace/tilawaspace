-- AlterTable
ALTER TABLE "Competition" ADD COLUMN     "ageMax" INTEGER,
ADD COLUMN     "ageMin" INTEGER,
ADD COLUMN     "requiredInfo" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "CompetitionParticipant" ADD COLUMN     "info" JSONB;
