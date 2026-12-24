// Standalone private Cloudflare Worker candidate: no deploying, no inference by default.
// Real inference call is available only through binding after all pilot gates are independently satisfied.
// Does not call any endpoint, use third-party models, or accept free-form user data.
export const MODEL='@cf/ibm-granite/granite-4.0-h-micro';
export const INPUT_LIMIT=512,OUTPUT_LIMIT=32,RESERVE_NEURONS=16;
const RATE_IN=1542n,RATE_OUT=10158n,MILLION=1000000n; // official 2026-12-23 tariff, verify again before enable.
const SCENARIOS=Object.freeze({
 hello_pt:['Responde em português de Moçambique, numa frase curta e natural. Não inventes dados, contactos ou preços.','Saúda um visitante de uma plataforma de formação fictícia.'],
 public_faq:['Responde em português de Moçambique, em até duas frases. Usa apenas o dado fictício fornecido. Não inventes factos.','Dado de teste: a biblioteca fictícia abre às 08h. A que horas abre a biblioteca?']
});
const enc=new TextEncoder();
const strict=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{8,64}$/.test(s);
const safeInt=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
// Round up each operation. This estimate is not a contractual upper bound; actual provider billing may differ.
export const neurons=(i,o)=>{if(!safeInt(i,INPUT_LIMIT)||!safeInt(o,OUTPUT_LIMIT))throw Error('usage outside pilot bound');return Number((BigInt(i)*RATE_IN+BigInt(o)*RATE_OUT+MILLION-1n)/MILLION)};
const utc=t=>new Date(t).toISOString().slice(0,10);
const json=(status,x)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json;charset=UTF-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const fail=(status,reason)=>Object.assign(Error(reason),{status,reason});
async function equalSecret(a,b){
 if(typeof a!=='string'||typeof b!=='string'||a.length>256||b.length<32||b.length>256)return false;
 const aa=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(a))),bb=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(b)));let diff=0;for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];return diff===0;
}
async function readSmall(req){
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')throw fail(415,'content_type');
 const len=req.headers.get('content-length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)>1024))throw fail(413,'too_large');
 if(!req.body)throw fail(400,'invalid_body');
 const reader=req.body.getReader();let size=0,chunks=[];try{for(;;){let {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();throw fail(413,'too_large')}chunks.push(value)}}finally{reader.releaseLock()}
 const data=new Uint8Array(size);let off=0;for(const v of chunks){data.set(v,off);off+=v.byteLength}try{return JSON.parse(new TextDecoder().decode(data))}catch{throw fail(400,'invalid_json')}
}
const RESERVE_SQL=`
 INSERT OR IGNORE INTO ai_pilot_requests(request_id,tenant,scenario,model,utc_day,started_ms,reserve_neurons,state)
 SELECT ?,?,?,?,?,?,?,'reserved'
 WHERE EXISTS(SELECT 1 FROM ai_pilot_tenants WHERE tenant=? AND active=1 AND valid_until_ms>?)
 AND EXISTS(SELECT 1 FROM ai_pilot_control WHERE singleton=1 AND enabled=1 AND free_plan_verified=1
   AND utc_day=? AND snapshot_ms<=? AND snapshot_ms>=? AND free_neurons_remaining>=?
   AND approved_calls=1 AND approved_neurons>=?)
 AND NOT EXISTS(SELECT 1 FROM ai_pilot_requests WHERE state IN('reserved','unknown','incident'))
 AND (SELECT count(*) FROM ai_pilot_requests WHERE utc_day=?)<1
 AND (SELECT coalesce(sum(coalesce(actual_neurons,reserve_neurons)),0) FROM ai_pilot_requests WHERE utc_day=?)+?<=16
 AND NOT EXISTS(SELECT 1 FROM ai_pilot_requests WHERE tenant=? AND utc_day=?)
 RETURNING request_id
`;
export function createD1PilotLedger(db,now=()=>Date.now()){
 const first=(sql,...p)=>db.prepare(sql).bind(...p).first();
 const run=(sql,...p)=>db.prepare(sql).bind(...p).run();
 return {
 async reserve(p){const time=now(),d=utc(time);const old=await first('SELECT tenant,scenario,state FROM ai_pilot_requests WHERE request_id=?',p.requestId);
  if(old)return old.tenant===p.tenant&&old.scenario===p.scenario?{state:'replay',previous:old.state}:{state:'conflict'};
  // One SQL statement is atomic at the D1 primary; no check-then-write per request.
  const row=await first(RESERVE_SQL,p.requestId,p.tenant,p.scenario,MODEL,d,time,RESERVE_NEURONS,p.tenant,time,d,time,time-300000,RESERVE_NEURONS,RESERVE_NEURONS,d,d,RESERVE_NEURONS,p.tenant,d);
  if(row?.request_id===p.requestId)return {state:'reserved'};
  const later=await first('SELECT tenant,scenario,state FROM ai_pilot_requests WHERE request_id=?',p.requestId);
  if(later)return later.tenant===p.tenant&&later.scenario===p.scenario?{state:'replay',previous:later.state}:{state:'conflict'};
  return {state:'blocked'};
 },
 async settle(p){const r=await run("UPDATE ai_pilot_requests SET state='settled',actual_neurons=?,input_tokens=?,output_tokens=?,provider_neurons_text=? WHERE request_id=? AND tenant=? AND scenario=? AND state='reserved'",p.neurons,p.input,p.output,p.reportedNeurons,p.requestId,p.tenant,p.scenario);return r?.success===true&&r.meta?.changes===1},
 async hold(p,incident=false){const r=await run("UPDATE ai_pilot_requests SET state=? WHERE request_id=? AND tenant=? AND scenario=? AND state='reserved'",incident?'incident':'unknown',p.requestId,p.tenant,p.scenario);return r?.success===true&&r.meta?.changes===1}
 };
}
function responseFrom(out){
 if(!out||typeof out!=='object'||(out.tool_calls?.length)||out.choices?.[0]?.message?.tool_calls?.length||out.choices?.[0]?.message?.function_call)throw fail(503,'unexpected_model_shape');
 const answer=out.response??out.choices?.[0]?.message?.content,usage=out.usage;
 if(!usage||!safeInt(usage.prompt_tokens,INPUT_LIMIT)||!safeInt(usage.completion_tokens,OUTPUT_LIMIT)||usage.total_tokens!==usage.prompt_tokens+usage.completion_tokens||typeof usage.neurons!=='number'||!Number.isFinite(usage.neurons)||usage.neurons<0||usage.neurons>RESERVE_NEURONS)throw fail(503,'unverified_usage');
 if(out.choices?.[0]?.finish_reason&&out.choices[0].finish_reason!=='stop')throw fail(503,'incomplete_output');
 if(typeof answer!=='string'||!answer.trim()||enc.encode(answer).length>1024)throw fail(503,'invalid_output');
 return {answer:answer.trim(),input:usage.prompt_tokens,output:usage.completion_tokens,reportedNeurons:String(usage.neurons),neurons:Math.max(neurons(usage.prompt_tokens,usage.completion_tokens),Math.ceil(usage.neurons))};
}
async function boundedInference(ai,scenario){
 const fixed=SCENARIOS[scenario];if(!fixed)throw fail(400,'invalid_scenario');
 const messages=[{role:'system',content:fixed[0]},{role:'user',content:fixed[1]}];
 if(enc.encode(JSON.stringify(messages)).length>INPUT_LIMIT-128)throw fail(503,'input_bound');
 // Binding invocation only. Timeout never retries or falls back. Promise may still complete remotely.
 let timer;try{return await Promise.race([ai.run(MODEL,{messages,max_tokens:OUTPUT_LIMIT,temperature:0.1,stream:false}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(fail(503,'timeout_unknown')),15000)})])}finally{clearTimeout(timer)}
}
export function createHandler({clock=Date.now,ledgerFactory=createD1PilotLedger}={}){
 return async(req,env)=>{
  // This candidate exposes only the isolated protected pilot route, not an open chatbot API.
  const url=new URL(req.url);
  if(req.method!=='POST'||url.pathname!=='/private/ai-pilot'||url.search)return json(404,{status:'not_found'});
  if(req.headers.has('origin')||req.headers.has('cookie'))return json(403,{status:'internal_only'});
  if(env?.AI_PILOT_ENABLED!=='true'||env?.AI_PILOT_BILLING_MODE!=='workers_free_verified'||typeof env?.AI?.run!=='function'||!env?.AI_PILOT_DB)return json(503,{status:'disabled'});
  const key=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{32,256})$/)?.[1];
  if(!await equalSecret(key,env.AI_PILOT_KEY))return json(403,{status:'unauthorised'});
  let input;try{input=await readSmall(req);if(!strict(input,['requestId','tenant','scenario'])||!validId(input.requestId)||!validId(input.tenant)||!Object.hasOwn(SCENARIOS,input.scenario))throw fail(400,'invalid_request')}catch(e){return json(e.status||400,{status:e.reason||'invalid_request'})}
  // Bind operator secret to a specific synthetic tenant. Caller cannot substitute tenant ID.
  if(input.tenant!==env.AI_PILOT_TENANT)return json(404,{status:'not_found'});
  const ledger=ledgerFactory(env.AI_PILOT_DB,clock);let reservation;
  try{reservation=await ledger.reserve(input)}catch{return json(503,{status:'ledger_unavailable'})}
  if(reservation.state!=='reserved')return json(reservation.state==='conflict'?409:429,{status:reservation.state});
  let out;
  try{out=await boundedInference(env.AI,input.scenario)}catch{try{await ledger.hold(input)}catch{}return json(503,{status:'unknown_held_no_retry'})}
  let result;try{result=responseFrom(out)}catch(e){try{await ledger.hold(input,e.reason==='unverified_usage')}catch{}return json(503,{status:'unverified_result_held_no_retry'})}
  // Never expose provider's raw payload, tool calls, secret, prompt or logs.
  try{if(result.neurons>RESERVE_NEURONS){await ledger.hold(input,true);return json(503,{status:'incident_held'})}if(!await ledger.settle({...input,...result}))return json(503,{status:'settlement_unverified'})}catch{return json(503,{status:'settlement_unverified'})}
  return json(200,{status:'pilot_result',answer:result.answer,model:MODEL,inputTokens:result.input,outputTokens:result.output,reservedLedgerNeurons:result.neurons,reportedNeurons:result.reportedNeurons,actualProviderBillingNotVerified:true});
 };
}
export default {fetch:createHandler()};
