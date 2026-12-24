// Same D1 prepared-statement contract. Local SQLite adapter is used in review;
// never expose DB binding or quote/hold controls to the browser.
export function createD1Meter(db,quote,clock=Date.now){
 const run=(sql,...values)=>db.prepare(sql).bind(...values).run();
 const mutable={mode:'isolated_mock',
 async start({tenant,actor,pipelineId}){
  if(tenant!==quote.tenant||actor!==quote.actor||pipelineId!==quote.requestId)return false;
  try{return (await run('INSERT INTO ai_review_pipeline VALUES(?,?,?,?,?,?,?,?)',tenant,actor,pipelineId,quote.service,quote.quoteId,quote.expires,quote.maxUnits,quote.stageCount)).meta.changes===1}catch{return false}
 },
 async reserve(r){
  const t=clock(),day=new Date(t).toISOString().slice(0,10);
  try{const x=await run('INSERT INTO ai_review_hold(tenant,actor,pipeline_id,role,provider,account_scope,model,service,utc_day,at_ms,held_units,held_neurons,held_requests,held_input,held_output,usd_micros) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',r.tenant,r.actor,r.pipelineId,r.role,r.provider,r.accountScope,r.model,r.service,day,t,r.creditUnits,r.neurons,r.requests,r.inputTokens,r.outputTokens,r.usdMicros);return {state:x.meta.changes===1?'reserved':'denied'}}catch{return {state:'denied'}}
 },
 async close(r,o){
  const actual=o?.actual,valid=o?.state==='settled'&&['requests','neurons','inputTokens','outputTokens','usdMicros'].every(k=>Number.isSafeInteger(actual?.[k])&&actual[k]>=0&&actual[k]<=r[k])&&actual.usdMicros===0;
  const filter=' WHERE tenant=? AND actor=? AND pipeline_id=? AND role=? AND model=? AND state=\'reserved\'';
  const keys=[r.tenant,r.actor,r.pipelineId,r.role,r.model];
  try{
   const x=valid?await run("UPDATE ai_review_hold SET state='settled',used_units=?,used_neurons=?,used_requests=?,used_input=?,used_output=?"+filter,actual.requests?r.creditUnits:0,actual.neurons,actual.requests,actual.inputTokens,actual.outputTokens,...keys):await run("UPDATE ai_review_hold SET state='uncertain'"+filter,...keys);
   return {state:x.meta.changes===1&&valid?'settled':'uncertain'};
  }catch{try{await run("UPDATE ai_review_hold SET state='uncertain'"+filter,...keys)}catch{}return {state:'uncertain'}}
 }
 };return Object.freeze(mutable);
}
