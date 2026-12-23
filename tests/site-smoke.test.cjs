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
  const sandbox = { location, history, ui, window, adminIds: ['overview', 'products'], render() {}, notice() {} };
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
