-- Executar após 001 e 002. A aplicação não pode falsificar versões.
-- O trigger SECURITY DEFINER de 002 é o único escritor do histórico.
revoke insert, update, delete on public.lm_nova_page_versions from anon, authenticated;
drop policy if exists "admin regista histórico" on public.lm_nova_page_versions;
-- O administrador mantém leitura do histórico via RLS de 001.
grant select on public.lm_nova_page_versions to authenticated;

-- A tabela de administradores nunca deve ser editável pela Data API.
revoke insert, update, delete on public.lm_nova_admins from anon, authenticated;

-- Evitar que clientes apaguem o histórico por eliminação de páginas.
-- A operação de eliminação não faz parte do editor nesta fase.
revoke delete on public.lm_nova_pages from anon, authenticated;
drop policy if exists "admin elimina páginas" on public.lm_nova_pages;

-- Verificar com uma sessão de utilizador comum e uma de administrador
-- antes de disponibilizar a API ao público.
