'use strict';
const PREFIX='lampmind-academia-mercado-digital-';const CACHE=PREFIX+"c572ef9010a7";
const scope=new URL('/academia/mercado-digital/',self.location.origin).href;
const manifest=[["","text/html","8ad3369ab719050199aefc75a6b20f2880f3242780f5f7cd44366004a40abda4"],["engenharia","text/html","cec63260ca440f2b14b1286edc21fbd9f3e2cb7b12bcc44c39ac759dc221c710"],["app.mjs","text/javascript","c3212eb0826ec12883bd81c6cef62a9005ddb0b75189b1e08aadd6f75cf8165d"],["extra.mjs","text/javascript","c572ef9010a7828713b3b10a344b77bffb6435e7e77215244739cb9afe0a7e0d"],["guide.mjs","text/javascript","b1a775d43fb60ea72b4e5f5dc34236004660c3b744b33e37ef2fd1cae76b67ab"],["market.mjs","text/javascript","059dd872cce993d1714cfc47483682254d4d88278d42a006d874633795007dfa"],["lesson.mjs","text/javascript","dbc067296b2d7613d9072e0cfb6bd9a4fa68c72b062449cb74d3f31afac8f8a3"],["pair.mjs","text/javascript","2a900cc67391b6e3311bd5fa729dff4ca230841f93e6a99bad4ec85fa3372923"],["voice.mjs","text/javascript","d2d8eb2471b96921dc45043dac1bae0a53768c17aa668c43e1701c494b83b4b8"],["style.css","text/css","9d26a30bcc3da7a7bec3c2d047f25afb49ffba30a1950369ef7b620b15836d62"],["grain.svg","image/svg+xml","197825cd27ad212e9c17b6dd6fc49ba724914babf772d9161ff2625612ffc5ed"],["marca.png","image/png","446385e83f3aa946d61ae0a95c7a2a3a0981b11e4fe4e23a436460d69a886c5e"],["LICENSE-ROCKETBOX.txt","text/plain","9ffb0f829a6cf76078e8ac6f93e2a40dc818a4427410fa9751657bdade6e0523"],["THIRD_PARTY_NOTICES.txt","text/plain","8f94ab609a0e609933d229a0ecd4a7a45454bc2856f50d3e5173504935beab5d"],["CREDITS-ROCKETBOX.txt","text/plain","05fc20126f73a3e03b963d53265854d0675213a65f02608d100cdcc1888f9d32"]];
const optional=[["human.mjs","text/javascript","1439343840a935f7c1650ee413f45a1193ee38a9f33b5c7da4040ca3330494e3"],["render.mjs","text/javascript","6602dacb814b0bfc12f584a0ba11bb76a66d60f3911537c9bdd1fea0d19fb886"],["Professor-Realista-MIT-Movel.glb","model/gltf-binary","f8cc6c4b5e57a5e50bbe77379f0f69d0a8cf41a6525dba28009a66209bd51399"],["raster.mjs","text/javascript","fd974de4d079c6ed63b870f7eb6d9f4bda18a72c1df6cc99029cbb59d6a8acce"],["avatar-preview.webp","image/webp","d7322724421780651acd6390fb229946a64cda3cb57f38949a32e99a53e85fd7"]];
const entries=new Map([...manifest,...optional].map(([path,mime,digest])=>[new URL(path,scope).href,{mime,digest}]));
const mimeOk=(actual,expected)=>actual.startsWith(expected)||(expected==='text/javascript'&&actual.startsWith('application/javascript'))||(expected==='model/gltf-binary'&&actual.startsWith('application/octet-stream'));
if(self.registration.scope!==scope)throw new Error('Escopo da Academia inválido');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const all=await Promise.all(manifest.map(async([path,mime,digest])=>{
  const url=new URL(path,scope).href;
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
 event.respondWith((async()=>{try{const cache=await caches.open(CACHE),cached=await cache.match(url);if(cached)return cached;
 const [entry]=optional.filter(([path])=>new URL(path,scope).href===url);
 if(entry){
  const [,mime,digest]=entry;
  const r=await fetch(new Request(url,{credentials:'omit',cache:'no-store',redirect:'error'}));
  if(!r.ok||r.redirected||r.url!==url||!mimeOk((r.headers.get('content-type')||'').toLowerCase(),mime))throw Error('Recurso opcional indisponível');
  const bytes=await r.arrayBuffer(),got=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(got!==digest)throw Error('Recurso opcional alterado');
  const headers=new Headers();for(const name of ['Content-Type','X-Content-Type-Options','Referrer-Policy','X-Frame-Options','Permissions-Policy','Content-Security-Policy']){const v=r.headers.get(name);if(v)headers.set(name,v)}headers.set('Cache-Control','no-store');
  const response=new Response(bytes,{headers});await cache.put(url,response.clone());return response;
 }
 }catch{if(optional.some(([path])=>new URL(path,scope).href===url))return Response.error()}return fetch(req);})());
});
