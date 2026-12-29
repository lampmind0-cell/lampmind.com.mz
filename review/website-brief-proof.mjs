import {createWebsiteBriefProof} from '../website-brief-turnstile.mjs';
const SITE='https://lampmind.pages.dev';
const ENDPOINT='https://fggxyjgwuybzagzzniwx.supabase.co/functions/v1/lm-guest-website-brief/proof-check';
const REQUEST_KEY='3e5de4a2-38c2-44e3-b060-3fb81cc3118d';
const EXPIRY=Date.parse('2026-12-29T15:55:00Z');
export function createProofCheck({provider,send=globalThis.fetch,clock=Date.now,origin}={}){
 let used=false;
 const permitted=()=>!used&&origin===SITE&&clock()<EXPIRY-30000&&typeof provider==='function'&&typeof send==='function';
 async function run(confirmConsent){
  if(!permitted()||typeof confirmConsent!=='function'||confirmConsent()!==true)return {state:'off'};
  used=true;let proof;
  const beforeExpiry=remaining=>clock()<EXPIRY-remaining;
  const permittedConsent=()=>confirmConsent()===true&&beforeExpiry(0);
  try{
   proof=await provider({action:'website_brief',cData:REQUEST_KEY,confirmConsent:permittedConsent});
   if(typeof proof!=='string'||proof.length<1||proof.length>2048||/[\u0000-\u0020\u007f]/.test(proof)||!permittedConsent()||!beforeExpiry(20000)||(typeof provider.isCurrent==='function'&&!provider.isCurrent(REQUEST_KEY)))return {state:'not_verified'};
   const post=()=>send(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','X-LM-Turnstile':proof},body:JSON.stringify({request_key:REQUEST_KEY}),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
   const first=await post();
   if(first.status!==200||first.redirected||!/^application\/json(?:\s*;|$)/i.test(first.headers.get('Content-Type')||''))return {state:'not_verified'};
   const value=await first.json();if(!value||Object.keys(value).length!==1||value.verified!==true)return {state:'not_verified'};
   if(!permittedConsent()||!beforeExpiry(10000))return {state:'verified_replay_unconfirmed'};
   const replay=await post();const body=await replay.json().catch(()=>undefined);
   if(replay.status===403&&!replay.redirected&&body===null&&beforeExpiry(0))return {state:'verified_replay_rejected'};
   return {state:'verified_replay_unconfirmed'}
  }catch{return {state:'inconclusive'}}finally{proof=undefined;try{provider.finish?.()}catch{}}
 }
 return {permitted,run}
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const button=document.getElementById('proof-start'),result=document.getElementById('proof-result'),host=document.getElementById('proof-host');
 if(button&&result&&host){
  const provider=createWebsiteBriefProof({host,enabled:true});
  const test=createProofCheck({provider,origin:location.origin});
  button.disabled=!test.permitted();result.textContent=button.disabled?'Ensaio fechado ou indisponível.':'Pronto para a verificação manual.';
  let consent=false;
  button.onclick=async()=>{
   if(button.disabled||!test.permitted())return;
   button.disabled=true;consent=true;result.textContent='A aguardar verificação…';
   const value=await test.run(()=>consent);
   consent=false;
   result.textContent=({verified_replay_rejected:'Verificação confirmada. A repetição da mesma prova foi rejeitada.',verified_replay_unconfirmed:'Verificação confirmada, mas não foi possível confirmar a rejeição da repetição.',not_verified:'A verificação não foi confirmada.',inconclusive:'O resultado não pôde ser confirmado.',off:'Ensaio fechado.'})[value.state]||'Resultado indisponível.';
  };
  window.addEventListener('pagehide',()=>{consent=false;provider.dispose()},{once:true})
 }
}
