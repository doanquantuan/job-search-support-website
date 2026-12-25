BEGIN;

ALTER TABLE "applications"
    DROP CONSTRAINT "applications_jobSeekerId_fkey",
    ADD CONSTRAINT "applications_jobSeekerId_fkey"
        FOREIGN KEY ("jobSeekerId") REFERENCES "users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;

DROP TABLE "job_seekers";

COMMIT;
