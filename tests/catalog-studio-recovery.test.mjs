import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateWebsite} from '../website-generator.mjs';
import {readKnowledge,validateKnowledge,replyLocally,generateChatbotHtml} from '../chatbot-studio.mjs';
const index=fs.readFileSync('index.html','utf8');
test('website static template, escaped content, responsive and exportable',()=>{
 const w=generateWebsite({name:'<img src=x onerror=alert(1)>',summary:'<script>alert(1)</script>',theme:'__proto__',type:'portfolio',offer:'Projecto A\nProjecto B'});
 assert.equal(w.mode,'modelo-local');assert.match(w.html,/&lt;img/);assert.match(w.html,/&lt;script&gt;/);assert.doesNotMatch(w.html,/<script\b|<img\s+src=x/);assert.match(w.html,/default-src 'none'/);assert.match(w.html,/Projectos/);
 assert.throws(()=>generateWebsite({name:'',summary:'x'}));assert.match(fs.readFileSync('website-studio.html','utf8'),/sandbox=""/);
});
test('chatbot local FAQ normalizes queries, rejects invalid and duplicate rows',()=>{
 const k=validateKnowledge('Horário? | Das 8h às 17h.\nOnde? | Tete');
 assert.equal(readKnowledge('a|b\nInválida').length,1);assert.equal(replyLocally('horario',{greeting:'Olá!',knowledge:k}),'Das 8h às 17h.');
 assert.equal(replyLocally('oi',{greeting:'Olá!',knowledge:k}),'Olá!');assert.match(replyLocally('xyz',{greeting:'Olá!',knowledge:k}),/não tenho uma resposta/);
 for(const v of ['Inválida',' | Resposta','Pergunta | ','Horário? | Um\nhorario | Dois'])assert.throws(()=>validateKnowledge(v));
});
test('chatbot portable HTML escapes hostile strings and can be opened offline',()=>{
 const h=generateChatbotHtml({bot_name:'<img src=x onerror=alert(1)>',greeting:'</script><img src=x onerror=alert(1)>',knowledge:[{question:'A',answer:'</script><script>alert(1)</script>'}]});
 assert.doesNotMatch(h,/<img src=x|<script>alert\(1\)/);assert.match(h,/default-src 'none'/);
 const script=h.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(script);
});
test('catalogue preserves five free books, real covers, distinct services and app statuses',()=>{
 const a=index.indexOf('const catalogue=Object.freeze(')+'const catalogue=Object.freeze('.length,b=index.indexOf(');const products=()=>catalogue;',a),items=JSON.parse(index.slice(a,b));
 assert.equal(items.length,11);assert.equal(items.filter(p=>p.priceType==='free').length,5);
 for(const p of items.filter(p=>p.priceType==='free')){assert.ok(p.coverAlt);assert.ok(fs.existsSync(p.cover));assert.match(p.url,/\/storage\/v1\/object\/public\//)}
 assert.match(items.find(p=>p.id==='website').priceHint,/4 500 MZN/);assert.match(items.find(p=>p.id==='chatbot-service').priceHint,/2 000 MZN/);
 for(const [id,v] of [['gestor-orcamentos','399'],['gestor-stock','599']]){const p=items.find(x=>x.id===id);assert.equal(p.priceType,'preview');assert.match(p.priceHint,new RegExp(v));assert.equal(p.availability,'testing');assert.ok(p.platforms.length===3)}
 assert.match(index,/href="\.\/website-studio.html"/);assert.match(index,/href="\.\/chatbot-studio.html"/);assert.doesNotMatch(index,/form\('aiProjectForm'/);
});
test('embedded script syntax and no admin gate regression',()=>{
 for(const m of index.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim())new Function(m[1]);
 assert.match(index,/window\.location\.assign\('\/admin.html'\)/);
});
