// Retire the obsolete cache-first game worker without touching account storage.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=(await caches.keys()).filter(key=>key.startsWith('yalda-alley-'))
  await Promise.all(keys.map(key=>caches.delete(key)))
  await self.clients.claim()
  if(keys.length){
    const windows=await self.clients.matchAll({type:'window'})
    await Promise.allSettled(windows.filter(c=>new URL(c.url).origin===self.location.origin).map(c=>c.navigate(c.url)))
  }
})()))
// No cache-first fetch handler: the browser always uses the deployed assets.
