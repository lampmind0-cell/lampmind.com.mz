'use strict';
(() => {
const ORIGIN='https://lampmind.pages.dev';
const URL='https://fggxyjgwuybzagzzniwx.supabase.co';
const KEY="sb_publishable_vUgDaZomXIX6kZgV2K7N_A_snj2GvZt";
const $=id=>document.getElementById(id);
const show=(id,visible)=>{$(id).hidden=!visible};
const say=s=>{$('state').textContent=s};
const resetViews=()=>{for(const id of ['login','mfa','complete','enroll','mfa-form','qr','logout'])show(id,false);$('qr').removeAttribute('src');$('password').value='';$('code').value='';};
resetViews();
if(location.origin!==ORIGIN||!URL.startsWith('https://fggxyjgwuybzagzzniwx.supabase.co')||!KEY.startsWith('sb_publishable_')||!window.supabase?.createClient){say('Acesso indisponível neste endereço.');return;}
const secureFetch=(resource,options={})=>{
const destination=new window.URL(typeof resource==='string'?resource:resource.url,URL);
if(destination.origin!==URL)return Promise.reject(new Error('Destino de autenticação inválido.'));
const timeout=AbortSignal.timeout(15000);const signal=options.signal?AbortSignal.any([options.signal,timeout]):timeout;
return fetch(resource,{...options,signal,redirect:'error'});
};
const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'lampmind-founder-enrollment-v1'},global:{fetch:secureFetch}});
let factor=null,busy=false;
async function closeSession(message){resetViews();factor=null;try{await client.auth.signOut({scope:'local'});}catch{}show('login',true);say(message);}
function run(fn){return async event=>{event?.preventDefault();if(busy)return;busy=true;for(const b of document.querySelectorAll('button'))b.disabled=true;try{await fn()}catch{await closeSession('Não foi possível confirmar a sessão ou a autorização. Tenta novamente.')}finally{busy=false;for(const b of document.querySelectorAll('button'))b.disabled=false;}};}
async function currentVerifiedUser(){const r=await client.auth.getUser();if(r.error||!r.data?.user||r.data.user.is_anonymous)return null;return r.data.user;}
async function eligible(){if(!await currentVerifiedUser())return false;const r=await client.rpc('lm_admin_mfa_eligible');return !r.error&&r.data===true;}
async function authorized(){if(!await currentVerifiedUser())return false;const level=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(level.error||level.data?.currentLevel!=='aal2')return false;const r=await client.rpc('lm_admin_authorized');return !r.error&&r.data===true;}
async function completeEnrollment(){if(!await authorized()){await closeSession('Não foi possível confirmar a autorização do fundador.');return;}resetViews();show('logout',true);show('complete',true);say('Identidade do fundador e MFA verificados.');}
async function checkSession(){
resetViews();factor=null;
if(!await eligible()){await closeSession('Não foi possível confirmar uma conta autorizada.');return;}
const level=await client.auth.mfa.getAuthenticatorAssuranceLevel();
if(level.error)throw level.error;
if(level.data.currentLevel==='aal2'){await completeEnrollment();return;}
const r=await client.auth.mfa.listFactors();if(r.error)throw r.error;
const verified=(r.data?.totp||[]).find(x=>x.status==='verified');const pending=(r.data?.all||[]).find(x=>x.factor_type==='totp'&&x.status==='unverified');factor=verified?.id||pending?.id||null;
show('mfa',true);show('logout',true);
$('mfa-help').textContent=verified?'Introduz o código actual da aplicação autenticadora.':pending?'Existe uma configuração pendente. Se já leste o código QR, introduz o código da aplicação. Caso contrário, pede uma recuperação em segurança. Nenhum factor será removido automaticamente.':'Configura um autenticador TOTP para esta conta.';
show('mfa-form',!!factor);show('enroll',!factor);say('Aguardamos a verificação em dois passos.');
}
$('login-form').addEventListener('submit',run(async()=>{const email=$('email').value.trim(),password=$('password').value;$('password').value='';if(!email||!password)return;const r=await client.auth.signInWithPassword({email,password});if(r.error||!r.data?.session){say('Não foi possível entrar. Verifica as credenciais.');return;}await checkSession();}));
$('enroll').addEventListener('click',run(async()=>{if(!await eligible()){await closeSession('Acesso administrativo não autorizado.');return;}
const r=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'LampMind Fundador'});if(r.error||!r.data?.id)throw new Error('Falha ao configurar autenticador');
const qr=r.data.totp?.qr_code;if(typeof qr!=='string'||!qr.startsWith('data:image/svg+xml'))throw new Error('Código QR inválido');
factor=r.data.id;$('qr').src=qr;show('qr',true);show('enroll',false);show('mfa-form',true);$('mfa-help').textContent='Lê o código QR com a aplicação autenticadora e introduz o código gerado. Não partilhes o código QR.';}));
$('mfa-form').addEventListener('submit',run(async()=>{const code=$('code').value;$('code').value='';if(!factor||!/^\d{6}$/.test(code)||!await eligible()){await closeSession('Não foi possível confirmar a autorização.');return;}
const r=await client.auth.mfa.challengeAndVerify({factorId:factor,code});if(r.error){say('Código inválido ou expirado. Tenta um novo código.');return;}$('qr').removeAttribute('src');show('qr',false);await checkSession();}));
$('logout').addEventListener('click',run(async()=>{await closeSession('Sessão terminada.');}));
client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){resetViews();factor=null;show('login',true);say('Sessão terminada.');}});
show('login',true);say('Acesso reservado ao fundador previamente autorizado.');
})();