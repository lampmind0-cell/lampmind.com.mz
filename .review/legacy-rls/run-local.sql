\set ON_ERROR_STOP on
\ir mock-auth.sql
\ir 00-founder-guard-prerequisite.sql
\ir mock-legacy-schema.sql
\ir 01-legacy-rls-review.sql
\ir test-legacy-rls-local.sql
rollback;
select to_regnamespace('auth') is null as mock_auth_absent,
 to_regnamespace('lm_admin_guard_private') is null as guard_absent,
 to_regclass('public.candidaturas') is null as fixture_absent;
