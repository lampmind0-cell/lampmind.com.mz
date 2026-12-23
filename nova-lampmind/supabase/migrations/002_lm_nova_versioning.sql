-- Aplicar somente depois da revisão de 001 e de testes de RLS.
-- Histórico automático no servidor: cada UPDATE regista a versão anterior.
create or replace function public.lm_nova_snapshot_before_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.lm_nova_page_versions(page_id,snapshot,created_by)
  values (
    old.id,
    jsonb_build_object('slug',old.slug,'title',old.title,'content',old.content,'status',old.status,'updated_at',old.updated_at),
    (select auth.uid())
  );
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;
revoke all on function public.lm_nova_snapshot_before_update() from public, anon, authenticated;
drop trigger if exists lm_nova_pages_versioning on public.lm_nova_pages;
create trigger lm_nova_pages_versioning before update on public.lm_nova_pages
for each row execute function public.lm_nova_snapshot_before_update();

-- Impedir que o cliente falsifique a autoria ao criar páginas.
create or replace function public.lm_nova_set_insert_author()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.lm_nova_set_insert_author() from public, anon, authenticated;
drop trigger if exists lm_nova_pages_insert_author on public.lm_nova_pages;
create trigger lm_nova_pages_insert_author before insert on public.lm_nova_pages
for each row execute function public.lm_nova_set_insert_author();
