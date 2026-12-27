'use strict';
const PREFIX='lampmind-academia-maquinas-electricas-';const CACHE=PREFIX+"5831016e40da";
const scope=new URL('/academia/maquinas-electricas/',self.location.origin).href;
const manifest=[["intro","text/html","fca14be3354733159cd3f92e7cccf4456b4fe7c20c9310d671558653693d04af"],["intro.js","text/javascript","457251a505681eef0556a72a0814a71b672bc11128d1d2a766edd139a4c50a06"],["moagem.mjs","text/javascript","357b7db317e8236a99505c560669c777a7a575c13df617bebe8cca3ca585fb22"],["marca.png","image/png","446385e83f3aa946d61ae0a95c7a2a3a0981b11e4fe4e23a436460d69a886c5e"]];
const entries=new Map(manifest.map(([path,mime,digest])=>[new URL(path,scope).href,{mime,digest}]));
const mimeOk=(actual,expected)=>actual.startsWith(expected)||(expected==='text/javascript'&&actual.startsWith('application/javascript'))||(expected==='model/gltf-binary'&&actual.startsWith('application/octet-stream'));
if(self.registration.scope!==scope)throw new Error('Escopo da Academia inválido');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const all=await Promise.all([...entries].map(async([url,{mime,digest}])=>{
  const req=new Request(url,{credentials:'omit',cache:'no-store',redirect:'error'}),r=await fetch(req);
  if(!r.ok||r.redirected||r.url!==url||!mimeOk((r.headers.get('content-type')||'').toLowerCase(),mime))throw Error('Recurso da Academia indisponível');
  const bytes=await r.arrayBuffer();const got=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(got!==digest)throw Error('Recurso da Academia alterado');
  const headers=new Headers();for(const name of ['Content-Type','X-Content-Type-Options','Referrer-Policy','X-Frame-Options','Permissions-Policy','Content-Security-Policy']){const v=r.headers.get(name);if(v)headers.set(name,v)}headers.set('Cache-Control','no-store');
  return [req,new Response(bytes,{headers})];
 }));
 const cache=await caches.open(CACHE);for(const [req,r] of all)await cache.put(req,r);
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();await Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==CACHE).map(n=>caches.delete(n)));await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||u.search||req.headers.has('Authorization'))return;
 u.hash='';const url=u.href;if(!entries.has(url))return;
 event.respondWith((async()=>{try{const cache=await caches.open(CACHE),cached=await cache.match(url);if(cached)return cached;}catch{}return fetch(req);})());
});
