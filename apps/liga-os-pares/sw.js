/* Isolated LampMind game cache; increment on every new app release. */
const prefix='lampmind-liga-os-pares:'+self.registration.scope+':',version=prefix+'2.0.0-navigation';
const assetNames=['./','index.html','jogo.js','estilo.css','manifest.webmanifest','logo.svg','192.png','512.png','apple-touch-icon.png'];
const scope=new URL(self.registration.scope),assets=assetNames.map(p=>new URL(p,scope).href),allowed=new Set(assets);
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;const key=u.origin+u.pathname;if(!allowed.has(key))return;e.respondWith(caches.open(version).then(async c=>await c.match(key)||fetch(e.request)))});
