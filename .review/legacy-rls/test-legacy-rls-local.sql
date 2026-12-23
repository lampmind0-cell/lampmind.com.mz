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

-- Synthetic application/public rows.
insert into blog_posts values(1,'00000000-0000-4840-8000-000000000001','public',null,'public blog');
insert into materiais values(1,null,'public',null,'public book');
insert into servicos values(1,null,'public',null,'public service');
insert into candidaturas values(1,'00000000-0000-4840-8000-000000000001','new',null,'private synthetic');
insert into feedback values(1,null,'new',null,'private feedback');
insert into lampmind_service_requests values(1,'00000000-0000-4840-8000-000000000001','recebido',null,'founder request'),(2,'00000000-0000-4840-8000-000000000002','recebido',null,'member request');
insert into lampmind_projects values('00000000-0000-4840-b000-000000000001','00000000-0000-4840-8000-000000000001'),('00000000-0000-4840-b000-000000000002','00000000-0000-4840-8000-000000000002');
insert into storage.objects values(1,'materiais','free book'),(2,'trabalhos','public sample'),(3,'private','private synthetic');
-- Anon preserve only intended public listing/intake; no protected read/write.
set local role anon;
do $$begin
 if (select count(*) from blog_posts)<>1 or (select count(*) from materiais)<>1 or (select count(*) from servicos)<>1 then raise exception 'FAIL anon public listing';end if;
 if (select count(*) from candidaturas)<>0 or (select count(*) from feedback)<>0 then raise exception 'FAIL anon private read';end if;
 if (select count(*) from storage.objects)<>2 then raise exception 'FAIL anon storage buckets';end if;
 begin insert into blog_posts(id,payload) values(2,'bad');raise exception 'FAIL anon publish';exception when insufficient_privilege then null;end;
 begin insert into storage.objects values(4,'materiais','bad');raise exception 'FAIL anon upload';exception when insufficient_privilege then null;end;
 insert into candidaturas(id,payload) values(2,'anon intake');
 insert into feedback(id,payload) values(2,'anon feedback');
end$$;
reset role;
-- Real RLS engine role matrix with synthetic JWTs and live mock session rows.
set local role authenticated;
do $$declare i int;usr uuid;sess uuid;aal text;n int;is_founder boolean;
begin
 for i in 1..4 loop
  usr:=case when i<=2 then '00000000-0000-4840-8000-000000000001'::uuid else '00000000-0000-4840-8000-000000000002'::uuid end;
  sess:=('00000000-0000-4840-9000-00000000000'||i)::uuid;
  aal:=case when i%2=0 then 'aal2' else 'aal1' end;
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',usr,'session_id',sess,'aal',aal,'app_metadata',jsonb_build_object('role','admin'),'user_metadata',jsonb_build_object('role','admin'))::text,true);
  is_founder:=i=2;
  if public.lm_admin_authorized() is distinct from is_founder then raise exception 'FAIL guard %',i;end if;
  if (select count(*) from candidaturas)<>(case when is_founder then 2 else 0 end) then raise exception 'FAIL candidate read %',i;end if;
  if (select count(*) from feedback)<>(case when is_founder then 2 else 0 end) then raise exception 'FAIL feedback read %',i;end if;
  if (select count(*) from lampmind_service_requests)<>(case when is_founder or i=4 then 2 else 1 end) then raise exception 'FAIL cross-account requests %',i;end if;
  update blog_posts set payload='case '||i where id=1;get diagnostics n=row_count;
  if n<>(case when is_founder then 1 else 0 end) then raise exception 'FAIL blog update %',i;end if;
  update lampmind_service_requests set payload='case '||i where id=1;get diagnostics n=row_count;
  if n<>(case when is_founder then 1 else 0 end) then raise exception 'FAIL admin requests update %',i;end if;
  if not is_founder then
   begin insert into blog_posts(id,payload) values(2,'bad');raise exception 'FAIL publish %',i;exception when insufficient_privilege then null;end;
   begin insert into storage.objects values(4,'materiais','bad');raise exception 'FAIL upload %',i;exception when insufficient_privilege then null;end;
  else
   insert into blog_posts(id,payload) values(2,'founder synthetic');
   insert into storage.objects values(4,'materiais','founder synthetic');
   begin insert into storage.objects values(5,'trabalhos','bad');raise exception 'FAIL upload outside intended bucket';exception when insufficient_privilege then null;end;
  end if;
  if i=3 then
   insert into lampmind_service_requests(id,user_id,status,project_id,payload) values(3,usr,'recebido','00000000-0000-4840-b000-000000000002','owner insert');
   begin insert into lampmind_service_requests(id,user_id,status,project_id,payload) values(4,usr,'recebido','00000000-0000-4840-b000-000000000001','cross-project');raise exception 'FAIL cross-account project insert';exception when insufficient_privilege then null;end;
   begin insert into lampmind_service_requests(id,user_id,status,payload) values(4,'00000000-0000-4840-8000-000000000001','recebido','cross-owner');raise exception 'FAIL cross-owner insert';exception when insufficient_privilege then null;end;
  end if;
 end loop;
end$$;
reset role;
select 'PASS representative runtime: anon public read/intake; ordinary AAL1/AAL2 own request, cannot read private applicants or publish/upload; founder AAL1 denied admin operations; founder AAL2 allowed; cross-account/project denied; storage bucket scope preserved' as result;

DO $check_preserved$
DECLARE expected jsonb:=$preserved$[{"schemaname":"public","tablename":"blog_posts","policyname":"leitura_publica_blog_posts","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"candidaturas","policyname":"insercao_publica_candidaturas","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"compras_materiais","policyname":"insercao_publica_compras_materiais","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"equipe","policyname":"leitura_publica_equipe","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"feedback","policyname":"Insercao publica feedback","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"interessados","policyname":"insercao_publica_interessados","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"lampmind_service_requests","policyname":"owner_create_requests","permissive":"PERMISSIVE","roles":"{authenticated}","cmd":"INSERT","qual":null,"with_check":"((( SELECT auth.uid() AS uid) = user_id) AND (status = 'recebido'::text) AND ((project_id IS NULL) OR (EXISTS ( SELECT 1\n   FROM lampmind_projects p\n  WHERE ((p.id = lampmind_service_requests.project_id) AND (p.user_id = ( SELECT auth.uid() AS uid)))))))"},{"schemaname":"public","tablename":"lampmind_service_requests","policyname":"owner_read_requests","permissive":"PERMISSIVE","roles":"{authenticated}","cmd":"SELECT","qual":"(( SELECT auth.uid() AS uid) = user_id)","with_check":null},{"schemaname":"public","tablename":"materiais","policyname":"leitura_publica_materiais","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"matriculas_curso","policyname":"insercao_publica_matriculas_curso","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"projetos_extra","policyname":"leitura_publica_projetos_extra","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"servicos","policyname":"leitura_publica_servicos","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"site_config","policyname":"leitura_publica_config","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"site_content","policyname":"Leitura publica site_content","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"public","tablename":"testes_servico","policyname":"insercao_publica_testes_servico","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"visitas","policyname":"visitas_insercao_publica","permissive":"PERMISSIVE","roles":"{public}","cmd":"INSERT","qual":null,"with_check":"true"},{"schemaname":"public","tablename":"youtube_videos","policyname":"leitura_publica_youtube","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"true","with_check":null},{"schemaname":"storage","tablename":"objects","policyname":"Leitura publica materiais b9j0sv_0","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"(bucket_id = 'materiais'::text)","with_check":null},{"schemaname":"storage","tablename":"objects","policyname":"leitura_publica_trabalhos","permissive":"PERMISSIVE","roles":"{public}","cmd":"SELECT","qual":"(bucket_id = 'trabalhos'::text)","with_check":null}]$preserved$::jsonb;r record; actual record;n int;
BEGIN
 SELECT count(*) INTO n FROM pg_policies WHERE (qual LIKE '%lm_admin_guard_private.is_founder%' OR with_check LIKE '%lm_admin_guard_private.is_founder%');
 IF n<>49 THEN RAISE EXCEPTION 'Expected exactly 49 hardened policies, got %',n;END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset(expected) AS x(schemaname text,tablename text,policyname text,permissive text,roles text,cmd text,qual text,with_check text) LOOP
  SELECT p.permissive,p.roles::text as roles,p.cmd,p.qual,p.with_check INTO actual FROM pg_policies p WHERE p.schemaname=r.schemaname AND p.tablename=r.tablename AND p.policyname=r.policyname;
  IF NOT FOUND OR actual.permissive IS DISTINCT FROM r.permissive OR actual.roles IS DISTINCT FROM r.roles OR actual.cmd IS DISTINCT FROM r.cmd OR actual.qual IS DISTINCT FROM r.qual OR actual.with_check IS DISTINCT FROM r.with_check THEN
   RAISE EXCEPTION 'Untouched policy mismatch: %.%.%',r.schemaname,r.tablename,r.policyname;
  END IF;
 END LOOP;
END;
$check_preserved$;
select 'PASS: all 49 target policies changed and all 19 unrelated public/owner/intake/storage policies identical' as result;