// The production build injects a content hash and a public asset allowlist.
const cacheName='yalda-alley-'+BUILD_HASH
const assets=PUBLIC_FILES
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(
    assets.map(path=>new Request(path,{cache:'reload'}))
  )))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('yalda-alley-')&&key!==cacheName)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||req.headers.has('authorization'))return
  const url=new URL(req.url)
  if(url.origin!==self.location.origin||!assets.includes(url.pathname))return
  event.respondWith(caches.open(cacheName).then(async cache=>
    (await cache.match(url.pathname))||fetch(req)))
})
