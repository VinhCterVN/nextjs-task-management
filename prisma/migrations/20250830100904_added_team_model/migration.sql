-- AlterTable
ALTER TABLE "public"."Staff" ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "teamId" INTEGER;

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "passwordHash" TEXT;

-- CreateTable
CREATE TABLE "public"."Team" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_StaffToTeam" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_StaffToTeam_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_StaffToTeam_B_index" ON "public"."_StaffToTeam"("B");

-- AddForeignKey
ALTER TABLE "public"."_StaffToTeam" ADD CONSTRAINT "_StaffToTeam_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_StaffToTeam" ADD CONSTRAINT "_StaffToTeam_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
