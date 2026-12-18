-- Bật extension tìm kiếm gần đúng (trigram) và bỏ dấu tiếng Việt
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Hàm wrapper IMMUTABLE để PostgreSQL cho phép đánh GIN expression index với unaccent
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $func$
  SELECT public.unaccent('public.unaccent', $1)
$func$;

-- Composite index cho truy vấn danh sách công khai & admin theo trạng thái + sắp xếp phổ biến
CREATE INDEX IF NOT EXISTS "companies_verificationStatus_createdAt_idx"
  ON "companies" ("verificationStatus", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "companies_verificationStatus_viewCount_idx"
  ON "companies" ("verificationStatus", "viewCount" DESC, "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "companies_verificationStatus_companySize_idx"
  ON "companies" ("verificationStatus", "companySize");

-- GIN trigram index không dấu cho tìm kiếm nhanh theo tên, ngành nghề, tỉnh thành và mô tả
CREATE INDEX IF NOT EXISTS "companies_companyName_trgm_idx"
  ON "companies" USING gin (lower(public.immutable_unaccent("companyName")) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "companies_industry_trgm_idx"
  ON "companies" USING gin (lower(public.immutable_unaccent("industry")) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "companies_province_trgm_idx"
  ON "companies" USING gin (lower(public.immutable_unaccent("province")) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "companies_description_trgm_idx"
  ON "companies" USING gin (lower(public.immutable_unaccent(COALESCE("description", ''))) gin_trgm_ops);
