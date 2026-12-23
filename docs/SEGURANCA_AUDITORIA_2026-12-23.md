# LampMind — Segurança: primeira auditoria (23-12-2026)

## Âmbito e limites
Análise de leitura do código GitHub e avisos de segurança Supabase. Nenhuma tentativa de exploração, leitura de dados pessoais, alteração de tabelas ou publicação em produção. **Avisos do analisador não demonstram, por si só, uma exploração bem-sucedida.**

## Descobertas prioritárias
1. **Alta prioridade — funções SECURITY DEFINER expostas:** o Supabase assinala cinco funções executáveis por `anon` e `authenticated`: `lm_buscar_desempenho`, `lm_criar_matricula`, `lm_progresso_por_id`, `lm_sincronizar_progresso`, `notificar_novidade`. As primeiras quatro envolvem matrículas ou progresso de alunos. Rever assinaturas, corpo, privilégios, limites de taxa e autorização antes de revogar: alterações cegas podem interromper funcionalidades existentes. Não testar com dados reais de crianças.
2. **Alta prioridade — vista SECURITY DEFINER:** `public.materiais_publico` executa com permissões do criador. Verificar definição e necessidade; considerar `security_invoker` quando compatível.
3. **Média prioridade — protecção de palavras-passe comprometidas desactivada** no Supabase Auth. Verificar disponibilidade e activar na consola quando suportado.
4. **Revisão de configuração:** `consultorio_config` tem RLS activo e nenhuma política. Pode ser intencionalmente inacessível ao cliente; não criar política permissiva por defeito.
5. **Revisão de XSS:** `index.html` e `admin.html` contêm inserções via `innerHTML` de dados e mensagens. Examinar individualmente escaping, origem dos valores e destinos DOM; não assumir vulnerabilidade confirmada.
6. **Credenciais públicas:** `supabase-config.js` contém uma chave Supabase **publishable**. Esta é destinada ao cliente; não confundir com uma chave secreta. A segurança depende de políticas RLS, privilégios e validação de operações.
7. **CSP:** o site usa Tailwind CDN e scripts inline. Uma CSP restritiva aplicada precipitadamente quebraria o website. Preparar inventário de scripts, estilos, origens e plano de migração antes de aplicar política de bloqueio.
8. **Publicação:** último deployment Cloudflare Pages foi `ad_hoc`, sem commit de origem; não activar sincronização ou substituir a publicação sem comparar recursos.

## Mitigação preparada neste ramo
O ficheiro `_headers` propõe protecção contra MIME sniffing, clickjacking, fuga excessiva de referrer e acesso a APIs sensíveis do navegador. **Não está publicado** e exige testes de compatibilidade.

## Critérios para publicação
- Confirmar pipeline de testes e inventário sem regressões.
- Revisão humana das políticas e das funções que processam dados de menores.
- Testar fluxos de autenticação, matrículas, progresso, materiais e administração.
- Aprovar diff de produção e guardar opção de rollback.
- Verificar cabeçalhos HTTP no deployment de pré-visualização antes de promover.
