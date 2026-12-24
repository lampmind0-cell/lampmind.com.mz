import test from 'node:test';import assert from 'node:assert/strict';import {startReview} from './staging-server.mjs';import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
const def={service:'document',requestId:'request001',language:'pt',brief:'Escreve um resumo sobre energia renovável.',reviewMode:'economy',consent:true};
async function withServer(options,fn){const s=await startReview(options);try{await fn(s)}finally{await s.close()}}
function user(s,actor='actor0001'){const {cookie,csrf}=s.mint(actor);return {cookie,csrf,async post(p,x,over={}){const r=await fetch(s.origin+'/api/'+p,{method:'POST',headers:{cookie:cookie.split(';')[0],origin:s.origin,'content-type':'application/json','x-csrf-token':csrf,...over},body:JSON.stringify(x)});return {code:r.status,body:await r.json()}}}}
async function quote(u,over={}){const r=await u.post('quote',{...def,...over});assert.equal(r.code,200,JSON.stringify(r.body));return r.body}
const generate=(u,q)=>u.post('generate',{quoteId:q.quoteId,accept:true});
test('actual HTTP auth, CSRF, consent, proposal, generation, settled hold, scope read',()=>withServer({},async s=>{
 assert.equal((await fetch(s.origin)).status,401);const a=user(s),b=user(s,'actor0002');
 assert.equal((await a.post('quote',def,{'x-csrf-token':'bad'})).code,403);
 assert.equal((await a.post('quote',def,{origin:'https://evil.example'})).code,403);
 assert.equal((await a.post('quote',{...def,consent:false})).code,400);
 assert.equal((await a.post('quote',{...def,brief:'contact: me@example.com'})).code,400);
 const q=await quote(a);assert.equal(q.maxUsdMicros,0);assert.equal(s.dispatch(),0);
 assert.equal((await b.post('generate',{quoteId:q.quoteId,accept:true})).code,404);
 assert.equal((await a.post('generate',{quoteId:q.quoteId,accept:false})).code,400);
 assert.equal((await a.post('generate',{quoteId:q.quoteId,accept:true,model:'claude'})).code,400);
 const r=await generate(a,q);assert.equal(r.body.status,'mock_draft_review_ready',JSON.stringify(r));assert.equal(r.body.billable,false);assert.equal(s.dispatch(),1);
 assert.equal(s.sql.prepare('select state from ai_review_hold').get().state,'settled');
 assert.equal((await generate(a,q)).body.reason,'duplicate_request');assert.equal(s.dispatch(),1);
}));
test('two simultaneous HTTP requests one actor remaining and B separate',()=>withServer({dailyRequests:1},async s=>{
 const a=user(s),b=user(s,'actor0002'),q=await quote(a),q2=await quote(a,{requestId:'request002'});
 const rs=await Promise.all([generate(a,q),generate(a,q2)]);assert.equal(rs.filter(r=>r.body.status==='mock_draft_review_ready').length,1,JSON.stringify(rs));assert.equal(rs.filter(r=>r.body.status==='local_only').length,1);assert.equal(s.dispatch(),1);
 assert.equal((await generate(b,await quote(b))).body.status,'mock_draft_review_ready');assert.equal(s.dispatch(),2);
}));
test('concurrent replay exact one dispatch',()=>withServer({},async s=>{const a=user(s),q=await quote(a);const rs=await Promise.all([generate(a,q),generate(a,q)]);assert.equal(rs.filter(r=>r.body.reason==='duplicate_request').length,1);assert.equal(s.dispatch(),1)}));
test('review if needed exactly two distinct models',()=>withServer({fixture:{verify:o=>({schemaValid:true,safetyPass:true,sourceClaimsVerified:true,privacyPass:true,typeSpecificPass:true,qualityPass:o.role==='review',reviewNeeded:true})}},async s=>{const a=user(s),q=await quote(a,{reviewMode:'review_if_needed'});const r=await generate(a,q);assert.equal(r.body.status,'mock_reviewed_draft_ready',JSON.stringify(r));assert.equal(s.dispatch(),2);assert.equal(new Set(s.sql.prepare('select model from ai_review_hold').all().map(x=>x.model)).size,2)}));
test('3036 ambiguity freezes provider and no paid or repeat fallback',()=>withServer({fixture:{run:async()=>{throw Error('3036 private')}}},async s=>{const a=user(s),q=await quote(a);let r=await generate(a,q);assert.equal(r.body.status,'reconcile_required');assert.equal(JSON.stringify(r).includes('3036'),false);assert.equal(s.sql.prepare('select state from ai_review_hold').get().state,'uncertain');r=await generate(a,await quote(a,{requestId:'request002'}));assert.equal(r.body.status,'local_only');assert.equal(s.dispatch(),1)}));
test('shared account remaining capacity only one request among actors',()=>withServer({accountUsed:6650},async s=>{const a=user(s),b=user(s,'actor0002'),q=await quote(a),q2=await quote(b);const rs=await Promise.all([generate(a,q),generate(b,q2)]);assert.equal(rs.filter(r=>r.body.status==='mock_draft_review_ready').length,1,JSON.stringify(rs));assert.equal(s.dispatch(),1)}));
test('browser actual form desktop and mobile',()=>withServer({},async s=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{for(const [i,viewport] of [[0,{width:1280,height:720}],[1,{width:360,height:800}]]){const u=user(s,i?'actor0002':'actor0001');const context=await browser.newContext({viewport});await context.addCookies([{name:'lm_review',value:u.cookie.split(';')[0].slice(10),url:s.origin,httpOnly:true,sameSite:'Strict'}]);const p=await context.newPage();await p.goto(s.origin);await p.locator('#brief').fill(def.brief);await p.locator('#consent').check();await p.locator('#quote').click();await p.locator('#run').waitFor();await p.waitForFunction(()=>!document.querySelector('#run').disabled);await p.locator('#run').click();await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('Rascunho de ensaio local'));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await context.close()}}finally{await browser.close()}assert.equal(s.dispatch(),2)}));
