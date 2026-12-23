# AI Studio — projectos privados (ENSAIO)

**Não aplicar à produção.** Implementação de persistência para configurações de websites e chatbots existentes. A migração foi aplicada apenas no projecto Supabase de ensaio em 23/12/2026 (`lm_studio_private_projects_staging`, versão `20261223203603`). Não contém segredos, dados de clientes ou contas definitivas. Os testes de integração SQL usaram duas contas sintéticas em transacção com rollback; foi posteriormente confirmado que não ficaram projectos nem utilizadores de teste e que RLS está activo. O Advisor de segurança não reportou questões relativas a esta tabela/função; avisos de outras áreas não foram alterados.

## Modelo

- `public.lm_studio_projects`: ID UUID, proprietário UUID derivado de `auth.uid()`, tipo, configuração JSONB, título derivado, revisão e datas. Os clientes não podem preencher ou editar proprietário, ID, slot, tipo, revisão ou datas.
- Quota de **10 projectos no total por proprietário** (websites + chatbots), com slots 1–10 únicos por proprietário, bloqueio transaccional para atribuição e limite de 64 KiB por configuração. Eliminar um projecto permite reutilizar o slot.
- RLS explícita para cada operação, limitada ao proprietário autenticado e não anónimo; administrador/afiliado/parceiro não obtêm acesso a projectos de terceiros por papel.
- SQL invoker, sem funções privilegiadas, sem serviço de terceiros, sem código executável gerado armazenado, sem publicação, uploads, pagamentos, histórico de conversas ou chamadas a modelos.

## Contrato de dados da interface

`kind = "website"`, `content = { name, summary, offer, theme, type }`, todos valores texto. Os temas são azul/verde/violeta e os tipos negocio/portfolio/educacao, tal como website-generator.mjs. Não enviar HTML, CSS, JavaScript, URLs, segredos, chaves ou código executável. Para abrir, reconstituir o modelo com generateWebsite(content), usando o renderer existente que escapa texto e iframe sandbox sem scripts.

`kind = "chatbot"`, `content = { bot_name, instructions, greeting, knowledge, model: "local-demo" }`; knowledge é lista de no máximo 30 objectos exactos {question, answer}. Não enviar histórico de perguntas do utilizador, documentos reais, palavras-passe nem dados pessoais. A configuração é texto; instruções não são executadas no servidor nem transmitidas a qualquer IA. Na abertura preencher a interface com textContent/value e usar apenas a resposta local existente.

## Integração em revisão separada (ainda não activa no website)

Com cliente Supabase autenticado **exclusivo do ensaio**, após verificar a sessão, sem service_role no frontend:

```js
// nova configuração
const { data, error } = await supabase.from('lm_studio_projects')
  .insert({ kind: 'website', content: { name, summary, offer, theme, type } })
  .select('id,title,kind,content,revision,updated_at').single();

// lista só do utilizador, mesmo sem filtro owner_id (RLS)
const saved = await supabase.from('lm_studio_projects')
  .select('id,title,kind,revision,updated_at')
  .order('updated_at', { ascending: false });

// alterar a própria configuração usando concorrência optimista
const savedUpdate = await supabase.from('lm_studio_projects')
  .update({ content: config })
  .eq('id', project.id).eq('revision', project.revision)
  .select('id,title,kind,content,revision,updated_at');
// lista vazia: inexistente, sem acesso ou revisão mudou; pedir recarregar.
// Nunca afirmar que foi guardado se error ou nenhuma linha retornada.
```

A eliminação de um projecto requer confirmação explícita e usa `delete().eq('id', id)` sob RLS. Não introduzir mudança no frontend principal, configuração de produção ou ambiente activo sem aprovação e testes API/frontend reais com contas sintéticas. Evitar exposição de projectos em URL, logs e localStorage; o ID não constitui autorização. Antes de disponibilizar a recolha real, definir retenção, eliminação, limites adicionais de abuso, quota de serviço, monitorização e política de privacidade; não reutilizar contas reais em ensaio.

## Validação e limites

`003_studio_private_projects_test.sql` verifica permissões, identidade derivada, campos/tipo/modelo, payload máximo, revisão, ausência de modificação de metadados, 10 projectos e reutilização, isolamento entre duas contas e bloqueio de sessão anónima. O teste corre com rollback. Executar apenas em ensaio com identidades sintéticas livres. Não foi testada concorrência simultânea (a restrição única limita a quota independentemente), nem o percurso real via PostgREST/supabase-js, nem autenticação/reabertura no navegador. Revisão optimista na UI depende de enviar a condição de revisão e verificar o resultado. Os projectos ainda não podem ser guardados pelo website actual.

Referências: [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Funções](https://supabase.com/docs/guides/database/functions).
