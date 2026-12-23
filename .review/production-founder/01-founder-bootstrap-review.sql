-- REVIEW ONLY — do not apply until owner-approved and exact production policy drift gate passes.
DO $bootstrap_preflight$
BEGIN
 IF (SELECT count(*) FROM auth.users)<>1 OR
    (SELECT count(*) FROM auth.users WHERE raw_app_meta_data->>'role'='admin' AND NOT is_anonymous AND deleted_at IS NULL AND (banned_until IS NULL OR banned_until<=now()))<>1 THEN
  RAISE EXCEPTION 'Founder bootstrap refused: expected exactly one existing, eligible, trusted admin; re-audit';
 END IF;
 IF to_regnamespace('lm_admin_guard_private') IS NOT NULL OR to_regprocedure('public.lm_admin_mfa_eligible()') IS NOT NULL OR to_regprocedure('public.lm_admin_authorized()') IS NOT NULL THEN RAISE EXCEPTION 'Founder bootstrap targets already exist; re-audit'; END IF;
END;
$bootstrap_preflight$;
-- PRODUCTION REVIEW ONLY. Execute only after founder confirms ownership and separately authorizes this exact migration. No Auth updates.
-- Independent new schema/table; no existing policies/data are modified.
create schema lm_admin_guard_private;
revoke all on schema lm_admin_guard_private from public, anon, authenticated;
grant usage on schema lm_admin_guard_private to authenticated;

create table lm_admin_guard_private.founders (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table lm_admin_guard_private.founders enable row level security;
revoke all on lm_admin_guard_private.founders from public, anon, authenticated;
-- Deliberately empty. No self-claim or automatic promotion.
-- Distinct eligibility predicate permits a pre-approved founder to enroll TOTP at AAL1.
-- It grants no draft access and does not expose membership to other sessions.
create function lm_admin_guard_private.is_eligible()
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'is_anonymous','false')='false'
 and exists (
   select 1 from lm_admin_guard_private.founders f
   join auth.users u on u.id=f.user_id
   join auth.sessions s on s.user_id=u.id
   where f.user_id=auth.uid()
     and u.raw_app_meta_data->>'role'='admin'
     and not u.is_anonymous
     and u.deleted_at is null
     and (u.banned_until is null or u.banned_until<=now())
     and s.id::text=auth.jwt()->>'session_id'
     and (s.not_after is null or s.not_after>now())
 );
$$;
revoke all on function lm_admin_guard_private.is_eligible() from public, anon, authenticated;
grant execute on function lm_admin_guard_private.is_eligible() to authenticated;
create function public.lm_admin_mfa_eligible() returns boolean
language sql stable security invoker set search_path='' as $$
 select lm_admin_guard_private.is_eligible();
$$;
revoke all on function public.lm_admin_mfa_eligible() from public, anon, authenticated;
grant execute on function public.lm_admin_mfa_eligible() to authenticated;

create function lm_admin_guard_private.is_founder()
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2', false)
 and coalesce(auth.jwt()->>'is_anonymous','false')='false'
 and exists (
   select 1 from lm_admin_guard_private.founders f
   join auth.users u on u.id=f.user_id
   join auth.sessions s on s.user_id=u.id
   where f.user_id=auth.uid()
     and u.raw_app_meta_data->>'role'='admin'
     and not u.is_anonymous
     and u.deleted_at is null
     and (u.banned_until is null or u.banned_until<=now())
     and s.id::text=auth.jwt()->>'session_id'
     and s.aal::text='aal2'
     and (s.not_after is null or s.not_after>now())
     and exists(select 1 from auth.mfa_factors m where m.user_id=u.id and m.status::text='verified')
 );
$$;
revoke all on function lm_admin_guard_private.is_founder() from public, anon, authenticated;
grant execute on function lm_admin_guard_private.is_founder() to authenticated;

-- Exposed invoker function returns only a boolean (no privilege escalation).
create function public.lm_admin_authorized() returns boolean
language sql stable security invoker set search_path='' as $$
 select lm_admin_guard_private.is_founder();
$$;
revoke all on function public.lm_admin_authorized() from public, anon, authenticated;
grant execute on function public.lm_admin_authorized() to authenticated;


-- Internal-only allowlist insertion. No returned identity or hard-coded personal identifier.
DO $bootstrap$
DECLARE n integer;
BEGIN
 INSERT INTO lm_admin_guard_private.founders(user_id)
 SELECT u.id FROM auth.users u
 WHERE u.raw_app_meta_data->>'role'='admin' AND NOT u.is_anonymous AND u.deleted_at IS NULL
   AND (u.banned_until IS NULL OR u.banned_until<=now())
   AND (SELECT count(*) FROM auth.users)=1;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Founder allowlist bootstrap refused: expected one insert'; END IF;
END;
$bootstrap$;
