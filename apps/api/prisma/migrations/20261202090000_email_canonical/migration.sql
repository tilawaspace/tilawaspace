-- One account per real inbox (filled for existing accounts on server start).
ALTER TABLE "User" ADD COLUMN "emailCanonical" TEXT;
CREATE UNIQUE INDEX "User_emailCanonical_key" ON "User"("emailCanonical");
