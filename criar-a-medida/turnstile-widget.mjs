import {uuid} from "./custom-contract.mjs";
export const SITEKEY="0x4AAAAAAHHzZ8QBN1g_fJIs";
export const ACTION="custom_brief";
const officialScript="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let apiPromise=null;
export function officialApi(){
 if(location.origin!=="https://lampmind.pages.dev")return Promise.reject(Error("origin"));
 if(apiPromise)return apiPromise;
 apiPromise=new Promise((resolve,reject)=>{
  const ready=()=>{if(window.turnstile?.render&&window.turnstile?.remove){resolve(window.turnstile)}else reject(Error("unavailable"))};
  if(window.turnstile?.ready){window.turnstile.ready(ready);return}
  const script=document.createElement("script");script.src=officialScript;script.async=true;
  script.onload=()=>{if(window.turnstile?.ready)window.turnstile.ready(ready);else ready()};
  script.onerror=()=>{script.remove();reject(Error("unavailable"))};
  document.head.append(script);
 }).catch(e=>{apiPromise=null;throw e});
 return apiPromise;
}
/** Memory-only proof, single consumption, generation-bound to current request UUID. */
export function createWidget({apiLoader=officialApi,now=Date.now}={}){
 let api=null,id=null,key=null,token=null,issued=0,generation=0,stateChange=null;
 function notify(ready,message){if(stateChange)stateChange(ready,message)}
 function dispose(){generation++;token=null;issued=0;key=null;stateChange=null;if(api&&id!==null){try{api.remove(id)}catch{}}id=null;api=null}
 async function show(container,requestKey,onReady){
  dispose();if(!uuid(requestKey)||!container||typeof onReady!=="function")throw Error("widget");
  const g=generation;key=requestKey;stateChange=onReady;notify(false,"A preparar a verificação…");
  try{
   const loaded=await apiLoader();if(g!==generation)return;
   api=loaded;const fail=message=>{if(g!==generation)return;token=null;issued=0;notify(false,message)};
   id=api.render(container,{sitekey:SITEKEY,action:ACTION,cData:requestKey,appearance:"always",execution:"render",language:"pt","response-field":false,retry:"never","refresh-expired":"manual",
    callback:value=>{if(g!==generation)return;if(typeof value!=="string"||value.length<1||value.length>2048||/[\u0000-\u0020\u007f]/.test(value)){fail("Verificação indisponível.");return}token=value;issued=now();notify(true,"Verificação concluída.")},
    "expired-callback":()=>fail("A verificação expirou. Repete a verificação."),
    "error-callback":()=>{fail("Não foi possível verificar. Tenta novamente.");return true},
    "timeout-callback":()=>fail("A verificação demorou demasiado. Tenta novamente.")});
  }catch{if(g===generation)notify(false,"Não foi possível carregar a verificação.")}
 }
 function take({action,cdata}){
  if(action!==ACTION||cdata!==key||!token||now()-issued<0||now()-issued>=240000){token=null;issued=0;notify(false,"Faz uma verificação nova.");throw Error("proof_unavailable")}
  const result=token;token=null;issued=0;notify(false,"Verificação usada.");return result;
 }
 return Object.freeze({show,take,dispose});
}
