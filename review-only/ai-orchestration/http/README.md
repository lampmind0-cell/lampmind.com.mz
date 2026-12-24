# Incremento 2 — HTTP de revisão local, não publicado

Servidor Node 24 escuta exclusivamente em 127.0.0.1, porta aleatória. Sessões
opacas aleatórias são emitidas apenas por um método do processo de teste (não
há endpoint de registo, login, impersonação ou token de produção). Cookie
HttpOnly/SameSite Strict; mutações exigem Origin e CSRF. Em produção deve usar
TLS, Secure, sessão real validada em servidor, tenant/permissões provenientes
de membership verificado, consentimento e AAL2 de administrador quando aplicável.

O ensaio de browser chama exactamente a API: /api/session, POST /api/quote
(briefing público, consentimento) -> orçamento de unidades fictícias ->
POST /api/generate (quoteId, accept:true) -> resultado rotulado como simulação.
Não recebe tenant/modelo/chave/preço do navegador. Edição dos campos invalida
o orçamento visível. Não transfere respostas para documentos reais; o cliente
ainda precisa da integração explícita com os editores existentes.

d1-meter.mjs usa prepare().bind().run() (contrato D1), uma única inserção de
hold validada pelos triggers do primeiro incremento, e UPDATE condicionado
na liquidação. A implementação de teste usa DatabaseSync SQLite real, não
D1 hospedado. Nenhum ficheiro de DB é colocado no repositório. Aceitação do
orçamento, hold, reconciliação e autorização são testados através de HTTP.
Quota do provider no ensaio é fixture e não prova quota livre real. A reserva
por etapa ocorre antes de cada chamada; se a segunda etapa não couber, não
executa. O teste não debita dinheiro. Provider e QA são fixtures, não uma
verificação de qualidade dos modelos. Sem transportes externos implementados,
chaves ou ligações à produção. Uma execução interrompida mantém hold; recuperação
de processo, watchdog de holds antigos, quote/session persistente, rate limits
e auditoria precisam de revisão antes do piloto real. Não usar sessões
ou armazenar conteúdo/PII do cliente no mecanismo de fixture.

Para reproduzir:
```sh
node --test orchestrator.test.mjs
python meter.test.py
CHROMIUM_PATH=/caminho/chromium node --test http/http.test.mjs
```
Playwright e uma instalação Chromium local são pré-requisitos dos testes de
browser. Browser testado 1280x720 e 360x800. Não é uma publicação ou preview
público. Esta pasta nunca deve ser publicada como conteúdo estático Pages.
