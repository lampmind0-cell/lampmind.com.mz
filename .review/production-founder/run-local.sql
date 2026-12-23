\set ON_ERROR_STOP on
\ir mock-auth.sql
\ir seed-one-founder.sql
\ir 01-founder-bootstrap-review.sql
\ir test-bootstrap-local.sql
rollback;
select to_regnamespace('auth') is null as mock_auth_absent,to_regnamespace('lm_admin_guard_private') is null as guard_absent,to_regclass('public.lm_admin_staging_drafts') is null as synthetic_draft_absent;