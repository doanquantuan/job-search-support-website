-- Khởi tạo các database kiểm thử tách biệt hoàn toàn với môi trường dev
CREATE DATABASE job_search_company_test;
CREATE DATABASE job_search_notification_test;
CREATE DATABASE job_search_job_test;
CREATE DATABASE job_search_auth_test;
CREATE DATABASE job_search_user_test;
CREATE DATABASE job_search_application_test;

\connect job_search_company_test
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
