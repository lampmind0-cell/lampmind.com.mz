-- LampMind Nova CMS (proposta, NÃO aplicada automaticamente à produção)
-- Isolado das tabelas site_config/site_content existentes.
create table if not exists public.lm_nova_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.lm_nova_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
create table if not exists public.lm_nova_page_versions (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.lm_nova_pages(id) on delete cascade,
  snapshot jsonb not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.lm_nova_admins enable row level security;
alter table public.lm_nova_pages enable row level security;
alter table public.lm_nova_page_versions enable row level security;
-- Administradores atribuídos exclusivamente pelo backend/SQL com privilégios.
-- Não conceder INSERT/UPDATE/DELETE de lm_nova_admins a anon/authenticated.
revoke all on public.lm_nova_admins from anon, authenticated;
grant select on public.lm_nova_admins to authenticated;
create policy "admin lê o próprio registo" on public.lm_nova_admins
  for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.lm_nova_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.lm_nova_admins a where a.user_id = (select auth.uid())); $$;
revoke all on function public.lm_nova_is_admin() from public, anon;
grant execute on function public.lm_nova_is_admin() to authenticated;
grant select on public.lm_nova_pages to anon, authenticated;
grant insert,update,delete on public.lm_nova_pages to authenticated;
create policy "visitante lê páginas publicadas" on public.lm_nova_pages
  for select to anon using (status='published');
create policy "utilizador lê páginas publicadas ou administra" on public.lm_nova_pages
  for select to authenticated using (status='published' or (select public.lm_nova_is_admin()));
create policy "admin cria páginas" on public.lm_nova_pages
  for insert to authenticated with check ((select public.lm_nova_is_admin()));
create policy "admin edita páginas" on public.lm_nova_pages
  for update to authenticated using ((select public.lm_nova_is_admin()))
  with check ((select public.lm_nova_is_admin()));
create policy "admin elimina páginas" on public.lm_nova_pages
  for delete to authenticated using ((select public.lm_nova_is_admin()));
grant select,insert on public.lm_nova_page_versions to authenticated;
create policy "admin consulta histórico" on public.lm_nova_page_versions
  for select to authenticated using ((select public.lm_nova_is_admin()));
create policy "admin regista histórico" on public.lm_nova_page_versions
  for insert to authenticated with check ((select public.lm_nova_is_admin()));
-- IMPORTANTE: antes de aplicar, rever bootstrap de administradores,
-- grants existentes e testes de permissões com contas reais.
