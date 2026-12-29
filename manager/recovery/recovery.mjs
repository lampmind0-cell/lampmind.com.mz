import {SUPABASE_URL,SUPABASE_ANON_KEY} from "../../supabase-config.js";
const root="https://lampmind.pages.dev",route="/manager/recovery/",callback=root+route;
const $=id=>document.getElementById(id),notice=$("recoveryNotice"),request=$("recoveryRequest"),change=$("recoveryChange"),done=$("recoveryDone"),email=$("recoveryEmail"),password=$("recoveryPassword"),confirm=$("recoveryConfirm"),send=$("recoverySend"),save=$("recoverySave");
if(location.origin!==root||location.pathname!==route||SUPABASE_URL!=="https://fggxyjgwuybzagzzniwx.supabase.co"||typeof SUPABASE_ANON_KEY!=="string"||!SUPABASE_ANON_KEY.startsWith("sb_publishable_")){
 notice.textContent="Usa apenas o endereço oficial da LampMind para definir a palavra-passe.";
}else start();
function start(){
 let client=null,sub=null,timer=null,busy=false,epoch=0,authorizedId=null,authorizedUntil=0;
 const clean=()=>{password.value="";confirm.value="";email.value=""};
 const clearUrl=()=>{try{history.replaceState(null,"",route)}catch(_){}};
 const stopTimer=()=>{if(timer!==null)clearTimeout(timer);timer=null};
 const ok=r=>{if(r.error)throw Error("auth");return r.data};
 function clientFor(consume){return window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:consume,flowType:"implicit",storageKey:"lampmind-manager-recovery"},global:{headers:{"X-Client-Info":"lampmind-manager-recovery"}}})}
 async function finish(message,completed=false){epoch++;stopTimer();authorizedId=null;authorizedUntil=0;clean();clearUrl();change.hidden=true;request.hidden=completed;done.hidden=!completed;save.disabled=true;send.disabled=false;busy=false;sub?.unsubscribe();sub=null;const old=client;client=null;if(old){try{const r=await old.auth.signOut({scope:"local"});if(r.error)throw Error()}catch(_){if(completed)message+=" A confirmação da saída não está disponível. Fecha esta página e entra novamente."}}notice.textContent=message}
 function verified(user){return user&&typeof user.id==="string"&&!user.is_anonymous&&!!user.email_confirmed_at&&user.app_metadata?.role!=="admin"}
 async function enable(eventSession,expectedEpoch){
  const owner=client;clearUrl();if(expectedEpoch!==epoch||!owner||!eventSession?.user?.id||!Number.isFinite(eventSession.expires_at)||eventSession.expires_at*1000<=Date.now()){await finish("Ligação inválida ou expirada. Solicita uma nova ligação.");return}
  // No token extraction, manual session creation or storage; only the SDK-managed recovery session.
  try{const {session}=ok(await owner.auth.getSession());const {user}=ok(await owner.auth.getUser());if(expectedEpoch!==epoch||owner!==client)return;if(!session||!verified(user)||session.user?.id!==user.id||eventSession.user.id!==user.id||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now())throw Error("session");
    stopTimer();authorizedId=user.id;authorizedUntil=Math.min(Date.now()+5*60*1000,eventSession.expires_at*1000,session.expires_at*1000);request.hidden=true;change.hidden=false;save.disabled=false;notice.textContent="Ligação confirmada. Define a tua nova palavra-passe.";timer=setTimeout(()=>void finish("A sessão expirou. Solicita uma nova ligação."),authorizedUntil-Date.now())
  }catch(_){if(expectedEpoch===epoch)await finish("A sessão de recuperação não foi confirmada. Solicita uma nova ligação.")}
 }
 $("recoveryRequestForm").addEventListener("submit",async ev=>{ev.preventDefault();if(busy||request.hidden||authorizedId)return;busy=true;send.disabled=true;const e=epoch,address=email.value.trim();try{if(!address)return;const isolated=clientFor(false);ok(await isolated.auth.resetPasswordForEmail(address,{redirectTo:callback}));if(e===epoch)notice.textContent="Se a conta estiver disponível, receberás uma ligação por e-mail. Usa apenas a ligação mais recente."; }catch(_){if(e===epoch)notice.textContent="Não foi possível pedir a ligação agora. Tenta novamente mais tarde."}finally{if(e===epoch){email.value="";busy=false;send.disabled=false}}});
 $("recoveryPasswordForm").addEventListener("submit",async ev=>{ev.preventDefault();if(busy||change.hidden||!client||!authorizedId||Date.now()>=authorizedUntil)return;const value=password.value,e=epoch,owner=client;
  if(value.length<12||value!==confirm.value){notice.textContent="Usa pelo menos 12 caracteres e confirma a mesma palavra-passe.";clean();return}
  busy=true;save.disabled=true;clean();try{const {user}=ok(await owner.auth.getUser());const {session}=ok(await owner.auth.getSession());if(e!==epoch||owner!==client||!verified(user)||user.id!==authorizedId||session?.user?.id!==authorizedId||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now()||Date.now()>=authorizedUntil)throw Error("session");const response=ok(await owner.auth.updateUser({password:value}));if(e!==epoch||owner!==client)return;if(!verified(response.user)||response.user.id!==authorizedId)throw Error("update");await finish("Palavra-passe guardada. Entra novamente na gestão e confirma a autenticação em dois passos.",true)}catch(_){if(e===epoch)await finish("Não foi possível confirmar a alteração. Solicita uma nova ligação de recuperação.")}finally{if(e===epoch){busy=false;save.disabled=false;clean()}}});
 $("recoveryCancel").addEventListener("click",()=>void finish("Sessão terminada."));
 document.addEventListener("visibilitychange",()=>{if(document.hidden){clean();if(client)void finish("Sessão terminada por segurança. Solicita uma nova ligação.")}});
 window.addEventListener("pagehide",()=>{clean();if(client)void finish("Sessão terminada.")});
 // The default official implicit recovery link carries its validated session in a URL fragment.
 // Do not accept invite, OAuth, magic-link, sign-in, PKCE codes or unrelated callback types here.
 const fragment=new URLSearchParams(location.hash.slice(1));
 if(location.search||fragment.has("error")||fragment.has("error_code")||fragment.has("error_description")||(location.hash&&(fragment.getAll("type").length!==1||fragment.get("type")!=="recovery"||fragment.getAll("access_token").length!==1||fragment.getAll("refresh_token").length!==1))){clearUrl();request.hidden=false;notice.textContent="Ligação inválida ou expirada. Solicita uma nova ligação.";return}
 if(!location.hash){request.hidden=false;notice.textContent="Solicita uma ligação para definir a palavra-passe.";return}
 notice.textContent="A confirmar a ligação de recuperação…";
 try{
  client=clientFor(true);const e=++epoch;
  const listener=client.auth.onAuthStateChange((event,session)=>{
   // Never call asynchronous Auth methods from inside the SDK listener itself.
   if(event==="PASSWORD_RECOVERY"&&session&&e===epoch){sub?.unsubscribe();sub=null;setTimeout(()=>void enable(session,e),0)}else if(event==="SIGNED_IN"&&e===epoch){setTimeout(()=>void finish("A ligação não é de recuperação. Solicita uma nova ligação."),0)}
  });
  sub=listener.data.subscription;
  // The SDK consumes the fragment asynchronously; clearing before it reads the official callback would break recovery.
  timer=setTimeout(()=>void finish("Não foi possível confirmar a ligação. Solicita uma nova ligação."),10000);
 }catch(_){void finish("Não foi possível confirmar a ligação. Solicita uma nova ligação.")}
}
