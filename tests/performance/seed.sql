\set ON_ERROR_STOP on

BEGIN;
INSERT INTO occupations ("occupationId", "occupationName")
VALUES ('00000000-0000-4000-8000-000000000001', 'Benchmark Software Engineering')
ON CONFLICT ("occupationId") DO NOTHING;

INSERT INTO specializations ("specializationId", "specializationName", "occupationId")
VALUES ('00000000-0000-4000-8000-000000000002', 'Benchmark Web Development',
        '00000000-0000-4000-8000-000000000001')
ON CONFLICT ("specializationId") DO NOTHING;

INSERT INTO job_posts (
  "jobId", "userId", "companyId", province, address, title, description,
  requirements, benefits, "workingHours", "salaryType", "jobLevel",
  "educationLevel", "workMode", "employmentType", status, "publishedAt",
  deadline, "createdAt", "updatedAt"
)
SELECT
  ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  ('30000000-0000-4000-8000-' || lpad((1 + (n - 1) % 100)::text, 12, '0'))::uuid,
  CASE WHEN n % 2 = 0 THEN 'Ha Noi' ELSE 'Ho Chi Minh' END,
  'Benchmark office',
  (ARRAY['Backend', 'Frontend', 'Full Stack', 'Platform'])[1 + n % 4] || ' Developer ' || n,
  'Synthetic job for JMeter testing.',
  'Experience developing web applications.', 'Standard simulated benefits.', '09:00-17:00',
  'NEGOTIABLE', 'JUNIOR', 'NO_REQUIREMENT', 'HYBRID', 'FULL_TIME', 'PUBLISHED',
  now() - n * interval '1 second', now() + interval '30 days',
  now() - n * interval '1 second', now()
FROM generate_series(1, 1000) AS series(n)
ON CONFLICT ("jobId") DO NOTHING;

INSERT INTO job_post_specializations ("jobId", "specializationId")
SELECT "jobId", '00000000-0000-4000-8000-000000000002'::uuid
FROM job_posts
WHERE "jobId"::text LIKE '10000000-0000-4000-8000-%'
ON CONFLICT DO NOTHING;
COMMIT;

\connect benchmark_companies
INSERT INTO companies (
  "companyId", "recruiterId", "companyName", email, phone, "taxCode",
  industry, province, address, "verificationStatus", "updatedAt"
)
SELECT
  ('30000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'Benchmark Company ' || n, 'company-' || n || '@example.invalid',
  '0000000000', 'BENCHMARK-' || n, 'Software', 'Ha Noi',
  'Benchmark office', 'APPROVED', now()
FROM generate_series(1, 100) AS series(n)
ON CONFLICT ("companyId") DO NOTHING;
