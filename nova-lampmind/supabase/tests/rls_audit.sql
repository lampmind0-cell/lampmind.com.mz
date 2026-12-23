-- Auditoria não destrutiva. Executar depois de aplicar as migrações.
-- Verificar manualmente que cada resultado corresponde ao modelo de segurança.
select schemaname, tablename, rowsecurity, forcerowsecurity
from pg_tables
where schemaname='public' and tablename like 'lm_nova_%'
order by tablename;

select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname='public' and tablename like 'lm_nova_%'
order by tablename, policyname;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema='public' and table_name like 'lm_nova_%'
  and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;

-- Nenhum utilizador autenticado deve poder atribuir a si próprio
-- a função administrativa pela Data API.
-- Confirmar ausência de INSERT/UPDATE/DELETE em lm_nova_admins.
-- Testes funcionais com JWTs reais devem cobrir:
-- 1. Visitante: lê apenas páginas published.
-- 2. Utilizador normal: não cria, edita nem publica.
-- 3. Administrador: cria rascunhos e publica.
-- 4. UPDATE de página: gera uma versão anterior.
-- 5. Logout: editor deixa de estar disponível.
