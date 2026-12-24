// Auth contract: real hosted founder setup not yet verified. Fail closed until configured.
// Server uses Supabase Auth to verify the same JWT received in a signed HttpOnly cookie.
import {createCatalogueHandler} from './cloudflare-catalogue-preview.mjs';
const enc=new TextEncoder(),dec=new TextDecoder(),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COOKIE='__Host-lm-studio-preview';
const responseHeaders={'content-type':'application/json;charset=UTF-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
const json=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers:{...responseHeaders,...headers}});
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const b64=s=>{let b=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return dec.decode(b)};
const parseJWT=t=>{if(typeof t!=='string'||t.length>3300||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t))return null;try{return JSON.parse(b64(t.split('.')[1]))}catch{return null}};
const validSecret=x=>typeof x==='string'&&x.length>=32&&x.length<=256;
const fixedRef='rcmzqvcdiaiiwxkgnwqt';// Staging project only; never authenticate against production from this review.
function config(req,e){try{
 const origin=new URL(req.url).origin,fixture=e.STUDIO_PREVIEW_MODE==='fixture'&&/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin);
 const hosted=e.STUDIO_PREVIEW_MODE==='private'&&/^https:\/\/lampmind-ai-catalogue-preview-20261224\.[a-z0-9-]+\.workers\.dev$/.test(origin);
 if(!(fixture||hosted)||e.STUDIO_PREVIEW_ONLY!=='true'||e.STUDIO_PREVIEW_ORIGIN!==origin||e.STUDIO_PREVIEW_AUTH_READY!=='true')return null;
 const project=fixture?'https://fixture.supabase.co':'https://'+fixedRef+'.supabase.co';
 if(e.STUDIO_PREVIEW_SUPABASE_URL!==project||!/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(e.STUDIO_PREVIEW_SUPABASE_PUBLISHABLE_KEY||'')||!uuid.test(e.STUDIO_PREVIEW_FOUNDER_UUID||'')||!['founder','admin'].includes(e.STUDIO_PREVIEW_FOUNDER_ROLE)||typeof e.STUDIO_PREVIEW_FOUNDER_EMAIL!=='string'||!/.+@.+/.test(e.STUDIO_PREVIEW_FOUNDER_EMAIL)||!validSecret(e.STUDIO_PREVIEW_SESSION_SECRET)||!validSecret(e.STUDIO_PREVIEW_IP_SECRET)||!e.CATALOGUE_AI_DB)return null;
 return {origin,fixture,project,founderId:e.STUDIO_PREVIEW_FOUNDER_UUID,role:e.STUDIO_PREVIEW_FOUNDER_ROLE,email:e.STUDIO_PREVIEW_FOUNDER_EMAIL.toLowerCase(),key:e.STUDIO_PREVIEW_SUPABASE_PUBLISHABLE_KEY,sessionSecret:e.STUDIO_PREVIEW_SESSION_SECRET,ipSecret:e.STUDIO_PREVIEW_IP_SECRET};
 }catch{return null}}
function cookie(req){const items=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(items.length!==1)return null;const v=items[0].slice(COOKIE.length+1);return v.length<=3900?v:null}
const setCookie=(v,max)=>COOKIE+'='+v+'; Max-Age='+max+'; Path=/; Secure; HttpOnly; SameSite=Strict';
async function hmac(value,key){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const safeEqual=(a,b)=>{if(typeof a!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
async function mint(t,c,now){const claims=parseJWT(t),expires=Math.min(claims?.exp||0,Math.floor(now/1000)+300),ttl=expires-Math.floor(now/1000);if(ttl<1)return null;const v=expires+'~'+t,sig=await hmac(v,c.sessionSecret);return setCookie(v+'~'+sig,ttl)}
async function readSession(req,c,now){const v=cookie(req);if(!v)return null;const [exp,t,sig,...rest]=v.split('~'),ts=Number(exp);if(rest.length||!Number.isSafeInteger(ts)||ts<=Math.floor(now/1000)||ts>Math.floor(now/1000)+300||!parseJWT(t)||!safeEqual(sig,await hmac(exp+'~'+t,c.sessionSecret)))return null;return t}
async function readBody(req,max=2048){if(req.headers.get('content-type')?.split(';')[0]!=='application/json'||!req.body)return null;if(req.headers.has('content-length')&&(!/^\d+$/.test(req.headers.get('content-length'))||Number(req.headers.get('content-length'))>max))return null;let chunks=[],n=0,r=req.body.getReader();try{while(true){let x=await r.read();if(x.done)break;n+=x.value.byteLength;if(n>max){await r.cancel();return null}chunks.push(x.value)}}finally{r.releaseLock()}const all=new Uint8Array(n);let off=0;for(let x of chunks){all.set(x,off);off+=x.byteLength}try{return JSON.parse(dec.decode(all))}catch{return null}}
const postOK=(req,c)=>req.headers.get('origin')===c.origin&&(!req.headers.has('sec-fetch-site')||req.headers.get('sec-fetch-site')==='same-origin');
async function remote(fetcher,c,path,method='GET',bearer=null,body=null){
 let x;try{x=await fetcher(c.project+'/auth/v1'+path,{method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{apikey:c.key,...(bearer?{authorization:'Bearer '+bearer}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}catch{return null}
 if(!x.ok)return null;let t=await x.text();if(t.length>256000)return null;try{return JSON.parse(t)}catch{return null}
}
async function getFounder(fetcher,c,t,now){
 const p=parseJWT(t),time=Math.floor(now/1000);
 if(!p||p.iss!==c.project+'/auth/v1'||!(p.aud==='authenticated'||(Array.isArray(p.aud)&&p.aud.includes('authenticated')))||p.role!=='authenticated'||p.sub!==c.founderId||!uuid.test(p.session_id||'')||!Number.isInteger(p.exp)||p.exp<=time||!Number.isInteger(p.iat)||p.iat>time+30||!['aal1','aal2'].includes(p.aal)||p.is_anonymous===true||p.client_id)return null;
 // Supabase getUser: validates the exact access token server-side; no trust in local decode alone.
 const u=await remote(fetcher,c,'/user','GET',t);
 if(!u||u.id!==c.founderId||u.email?.toLowerCase()!==c.email||!u.email_confirmed_at||u.is_anonymous===true||u.app_metadata?.role!==c.role||p.app_metadata?.role!==c.role)return null;
 const factors=(Array.isArray(u.factors)?u.factors:[]).filter(f=>f.factor_type==='totp'&&f.status==='verified'&&uuid.test(f.id||''));
 if(factors.length!==1)return null; // No enrollment here; exact single pre-enrolled TOTP. Recheck each auth.
 return {aal:p.aal,factor:factors[0].id};
}
async function throttle(req,env,c,kind,now){
 const ip=req.headers.get('cf-connecting-ip');if(!ip||ip.length>64||env.STUDIO_PREVIEW_TRUST_PROXY!=='true')return false;
 const day=new Date(now).toISOString().slice(0,10),digest=await hmac(day+':'+ip,c.ipSecret);
 const sql=`INSERT INTO studio_preview_auth_attempts(id,stamp_ms,utc_day,kind,ip_digest) SELECT ?,?,?,?,?
 WHERE (SELECT count(*) FROM studio_preview_auth_attempts WHERE utc_day=?)<30
 AND (SELECT count(*) FROM studio_preview_auth_attempts WHERE kind=? AND stamp_ms>?)<6
 AND (SELECT count(*) FROM studio_preview_auth_attempts WHERE kind=? AND stamp_ms>? AND ip_digest=?)<3
 RETURNING id`;
 try{let id=crypto.randomUUID(),r=await env.CATALOGUE_AI_DB.prepare(sql).bind(id,now,day,kind,digest,day,kind,now-300000,kind,now-300000,digest).first();return r?.id===id}catch{return false}
}
export function createStudioAuthHandler({fetcher=fetch,clock=Date.now,catalogue=createCatalogueHandler({clock})}={}){
 return async(req,env)=>{
  const path=new URL(req.url).pathname;
  if(!['/api/studio-auth/status','/api/studio-auth/login','/api/studio-auth/mfa','/api/studio-auth/logout','/api/studio-ai/answer'].includes(path)||new URL(req.url).search)return json(404,{status:'not_found'});
  const c=config(req,env),now=clock();let aiAvailable=false;
  if(c&&!c.fixture&&env.CATALOGUE_AI_ENABLED==='true'&&env.CATALOGUE_AI_BILLING_MODE==='workers_free_verified'&&typeof env.AI?.run==='function'){
   try{const d=new Date(now).toISOString().slice(0,10),r=await env.CATALOGUE_AI_DB.prepare(`SELECT enabled FROM catalogue_ai_control c WHERE c.singleton=1 AND enabled=1 AND free_plan_verified=1 AND utc_day=? AND snapshot_ms BETWEEN ? AND ?
    AND (SELECT count(*) FROM catalogue_ai_requests WHERE utc_day=c.utc_day)<c.call_cap
    AND (SELECT coalesce(sum(coalesce(used,reserved)),0) FROM catalogue_ai_requests WHERE utc_day=c.utc_day)+16<=min(c.neuron_cap,c.free_neurons_remaining)
    AND EXISTS(SELECT 1 FROM catalogue_ai_tenants WHERE tenant='lampmind-catalogue-preview' AND active=1 AND valid_until_ms>?)
    AND NOT EXISTS(SELECT 1 FROM catalogue_ai_requests WHERE state IN('unknown','incident'))`).bind(d,now-300000,now,now).first();aiAvailable=r?.enabled===1}catch{}
  }
  const state=(a)=>({status:a,authConfigured:!!c,aiEnabled:a==='authenticated'&&aiAvailable,fixture:!!c?.fixture});
  if(path==='/api/studio-auth/status'){
   if(req.method!=='GET')return json(405,{status:'method_denied'});
   if(!c)return json(200,state('unavailable'));
   try{const token=await readSession(req,c,now),f=token&&await getFounder(fetcher,c,token,now);return json(200,state(f?f.aal==='aal2'?'authenticated':'mfa_required':'sign_in_required'))}catch{return json(503,state('unavailable'))}
  }
  if(!c)return json(503,{status:'auth_unconfigured'});
  if(req.method!=='POST')return json(405,{status:'method_denied'});
  if(!postOK(req,c))return json(403,{status:'origin_denied'});
  try{
   if(path==='/api/studio-auth/logout')return json(200,state('sign_in_required'),{'set-cookie':setCookie('',0)});
   if(path==='/api/studio-auth/login'){
    let x=await readBody(req);
    if(!exact(x,['email','password'])||typeof x.email!=='string'||x.email.length>254||typeof x.password!=='string'||x.password.length<1||x.password.length>256)return json(400,{status:'invalid_credentials'});
    if(!await throttle(req,env,c,'login',now))return json(429,{status:'retry_later'});
    if(x.email.trim().toLowerCase()!==c.email)return json(401,{status:'invalid_credentials'});
    const auth=await remote(fetcher,c,'/token?grant_type=password','POST',null,{email:c.email,password:x.password});x.password='';
    const token=auth?.access_token,f=token&&await getFounder(fetcher,c,token,now);if(!f)return json(401,{status:'invalid_credentials_or_role'});
    const v=await mint(token,c,now);if(!v)return json(401,{status:'invalid_session'});
    return json(200,state(f.aal==='aal2'?'authenticated':'mfa_required'),{'set-cookie':v});
   }
   const token=await readSession(req,c,now),f=token&&await getFounder(fetcher,c,token,now);
   if(!f)return json(401,{status:'sign_in_required'});
   if(path==='/api/studio-auth/mfa'){
    if(f.aal!=='aal1')return json(409,{status:'already_verified'});
    const x=await readBody(req);if(!exact(x,['code'])||typeof x.code!=='string'||!/^\d{6}$/.test(x.code))return json(400,{status:'invalid_code'});
    if(!await throttle(req,env,c,'mfa',now))return json(429,{status:'retry_later'});
    const ch=await remote(fetcher,c,'/factors/'+f.factor+'/challenge','POST',token,{});if(!uuid.test(ch?.id||''))return json(401,{status:'verification_unavailable'});
    const verified=await remote(fetcher,c,'/factors/'+f.factor+'/verify','POST',token,{challenge_id:ch.id,code:x.code});x.code='';
    const next=verified?.access_token,nextF=next&&await getFounder(fetcher,c,next,now);
    if(nextF?.aal!=='aal2')return json(401,{status:'invalid_code'});
    const v=await mint(next,c,now);if(!v)return json(401,{status:'invalid_session'});
    return json(200,state('authenticated'),{'set-cookie':v});
   }
   if(f.aal!=='aal2')return json(403,{status:'mfa_required'});
   const x=await readBody(req,1024);if(!exact(x,['requestId','question','language'])||typeof x.requestId!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(x.requestId)||!['ebooks','apps','services','academy'].includes(x.question)||!['pt','en','fr','es'].includes(x.language))return json(400,{status:'invalid_question'});
   // Reuse existing D1-bound catalogue handler. Fixed tenant/question, no cookie/JWT propagated.
   const h={'content-type':'application/json',origin:c.origin};const ip=req.headers.get('cf-connecting-ip');if(ip)h['cf-connecting-ip']=ip;
   const r=await catalogue(new Request(c.origin+'/catalogue-preview/answer',{method:'POST',headers:h,body:JSON.stringify(x)}),env);
   if(!r.ok)return json(503,{status:'catalogue_unavailable'});
   const j=await r.json();if(c.fixture&&j.source==='ai'){j.source='mock';j.note=({pt:'Resposta simulada localmente; nenhuma chamada de IA real nesta sessão.',en:'Locally simulated response; no real AI call in this session.',fr:'Réponse simulée localement ; aucun appel réel à l’IA.',es:'Respuesta simulada localmente, sin llamada real a IA.'})[x.language];}return json(200,j);
  }catch{return json(503,{status:'unavailable'})}
 };
}
