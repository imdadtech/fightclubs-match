-- CreateTable
CREATE TABLE "UserAppData" (
    "userId" TEXT NOT NULL,
    "fcmToken" TEXT NOT NULL,

    CONSTRAINT "UserAppData_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "UserAppData_fcmToken_idx" ON "UserAppData"("fcmToken");

-- AddForeignKey
ALTER TABLE "UserAppData" ADD CONSTRAINT "UserAppData_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
