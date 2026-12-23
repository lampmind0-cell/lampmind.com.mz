-- STAGING ONLY: Never run on production.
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
     and s.id::text=auth.jwt()->>'session_id'
     and (s.not_after is null or s.not_after>now())
 );
$$;
revoke all on function lm_admin_guard_private.is_eligible() from public, anon, authenticated;
grant execute on function lm_admin_guard_private.is_eligible() to authenticated;
create function public.lm_admin_staging_mfa_eligible() returns boolean
language sql stable security invoker set search_path='' as $$
 select lm_admin_guard_private.is_eligible();
$$;
revoke all on function public.lm_admin_staging_mfa_eligible() from public, anon, authenticated;
grant execute on function public.lm_admin_staging_mfa_eligible() to authenticated;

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
     and s.id::text=auth.jwt()->>'session_id'
     and s.aal::text='aal2'
     and (s.not_after is null or s.not_after>now())
     and exists(select 1 from auth.mfa_factors m where m.user_id=u.id and m.status::text='verified')
 );
$$;
revoke all on function lm_admin_guard_private.is_founder() from public, anon, authenticated;
grant execute on function lm_admin_guard_private.is_founder() to authenticated;

-- Exposed invoker function returns only a boolean (no privilege escalation).
create function public.lm_admin_staging_authorized() returns boolean
language sql stable security invoker set search_path='' as $$
 select lm_admin_guard_private.is_founder();
$$;
revoke all on function public.lm_admin_staging_authorized() from public, anon, authenticated;
grant execute on function public.lm_admin_staging_authorized() to authenticated;

-- Isolated staging draft. Never renders on the public site. No payments/content publication.
create table public.lm_admin_staging_drafts (
 id integer primary key check(id=1),
 title text not null check(char_length(btrim(title)) between 1 and 100),
 body text not null check(char_length(body)<=1000)
);
alter table public.lm_admin_staging_drafts enable row level security;
revoke all on public.lm_admin_staging_drafts from public, anon, authenticated;
grant select, insert, update on public.lm_admin_staging_drafts to authenticated;
create policy founder_select on public.lm_admin_staging_drafts for select to authenticated
 using ((select lm_admin_guard_private.is_founder()));
create policy founder_insert on public.lm_admin_staging_drafts for insert to authenticated
 with check ((select lm_admin_guard_private.is_founder()));
create policy founder_update on public.lm_admin_staging_drafts for update to authenticated
 using ((select lm_admin_guard_private.is_founder())) with check ((select lm_admin_guard_private.is_founder()));
