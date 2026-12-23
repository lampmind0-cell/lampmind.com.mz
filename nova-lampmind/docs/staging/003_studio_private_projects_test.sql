-- Run only on isolated staging. Synthetic users and all project changes roll back.
begin;
insert into auth.users (id,aud,role,email,email_confirmed_at,created_at,updated_at) values
 ('00000000-0000-4000-8000-000000002101','authenticated','authenticated','studio-a@example.invalid',now(),now(),now()),
 ('00000000-0000-4000-8000-000000002102','authenticated','authenticated','studio-b@example.invalid',now(),now(),now());
do $$ begin
 if has_table_privilege('anon','public.lm_studio_projects','select') or has_table_privilege('anon','public.lm_studio_projects','insert')
 or has_column_privilege('authenticated','public.lm_studio_projects','owner_id','insert')
 or has_column_privilege('authenticated','public.lm_studio_projects','owner_id','update')
 or has_column_privilege('authenticated','public.lm_studio_projects','kind','update')
 or has_column_privilege('authenticated','public.lm_studio_projects','slot','insert')
 then raise exception 'FAIL grants'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000002101","role":"authenticated","is_anonymous":false}',true);
do $$
declare a uuid; w jsonb:='{"name":"Website A","summary":"Synthetic project","offer":"","theme":"azul","type":"negocio"}'; b jsonb:='{"bot_name":"Bot A","instructions":"Synthetic instructions","greeting":"Olá","knowledge":[{"question":"Horário?","answer":"8h às 17h"}],"model":"local-demo"}'; i int; n int;
begin
 insert into public.lm_studio_projects(kind,content) values('website',w) returning id into a;
 perform set_config('lm_test.studio_a',a::text,true);
 if not exists(select 1 from public.lm_studio_projects where id=a and owner_id=auth.uid() and title='Website A' and slot=1 and revision=1)
 then raise exception 'FAIL create or derived ownership'; end if;
 update public.lm_studio_projects set content=w||'{"name":"Website A Edited"}' where id=a and revision=1;
 if not exists(select 1 from public.lm_studio_projects where id=a and revision=2 and title='Website A Edited') then raise exception 'FAIL update revision'; end if;
 insert into public.lm_studio_projects(kind,content) values('chatbot',b);
 begin
  insert into public.lm_studio_projects(owner_id,kind,content) values('00000000-0000-4000-8000-000000002102','website',w);
  raise exception 'FAIL forged insert owner';
 exception when insufficient_privilege then null; end;
 begin
  update public.lm_studio_projects set owner_id='00000000-0000-4000-8000-000000002102' where id=a;
  raise exception 'FAIL owner reassignment';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('website',w||'{"html":"<script>invalid</script>"}');
  raise exception 'FAIL arbitrary generated HTML';
 exception when invalid_parameter_value then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('website',w||'{"name":null}');
  raise exception 'FAIL null name';
 exception when invalid_parameter_value then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('unknown',w);
  raise exception 'FAIL invalid kind';
 exception when invalid_parameter_value then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('website',w||jsonb_build_object('summary',repeat('x',70000)));
  raise exception 'FAIL payload size';
 exception when invalid_parameter_value then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('chatbot',b||'{"model":"paid"}');
  raise exception 'FAIL external model';
 exception when invalid_parameter_value then null; end;
 begin
  insert into public.lm_studio_projects(kind,content) values('chatbot',b||'{"knowledge":[{"question":1,"answer":"x"}]}');
  raise exception 'FAIL knowledge shape';
 exception when invalid_parameter_value then null; end;
 for i in 1..8 loop insert into public.lm_studio_projects(kind,content) values('website',w); end loop;
 select count(*) into n from public.lm_studio_projects;
 if n<>10 then raise exception 'FAIL expected ten projects'; end if;
 begin
  insert into public.lm_studio_projects(kind,content) values('website',w);
  raise exception 'FAIL quota exceeded';
 exception when invalid_parameter_value then null; end;
 delete from public.lm_studio_projects where slot=10;
 insert into public.lm_studio_projects(kind,content) values('website',w);
 if (select count(*) from public.lm_studio_projects)<>10 then raise exception 'FAIL slot not reusable'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000002102","role":"authenticated","is_anonymous":false}',true);
do $$
declare a uuid:=current_setting('lm_test.studio_a')::uuid;
 w jsonb:='{"name":"Website B","summary":"Synthetic project","offer":"","theme":"verde","type":"portfolio"}'; n int;
begin
 if exists(select 1 from public.lm_studio_projects where id=a) then raise exception 'FAIL read across accounts'; end if;
 update public.lm_studio_projects set content=w where id=a; get diagnostics n=row_count;
 if n<>0 then raise exception 'FAIL update across accounts'; end if;
 delete from public.lm_studio_projects where id=a; get diagnostics n=row_count;
 if n<>0 then raise exception 'FAIL delete across accounts'; end if;
 insert into public.lm_studio_projects(kind,content) values('website',w);
 if (select count(*) from public.lm_studio_projects)<>1 then raise exception 'FAIL independent quotas'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000002101","role":"authenticated","is_anonymous":true}',true);
do $$ begin
 if exists(select 1 from public.lm_studio_projects) then raise exception 'FAIL anonymous user visible data'; end if;
 begin
 insert into public.lm_studio_projects(kind,content) values('website','{"name":"Anonymous","summary":"Test","offer":"","theme":"azul","type":"negocio"}');
 raise exception 'FAIL anonymous user insertion';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'PASS: grants, derived owner, typed content, size, revision, immutable metadata, 10-slot quota, reuse, cross-user isolation and anonymous session rejection' as result;
