/*
  Warnings:

  - A unique constraint covering the columns `[overlayToken]` on the table `DonationPage` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `overlayToken` to the `DonationPage` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "mediaUrl" TEXT,
ADD COLUMN     "voiceNoteUrl" TEXT;

-- AlterTable
ALTER TABLE "DonationPage" ADD COLUMN     "alertDuration" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "overlayToken" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL,
    "donationPageId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "targetAmount" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DonationPage_overlayToken_key" ON "DonationPage"("overlayToken");

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_donationPageId_fkey" FOREIGN KEY ("donationPageId") REFERENCES "DonationPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
