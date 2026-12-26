'use strict';
/* Root PWA. Only an explicitly public, neutral offline page and brand icon. */
const CACHE='lampmind-public-offline-v1';
const PREFIX='lampmind-public-offline-';
const OFFLINE='/pwa/offline';
const ICON='/assets/pwa/icon-192.png';
const publicFiles=Object.freeze([[OFFLINE,'text/html','e9280a20fa2d66874a17817c565f50ac5a27856e91528a94219a23e061973927'],[ICON,'image/png','446385e83f3aa946d61ae0a95c7a2a3a0981b11e4fe4e23a436460d69a886c5e']]);
const exactPublicUrl=path=>new URL(path,self.location.origin).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const entries=await Promise.all(publicFiles.map(async ([path,mime,expected])=>{
   const request=new Request(exactPublicUrl(path),{credentials:'omit',cache:'no-store',redirect:'error'});
   const response=await fetch(request);
   if(!response.ok||response.redirected||response.url!==request.url||!(response.headers.get('content-type')||'').toLowerCase().startsWith(mime))throw new Error('Offline resource unavailable');
   const bytes=await response.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==expected)throw new Error('Offline resource integrity mismatch');
   return [request,new Response(bytes,{headers:{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})];
  }));
  const cache=await caches.open(CACHE);
  for(const [request,response] of entries)await cache.put(request,response);
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));
 })());
});
// Do not force activation or claim other clients; normal browser lifecycle applies.
async function offlineResponse(){
 let page=null;try{const cache=await caches.open(CACHE);page=await cache.match(exactPublicUrl(OFFLINE))}catch{}
 const headers=new Headers({'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
 if(page)return new Response(page.body,{status:503,statusText:'Service Unavailable',headers});
 return new Response('<!doctype html><html lang="pt-MZ"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LampMind sem ligação</title><h1>Sem ligação à internet</h1><p>Volta a ligar-te para abrir a LampMind.</p><a href="/">Tentar novamente</a></html>',{status:503,headers});
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 // No response interception for private/unknown paths, query strings,
 // non-GET requests, API, downloads or authentication-bearing requests.
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search||request.headers.has('Authorization'))return;
 if(request.mode==='navigate'&&(url.pathname==='/'||url.pathname==='/index.html')){
  event.respondWith((async()=>{try{return await fetch(request,{cache:'no-store'})}catch{return offlineResponse()}})());
  return;
 }
 // An exact, public icon for the neutral offline document. No dynamic cache writes.
 if(url.pathname===ICON&&request.destination==='image'){
  event.respondWith((async()=>{try{const cache=await caches.open(CACHE),saved=await cache.match(exactPublicUrl(ICON));if(saved)return saved}catch{}return fetch(request)})());
 }
});
