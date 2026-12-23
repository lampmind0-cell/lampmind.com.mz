const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const html=fs.readFileSync('index.html','utf8');
test('o painel interno está no index.html',()=>{assert.match(html,/function admin\(\)/);assert.match(html,/lmOpenAuthenticatedAdmin/);});
test('admin não encaminha para o painel legado',()=>{assert.doesNotMatch(html,/case 'admin-entry':window\.location\.assign\('\.\/admin\.html'\)/);assert.match(html,/case 'admin-entry':ui\.page='admin-login'/);});
test('Conta, Parceiros e Afiliados são secções distintas',()=>{assert.match(html,/\['account','Conta','users'\]/);assert.match(html,/function partnersPublic\(\)/);assert.match(html,/function affiliatesPublic\(\)/);});
test('sessões administrativas e comerciais possuem chaves diferentes',()=>{assert.match(html,/lampmind-admin-session/);assert.match(html,/lampmind-commercial-session/);});
test('frontend não contém chave secreta Supabase',()=>{assert.doesNotMatch(html,/sb_secret_|service_role/);});
test('formulário comunica erros e limita a espera',()=>{assert.match(html,/lmWithTimeout/);assert.match(html,/catch\(err\)/);});
