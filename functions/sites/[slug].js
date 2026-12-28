import {servePublic} from '../../render.mjs';
// PRIVATE earlier existing candidate route, now fixed backend transport, no new browser/server key.
const PROJECTION='https://rcmzqvcdiaiiwxkgnwqt.supabase.co/functions/v1/lm-market-commerce/site-public/';
export function makePublicRoute(send){return async context=>{
 const u=new URL(context.request.url);const enabled=context.env.LM_SITE_PUBLIC_ENABLED==='true'&&u.origin==='https://lampmind.pages.dev'&&!u.search&&!u.hash;
 return servePublic({slug:context.params.slug,method:context.request.method,enabled,readProjection:async slug=>{
  const r=await send(PROJECTION+slug,{method:'GET',headers:{Accept:'application/json'},redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
  if(r.redirected)throw Error('redirect');if(r.status===404)return null;if(r.status!==200||!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||'')||Number(r.headers.get('content-length')||0)>8192||!r.body)throw Error('projection');
  const reader=r.body.getReader(),parts=[];let n=0;try{for(;;){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>8192){await reader.cancel();throw Error('size')}parts.push(x.value)}}finally{reader.releaseLock()}const b=new Uint8Array(n);let pos=0;for(const a of parts){b.set(a,pos);pos+=a.length}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
 }});
}}
export const onRequest=makePublicRoute(fetch);
