const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const html=fs.readFileSync('index.html','utf8');
test('o painel interno está no index.html',()=>{assert.match(html,/function admin\(\)/);assert.match(html,/lmOpenAuthenticatedAdmin/);});
test('admin não encaminha para o painel legado',()=>{assert.doesNotMatch(html,/case 'admin-entry':window\.location\.assign\('\.\/admin\.html'\)/);assert.match(html,/case 'admin-entry':ui\.page='admin-login'/);});
test('Conta, Parceiros e Afiliados são secções distintas',()=>{assert.match(html,/\['account','Conta','users'\]/);assert.match(html,/function partnersPublic\(\)/);assert.match(html,/function affiliatesPublic\(\)/);});
test('sessões administrativas e comerciais possuem chaves diferentes',()=>{assert.match(html,/lampmind-admin-session/);assert.match(html,/lampmind-commercial-session/);});
test('frontend não contém chave secreta Supabase',()=>{assert.doesNotMatch(html,/sb_secret_|service_role/);});
test('formulário comunica erros e limita a espera',()=>{assert.match(html,/lmWithTimeout/);assert.match(html,/catch\(err\)/);});

// Compila os scripts clássicos sem os executar nem aceder a serviços externos.
// Um erro de sintaxe pode impedir a aplicação de arrancar (página em branco).
const vm = require('node:vm');
function validateInlineScripts(source, filename = 'index.html') {
  let compiled = 0;
  for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const [, attributes, code] = match;
    const type = attributes.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (/\bsrc\s*=/i.test(attributes)) continue;
    const mime = (type?.[1] ?? type?.[2] ?? type?.[3] ?? '').trim().toLowerCase();
    if (mime && !/^(?:text|application)\/(?:java|ecma)script$/.test(mime)) continue;
    compiled++;
    new vm.Script(code, {filename: `${filename}:script-${compiled}`});
  }
  return compiled;
}
test('scripts JavaScript incorporados compilam sem erros de sintaxe', () => {
  assert.ok(validateInlineScripts(html) > 0, 'Nenhum script clássico encontrado');
});
test('o verificador detecta JavaScript inválido', () => {
  assert.throws(() => validateInlineScripts('<script>const = ;</script>'), SyntaxError);
});

// Exercita as transições de navegação sem ligar a contas reais ou à base de dados.
function adminNavigationHarness() {
  const start = html.indexOf('function lmSetAdminRoute(');
  const end = html.indexOf('function download(', start);
  assert.ok(start >= 0 && end > start, 'Funções de navegação administrativa em falta');
  const location = { hash: '', pathname: '/', search: '?lang=pt' };
  const state = { keep: true };
  const history = { state, replaceState(nextState, _, url) {
    assert.equal(nextState, state);
    location.hash = url.startsWith('#') ? url : '';
    if (!url.startsWith('#')) assert.equal(url, '/?lang=pt');
  }};
  const ui = { adminDemoOpen: false, page: 'home' };
  const window = { scrollTo() {} };
  const sandbox = { location, history, ui, window, adminIds: ['overview', 'products'], render() {}, notice() {}, lmStoreCatalog() { return []; } };
  vm.runInNewContext(html.slice(start, end), sandbox);
  return { location, ui, window, go: sandbox.go };
}
test('sessão administrativa mantém #admin na entrada e navegação interna', () => {
  const { location, ui, window, go } = adminNavigationHarness();
  assert.equal(window.lmOpenAuthenticatedAdmin('partner'), false);
  assert.equal(location.hash, '');
  assert.equal(window.lmOpenAuthenticatedAdmin('admin'), true);
  assert.equal(location.hash, '#admin');
  go('products');
  assert.equal(ui.admin, 'products');
  assert.equal(location.hash, '#admin');
  go('home');
  assert.equal(location.hash, '');
});
test('terminar sessão remove #admin e fecha o painel', () => {
  const { location, ui, window, go } = adminNavigationHarness();
  window.lmOpenAuthenticatedAdmin('admin');
  window.lmCloseAdmin();
  assert.equal(location.hash, '');
  assert.equal(ui.adminDemoOpen, false);
  assert.equal(ui.page, 'admin-login');
  go('products');
  assert.equal(ui.page, 'admin-login');
});

const legacyAdmin = fs.readFileSync('admin-legacy.html','utf8');
test('valores de candidaturas são tratados como texto no painel legado', () => {
  const start = legacyAdmin.indexOf('function lmEscapeCandidateHtml(');
  const end = legacyAdmin.indexOf('async function carregarCandidaturas()', start);
  assert.ok(start >= 0 && end > start);
  const scope = {};
  vm.runInNewContext(legacyAdmin.slice(start,end), scope);
  assert.equal(scope.lmEscapeCandidateHtml(`A & B <foto> "nome" 'email'`),'A &amp; B &lt;foto&gt; &quot;nome&quot; &#39;email&#39;');
  assert.equal(scope.lmEscapeCandidateHtml(null),'');
  const rowEnd = legacyAdmin.indexOf("document.querySelectorAll('.responder-cand-btn')",end);
  const render = legacyAdmin.slice(end,rowEnd);
  assert.doesNotMatch(render,/\$\{item\.[a-z_]+(?:\s*\|\|[^}]+)?\}/);
  for (const field of ['nome','email','telefone','id','motivacao','area_atuacao','nivel_academico','area_estudo','como_conheceu']) {
    assert.ok(render.includes(`lmEscapeCandidateHtml(item.${field}`),`Campo não escapado: ${field}`);
  }
  assert.ok(render.includes('lmEscapeCandidateHtml(error.message)'));
});
test('scripts de módulo do painel legado passam verificação de sintaxe', () => {
  const { spawnSync } = require('node:child_process');
  const modules = [...legacyAdmin.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter(([,attrs]) => /\btype\s*=\s*["']module["']/i.test(attrs) && !/\bsrc\s*=/i.test(attrs));
  assert.ok(modules.length > 0);
  for (const [, , code] of modules) {
    const check = spawnSync(process.execPath, ['--input-type=module','--check'], {input:code,encoding:'utf8'});
    assert.equal(check.status, 0, check.stderr || 'Falha na verificação de sintaxe');
  }
});

function unifiedCatalogueHarness(){
 const start=html.indexOf('const lmFreeBooks='); const end=html.indexOf('function academy()',start);
 assert.ok(start>=0&&end>start);
 const context={icon:()=>'',db:{products:[{id:1,name:'Manual Prático de IA',category:'E-books',price:499,active:true},{id:2,name:'Curso de Arduino',category:'Cursos',price:1999,active:true},{id:3,name:'Simulador Eléctrico',category:'Simuladores',price:1299,active:true},{id:7,name:'Produto desactivado',category:'Aplicações',price:99,active:false}]}};
 vm.runInNewContext(html.slice(start,end),context);
 const qStart=html.indexOf('function normalizeCatalogueText('),qEnd=html.indexOf('const priceLabel=',qStart);
 vm.runInNewContext(html.slice(qStart,qEnd),context);
 return context;
}
test('a Loja única inclui cinco PDF gratuitos e produtos comerciais sem duplicação',()=>{
 const context=unifiedCatalogueHarness(),items=context.lmStoreCatalog();
 const free=items.filter(x=>x.priceType==='free');
 assert.equal(free.length,5);
 assert.equal(new Set(items.map(x=>x.id)).size,items.length);
 assert.equal(items.filter(x=>x.priceType==='paid').length,3);
 assert.equal(items.filter(x=>x.priceType==='quote').length,1);
 assert.ok(!items.some(x=>x.name==='Produto desactivado'));
 for(const book of free)assert.match(book.url,/^https:\/\/fggxyjgwuybzagzzniwx\.supabase\.co\/storage\/v1\/object\/public\/materiais\/[A-Za-z0-9_.-]+\.pdf$/);
 assert.doesNotMatch(html,/\['library','Biblioteca gratuita','graduation'\]/);
 assert.match(html,/id="lm59-filter-price"/);
});
test('pesquisa da Loja combina categoria, preço e texto sem distinguir acentos',()=>{
 const context=unifiedCatalogueHarness(),items=context.lmStoreCatalog();
 assert.equal(context.filterCatalogue(items,{query:'',category:'Todos',price:'free'}).length,5);
 assert.equal(context.filterCatalogue(items,{query:'',category:'E-books',price:'all'}).length,6);
 assert.equal(context.filterCatalogue(items,{query:'electricos',category:'E-books',price:'free'}).length,1);
 assert.equal(context.filterCatalogue(items,{query:'inexistente',category:'Todos',price:'all'}).length,0);
});
test('aprovação de parceiros não adiciona nem publica produtos',()=>{
 const approval=html.match(/case 'approvePartner':([\s\S]*?)case 'rejectPartner':/)[1];
 assert.match(approval,/status='Aprovado'/);
 assert.doesNotMatch(approval,/db\.products|active:true|publish/i);
});

test('Loja não apresenta cadastro fictício, avaliações inventadas ou compra indisponível como real',()=>{
 const start=html.indexOf("const KEY='lampmind_store_local_favorites_v1'");const end=html.indexOf('</script>',start);
 assert.ok(start>=0&&end>start);const store=html.slice(start,end);
 assert.doesNotMatch(store,/lm59-auth|lm59-review|Publicar comentário de teste|Sessão de teste|Imagem de capa provisória|Pré-visualização · interacções locais/);
 assert.match(store,/Ainda não disponível para compra/);
 assert.match(store,/Ainda não existem avaliações publicadas/);
 assert.match(store,/id="lm59-filter-theme"/);
 assert.match(store,/aria-modal/);
 assert.match(store,/closeStore\(\)/);
});
test('programas comerciais explicam critérios sem recolher dados pessoais antes da activação',()=>{
 const start=html.indexOf('function partnersPublic()'),end=html.indexOf('function account()',start);
 const programmePages=html.slice(start,end);
 assert.doesNotMatch(programmePages,/partnerForm|affiliateForm|Enviar candidatura|Submeter candidatura/);
 assert.match(programmePages,/Candidaturas em preparação/);
 assert.match(programmePages,/não concede direito de publicar produtos/);
 assert.match(programmePages,/Não existe comissão activa para os e-books gratuitos/);
});


test('Donna distingue os quatro perfis e não apresenta operações indisponíveis como realizadas',()=>{
 const start=html.indexOf('function answer(raw)'),end=html.indexOf('function draw()',start);
 assert.ok(start>=0&&end>start);
 let locationHash='',area='Início';
 const context={current:()=>area,adminArea:()=>locationHash==='#admin'};
 vm.runInNewContext(html.slice(start,end),context);
 assert.match(context.answer('Como ser afiliado de produtos?'),/Em Afiliados/);
 assert.match(context.answer('Como ser parceiro de produtos?'),/Em Parceiros/);
 assert.match(context.answer('Diferença entre parceiro e afiliado'),/Os afiliados/);
 assert.match(context.answer('Quero comprar produtos'),/sem registo/);
 assert.match(context.answer('Entrar na minha conta'),/Abre Conta/);
 assert.match(context.answer('Quero contratar um serviço'),/ainda não está operacional/);
 assert.match(context.answer('Posso enviar a palavra-passe?'),/não partilhes/);
 area='Parceiros';assert.match(context.answer('Como faço candidatura?'),/Em Parceiros/);
 area='Afiliados';assert.match(context.answer('Como faço candidatura?'),/Em Afiliados/);
 locationHash='#admin';assert.match(context.answer('Qual a receita?'),/Não apresento saldos/);
 assert.doesNotMatch(html.slice(start,end),/localStorage|db\.|read\(\)|Control Center demonstrativo|Resumo da demonstração/);
});


test('Definições públicas guardam preferências e não mostram dados de ensaio administrativos',()=>{
 const start=html.indexOf('function globalSettings()'),end=html.indexOf('const lmAdminClient=',start);
 const context={pref:()=>({})};
 vm.runInNewContext(html.slice(start,end),context);
 const page=context.globalSettings();
 assert.match(page,/Guardar preferências/);
 assert.match(page,/id="pref-donna"/);
 assert.match(page,/id="pref-notify"/);
 assert.doesNotMatch(page,/backupImport|exportBackup|Pré-visualização internacional|Manual Prático de IA|Modo demonstração/);
 assert.equal((page.match(/type="checkbox"/g)||[]).length,2);
});
test('cópia de segurança de ensaio está reservada às Definições administrativas',()=>{
 const start=html.indexOf('function lmCanManageLocalBackup()'),end=html.indexOf('function action(act,id)',start);
 const ui={adminDemoOpen:false,page:'admin',admin:'settings'};
 const context={ui};
 vm.runInNewContext(html.slice(start,end),context);
 assert.equal(context.lmCanManageLocalBackup(),false);
 ui.adminDemoOpen=true;ui.page='preferences';assert.equal(context.lmCanManageLocalBackup(),false);
 ui.page='admin';ui.admin='products';assert.equal(context.lmCanManageLocalBackup(),false);
 ui.admin='settings';assert.equal(context.lmCanManageLocalBackup(),true);
 assert.equal((html.match(/case 'exportBackup':/g)||[]).length,1);
 assert.match(html,/case 'exportBackup':\{if\(!lmCanManageLocalBackup\(\)\)/);
 assert.match(html,/format:'lampmind-backup',version:1/);
 assert.match(html,/if\(!lmCanManageLocalBackup\(\)\)return;if\(!confirm\('Restaurar esta cópia/);
});
