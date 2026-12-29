// Official managed Turnstile widget for the Website guest briefing ONLY.
// Public sitekey; no secret, siteverify, test key, automatic CAPTCHA solving or token logging.
export const WEBSITE_BRIEF_SITEKEY='0x4AAAAAAHHzZZFVqdNEr1AF';
const SITE='https://lampmind.pages.dev';
const SCRIPT='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const tokenOK=v=>typeof v==='string'&&v.length>0&&v.length<=2048&&!/[\u0000-\u0020\u007f]/.test(v);
const consentOK=fn=>{try{return typeof fn==='function'&&fn()===true}catch{return false}};
export function createWebsiteBriefProof({host,enabled=false,windowRef=globalThis.window,documentRef=globalThis.document,
 loadTimeout=12000,challengeTimeout=180000}={}){
 let active=null,scriptPromise=null,disposed=false;
 const ready=()=>enabled===true&&!disposed&&windowRef?.location?.origin===SITE&&!!host&&!!documentRef;
 const createApi=()=>!!windowRef?.turnstile&&typeof windowRef.turnstile.render==='function'&&typeof windowRef.turnstile.remove==='function'?windowRef.turnstile:null;
 const slot=documentRef?.createElement('div'),note=documentRef?.createElement('p');
 if(slot&&note&&host){host.hidden=true;host.className='lm-guest-proof';note.setAttribute('role','status');note.setAttribute('aria-live','polite');slot.className='lm-guest-proof-slot';host.append(note,slot)}
 function load(){
  const existing=createApi();if(existing)return Promise.resolve(existing);
  if(scriptPromise)return scriptPromise;
  scriptPromise=new Promise((resolve,reject)=>{
   const script=documentRef.createElement('script');script.src=SCRIPT;script.async=true;script.defer=true;
   let complete=false;const timer=setTimeout(()=>settle(false),loadTimeout);
   function settle(ok){if(complete)return;complete=true;clearTimeout(timer);const api=createApi();
    if(ok&&api)resolve(api);else{script.remove();reject(Error('Verificação indisponível.'))}}
   script.onload=()=>settle(true);script.onerror=()=>settle(false);documentRef.head.append(script)
  }).catch(error=>{scriptPromise=null;throw error});
  return scriptPromise
 }
 function clearState(state,message=''){
  if(state.timer)clearTimeout(state.timer);if(state.poll)clearInterval(state.poll);
  state.observer?.disconnect();state.visibilityObserver?.disconnect();
  if(state.id!==undefined){try{state.api.remove(state.id)}catch{try{state.api.reset?.(state.id)}catch{}}}
  slot?.replaceChildren();
  if(active===state)active=null;
  if(note)note.textContent=message;
  if(host)host.hidden=!message
 }
 function fail(state,message){
  if(active!==state||state.settled)return;
  state.settled=true;clearState(state,message);state.resolve(null)
 }
 async function getProof({action,cData,confirmConsent}={}){
  if(!ready()||action!=='website_brief'||!UUID.test(cData||'')||!consentOK(confirmConsent)||active)return null;
  return new Promise(resolve=>{
   const state={resolve,settled:false,tokenReady:false,cData,api:null,id:undefined,timer:null,observer:null,visibilityObserver:null};active=state;
   note.textContent='A preparar a verificação de segurança…';host.hidden=false;slot.replaceChildren();
   const stillAllowed=()=>ready()&&active===state&&consentOK(confirmConsent);
   if(typeof windowRef.MutationObserver==='function'){
    state.visibilityObserver=new windowRef.MutationObserver(()=>{if(!stillAllowed())fail(state,'Verificação interrompida. Confirma o resumo para retomar.')});
    for(let n=host;n;n=n.parentElement)state.visibilityObserver.observe(n,{attributes:true,attributeFilter:['hidden']});
   }
   state.timer=setTimeout(()=>fail(state,'A verificação expirou. Retoma o pedido para tentar de novo.'),challengeTimeout);
   load().then(api=>{
    if(!stillAllowed())return fail(state,'Verificação interrompida. Confirma o resumo para retomar.');
    state.api=api;const width=slot.getBoundingClientRect().width,compact=width<300;
    note.textContent='Conclui a verificação de segurança abaixo.';
    const callbacks={
     callback(token){
      if(!stillAllowed()||!tokenOK(token))return fail(state,'Verificação inválida. Retoma o pedido.');
      if(state.settled)return;
      state.settled=true;state.tokenReady=true;clearTimeout(state.timer);state.observer?.disconnect();state.visibilityObserver?.disconnect();
      note.textContent='Verificação concluída. A confirmar o pedido…';resolve(token)
     },
     'error-callback':()=>{fail(state,'Não foi possível concluir a verificação. Retoma o pedido.');return true},
     'expired-callback':()=>{if(active===state&&state.tokenReady){state.tokenReady=false;clearState(state,'A verificação expirou. Retoma o pedido.')}else fail(state,'A verificação expirou. Retoma o pedido.')},
     'timeout-callback':()=>fail(state,'A verificação demorou demasiado. Retoma o pedido.'),
     'unsupported-callback':()=>fail(state,'Este navegador não suporta a verificação. Podes guardar o pedido.')
    };
    try{
     const id=api.render(slot,{sitekey:WEBSITE_BRIEF_SITEKEY,action,cData,appearance:'always',execution:'render',theme:'auto',language:'pt',size:compact?'compact':'flexible','response-field':false,retry:'never','refresh-expired':'never','refresh-timeout':'never',...callbacks});
     state.id=id;
     // A synchronous error callback may have removed the active state before render returns.
     if(active!==state){try{api.remove(id)}catch{};return}
     if(!state.settled&&typeof windowRef.ResizeObserver==='function'&&!compact){
      state.observer=new windowRef.ResizeObserver(()=>{if(slot.getBoundingClientRect().width<300)fail(state,'O espaço mudou. Retoma a verificação.')});state.observer.observe(slot)
     }
    }catch{fail(state,'Não foi possível mostrar a verificação. Podes guardar o pedido.')}
   }).catch(()=>fail(state,'A verificação não carregou. Retoma o pedido ou guarda-o localmente.'))
  })
 }
 getProof.isCurrent=cData=>ready()&&active?.tokenReady===true&&active.cData===cData;
 getProof.finish=()=>{if(active){const state=active;if(!state.settled){state.settled=true;clearState(state);state.resolve(null)}else clearState(state)}};
 getProof.cancel=()=>{if(active){const state=active;if(state.settled)clearState(state);else fail(state,'Verificação interrompida.')}};
 const pagehide=()=>getProof.cancel();
 windowRef?.addEventListener?.('pagehide',pagehide);
 getProof.dispose=()=>{disposed=true;getProof.finish();windowRef?.removeEventListener?.('pagehide',pagehide)};
 return getProof
}
