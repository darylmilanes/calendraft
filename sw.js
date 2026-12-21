const key='calendraft-2.4'
const assets=['./','index.html','style.css?v=2.4','files.js?v=2.4','render.js?v=2.4','controls.js?v=2.4','app.js?v=2.4','photos.js?v=2.4','heif-worker.js?v=2.4','heif.js?v=2.4','manifest.webmanifest','icon-192.png','icon-512.png','favicon.ico']
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets.map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(/^calendraft-\d+\.\d+$/.test(name)&&name!==key)await caches.delete(name)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const r=e.request
 if(r.method==='GET'&&r.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(r)||fetch(r)))
}
