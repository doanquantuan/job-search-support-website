-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('NORMAL', 'FLAGGED_UNDER_REVIEW', 'AUTO_HIDDEN', 'BANNED');

-- AlterEnum
ALTER TYPE "JobPostStatus" ADD VALUE 'AUTO_HIDDEN';
ALTER TYPE "JobPostStatus" ADD VALUE 'BANNED';

-- AlterTable
ALTER TABLE "job_reports" ADD COLUMN     "snapshot" JSONB,
ADD COLUMN     "weight" DOUBLE PRECISION NOT NULL DEFAULT 1.0;

-- CreateTable
CREATE TABLE "job_report_summaries" (
    "jobId" UUID NOT NULL,
    "totalReports" INTEGER NOT NULL DEFAULT 0,
    "pendingReports" INTEGER NOT NULL DEFAULT 0,
    "riskScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'NORMAL',

    CONSTRAINT "job_report_summaries_pkey" PRIMARY KEY ("jobId")
);

-- CreateIndex
CREATE INDEX "job_report_summaries_moderationStatus_idx" ON "job_report_summaries"("moderationStatus");

-- CreateIndex
CREATE INDEX "job_report_summaries_riskScore_idx" ON "job_report_summaries"("riskScore");

-- CreateIndex
CREATE INDEX "job_reports_reportedBy_reportedAt_idx" ON "job_reports"("reportedBy", "reportedAt");

-- AddForeignKey
ALTER TABLE "job_report_summaries" ADD CONSTRAINT "job_report_summaries_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job_posts"("jobId") ON DELETE CASCADE ON UPDATE CASCADE;
