-- LampMind AI Studio, ENSAIO ONLY.
-- Declarative project configurations, not published HTML, JS or prompts sent to providers.
create table public.lm_studio_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 slot smallint not null check (slot between 1 and 10),
 kind text not null check (kind in ('website','chatbot')),
 content jsonb not null,
 title text generated always as (case kind when 'website' then content->>'name' else content->>'bot_name' end) stored,
 revision integer not null default 1 check (revision>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,slot),
 check (jsonb_typeof(content)='object' and octet_length(content::text)<=65536),
 check (char_length(title) between 1 and 100)
);
alter table public.lm_studio_projects enable row level security;
revoke all on public.lm_studio_projects from public, anon, authenticated;
grant select, delete on public.lm_studio_projects to authenticated;
grant insert(kind,content) on public.lm_studio_projects to authenticated;
grant update(content) on public.lm_studio_projects to authenticated;
create policy lm_studio_select_own on public.lm_studio_projects for select to authenticated
 using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy lm_studio_insert_own on public.lm_studio_projects for insert to authenticated
 with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy lm_studio_update_own on public.lm_studio_projects for update to authenticated
 using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false')
 with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy lm_studio_delete_own on public.lm_studio_projects for delete to authenticated
 using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');

-- Invoker trigger validates the exact formats of website-studio and chatbot-studio.
-- No privileged functions or network calls, no generated content execution or publication.
create function public.lm_studio_project_guard() returns trigger
 language plpgsql security invoker set search_path=pg_catalog
as $$
declare
 v_owner uuid:=auth.uid(); c jsonb:=new.content; item jsonb;
 v_slot smallint;
begin
 if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' then
   raise exception 'Authenticated non-anonymous session required' using errcode='42501';
 end if;
 if new.owner_id is distinct from v_owner then
   raise exception 'Project owner is determined by session' using errcode='42501';
 end if;
 if c is null or jsonb_typeof(c)<>'object' or octet_length(c::text)>65536 then
   raise exception 'Invalid project content or 64 KiB limit exceeded' using errcode='22023';
 end if;
 if new.kind='website' then
   if not(c ?& array['name','summary','offer','theme','type'])
      or c-array['name','summary','offer','theme','type']<>'{}'::jsonb
      or jsonb_typeof(c->'name') is distinct from 'string'
      or jsonb_typeof(c->'summary') is distinct from 'string'
      or jsonb_typeof(c->'offer') is distinct from 'string'
      or jsonb_typeof(c->'theme') is distinct from 'string'
      or jsonb_typeof(c->'type') is distinct from 'string'
      or char_length(btrim(c->>'name')) not between 1 and 100
      or char_length(btrim(c->>'summary')) not between 1 and 600
      or char_length(c->>'offer')>1500
      or c->>'theme' not in ('azul','verde','violeta')
      or c->>'type' not in ('negocio','portfolio','educacao')
   then raise exception 'Invalid website configuration' using errcode='22023'; end if;
 elsif new.kind='chatbot' then
   if not(c ?& array['bot_name','instructions','greeting','knowledge','model'])
      or c-array['bot_name','instructions','greeting','knowledge','model']<>'{}'::jsonb
      or jsonb_typeof(c->'bot_name') is distinct from 'string'
      or jsonb_typeof(c->'instructions') is distinct from 'string'
      or jsonb_typeof(c->'greeting') is distinct from 'string'
      or jsonb_typeof(c->'model') is distinct from 'string'
      or jsonb_typeof(c->'knowledge') is distinct from 'array'
      or char_length(btrim(c->>'bot_name')) not between 2 and 80
      or char_length(btrim(c->>'instructions')) not between 10 and 6000
      or char_length(btrim(c->>'greeting')) not between 1 and 400
      or c->>'model'<>'local-demo'
   then raise exception 'Invalid chatbot configuration' using errcode='22023'; end if;
   if jsonb_array_length(c->'knowledge')>30 then
      raise exception 'Too many knowledge entries (max 30)' using errcode='22023'; end if;
   for item in select value from jsonb_array_elements(c->'knowledge') loop
     if jsonb_typeof(item)<>'object' then
       raise exception 'Invalid knowledge entry' using errcode='22023'; end if;
     if not(item ?& array['question','answer'])
        or item-array['question','answer']<>'{}'::jsonb
        or jsonb_typeof(item->'question') is distinct from 'string'
        or jsonb_typeof(item->'answer') is distinct from 'string'
        or char_length(btrim(item->>'question')) not between 1 and 500
        or char_length(btrim(item->>'answer')) not between 1 and 1500
     then raise exception 'Invalid knowledge entry' using errcode='22023'; end if;
   end loop;
 else
   raise exception 'Invalid project type' using errcode='22023';
 end if;
 if tg_op='INSERT' then
   -- Serialize allocation. The unique key and bounded slots are a hard quota
   -- even under concurrent statements or older snapshots.
   perform pg_advisory_xact_lock(142021,hashtext(v_owner::text));
   select min(g.n)::smallint into v_slot
   from generate_series(1,10) g(n)
   where not exists(select 1 from public.lm_studio_projects p where p.owner_id=v_owner and p.slot=g.n);
   if v_slot is null then
       raise exception 'Project quota reached (10 projects)' using errcode='22023'; end if;
   new.slot:=v_slot; new.revision:=1; new.created_at:=now(); new.updated_at:=now();
 else
   if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id
      or new.slot is distinct from old.slot or new.kind is distinct from old.kind
      or new.created_at is distinct from old.created_at then
        raise exception 'Immutable project fields' using errcode='42501'; end if;
   new.revision:=old.revision+1; new.updated_at:=now();
 end if;
 return new;
end;
$$;
revoke all on function public.lm_studio_project_guard() from public, anon, authenticated;
create trigger lm_studio_project_guard_trigger before insert or update on public.lm_studio_projects
 for each row execute function public.lm_studio_project_guard();
