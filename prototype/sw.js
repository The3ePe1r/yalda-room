// Yaldane PWA. Build stamp is replaced from the public asset content.
const BUILD='__YALDANE_BUILD__'
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Retire old cache-first releases, but never clear keys or user data.
  const keys=(await caches.keys()).filter(key=>key.startsWith('yalda-alley-'))
  await Promise.all(keys.map(key=>caches.delete(key)))
  await self.clients.claim()
})()))
const offline='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#16182c"><title>یلدانه • بدون اتصال</title><style>body{background:#16182c;color:#ffe4aa;font:18px system-ui;max-width:440px;margin:12vh auto;padding:24px;line-height:1.9}button{background:#176061;color:#ffe4aa;font:inherit;border:1px solid #ffc06d;border-radius:12px;padding:12px 20px}</style><h1>یلدانه</h1><p>برای ورود به کوچه، اتصال اینترنت لازم است. حساب و خانه‌ات محفوظ هستند.</p><form action="/"><button>تلاش دوباره</button></form></html>'
self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
  // Network only, including the module graph: never serve stale game code.
  if(request.mode==='navigate'){
    event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>new Response(offline,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))
  }else if(url.pathname==='/release.json'||/\.(?:js|css|woff2|svg|png|webmanifest)$/i.test(url.pathname)){
    event.respondWith(fetch(request,{cache:'no-store'}))
  }
})
