# LampMind — Auditoria de consolidação (23-12-2026)

## Estado verificado
- Repositório principal: `lampmind0-cell/lampmind.com.mz`, ramo `main`.
- `index.html` do GitHub é a página institucional «LampMind — Inteligência para Criar o Futuro», com Tailwind CDN, GSAP, Lucide e metadados que apontam para `lampmind.tech`.
- Cloudflare Pages: projecto `lampmind`, domínio `lampmind.pages.dev`.
- Última publicação de produção: 21-12-2026, 14:14 UTC; resultado `success`; origem `ad_hoc`, sem hash de commit. Não está comprovada ligação automática GitHub → Cloudflare.
- O histórico do repositório inclui alterações de formação, serviços, simuladores e conteúdos multimédia.
- A versão de demonstração «LampMind 5.4» desenvolvida na conversa **não foi comprovadamente publicada nem integrada no repositório**.

## Regras de não-regressão
1. Não substituir a página institucional por uma aplicação simplificada.
2. Inventariar todas as páginas, ficheiros, links, scripts, formulários e recursos antes de alterar.
3. Distinguir funcionalidades reais de demonstrações.
4. Manter `main` e a publicação de produção intactos até revisão.
5. Fazer alterações em ramos próprios e testar navegação, responsividade, acessibilidade e fluxos existentes.
6. Confirmar o domínio canónico e a configuração de publicação antes de alterar DNS ou metadados.
7. Planear integração progressiva dos módulos Marketplace, AI Studio, Donna, Academia, Simuladores, Serviços, Conta, Definições e 18 módulos de administração, sem afirmar que já existem no website de produção.

## Próximas tarefas
- [ ] Inventário completo do repositório e recursos da publicação.
- [ ] Comparação de funcionalidades GitHub vs. Cloudflare vs. protótipo 5.4.
- [ ] Matriz de regressão por módulo.
- [ ] Arquitectura de integração e autenticação real.
- [ ] Implementação incremental em ramo de desenvolvimento.
- [ ] Testes e pré-visualização antes de merge/deploy.

Este documento é uma primeira etapa de auditoria; não é certificação de testes nem conclusão da migração.
