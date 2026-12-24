# LampMind · Chatbot Studio — revisão da integração privada
Cópia fiel do Chatbot Studio existente com nova secção de IA de catálogo separada. Nenhum fallback é apresentado como IA. FAQ, editor offline, exportação HTML/JSON e rascunhos mantidos. As alterações não mexem no fluxo do router multi-IA em revisão noutra branch.

## Testado
8 verificações de contrato e 28 verificações reais de navegador Chromium (360px e 1366px), sobre HTTP local. A identidade Supabase, TOTP e IA são **fixtures sintéticas**, não autenticação nem inferência remota. O único teste real de binding já foi comprovado e encerrado separadamente (commit de review 4591c4f6). A interface identifica o mock como simulação. O editor FAQ local permanece funcional sem sessão. Testa AAL1 negado, exacto UUID/role, user verificado pelo servidor, TOTP, AAL2, cookie HttpOnly/Secure/SameSite Strict assinado + expiração, quota D1 e fallback, IDs e idioma allowlist, erro de origem, sem dados de utilizadores enviados, sem browser calls a terceiros.

## Configuração para futuro preview privado
O Worker e os assets são **somente review**. Não publicar automaticamente nem apontar para produção. Cloudflare Access não está activo, portanto a entrada proposta usa Supabase Auth do projecto *LampMind Staging*, via servidor, sem service_role, sem chave de IA no browser. Para o futuro preview, um único projecto staging e fundador verificado com role app_metadata explicitamente atribuída por backend privilegiado, exacto UUID/email e TOTP já activo. O login, MFA e verificação do user usam endpoints oficiais /auth/v1/token, /auth/v1/user, /auth/v1/factors/{id}/challenge e /verify, não confiar em user_metadata. Nem login real positivo fundador nem provisioning foram realizados nesta etapa. Não vai equiparar conta por e-mail sem role+UUID/AAL2 verificados.

Bindings config (nenhum valor secreto no Git):
- STUDIO_PREVIEW_ONLY=true, STUDIO_PREVIEW_MODE=private, STUDIO_PREVIEW_ORIGIN=origem HTTPS exacta do Worker isolado.
- STUDIO_PREVIEW_AUTH_READY=false até concluir auditoria, staging founder + MFA funcionais.
- STUDIO_PREVIEW_SUPABASE_URL=https://rcmzqvcdiaiiwxkgnwqt.supabase.co e STUDIO_PREVIEW_SUPABASE_PUBLISHABLE_KEY (somente sb_publishable_).
- STUDIO_PREVIEW_FOUNDER_UUID + STUDIO_PREVIEW_FOUNDER_EMAIL + STUDIO_PREVIEW_FOUNDER_ROLE (founder/admin) definidos server-side.
- STUDIO_PREVIEW_SESSION_SECRET, STUDIO_PREVIEW_IP_SECRET, CATALOGUE_AI_IP_SECRET: secrets de 32+ caracteres no servidor; nunca inserir no HTML ou chat.
- STUDIO_PREVIEW_TRUST_PROXY=true somente no Worker Cloudflare, com CF-Connecting-IP.
- STUDIO_PREVIEW_ASSETS (assets estáticos da UI), AI, CATALOGUE_AI_DB (D1 isolada).
- CATALOGUE_AI_ENABLED=false, CATALOGUE_AI_BILLING_MODE=unverified, CATALOGUE_AI_TRUST_PROXY=false por defeito.
- Antes de activar IA: quota Free verificada e disponível do account, snapshot fresca, cap por tenant/IP global atómico, expiração e bloqueio/reconciliação de casos incertos.
- SQL: cloudflare-catalogue-preview.sql, studio-preview-auth.sql. D1 ledger só permite perguntas fixas do catálogo; não autentica/publica chatbots de clientes.
- O modo fixture só funciona em 127.0.0.1/localhost, não pode ser activado por ambiente hosted.

## Próximos bloqueios
Access não configurado; não criar subscription/planos. A conta staging não inclui um fundador validado (auth setup positivo ainda bloqueado pela autorização server-side de app_metadata). Não abrir publicamente um formulário que solicite credenciais sem HTTPS, revisão e testes de integração reais. O preview de UI desta entrega é executável localmente (testes automatizados), não uma URL hosted positiva com login real. Nenhuma chamada real nova. Para activação segura é necessário configurar conta staging e verificá-la com o fundador; validar sessão AAL2 real, limite D1 partilhado com router futuro, ligação do Worker ao preview, depois uma única chamada aprovada. O endpoint de catálogo não expõe credencial provider. A camada de login limita tentativas e não guarda palavra-passe nem refresh token; cookie de access token assinado e TTL de 5 minutos, exige nova validação. Consulta apenas catálogo público, não mensagens livres.

Referências: https://supabase.com/docs/reference/javascript/auth-getuser ; https://supabase.com/docs/reference/javascript/auth-mfa-getauthenticatorassurancelevel ; https://supabase.com/docs/guides/auth/jwt-fields ; https://supabase.com/docs/guides/auth/auth-mfa/totp ; https://github.com/supabase/auth/blob/master/openapi.yaml ; https://developers.cloudflare.com/workers-ai/configuration/bindings/
