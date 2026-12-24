'use strict';
const EXPECTED_PATH='/apps/gestor-stock/';
const ROOT = new URL(self.registration.scope);
const PREFIX = 'lampmind-free-gestor-stock-';
const CACHE = PREFIX+'v1.0.2';
const FILES = ["./", "./logo.png", "./icon-192.png", "./icon-512.png", "./manifest.webmanifest", "./pwa.js", "./app.js", "./core.js", "./style.css"];
const ALLOWED = new Set(FILES.map(p=>new URL(p,ROOT).href));
const scoped = ROOT.origin===self.location.origin && ROOT.pathname===EXPECTED_PATH;
const assetRequest=url=>new Request(url,{credentials:'omit',redirect:'error'});
self.addEventListener('install',e=>{
  if(!scoped){e.waitUntil(Promise.reject(new Error('Invalid app scope')));return;}
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...ALLOWED].map(assetRequest))));
});
self.addEventListener('activate',e=>{
  if(!scoped)return;
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const request=e.request;
  if(!scoped||request.method!=='GET'||!ALLOWED.has(request.url))return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const cached=await c.match(request.url);
    if(cached)return cached;
    return fetch(assetRequest(request.url));
  }));
});
