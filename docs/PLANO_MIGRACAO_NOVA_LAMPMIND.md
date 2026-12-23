# LampMind — Inventário de migração selectiva

Data: 2026-12-23. Fonte: leitura do repositório antigo e da tabela `public.materiais` no Supabase. **Não foi efectuada cópia nem eliminação.**

## Nova regra
A nova LampMind é o produto de destino. A versão antiga é uma fonte temporária de dados e funcionalidades, não a base da interface. Não fazer merge automático do código antigo na nova aplicação.

## E-books gratuitos identificados
| Título | Formato identificado pela URL | Destino antigo | Migração |
|---|---|---|---|
| Pequenos Experimentos — Ciência para Fazer em Casa | PDF | biblioteca | gratuito |
| Jovem Empreendedor | PDF | biblioteca | gratuito |
| Vida Universitária — Guia Completo para Aproveitar Cada Fase | PDF | biblioteca | gratuito |
| Comandos Elétricos — Fundamentos de Acionamento de Motores | PDF | biblioteca | gratuito |
| Programação Ladder — Do Zero à Automação Industrial | PDF | biblioteca | gratuito |

Foram também encontradas três entradas marcadas como «Ebook/Gratuito» cujos ficheiros têm extensão HTML e títulos «Validação» (2) e «Ficheiro HTML» (1). **Quarentena de migração:** não publicar automaticamente estes ficheiros como e-books; validar conteúdo e natureza antes de decidir.

## Donna — migração do chat
Origem identificada: `index.html` contém `ia-chat-toggle`, `ia-chat-panel`, `ia-chat-form`, `ia-chat-input`, `ia-chat-mensagens` e um aviso de limite. Recuperar fluxos de atendimento e perguntas frequentes, mas não copiar indiscriminadamente HTML dinâmico ou eventuais segredos. A Donna nova deve chamar um serviço backend autenticado/limitado, com proteção contra abuso, registo mínimo e respostas seguras.

## Admin — migração de autenticação
Origem: `admin.html` contém formulário de email/palavra-passe e integração com Supabase Auth. **Não copiar palavras-passe**. Verificar a identidade e os privilégios no servidor/BD; separar autenticação (quem é) de autorização (o que pode fazer). Não conceder admin a qualquer utilizador apenas por ter sessão iniciada.

## Dependências e segurança
- O projecto Supabase identificado é `fggxyjgwuybzagzzniwx`. Não replicar chaves secretas em repositórios públicos.
- Rever as funções SECURITY DEFINER sinalizadas pelo Supabase, sobretudo as que tratam dados de crianças.
- Preservar licenças/direitos dos PDFs e conferir integridade e disponibilidade dos objectos antes de disponibilizar ligações.
- Manter a origem em modo de leitura até confirmar backup, importação, controlo de acesso e rollback.
- Localizar o **repositório ou directório exacto da nova LampMind** antes de iniciar alterações na aplicação de destino.

## Aceitação
- [ ] Localização da nova aplicação confirmada.
- [ ] PDFs verificados e direitos de distribuição confirmados.
- [ ] Biblioteca nova apresenta os cinco PDFs sem cobrança.
- [ ] Donna responde com backend e limites seguros.
- [ ] Administrador autenticado e autorizado com teste de utilizador comum sem acesso.
- [ ] Testes funcionais e de segurança aprovados.
- [ ] Desactivação da origem apenas mediante aprovação explícita.
