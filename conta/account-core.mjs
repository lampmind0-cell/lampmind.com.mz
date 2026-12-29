// Private review; no account creation, payment, entitlement or founder paths.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function proofValid(p,now=Date.now()){return !!p&&Object.keys(p).sort().join(',')==='subject,verified_at,verified_email_digest'&&uuid.test(p.subject)&&/^[a-f0-9]{64}$/.test(p.verified_email_digest)&&Number.isFinite(Date.parse(p.verified_at))&&Date.parse(p.verified_at)<=now+5000&&now-Date.parse(p.verified_at)<=30000}
export function accountController(makeClient,notify,now=Date.now){
 let client=null,expectedSubject=null,epoch=0,busy=false,expiry=0,state='signed-out';
 const emit=(next,msg)=>{state=next;notify({state,message:msg})};
 async function clearClient(c){if(!c)return;try{await c.auth.signOut({scope:'local'})}catch{}}
 async function verify(c,id){const result=await c.rpc('lm_customer_live_identity');if(id!==epoch)return false;if(result.error||!proofValid(result.data,now())||!expectedSubject||result.data.subject.toLowerCase()!==expectedSubject){expiry=0;emit('unverified','Não foi possível verificar a conta. Sai e volta a entrar.');return false}expiry=Date.parse(result.data.verified_at)+30000;emit('verified','Conta verificada.');return true}
 return Object.freeze({
 async login(email,password){if(busy||state!=='signed-out')return;busy=true;const id=++epoch;emit('busy','A verificar a conta…');try{client=makeClient();const c=client,r=await c.auth.signInWithPassword({email:email.trim(),password});password='';if(id!==epoch){await clearClient(c);return}const sid=r.data?.session?.user?.id,uid=r.data?.user?.id;if(r.error||!r.data?.session||!uuid.test(sid)||!uuid.test(uid)||sid.toLowerCase()!==uid.toLowerCase()){client=null;expectedSubject=null;await clearClient(c);if(id===epoch)emit('signed-out','Não foi possível entrar. Confirma os teus dados.');return}expectedSubject=sid.toLowerCase();await verify(c,id)}catch{if(id===epoch){const c=client;client=null;expectedSubject=null;await clearClient(c);if(id===epoch)emit('signed-out','Não foi possível entrar. Tenta novamente.')}}finally{password='';if(id===epoch)busy=false}},
 async refresh(){if(busy||!client||state==='signed-out')return;busy=true;expiry=0;const c=client,id=++epoch;emit('busy-session','A verificar a sessão…');try{await verify(c,id)}catch{if(id===epoch)emit('unverified','Não foi possível verificar a sessão.')}finally{if(id===epoch)busy=false}},
 check(){if(state==='verified'&&now()>expiry){expiry=0;emit('unverified','A verificação expirou. Verifica novamente a sessão.')}},
 async logout(){const c=client;client=null;expectedSubject=null;expiry=0;busy=false;++epoch;emit('signed-out','Sessão encerrada neste navegador.');await clearClient(c)},
 discard(){client=null;expectedSubject=null;expiry=0;busy=false;++epoch;emit('signed-out','Sessão local encerrada.')}
 });
}