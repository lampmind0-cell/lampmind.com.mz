// Private isolated browser-resolution diagnostic ONLY.
// Set BOTH build constants to approved UTC ISO timestamps AFTER human readiness.
// Default OFF; no query or storage activation. Maximum authorized window 20 minutes.
export const BUILD_WINDOW=Object.freeze({startsAt:"2026-12-29T17:57:32Z",expiresAt:"2026-12-29T18:17:32Z"});
const SITE='https://lampmind.pages.dev';
const PATH='/review/website-brief-browser-prova-2';
const SITEKEY='0x4AAAAAAHHzZZFVqdNEr1AF';
const SCRIPT='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const MAX_WINDOW=20*60*1000;
const categories=Object.freeze({'110100':'sitekey_invalid','110110':'sitekey_not_found','110200':'domain_not_authorized','110600':'challenge_timeout','110620':'interaction_timeout','200100':'clock_or_cache','200500':'iframe_load','400020':'sitekey_invalid','400021':'sitekey_domain_mismatch','400070':'sitekey_disabled'});
const messages=Object.freeze({sitekey_invalid:'A chave pública de verificação foi rejeitada.',sitekey_not_found:'A chave pública não foi encontrada.',domain_not_authorized:'O domínio não está autorizado para a verificação.',challenge_timeout:'A verificação demorou demasiado.',interaction_timeout:'O tempo de interacção terminou.',clock_or_cache:'A verificação reportou um problema de relógio ou cache.',iframe_load:'A janela de verificação não carregou.',sitekey_domain_mismatch:'A chave e o domínio são incompatíveis.',sitekey_disabled:'A chave pública está desactivada.',challenge_failure:'A verificação de segurança não foi concluída.',unknown:'A verificação terminou com um erro não identificado.'});
export function classifyError(value){
 const code=typeof value==='string'&&/^[0-9]{6}$/.test(value)?value:typeof value==='number'&&Number.isSafeInteger(value)&&value>=100000&&value<=999999?String(value):null;
 if(code&&Object.hasOwn(categories,code))return Object.freeze({category:categories[code],code});
 if(code&&/^(300|600)[0-9]{3}$/.test(code))return Object.freeze({category:'challenge_failure',code:code.slice(0,3)+'*'});
 return Object.freeze({category:'unknown',code:null})
}
function windowValid(config,clock){
 const utc=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)?Date.parse(v):NaN;
 const start=utc(config.startsAt),end=utc(config.expiresAt),now=clock();
 return Number.isFinite(start)&&Number.isFinite(end)&&end>start&&end-start<=MAX_WINDOW&&now>=start&&now<end
}
export function createBrowserResolutionTest({config=BUILD_WINDOW,windowRef=globalThis.window,documentRef=globalThis.document,clock=Date.now,button,host,slot,result,loadTimeout=12000,challengeTimeout=180000}={}){
 let used=false,finished=false,widgetId,api,script,loadTimer,challengeTimer,lastDiagnostic=null;
 const correctLocation=()=>windowRef?.location?.origin===SITE&&[PATH,PATH+'.html'].includes(windowRef.location.pathname)&&!windowRef.location.search&&!windowRef.location.hash;
 const permitted=()=>!used&&!finished&&correctLocation()&&windowValid(config,clock)&&!!button&&!!host&&!!slot&&!!result&&!!documentRef;
 const ongoing=()=>used&&!finished&&correctLocation()&&windowValid(config,clock);
 const message=text=>{result.textContent=text};
 function finish(text){
  if(finished)return;
  finished=true;clearTimeout(loadTimer);clearTimeout(challengeTimer);button.disabled=true;
  if(script&&!api){script.onload=null;script.onerror=null;script.remove?.()}
  if(widgetId!==undefined){try{api.remove(widgetId)}catch{}}
  slot.replaceChildren();host.hidden=true;message(text)
 }
 function render(){
  if(!ongoing())return finish('Ensaio terminado. Nenhuma validação foi feita no servidor.');
  api=windowRef.turnstile;
  if(!api||typeof api.render!=='function'||typeof api.remove!=='function')return finish('O widget não carregou. Nenhuma validação foi feita no servidor.');
  clearTimeout(loadTimer);host.hidden=false;message('Conclui pessoalmente a verificação abaixo.');
  try{
   const id=api.render(slot,{sitekey:SITEKEY,action:'website_brief',appearance:'always',execution:'render',theme:'auto',language:'pt',size:slot.getBoundingClientRect().width<300?'compact':'flexible','response-field':false,retry:'never','refresh-expired':'never','refresh-timeout':'never',
    // Deliberately ignore the callback token; no read, storage, logging, forwarding or verification.
    callback:()=>{if(!ongoing())return finish('Ensaio terminado. Nenhuma validação foi feita no servidor.');finish('Widget resolvido no navegador. O resultado não foi validado no servidor.')},
    'error-callback':errorCode=>{if(ongoing()){lastDiagnostic=classifyError(errorCode);finish(messages[lastDiagnostic.category]+(lastDiagnostic.code?' Código: '+lastDiagnostic.code+'.':'')+' Nenhuma validação foi feita no servidor.')}else if(!finished)finish('Ensaio terminado. Nenhuma validação foi feita no servidor.');return true},
    'expired-callback':()=>finish('A verificação expirou. Nenhuma validação foi feita no servidor.'),
    'timeout-callback':()=>finish('O tempo para concluir a verificação terminou. Nenhuma validação foi feita no servidor.'),
    'unsupported-callback':()=>finish('O navegador não suporta a verificação. Nenhuma validação foi feita no servidor.')});
   widgetId=id;if(finished){try{api.remove(id)}catch{}}
  }catch{finish('Não foi possível mostrar o widget. Nenhuma validação foi feita no servidor.')}
 }
 function start(){
  if(!permitted())return false;
  used=true;button.disabled=true;host.hidden=false;message('A carregar a verificação…');
  // No network before the human clicks. Only the official client SDK and its challenge.
  challengeTimer=setTimeout(()=>finish('O ensaio terminou. Nenhuma validação foi feita no servidor.'),Math.min(challengeTimeout,Date.parse(config.expiresAt)-clock()));
  script=documentRef.createElement('script');script.src=SCRIPT;script.async=true;script.defer=true;
  script.onload=render;script.onerror=()=>finish('O widget não carregou. Nenhuma validação foi feita no servidor.');
  loadTimer=setTimeout(()=>finish('O widget não carregou a tempo. Nenhuma validação foi feita no servidor.'),loadTimeout);
  documentRef.head.append(script);return true
 }
 function init(){
  button.disabled=!permitted();host.hidden=true;message(button.disabled?'Ensaio fechado ou expirado.':'Pronto para uma verificação manual.');
  button.onclick=start;windowRef?.addEventListener?.('pagehide',()=>{if(used&&!finished)finish('Ensaio interrompido.')},{once:true})
 }
 return Object.freeze({init,start,permitted,lastDiagnostic:()=>lastDiagnostic})
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const button=document.getElementById('start-proof'),host=document.getElementById('widget-host'),slot=document.getElementById('widget-slot'),result=document.getElementById('test-result');
 if(button&&host&&slot&&result)createBrowserResolutionTest({button,host,slot,result}).init()
}
