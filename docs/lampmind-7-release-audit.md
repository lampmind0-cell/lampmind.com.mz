# LampMind 7.0 — auditoria de publicação

Data: 2026-12-23.

## Estado verificado
- Existe uma versão HTML LampMind 7.0 no ambiente de trabalho, ainda não integrada neste repositório.
- A análise estática dos 8 blocos de JavaScript incorporados passou sem erros de sintaxe.
- O teste de navegação no Chromium não foi possível: `ERR_BLOCKED_BY_ADMINISTRATOR` tanto em `file://` como em `localhost`.
- Supabase project `fggxyjgwuybzagzzniwx` está activo. Existem tabelas de conteúdos e de ferramentas de IA, mas não está comprovada a ligação do HTML 7.0 ao Supabase.
- Este documento não autoriza publicação nem merge.

## Critérios obrigatórios
1. Integrar a versão visual aprovada no projecto React sem regressões.
2. Testar desktop e telemóvel, navegação, setas e transição automática dos carrosséis, Marketplace, Donna e editor.
3. Implementar autenticação real e controlo de permissões administrativas com RLS.
4. Implementar upload de imagens/vídeos e publicação de slides com armazenamento persistente.
5. Distinguir funcionalidades reais de demonstrações.
6. Criar preview isolado e verificar HTTP 200 antes de qualquer alteração ao domínio principal.

**Não fazer merge da PR #2 até estes critérios serem cumpridos.**