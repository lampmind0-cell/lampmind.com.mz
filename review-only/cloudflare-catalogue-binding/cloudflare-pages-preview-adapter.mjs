// Move to a PRIVATE Pages preview Function only after Access policy/bindings have been verified.
// No client-side API token or Worker Basic secret. Never deploy to production by copying this file alone.
import {createCatalogueHandler} from './cloudflare-catalogue-preview.mjs';
const enc=new TextEncoder();
const dec=new TextDecoder();
const b64=s=>{let x=s.replace(/-/g,'+').replace(/_/g,'/');if(!/^[A-Za-z0-9+/]*$/.test(x)||x.length>32768)throw Error('bad token');x+='='.repeat((4-x.length%4)%4);return Uint8Array.from(atob(x),c=>c.charCodeAt(0))};
const json=(s,o)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export function makeAccessVerifier({fetcher=fetch,clock=Date.now}={}){
 return async(req,env)=>{
  if(env.CATALOGUE_PAGES_PREVIEW_ONLY!=='true'||typeof env.CATALOGUE_PREVIEW_HOST!=='string'||new URL(req.url).hostname!==env.CATALOGUE_PREVIEW_HOST||typeof env.CATALOGUE_ACCESS_FOUNDER_SUB!=='string'||env.CATALOGUE_ACCESS_FOUNDER_SUB.length<8||typeof env.CATALOGUE_ACCESS_TEAM!=='string'||!/^[a-z0-9][a-z0-9-]{1,62}$/.test(env.CATALOGUE_ACCESS_TEAM)||typeof env.CATALOGUE_ACCESS_AUD!=='string'||env.CATALOGUE_ACCESS_AUD.length<16)return false;
  const token=req.headers.get('cf-access-jwt-assertion');if(!token||token.length>16000)return false;
  try{
   const parts=token.split('.');if(parts.length!==3)return false;const h=JSON.parse(dec.decode(b64(parts[0]))),p=JSON.parse(dec.decode(b64(parts[1])));
   const issuer='https://'+env.CATALOGUE_ACCESS_TEAM+'.cloudflareaccess.com',now=Math.floor(clock()/1000);
   if(h.alg!=='RS256'||typeof h.kid!=='string'||h.kid.length>128||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(env.CATALOGUE_ACCESS_AUD)||!Number.isSafeInteger(p.exp)||p.exp<=now||!Number.isSafeInteger(p.iat)||p.iat>now+30||p.iat<now-86400||p.nbf!==undefined&&(!Number.isSafeInteger(p.nbf)||p.nbf>now+30)||typeof p.sub!=='string'||p.sub!==env.CATALOGUE_ACCESS_FOUNDER_SUB)return false;
   const r=await fetcher(issuer+'/cdn-cgi/access/certs',{redirect:'error'});if(!r.ok)return false;const body=await r.json();if(!Array.isArray(body.keys)||body.keys.length>30)return false;
   const jwk=body.keys.find(x=>x.kid===h.kid&&x.kty==='RSA'&&typeof x.n==='string'&&typeof x.e==='string');if(!jwk)return false;
   const pub=await crypto.subtle.importKey('jwk',{kty:'RSA',n:jwk.n,e:jwk.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
   return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,b64(parts[2]),enc.encode(parts[0]+'.'+parts[1]));
  }catch{return false}
 };
}
export function createPagesPreviewAdapter({verifyAccess=makeAccessVerifier(),handler=createCatalogueHandler()}={}){
 return async(context)=>{
  const req=context.request,env=context.env;
  if(req.method!=='POST'||new URL(req.url).pathname!=='/api/lampmind-catalogue-qa')return json(404,{status:'not_found'});
  if(!await verifyAccess(req,env))return json(403,{status:'private_preview_required'});
  const u=new URL(req.url);u.pathname='/catalogue-preview/answer';u.search='';
  // Keep same-origin, verified host and IP. No user secret forwarded to the browser.
  const headers=new Headers(req.headers);headers.delete('authorization');headers.delete('cookie');headers.delete('cf-access-jwt-assertion');
  return handler(new Request(u,{method:'POST',headers,body:req.body,duplex:'half'}),env);
 };
}
export const onRequestPost=createPagesPreviewAdapter();
