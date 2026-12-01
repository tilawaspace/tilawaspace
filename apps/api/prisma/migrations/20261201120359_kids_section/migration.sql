-- CreateEnum
CREATE TYPE "GuardianStatus" AS ENUM ('NONE', 'INVITED', 'LINKED', 'DECLINED');

-- CreateEnum
CREATE TYPE "ChildSurahStatus" AS ENUM ('LEARNING', 'MEMORIZED');

-- AlterTable
ALTER TABLE "Enrollment" ADD COLUMN     "childId" TEXT,
ADD COLUMN     "guardianInvitedAt" TIMESTAMP(3),
ADD COLUMN     "guardianStatus" "GuardianStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "guardianUserId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "kidsPinHash" TEXT;

-- CreateTable
CREATE TABLE "ChildProfile" (
    "id" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "birthYear" INTEGER,
    "gender" "Gender",
    "avatar" TEXT NOT NULL DEFAULT 'star',
    "goal" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChildProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChildSurah" (
    "childId" TEXT NOT NULL,
    "surahNumber" INTEGER NOT NULL,
    "status" "ChildSurahStatus" NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChildSurah_pkey" PRIMARY KEY ("childId","surahNumber")
);

-- CreateTable
CREATE TABLE "GameResult" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "game" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "stars" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChildProfile_parentId_idx" ON "ChildProfile"("parentId");

-- CreateIndex
CREATE INDEX "GameResult_childId_createdAt_idx" ON "GameResult"("childId", "createdAt");

-- CreateIndex
CREATE INDEX "Enrollment_guardianUserId_guardianStatus_idx" ON "Enrollment"("guardianUserId", "guardianStatus");

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_guardianUserId_fkey" FOREIGN KEY ("guardianUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildProfile" ADD CONSTRAINT "ChildProfile_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildSurah" ADD CONSTRAINT "ChildSurah_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameResult" ADD CONSTRAINT "GameResult_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
