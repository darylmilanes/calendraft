const key='calendraft-2.0'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','style.css','files.js','render.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','favicon.ico'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope)&&e.request.method==='GET')e.respondWith(caches.open(key).then(async c=>await c.match(e.request)||fetch(e.request)))}
