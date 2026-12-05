-- CreateEnum
CREATE TYPE "CompetitionScope" AS ENUM ('WHOLE', 'JUZ', 'SURAHS');

-- CreateEnum
CREATE TYPE "CompetitionMode" AS ENUM ('ONLINE', 'IN_PERSON', 'BOTH');

-- CreateEnum
CREATE TYPE "CompetitionJoin" AS ENUM ('OPEN', 'APPROVAL');

-- CreateEnum
CREATE TYPE "CompetitionStatus" AS ENUM ('OPEN', 'CANCELLED', 'FINISHED');

-- CreateEnum
CREATE TYPE "ParticipantStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'REMOVED');

-- AlterEnum
ALTER TYPE "PostType" ADD VALUE 'COMPETITION';

-- CreateTable
CREATE TABLE "Competition" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "scope" "CompetitionScope" NOT NULL DEFAULT 'WHOLE',
    "juz" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "surahs" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "mode" "CompetitionMode" NOT NULL DEFAULT 'ONLINE',
    "location" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "joinDeadline" TIMESTAMP(3) NOT NULL,
    "maxParticipants" INTEGER,
    "joinPolicy" "CompetitionJoin" NOT NULL DEFAULT 'APPROVAL',
    "followersOnly" BOOLEAN NOT NULL DEFAULT false,
    "prizes" TEXT,
    "reminderDays" INTEGER,
    "reminderSentAt" TIMESTAMP(3),
    "status" "CompetitionStatus" NOT NULL DEFAULT 'OPEN',
    "resultsPublishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Competition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitionParticipant" (
    "competitionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ParticipantStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "CompetitionParticipant_pkey" PRIMARY KEY ("competitionId","userId")
);

-- CreateTable
CREATE TABLE "CompetitionWinner" (
    "id" TEXT NOT NULL,
    "competitionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "note" TEXT,

    CONSTRAINT "CompetitionWinner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Competition_postId_key" ON "Competition"("postId");

-- CreateIndex
CREATE INDEX "Competition_status_startsAt_idx" ON "Competition"("status", "startsAt");

-- CreateIndex
CREATE INDEX "Competition_creatorId_idx" ON "Competition"("creatorId");

-- CreateIndex
CREATE INDEX "CompetitionParticipant_userId_idx" ON "CompetitionParticipant"("userId");

-- CreateIndex
CREATE INDEX "CompetitionWinner_competitionId_rank_idx" ON "CompetitionWinner"("competitionId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "CompetitionWinner_competitionId_userId_key" ON "CompetitionWinner"("competitionId", "userId");

-- AddForeignKey
ALTER TABLE "Competition" ADD CONSTRAINT "Competition_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Competition" ADD CONSTRAINT "Competition_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionParticipant" ADD CONSTRAINT "CompetitionParticipant_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionParticipant" ADD CONSTRAINT "CompetitionParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionWinner" ADD CONSTRAINT "CompetitionWinner_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionWinner" ADD CONSTRAINT "CompetitionWinner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
