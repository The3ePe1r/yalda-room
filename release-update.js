// Release checks are independent of installation, accounts and multiplayer.
(()=>{
  const revision=document.querySelector('meta[name="yaldane-revision"]')?.content
  const valid=value=>typeof value==='string'&&/^[a-f0-9]{20}$/.test(value)
  if(!valid(revision))return // local development
  let checking=false,scheduled=false
  const interval=30000,retryWindow=60000,noticeTime=5000
  function navigate(next){
    const url=new URL(location.href)
    url.searchParams.set('v',next)
    url.searchParams.set('_update',String(Date.now()))
    // Preserve the path, other query parameters and any existing hash.
    location.replace(url.href)
  }
  async function check(){
    if(checking||scheduled||document.hidden||navigator.onLine===false)return
    checking=true
    try{
      const response=await fetch('/release.json?check='+Date.now(),{cache:'no-store',credentials:'same-origin'})
      if(!response.ok)return
      const next=(await response.json()).revision
      if(!valid(next)||next===revision)return
      // Guard against a stale service worker or an edge returning the old shell.
      const current=new URL(location.href)
      const attempted=Number(current.searchParams.get('_update'))
      if(current.searchParams.get('v')===next&&attempted>0&&Date.now()-attempted<retryWindow)return
      scheduled=true
      const banner=document.createElement('div')
      banner.id='releaseUpdateBanner'
      banner.setAttribute('role','status')
      banner.setAttribute('aria-live','polite')
      banner.textContent='نسخهٔ جدید یلدانه منتشر شد؛ بازی تا چند لحظهٔ دیگر به‌روز می‌شود.'
      document.body.append(banner)
      setTimeout(()=>navigate(next),noticeTime)
    }catch{}finally{checking=false}
  }
  window.addEventListener('pageshow',check)
  window.addEventListener('focus',check)
  window.addEventListener('online',check)
  document.addEventListener('visibilitychange',check)
  navigator.serviceWorker?.addEventListener('controllerchange',check)
  setInterval(check,interval)
  check()
})()
