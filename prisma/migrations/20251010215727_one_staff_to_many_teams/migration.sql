/*
  Warnings:

  - You are about to drop the `_StaffToTeam` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."_StaffToTeam" DROP CONSTRAINT "_StaffToTeam_A_fkey";

-- DropForeignKey
ALTER TABLE "public"."_StaffToTeam" DROP CONSTRAINT "_StaffToTeam_B_fkey";

-- DropTable
DROP TABLE "public"."_StaffToTeam";

-- AddForeignKey
ALTER TABLE "public"."staff" ADD CONSTRAINT "staff_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "public"."teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
