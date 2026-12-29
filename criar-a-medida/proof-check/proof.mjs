import {SUPABASE_URL,SUPABASE_ANON_KEY} from "../../supabase-config.js";
import {createWidget,ACTION} from "../turnstile-widget.mjs";
const key="f61befb9-1caa-45f6-ada7-3027486a72f9",deadline=Date.parse("2026-12-29T15:55:00Z");
const status=document.getElementById("proofStatus"),button=document.getElementById("proofCheck"),container=document.getElementById("proofWidget");
const official=location.origin==="https://lampmind.pages.dev"&&location.pathname==="/criar-a-medida/proof-check/"&&SUPABASE_URL==="https://fggxyjgwuybzagzzniwx.supabase.co"&&typeof SUPABASE_ANON_KEY==="string"&&SUPABASE_ANON_KEY.startsWith("sb_publishable_")&&Date.now()<deadline;
if(!official)status.textContent="Diagnóstico indisponível ou expirado.";
else{
 const widget=createWidget();let busy=false,done=false;
 void widget.show(container,key,(ready,message)=>{if(!busy&&!done){button.disabled=!ready;status.textContent=message}});
 const check=token=>fetch(SUPABASE_URL+"/functions/v1/lm-custom-brief/proof-check",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,"Content-Type":"application/json","X-LM-Turnstile":token},body:JSON.stringify({request_key:key}),credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
 button.addEventListener("click",async()=>{if(busy||done||button.disabled||Date.now()>=deadline)return;busy=true;button.disabled=true;let token=null;try{
  token=widget.take({action:ACTION,cdata:key});status.textContent="A verificar…";
  const first=await check(token),body=await first.json();if(first.status!==200||body?.verified!==true||Object.keys(body).length!==1)throw Error();
  // Explicit diagnostic only: one immediate repeat of the same consumed token to check rejection.
  const second=await check(token),replayed=await second.json();status.textContent=second.status===403&&replayed===null?"Configuração confirmada; repetição rejeitada.":"Configuração confirmada; repetição não confirmada.";
 }catch{status.textContent="Não foi possível confirmar o diagnóstico."}finally{token=null;busy=false;done=true;widget.dispose();button.disabled=true}});
 window.addEventListener("pagehide",()=>widget.dispose(),{once:true});
}
