-- CreateTable
CREATE TABLE "VoiceAdhan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL,
    "durationSec" INTEGER NOT NULL DEFAULT 0,
    "fajr" BOOLEAN NOT NULL DEFAULT false,
    "postId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceAdhan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VoiceAdhan_userId_createdAt_idx" ON "VoiceAdhan"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "VoiceAdhan" ADD CONSTRAINT "VoiceAdhan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
