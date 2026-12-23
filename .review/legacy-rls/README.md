# Revisão isolada de RLS legada — NÃO APLICAR EM PRODUÇÃO

## Prova
Metadados de produção apenas, sem ler dados pessoais: 48 políticas públicas previamente autorizavam indiscriminadamente qualquer autenticado (41) ou apenas verificavam app_metadata admin sem MFA (7). 23 tabelas. Uma política de upload no bucket materiais tinha a mesma lacuna. Este conjunto é **explicitamente enumerado** no SQL. Não existe alteração em produção. A migração isolada de rascunhos da outra branch não é esta migração.

Teste do PostgreSQL real em memória `@electric-sql/pglite@0.6.4` (PostgreSQL 19.0, npm tarball com SHA512 confirmado): criou mock Auth e as 68 políticas do inventário (+ 1 política mock auxiliar), executou migração, confirmou 49 alteradas e 19 preservadas com mesmos metadados. PASS no teste representativo: visitante lê conteúdo publicado e insere candidatura/feedback, não lê dados privados nem publica; autenticado normal AAL1/AAL2 lê próprio pedido e cria pedido próprio, não lê candidatura alheia, não altera/publica; insert cross-owner e cross-project negado; fundador AAL1 negado operações admin; fundador AAL2 permitido; upload fundador apenas em materiais. Rollback: mock Auth, schema privado e tabela de teste ausentes. Todos os dados/contas/sessões artificiais. Não testado com tokens Supabase GoTrue de conta real, endpoints, triggers, colunas, grants e dados de produção. Não considerar pronta para lançamento.

## Ficheiros
- `00-founder-guard-prerequisite.sql`: versão review do guard privado com allowlist vazia e RPCs de elegibilidade/autoridade; não cria conta nem promove ninguém, não aplicar ainda. O fundador existente deve ser confirmado por ele próprio. O SQL exige função protegida para esta migração.
- `01-legacy-rls-review.sql`: preflight exige 48 predicados legados e inventário exacto de 68 políticas (nomes, tabelas, roles, cmd, permissive, USING/WITH CHECK), aborta por qualquer diferença. Altera apenas as 49 políticas listadas; não executa GRANT/REVOKE em tabelas legadas; preserva as 19 políticas restantes. Usa apenas privado `lm_admin_guard_private.is_founder()` com MFA AAL2 + utilizador autorizado + sessão real + factor verificado.
- `mock-auth.sql`, `mock-legacy-schema.sql`, `test-legacy-rls-local.sql`, `run-local.sql`: executar apenas num PostgreSQL vazio e descartável chamado lampmind_guard_test. Não executar num projecto Supabase/DB que já tenha auth schema. `psql -X -v ON_ERROR_STOP=1 -d lampmind_guard_test -f run-local.sql`. O mock Auth usa GUC e UUIDs fictícios; sem DELETE/UPDATE Auth; rollback total.
- `policy-snapshot.json`: apenas metadados das políticas; sem dados pessoais. Snapshot de autorização para revisão.

## Mudanças previstas
| Tabela | Política existente | Comando | Regra proposta |
|---|---|---|---|
| public.blog_posts | delete_autenticada_blog_posts | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.blog_posts | insercao_autenticada_blog_posts | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.blog_posts | update_autenticada_blog_posts | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.candidaturas | delete_autenticada_candidaturas | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.candidaturas | leitura_autenticada_candidaturas | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.compras_materiais | delete_autenticada_compras_materiais | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.compras_materiais | gestao_autenticada_compras_materiais | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.compras_materiais | update_autenticada_compras_materiais | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.consultorio_memoria | delete_autenticada_consultorio_memoria | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.consultorio_memoria | insercao_autenticada_consultorio_memoria | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.consultorio_memoria | leitura_autenticada_consultorio_memoria | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.consultorio_registos | leitura_autenticada_consultorio_registos | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.creditos_clientes | gestao_autenticada_creditos | ALL | Fundador AAL2, sessão activa, allowlist |
| public.equipe | delete_autenticada_equipe | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.equipe | insercao_autenticada_equipe | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.equipe | update_autenticada_equipe | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.feedback | Delete autenticada feedback | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.feedback | Leitura autenticada feedback | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.feedback | Update autenticada feedback | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.interessados | delete_autenticada_interessados | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.interessados | leitura_autenticada_interessados | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.lampmind_service_requests | admin_read_requests | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.lampmind_service_requests | admin_update_requests | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.materiais | admin_delete_materiais | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.materiais | admin_insert_materiais | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.matriculas_curso | delete_autenticada_matriculas_curso | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.matriculas_curso | gestao_autenticada_matriculas_curso | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.matriculas_curso | update_autenticada_matriculas_curso | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.pedidos_trabalho | gestao_autenticada_pedidos | ALL | Fundador AAL2, sessão activa, allowlist |
| public.progresso_alunos | gestao_autenticada_progresso | ALL | Fundador AAL2, sessão activa, allowlist |
| public.projetos_extra | delete_autenticada_projetos_extra | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.projetos_extra | insercao_autenticada_projetos_extra | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.servicos | delete_autenticada_servicos | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.servicos | insercao_autenticada_servicos | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.servicos | update_autenticada_servicos | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.site_config | admin_write_site_config | ALL | Fundador AAL2, sessão activa, allowlist |
| public.site_content | admin_insert_site_content | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.site_content | admin_update_site_content | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.testes_servico | leitura_autenticada_testes_servico | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.testes_trabalho_pronto | gestao_autenticada_insert_testes_trabalho | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.testes_trabalho_pronto | gestao_autenticada_select_testes_trabalho | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.testes_trabalho_pronto | gestao_autenticada_testes_trabalho | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.testes_trabalho_pronto | gestao_autenticada_update_testes_trabalho | UPDATE | Fundador AAL2, sessão activa, allowlist |
| public.transacoes_biscoitos | gestao_autenticada_transacoes | ALL | Fundador AAL2, sessão activa, allowlist |
| public.visitas | visitas_leitura_autenticada | SELECT | Fundador AAL2, sessão activa, allowlist |
| public.youtube_videos | delete_autenticada_youtube | DELETE | Fundador AAL2, sessão activa, allowlist |
| public.youtube_videos | insercao_autenticada_youtube | INSERT | Fundador AAL2, sessão activa, allowlist |
| public.youtube_videos | update_autenticada_youtube | UPDATE | Fundador AAL2, sessão activa, allowlist |
| storage.objects | Upload autenticado materiais | INSERT | Só upload em materiais + fundador AAL2 |

### Preservadas (19)
- `public.blog_posts` — leitura_publica_blog_posts, SELECT, {public}
- `public.candidaturas` — insercao_publica_candidaturas, INSERT, {public}
- `public.compras_materiais` — insercao_publica_compras_materiais, INSERT, {public}
- `public.equipe` — leitura_publica_equipe, SELECT, {public}
- `public.feedback` — Insercao publica feedback, INSERT, {public}
- `public.interessados` — insercao_publica_interessados, INSERT, {public}
- `public.lampmind_service_requests` — owner_create_requests, INSERT, {authenticated}
- `public.lampmind_service_requests` — owner_read_requests, SELECT, {authenticated}
- `public.materiais` — leitura_publica_materiais, SELECT, {public}
- `public.matriculas_curso` — insercao_publica_matriculas_curso, INSERT, {public}
- `public.projetos_extra` — leitura_publica_projetos_extra, SELECT, {public}
- `public.servicos` — leitura_publica_servicos, SELECT, {public}
- `public.site_config` — leitura_publica_config, SELECT, {public}
- `public.site_content` — Leitura publica site_content, SELECT, {public}
- `public.testes_servico` — insercao_publica_testes_servico, INSERT, {public}
- `public.visitas` — visitas_insercao_publica, INSERT, {public}
- `public.youtube_videos` — leitura_publica_youtube, SELECT, {public}
- `storage.objects` — Leitura publica materiais b9j0sv_0, SELECT, {public}
- `storage.objects` — leitura_publica_trabalhos, SELECT, {public}

## Passos de implantação / reversão
1. Fazer revisão e teste em staging de paridade de esquema: triggers, defaults, colunas, constraints, grants e todos os fluxos públicos/intake, Owner e Storage. Validar 48+1 sem alteração. Antes de migração de produção, confirmar que as políticas continuam iguais ao snapshot, criar e validar pré-requisito de guard separado; inserir na allowlist apenas o ID do fundador existente após confirmação de proprietário, por mecanismo administrativo protegido. Nunca usar signup ou metadados editáveis para esta promoção.
2. Fazer TOTP existente com proprietário em URL legítima de produção, fluxo **somente de inscrição MFA**, sem módulo administrativo; ele introduz credenciais existentes e código no site, nunca no chat. AAL1 pode inscrever TOTP só se elegível; não lê dados. Verificar token, sessão e AAL2 com fundador. Não abrir cadastro comercial antes dos gates.
3. Alterar todas estas políticas em **uma única transacção** sob autorização específica e repetir os testes de regressão de dados e operações sem alterar dados reais. Se preflight ou qualquer teste dér erro, ROLLBACK da transacção; manter frontend fechado. Se problema depois do COMMIT, reverter só interface para a contenção e fazer correção gradual de políticas seguras; **não restaurar predicados any-auth** porque reabririam dados.
4. Segurança residual: as funções SECURITY DEFINER relacionadas com crianças (procura por nome/telefone e progresso por UUID) podem contornar RLS. Auditar/corrigir separadamente. Revogar de papéis públicos o RPC específico antigo de bootstrap admin após rever dependências; não incluído nesta migração. Avaliar as políticas de INSERT público para impedir colunas de estado privilegiado e spam/Turnstile, não expor identificadores/PII nas respostas. Buckets públicos antigos podem expor materiais privados pagos; classificar e migrar para buckets privados sem quebrar PDFs gratuitos. As políticas fundadoras para materiais/projetos_extra são as existentes, não inventamos operações UPDATE onde elas não existem. Não publicar sales/metrics fictícias. Ainda falta aprovação explícita e testes autenticados reais antes de habilitar cadastro/produção.

Fontes da arquitectura: Supabase Auth MFA, sessões e RLS (documentação oficial).
