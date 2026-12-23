\set ON_ERROR_STOP on
\ir mock-auth.sql
\ir 001-founder-guard-staging.sql
\ir test-founder-guard-local.sql
rollback;
select to_regnamespace('auth') is null as mock_auth_absent,
 to_regnamespace('lm_admin_guard_private') is null as lab_schema_absent,
 to_regclass('public.lm_admin_staging_drafts') is null as lab_table_absent;
