-- LOCAL DISPOSABLE POSTGRES ONLY. Run after mock-auth.sql and migration in same transaction.
-- Synthetic IDs; no actual auth system, credentials, or persistent writes.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data)
values ('00000000-0000-4840-8000-000000000001','authenticated','authenticated','founder-lab@example.invalid','{"role":"admin"}','{}'),
 ('00000000-0000-4840-8000-000000000002','authenticated','authenticated','ordinary-lab@example.invalid','{}','{"role":"admin"}');
insert into lm_admin_guard_private.founders(user_id) values ('00000000-0000-4840-8000-000000000001');
insert into auth.sessions(id,user_id,aal,created_at,updated_at)
values ('00000000-0000-4840-9000-000000000001','00000000-0000-4840-8000-000000000001','aal1',now(),now()),
 ('00000000-0000-4840-9000-000000000002','00000000-0000-4840-8000-000000000001','aal2',now(),now()),
 ('00000000-0000-4840-9000-000000000003','00000000-0000-4840-8000-000000000002','aal1',now(),now()),
 ('00000000-0000-4840-9000-000000000004','00000000-0000-4840-8000-000000000002','aal2',now(),now());
insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at)
values ('00000000-0000-4840-a000-000000000001','00000000-0000-4840-8000-000000000001','totp','verified',now(),now()),
 ('00000000-0000-4840-a000-000000000002','00000000-0000-4840-8000-000000000002','totp','verified',now(),now());
-- Exercise INSERT with founder AAL2 (not a privileged test seed).
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000001","session_id":"00000000-0000-4840-9000-000000000002","aal":"aal2"}',true);
insert into public.lm_admin_staging_drafts values (1,'synthetic only','no real records');
do $$begin
  if has_table_privilege('authenticated','lm_admin_guard_private.founders','SELECT') then raise exception 'FAIL private founder table readable';end if;
  if has_table_privilege('authenticated','public.lm_admin_staging_drafts','DELETE') then raise exception 'FAIL draft DELETE grant';end if;
end$$;
reset role;
set local role anon;
do $$ begin
 begin perform public.lm_admin_staging_mfa_eligible(); raise exception 'FAIL anon eligibility RPC allowed'; exception when insufficient_privilege then null;end;
 begin perform public.lm_admin_staging_authorized(); raise exception 'FAIL anon RPC allowed'; exception when insufficient_privilege then null;end;
 begin perform 1 from public.lm_admin_staging_drafts; raise exception 'FAIL anon table allowed'; exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
do $$
declare i int; usr uuid; sess uuid; aal text; allowed boolean; affected int;
begin
 for i in 1..4 loop
  usr:=case when i<=2 then '00000000-0000-4840-8000-000000000001'::uuid else '00000000-0000-4840-8000-000000000002'::uuid end;
  sess:=('00000000-0000-4840-9000-00000000000'||i)::uuid;
  aal:=case when i%2=0 then 'aal2' else 'aal1' end;
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',usr,'session_id',sess,'aal',aal,'app_metadata',jsonb_build_object('role','admin'),'user_metadata',jsonb_build_object('role','admin'))::text,true);
  if public.lm_admin_staging_mfa_eligible() is distinct from (i<=2) then raise exception 'FAIL pre-MFA eligibility case %',i;end if;
  allowed:=public.lm_admin_staging_authorized();
  if allowed is distinct from (i=2) then raise exception 'FAIL role case %',i; end if;
  select count(*) into affected from public.lm_admin_staging_drafts;
  if affected<>(case when i=2 then 1 else 0 end) then raise exception 'FAIL select case %',i;end if;
  update public.lm_admin_staging_drafts set body='synthetic case '||i where id=1;
  get diagnostics affected=row_count;
  if affected<>(case when i=2 then 1 else 0 end) then raise exception 'FAIL update case %',i;end if;
  if i<>2 then
   begin insert into public.lm_admin_staging_drafts values(1,'bad','bad');raise exception 'FAIL insert %',i;exception when insufficient_privilege then null; end;
  end if;
 end loop;
end $$;
reset role;

-- A stale/or missing session ID must fail; no modification of auth rows required.
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000001","session_id":"00000000-0000-4840-9000-000000000099","aal":"aal2","app_metadata":{"role":"admin"}}',true);
do $$begin if public.lm_admin_staging_authorized() then raise exception 'FAIL non-current session';end if;end$$;
reset role;
-- AAL2 claim inconsistent with current server-side AAL1 session must fail.
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000001","session_id":"00000000-0000-4840-9000-000000000001","aal":"aal2"}',true);
do $$begin if public.lm_admin_staging_authorized() then raise exception 'FAIL inconsistent server session';end if;end$$;
reset role;
-- Allowlisted account not actually admin, even with verified factor and AAL2 session.
insert into lm_admin_guard_private.founders values ('00000000-0000-4840-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000002","session_id":"00000000-0000-4840-9000-000000000004","aal":"aal2","app_metadata":{"role":"admin"},"user_metadata":{"role":"admin"}}',true);
do $$begin if public.lm_admin_staging_authorized() then raise exception 'FAIL current live role mismatch';end if;end$$;
reset role;
-- Fresh isolated fixture: current founder admin and AAL2 session but no verified factor.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data)
values ('00000000-0000-4840-8000-000000000003','authenticated','authenticated','no-mfa-lab@example.invalid','{"role":"admin"}','{}');
insert into lm_admin_guard_private.founders values ('00000000-0000-4840-8000-000000000003');
insert into auth.sessions(id,user_id,aal,created_at,updated_at) values ('00000000-0000-4840-9000-000000000005','00000000-0000-4840-8000-000000000003','aal2',now(),now());
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000003","session_id":"00000000-0000-4840-9000-000000000005","aal":"aal2","app_metadata":{"role":"admin"}}',true);
do $$begin if public.lm_admin_staging_authorized() then raise exception 'FAIL no verified factor';end if;end$$;
reset role;
-- A previously verified founder's expired session cannot grant access.
insert into auth.sessions(id,user_id,aal,created_at,updated_at,not_after) values ('00000000-0000-4840-9000-000000000006','00000000-0000-4840-8000-000000000001','aal2',now(),now(),now()-interval '1 minute');
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4840-8000-000000000001","session_id":"00000000-0000-4840-9000-000000000006","aal":"aal2"}',true);
do $$begin if public.lm_admin_staging_authorized() then raise exception 'FAIL expired session';end if;end$$;
reset role;
select 'PASS: anon, ordinary AAL1/AAL2, founder AAL1, forged metadata, stale/inconsistent/expired session, missing verified MFA, mismatched live role denied; founder AAL2 staged INSERT/SELECT/UPDATE allowed; DELETE/private table grants denied' as result;
