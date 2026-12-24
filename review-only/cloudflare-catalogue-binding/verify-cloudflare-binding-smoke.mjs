import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {createScheduledSmoke} from './cloudflare-catalogue-binding-smoke.mjs';
import worker from './cloudflare-catalogue-private.mjs';
const now=Date.UTC(2026,11,24,21),day=new Date(now).toISOString().slice(0,10),schema=readFileSync(new URL('./cloudflare-catalogue-binding-smoke.sql',import.meta.url),'utf8');
const sched=createScheduledSmoke({clock:()=>now});
const event={cron:'* * * * *',scheduledTime:now};
function fixture({state='approved',snapshot=now,expires=now+300000,remaining=16,aiError=false,usage=true,answer='Consulta a categoria de aplicações da Loja LampMind.',smoke='workers_free_one_shot',enabled='false'}={}){
 const db=new DatabaseSync(':memory:');db.exec(schema);
 db.prepare('UPDATE catalogue_binding_smoke SET state=?,utc_day=?,snapshot_ms=?,not_before_ms=?,expires_ms=?,remaining_neurons=?').run(state,day,snapshot,now-1,expires,remaining);
 const bind={prepare(sql){return {bind(...params){return {async first(){return db.prepare(sql).get(...params)||null},async run(){return {success:true,meta:{changes:db.prepare(sql).run(...params).changes}}}}}}}};
 let called=0;
 let env={CATALOGUE_AI_ENABLED:enabled,CATALOGUE_AI_SMOKE:smoke,CATALOGUE_AI_DB:bind,AI:{async run(model,args){called++;assert.equal(model,'@cf/ibm-granite/granite-4.0-h-micro');assert.equal(args.max_tokens,32);assert.equal(args.stream,false);assert.ok(args.messages[1].content.includes('aplicações'));assert.ok(!Object.hasOwn(args,'tools'));if(aiError)throw Error('timeout');return{response:answer,usage:usage?{prompt_tokens:52,completion_tokens:10,total_tokens:62,neurons:0.181749626994133}:null}}}};
 return{env,db,calls:()=>called,row:()=>db.prepare('SELECT * FROM catalogue_binding_smoke').get()};
}
let n=0;async function test(name,f){await f();console.log('PASS '+name);n++}
await test('only real scheduled controller, never HTTP',async()=>{const x=fixture();assert.equal(await sched({cron:'* * * * *',scheduledTime:now+1},x.env),'not_scheduled');assert.equal(await sched({cron:'0 * * * *',scheduledTime:now},x.env),'not_scheduled');let r=await worker.fetch(new Request('https://private.invalid/catalogue-binding-smoke'),x.env);assert.equal(r.status,401);assert.equal(x.calls(),0);x.db.close()});
await test('disabled, unverified, HTTP enabled, no D1 state and insufficient reserve fail closed',async()=>{for(const c of [{smoke:'off'},{enabled:'true'},{state:'off'},{remaining:15},{snapshot:now-1200001},{expires:now-1},{expires:now+1200001}]){let x=fixture(c);assert.ok(['blocked','disabled'].includes(await sched(event,x.env)));assert.equal(x.calls(),0);x.db.close()}});
await test('parallel duplicate callbacks reserve exactly one lifetime call and settle real shape',async()=>{let x=fixture();const a=await Promise.all([sched(event,x.env),sched(event,x.env)]);assert.ok(a.includes('settled')&&a.includes('blocked'));assert.equal(x.calls(),1);assert.equal(x.row().state,'settled');assert.equal(x.row().reserved,16);assert.equal(x.row().used,1);assert.equal(x.row().provider_neurons,'0.181749626994133');assert.match(x.row().answer,/aplicações/);assert.equal(await sched(event,x.env),'blocked');assert.equal(x.calls(),1);x.db.close()});
await test('unknown timeout conserves reserve forever, no second call',async()=>{let x=fixture({aiError:true});assert.equal(await sched(event,x.env),'unknown');assert.equal(x.row().used,null);assert.equal(x.row().reserved,16);assert.equal(await sched(event,x.env),'blocked');assert.equal(x.calls(),1);x.db.close()});
await test('missing provider usage incident held, no answer or retry',async()=>{let x=fixture({usage:false});assert.equal(await sched(event,x.env),'incident');assert.equal(x.row().answer,null);assert.equal(x.row().reserved,16);assert.equal(await sched(event,x.env),'blocked');assert.equal(x.calls(),1);x.db.close()});
await test('unsafe output rejected but usage settled',async()=>{let x=fixture({answer:'Pague USD 3000 em https://example.invalid'});assert.equal(await sched(event,x.env),'rejected');assert.equal(x.row().answer,null);assert.equal(x.row().used,1);assert.equal(x.calls(),1);x.db.close()});
console.log('TOTAL '+n+' new smoke checks (local only)');
