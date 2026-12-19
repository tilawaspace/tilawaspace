-- Sign in with Apple
ALTER TABLE "User" ADD COLUMN "appleSub" TEXT;
ALTER TABLE "User" ADD COLUMN "appleRefreshToken" TEXT;
CREATE UNIQUE INDEX "User_appleSub_key" ON "User"("appleSub");
