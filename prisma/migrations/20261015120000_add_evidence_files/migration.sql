-- AlterTable
ALTER TABLE "evidence" ADD COLUMN     "fileMimeType" TEXT,
ADD COLUMN     "fileName" TEXT,
ADD COLUMN     "fileSize" INTEGER,
ADD COLUMN     "storedFileName" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "evidence_storedFileName_key" ON "evidence"("storedFileName");
