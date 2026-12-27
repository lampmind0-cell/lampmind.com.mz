'use strict';
const PREFIX='lampmind-academia-mercado-digital-';const CACHE=PREFIX+"7c1dc0792f1f";
const scope=new URL('/academia/mercado-digital/',self.location.origin).href;
const manifest=[["","text/html","ff82cca9263016efb34d2d6b2a5c83718f37c4802f4dbd79b976ec457d1c84a5"],["engenharia","text/html","cec63260ca440f2b14b1286edc21fbd9f3e2cb7b12bcc44c39ac759dc221c710"],["app.mjs","text/javascript","c87ef27c4056765ced333b48cf9a46496b6ccbc18b2ef37fbf3972162e2be5c9"],["extra.mjs","text/javascript","e1c3d74d9fbd0fc1362093572e0835df267498a71c17eabb22e009c455df4aca"],["guide.mjs","text/javascript","5b860418995089b1be0c9e7f77e0882853c6c3bf5cbbbb90523b73760425034a"],["human.mjs","text/javascript","cee6c5d370a2f40c70559efe7867912c3cbccef743e468131a7a6f1682264cd9"],["market.mjs","text/javascript","90c93ba448139d81717728a5eb282f1dfe187bde31f1760dabf8d78416d53e56"],["lesson.mjs","text/javascript","dbc067296b2d7613d9072e0cfb6bd9a4fa68c72b062449cb74d3f31afac8f8a3"],["pair.mjs","text/javascript","2a900cc67391b6e3311bd5fa729dff4ca230841f93e6a99bad4ec85fa3372923"],["render.mjs","text/javascript","67d88b32b7b67ac7a5e793a8277c08d9b0aeb14c439f56e508fdfbed72594293"],["voice.mjs","text/javascript","83c63e2bf5aa286c18da0483c251ffe4537e7bae81b96f13e6b09b2590d05821"],["style.css","text/css","db4ddd80f58fb5cc8e1567da35fe8e7b30b2530035eebf56ce084b38d0e56b04"],["grain.svg","image/svg+xml","197825cd27ad212e9c17b6dd6fc49ba724914babf772d9161ff2625612ffc5ed"],["marca.png","image/png","446385e83f3aa946d61ae0a95c7a2a3a0981b11e4fe4e23a436460d69a886c5e"],["Professor-Realista-MIT-Movel.glb","model/gltf-binary","f8cc6c4b5e57a5e50bbe77379f0f69d0a8cf41a6525dba28009a66209bd51399"],["LICENSE-ROCKETBOX.txt","text/plain","9ffb0f829a6cf76078e8ac6f93e2a40dc818a4427410fa9751657bdade6e0523"],["THIRD_PARTY_NOTICES.txt","text/plain","8f94ab609a0e609933d229a0ecd4a7a45454bc2856f50d3e5173504935beab5d"],["CREDITS-ROCKETBOX.txt","text/plain","05fc20126f73a3e03b963d53265854d0675213a65f02608d100cdcc1888f9d32"],["raster.mjs","text/javascript","fd974de4d079c6ed63b870f7eb6d9f4bda18a72c1df6cc99029cbb59d6a8acce"],["avatar-preview.webp","image/webp","d7322724421780651acd6390fb229946a64cda3cb57f38949a32e99a53e85fd7"]];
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
