import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const affiliate=src.split('function affiliatesPublic(){')[1].split('function account')[0];
test('fiscal information is visible before affiliation and distinguishes tax from commissions',()=>{
  for(const phrase of ['Comissões, impostos e levantamentos','Lei n.º 9/2025','Lei n.º 11/2025','Autoridade Tributária','3% e 5%','12% e de 15%','não fixam automaticamente a taxa de cada afiliado','valor líquido']) assert.ok(affiliate.includes(phrase),phrase);
  assert.ok(affiliate.indexOf('lm-affiliate-fiscal')<affiliate.indexOf('Candidaturas em preparação'));
  assert.ok(affiliate.includes('rel="noopener noreferrer"'));
});
test('store does not imply account or verified purchase for general reviews',()=>{
  assert.ok(src.includes('Ainda não existem avaliações publicadas.'));
  assert.ok(!src.includes('Ainda não existem avaliações verificadas.'));
});
