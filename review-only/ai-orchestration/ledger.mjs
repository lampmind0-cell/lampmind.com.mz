// Isolated deterministic reference. Production must replace with transactional DB/RPC;
// no live endpoint, no money or account state, never import into browser.
const dims=['requests','inputTokens','outputTokens','neurons','usdMicros'];
const n=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,80}$/.test(x);
const k=(...a)=>JSON.stringify(a);
const zero=()=>Object.fromEntries(dims.map(d=>[d,0]));
const valid=x=>dims.every(d=>n(x?.[d]));
const add=(a,b)=>Object.fromEntries(dims.map(d=>[d,a[d]+b[d]]));
const subtract=(a,b)=>Object.fromEntries(dims.map(d=>[d,a[d]-b[d]]));
const fits=(a,b,limit)=>dims.every(d=>a[d]+b[d]<=limit[d]);
export const CAPS=Object.freeze({account:6800,tenant:500,perActor:250,perService:Object.freeze({chatbot:2200,website:1300,document:1200,slides:800,image:500}),outerReserve:3200,quotaDaily:10000});
export function createMockLedger({day='2026-12-24',accountScope='cloudflare_fixture',accountUsed=33,geminiAccount='gemini_fixture',planByActor={}}={}) {
 const rows=new Map(),pipeline=new Set(),usage=new Map(),credits=new Map(),frozen=new Set();
 const get=(key)=>usage.get(key)??zero(); const put=(key,x)=>usage.set(key,x);
 const laneKeys=r=>[k(day,r.provider,r.accountScope),k(day,r.provider,r.accountScope,r.tenant),k(day,r.provider,r.accountScope,r.tenant,r.actor),k(day,r.provider,r.accountScope,'service',r.service),k(day,r.provider,r.accountScope,r.tenant,r.actor,'service',r.service)];
 const lookup=(r)=>planByActor[k(r.tenant,r.actor)];
 const maxDims=(neurons,requests)=>({neurons,requests,inputTokens:409600,outputTokens:51200,usdMicros:0});
 const key=r=>k(r.tenant,r.actor,r.pipelineId,r.role);
 const registry = Object.freeze({mode:'isolated_mock',
  start({tenant,actor,pipelineId}){if(!id(tenant)||!id(actor)||!id(pipelineId))return false;const a=k(tenant,actor,pipelineId);if(pipeline.has(a))return false;pipeline.add(a);return true;},
  async reserve(r){
   if(!valid(r)||!id(r.tenant)||!id(r.actor)||!id(r.pipelineId)||!id(r.requestId)||!['draft','review'].includes(r.role)||r.usdMicros!==0||!n(r.creditUnits)||r.creditUnits<1||!Object.hasOwn(CAPS.perService,r.service))return {state:'denied'};
   const p=lookup(r),ak=k(r.tenant,r.actor),rowKey=key(r);if(!p||!p.active||!n(p.availableUnits)||!n(p.dailyRequests)||!n(p.dailyNeurons)||!n(p.pipelineMaxStages)||!p.allowedServices?.includes(r.service))return {state:'denied'};
   if(rows.has(rowKey))return {state:'duplicate'};
   if(!pipeline.has(k(r.tenant,r.actor,r.pipelineId)))return {state:'denied'};
   const siblings=[...rows.values()].filter(x=>x.r.tenant===r.tenant&&x.r.actor===r.actor&&x.r.pipelineId===r.pipelineId);
   if(siblings.length>=p.pipelineMaxStages||siblings.length>=2||(r.role==='review'&&(!siblings.length||siblings[0].state!=='settled'||siblings[0].r.model===r.model)))return {state:'denied'};
   if(r.provider==='cloudflare'&&r.accountScope!==accountScope||r.provider==='gemini'&&r.accountScope!==geminiAccount||!['cloudflare','gemini'].includes(r.provider))return {state:'denied'};
   if(frozen.has(k(r.provider,r.accountScope)))return {state:'denied'};
   const cost=credits.get(ak)??0;if(cost+r.creditUnits>p.availableUnits)return {state:'denied'};
   const lanes=laneKeys(r), cf=r.provider==='cloudflare';
   const maxes=cf?[maxDims(CAPS.account-accountUsed,1000),maxDims(CAPS.tenant,100),maxDims(Math.min(CAPS.perActor,p.dailyNeurons),p.dailyRequests),maxDims(CAPS.perService[r.service],500),maxDims(Math.min(CAPS.perActor,p.dailyNeurons),p.dailyRequests)]:[maxDims(0,5),maxDims(0,5),maxDims(0,Math.min(5,p.dailyRequests)),maxDims(0,5),maxDims(0,5)];
   // Shared actor request cap across providers, not a separate quota per key.
   const shared=k(day,r.tenant,r.actor,'allProviders'),sharedUsage=get(shared);
   if(sharedUsage.requests+r.requests>p.dailyRequests||sharedUsage.neurons+r.neurons>p.dailyNeurons)return {state:'denied'};
   if(lanes.some((key,i)=>!fits(get(key),r,maxes[i])))return {state:'denied'};
   for(const key of [...lanes,shared])put(key,add(get(key),r));
   credits.set(ak,cost+r.creditUnits); rows.set(rowKey,{r:structuredClone(r),state:'reserved',lanes:[...lanes,shared]});return {state:'reserved'};
  },
  async close(r,outcome){
   const row=rows.get(key(r));if(!row||JSON.stringify(row.r)!==JSON.stringify(r))return {state:'conflict'};
   if(row.state!=='reserved')return {state:row.state};
   const actual=outcome?.actual;
   if(outcome?.state!=='settled'||!valid(actual)||!fits(zero(),actual,r)){row.state='uncertain';frozen.add(k(r.provider,r.accountScope));return {state:'uncertain'};}
   for(const key of row.lanes)put(key,add(subtract(get(key),r),actual));
   // No refund after dispatch with billed usage, regardless of content quality; no dispatch releases quote units.
   if(actual.requests===0){const ak=k(r.tenant,r.actor);credits.set(ak,(credits.get(ak)??0)-r.creditUnits);}
   row.state='settled';return {state:'settled'};
  },
  inspect(){return {rows:[...rows.values()].map(x=>({state:x.state,role:x.r.role,model:x.r.model,service:x.r.service})),credits:[...credits.values()],frozen:frozen.size};}
 });
 return registry;
}
