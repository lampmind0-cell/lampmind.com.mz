-- LOCAL DISPOSABLE POSTGRES ONLY. Run with psql as superuser in a fresh database
-- named lampmind_guard_test, with no auth schema. This is *not* Supabase auth.
\set ON_ERROR_STOP on
do $$ begin
 if current_database()<>'lampmind_guard_test' or to_regnamespace('auth') is not null
 then raise exception 'Refusing to create mock Auth outside disposable test database';end if;
end $$;
begin;
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key,aud text,role text,email text,raw_app_meta_data jsonb,raw_user_meta_data jsonb,is_anonymous boolean not null default false,banned_until timestamptz,deleted_at timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id),aal text,created_at timestamptz,updated_at timestamptz,not_after timestamptz);
create table auth.mfa_factors(id uuid primary key,user_id uuid not null references auth.users(id),factor_type text,status text,created_at timestamptz,updated_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}')$$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.jwt(),auth.uid() to anon,authenticated;
