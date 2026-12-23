'use strict';
(() => {
const ORIGIN='https://staging-founder-admin.lampmind.pages.dev';
const URL='https://rcmzqvcdiaiiwxkgnwqt.supabase.co';
const KEY="sb_publishable_x9PsP9NJFfvumEtuszsY_g_znUEVNBI";
const $=id=>document.getElementById(id);
const show=(id,visible)=>{$(id).hidden=!visible};
const say=s=>{$('state').textContent=s};
const resetViews=()=>{for(const id of ['login','mfa','draft','enroll','mfa-form','qr','logout'])show(id,false);$('qr').removeAttribute('src');$('password').value='';$('code').value='';$('title').value='';$('body').value=''};
resetViews();
if(location.origin!==ORIGIN||!URL.startsWith('https://rcmzqvcdiaiiwxkgnwqt.supabase.co')||!KEY.startsWith('sb_publishable_')||!window.supabase?.createClient){say('Acesso indisponível neste endereço.');return;}
const secureFetch=(resource,options={})=>{
const destination=new window.URL(typeof resource==='string'?resource:resource.url,URL);
if(destination.origin!==URL)return Promise.reject(new Error('Destino de autenticação inválido.'));
const timeout=AbortSignal.timeout(15000);const signal=options.signal?AbortSignal.any([options.signal,timeout]):timeout;
return fetch(resource,{...options,signal,redirect:'error'});
};
const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'lampmind-stage-founder-v1'},global:{fetch:secureFetch}});
let factor=null,busy=false;
async function closeSession(message){resetViews();factor=null;try{await client.auth.signOut({scope:'local'});}catch{}show('login',true);say(message);}
function run(fn){return async event=>{event?.preventDefault();if(busy)return;busy=true;for(const b of document.querySelectorAll('button'))b.disabled=true;try{await fn()}catch{await closeSession('Não foi possível confirmar a sessão ou a autorização. Tenta novamente.')}finally{busy=false;for(const b of document.querySelectorAll('button'))b.disabled=false;}};}
async function currentVerifiedUser(){const r=await client.auth.getUser();if(r.error||!r.data?.user||r.data.user.is_anonymous)return null;return r.data.user;}
async function eligible(){if(!await currentVerifiedUser())return false;const r=await client.rpc('lm_admin_staging_mfa_eligible');return !r.error&&r.data===true;}
async function authorized(){if(!await currentVerifiedUser())return false;const level=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(level.error||level.data?.currentLevel!=='aal2')return false;const r=await client.rpc('lm_admin_staging_authorized');return !r.error&&r.data===true;}
async function loadDraft(){if(!await authorized()){await closeSession('Acesso administrativo não autorizado.');return;}const r=await client.from('lm_admin_staging_drafts').select('id,title,body').eq('id',1).maybeSingle();if(r.error)throw r.error;resetViews();show('logout',true);show('draft',true);$('title').value=r.data?.title||'';$('body').value=r.data?.body||'';say('Sessão de teste autorizada; MFA confirmado.');}
async function checkSession(){
resetViews();factor=null;
if(!await eligible()){await closeSession('Não foi possível confirmar uma conta de teste autorizada.');return;}
const level=await client.auth.mfa.getAuthenticatorAssuranceLevel();
if(level.error)throw level.error;
if(level.data.currentLevel==='aal2'){await loadDraft();return;}
const r=await client.auth.mfa.listFactors();if(r.error)throw r.error;
factor=(r.data?.totp||[]).find(x=>x.status==='verified')?.id||null;
show('mfa',true);show('logout',true);
$('mfa-help').textContent=factor?'Introduz o código actual da aplicação autenticadora.':'Configura um autenticador TOTP para esta conta de teste.';
show('mfa-form',!!factor);show('enroll',!factor);say('Aguardamos a verificação em dois passos.');
}
$('login-form').addEventListener('submit',run(async()=>{const email=$('email').value.trim(),password=$('password').value;$('password').value='';if(!email||!password)return;const r=await client.auth.signInWithPassword({email,password});if(r.error||!r.data?.session){say('Não foi possível entrar. Verifica as credenciais de teste.');return;}await checkSession();}));
$('enroll').addEventListener('click',run(async()=>{if(!await eligible()){await closeSession('Acesso administrativo não autorizado.');return;}
const r=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'LampMind Founder Teste'});if(r.error||!r.data?.id)throw new Error('Falha ao configurar autenticador');
const qr=r.data.totp?.qr_code;if(typeof qr!=='string'||!qr.startsWith('data:image/svg+xml'))throw new Error('Código QR inválido');
factor=r.data.id;$('qr').src=qr;show('qr',true);show('enroll',false);show('mfa-form',true);$('mfa-help').textContent='Lê o código QR com a aplicação autenticadora e introduz o código gerado. Não partilhes o código QR.';}));
$('mfa-form').addEventListener('submit',run(async()=>{const code=$('code').value;$('code').value='';if(!factor||!/^\d{6}$/.test(code)||!await eligible()){await closeSession('Não foi possível confirmar a autorização.');return;}
const r=await client.auth.mfa.challengeAndVerify({factorId:factor,code});if(r.error){say('Código inválido ou expirado. Tenta um novo código.');return;}$('qr').removeAttribute('src');show('qr',false);await checkSession();}));
$('draft-form').addEventListener('submit',run(async()=>{if(!await authorized()){await closeSession('Acesso administrativo não autorizado.');return;}
const title=$('title').value.trim(),body=$('body').value;if(!title||title.length>100||body.length>1000){say('Revê os limites do rascunho.');return;}
const r=await client.from('lm_admin_staging_drafts').upsert({id:1,title,body},{onConflict:'id'}).select('id,title,body').single();if(r.error||r.data?.id!==1)throw new Error('Não foi possível guardar');say('Rascunho de teste guardado.');}));
$('logout').addEventListener('click',run(async()=>{await closeSession('Sessão terminada.');}));
client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){resetViews();factor=null;show('login',true);say('Sessão terminada.');}});
show('login',true);say('Acesso reservado a contas de teste previamente aprovadas.');
})();