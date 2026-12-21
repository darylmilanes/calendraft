const key='calendraft-2.6.2'
const assets=['./','index.html','style.css?v=2.6.2','files.js?v=2.6.2','render.js?v=2.6.2','controls.js?v=2.6.2','app.js?v=2.6.2','photos.js?v=2.6.2','heif-worker.js?v=2.6.2','heif.js?v=2.6.2','manifest.webmanifest','icon-192.png','icon-512.png','favicon.ico']
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets.map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(/^calendraft-\d+(\.\d+)+$/.test(name)&&name!==key)await caches.delete(name)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const r=e.request
 if(r.method==='GET'&&r.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(r)||fetch(r)))
}
