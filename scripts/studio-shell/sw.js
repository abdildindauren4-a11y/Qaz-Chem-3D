const prefix='qc-studio:'+self.registration.scope+':'
const cacheName=prefix+'@VERSION@'
const files=['index.html','assets.js','app.js','style.css','manifest.webmanifest','icon-192.png','icon-512.png'].map(n=>new URL(n,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(let key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);await self.clients.claim()})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const key=event.request.url.split('#')[0].split('?')[0];const u=key===self.registration.scope?files[0]:key
 if(files.includes(u))event.respondWith(caches.open(cacheName).then(async c=>await c.match(u)||fetch(event.request)))
})
