// One private scheduled smoke test only, no HTTP entry point or user inputs.
// Cloudflare Free verified by founder/dashboard before short-lived D1 approval.
import {runCatalogueModel} from './cloudflare-catalogue-preview.mjs';
import {RESERVE_NEURONS} from './cloudflare-ai-pilot.mjs';
const stamp=t=>new Date(t).toISOString().slice(0,10), MAX_WINDOW=20*60*1000;
const reserve=`UPDATE catalogue_binding_smoke SET state='reserved',reserved=16,at_ms=?
 WHERE singleton=1 AND state='approved' AND reserved=0 AND utc_day=?
 AND snapshot_ms<=? AND snapshot_ms>=? AND not_before_ms<=? AND expires_ms>=?
 AND expires_ms-snapshot_ms BETWEEN 0 AND 1200000
 AND remaining_neurons>=16
 RETURNING singleton`;
export function createScheduledSmoke({clock=Date.now,runModel=runCatalogueModel}={}){
 return async(evt,env)=>{
 const now=clock(),time=evt?.scheduledTime;
 // Require actual platform scheduled event within one minute, exact scheduled cadence;
 // no fetch route calls this function.
 if(evt?.cron!=='* * * * *'||!Number.isSafeInteger(time)||time>now||now-time>60000)return 'not_scheduled';
 if(env?.CATALOGUE_AI_SMOKE!=='workers_free_one_shot'||env.CATALOGUE_AI_ENABLED!=='false'||!env.CATALOGUE_AI_DB||typeof env.AI?.run!=='function')return 'disabled';
 let db=env.CATALOGUE_AI_DB,row;
 try{row=await db.prepare(reserve).bind(now,stamp(now),now,now-MAX_WINDOW,now,now).first()}catch{return 'ledger_unavailable'}
 if(row?.singleton!==1)return 'blocked';
 let result,state='unknown'; 
 try{
  // Identical curated catalogue model invocation as the normal HTTP answering path.
  result=await runModel(env.AI,'apps','pt');
  if(result&&Number.isInteger(result.neurons)&&result.neurons>=0&&result.neurons<=RESERVE_NEURONS)state=result.answer?'settled':'rejected';
 }catch(e){if(e?.incident===true)state='incident'}
 try{
  const accepted=state==='settled'||state==='rejected';
  const r=await db.prepare("UPDATE catalogue_binding_smoke SET state=?,used=?,input_tokens=?,output_tokens=?,provider_neurons=?,answer=?,completed_ms=? WHERE singleton=1 AND state='reserved'").bind(state,accepted?result.neurons:null,accepted?result.inputTokens:null,accepted?result.outputTokens:null,accepted?result.reported:null,state==='settled'?result.answer:null,clock()).run();
  if(!r?.success||r.meta?.changes!==1)return 'settlement_unknown';
 }catch{return 'settlement_unknown'}
 return state;
 };
}
export const scheduled=createScheduledSmoke();
