/*
  Warnings:

  - You are about to drop the column `trialEndsAt` on the `clinicas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "clinicas" DROP COLUMN "trialEndsAt",
ALTER COLUMN "planStatus" SET DEFAULT 'active';
