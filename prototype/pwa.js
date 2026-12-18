// Installation and updates, independent from the multiplayer game.
(()=>{
  const install=document.querySelector('#installPwa')
  const help=document.querySelector('#installHelp')
  const update=document.querySelector('#updatePwa')
  const status=document.querySelector('#pwaStatus')
  const gate=document.querySelector('#installGate')
  const gateInstall=document.querySelector('#gateInstall')
  const gateStatus=document.querySelector('#gateStatus')
  const gateBackup=document.querySelector('#gateBackup')
  const hosted=document.currentScript?.dataset.hosted==='true'
  const installPage=document.currentScript?.dataset.installPage==='true'
  const modes=['fullscreen','standalone','minimal-ui','window-controls-overlay'].map(m=>matchMedia('(display-mode: '+m+')'))
  const installed=()=>navigator.standalone===true||modes.slice(1).some(m=>m.matches)||(modes[0].matches&&!document.fullscreenElement&&!document.webkitFullscreenElement)
  let promptEvent,registration,reloading=false,requestedUpdate=false,dismissed=false
  const closeGate=()=>{
    dismissed=true
    gate.hidden=true
    document.documentElement.classList.remove('pwa-required')
  }
  if(hosted){
    let key
    try{key=localStorage.getItem('alley-key');dismissed=sessionStorage.getItem('yalda-install-dismissed')==='1'}catch{}
    gateBackup.hidden=!key||!(/^[a-f0-9-]{36}$/).test(key)
    gateBackup.onclick=async()=>{
      try{await navigator.clipboard.writeText(key);gateStatus.textContent='کلید خصوصی کپی شد؛ فقط برای خودت ذخیره‌اش کن.'}
      catch{window.prompt('کلید خصوصی را در جای امن ذخیره کن',key)}
    }
    document.querySelector('#gateContinue').addEventListener('click',()=>{
      if(installPage){window.location.assign('/');return}
      closeGate()
      try{sessionStorage.setItem('yalda-install-dismissed','1')}catch{}
    })
    if(installPage){
      gate.hidden=false
      if(installed())gateStatus.textContent='برنامه نصب شده؛ از دکمهٔ ورود به بازی استفاده کن.'
    }else if(!installed()&&!dismissed){
      gate.hidden=false
      document.documentElement.classList.add('pwa-required')
    }else closeGate()
  }
  const display=()=>{
    install.hidden=installed()
    help.hidden=installed()||!!promptEvent
    update.hidden=!registration?.waiting
    if(hosted){
      gateInstall.textContent=promptEvent||typeof navigator.install==='function'?'نصب یلدانه':installPage?'راهنمای نصب از منوی مرورگر':'صفحهٔ نصب یلدانه'
      gateInstall.hidden=installPage&&installed()
      if(installed()&&!installPage)closeGate()
    }
  }
  window.addEventListener('beforeinstallprompt',event=>{
    // Keep browser-native install promotion enabled; retain the event for a tap.
    promptEvent=event
    display()
  })
  window.addEventListener('appinstalled',()=>{promptEvent=null;status.textContent='یلدانه نصب شد.';gateStatus.textContent='نصب انجام شد! از صفحهٔ اصلی یا فهرست برنامه‌ها، یلدانه را باز کن.';display()})
  modes.forEach(m=>m.addEventListener?.('change',display))
  async function askInstall(){
    if(!promptEvent){
      if(typeof navigator.install==='function'){
        try{
          await navigator.install()
          gateStatus.textContent='اگر نصب تکمیل شد، یلدانه را از آیکون دستگاه باز کن.'
          return
        }catch{}
      }
      if(!installPage){window.location.assign('/install.html');return}
      help.hidden=false
      gateStatus.textContent='از منوی سه‌نقطهٔ Chrome گزینهٔ Install app یا Add to Home screen را انتخاب کن. اگر گزینهٔ Open app هست، یلدانه قبلاً نصب شده. در آیفون از Safari استفاده کن. مرورگر داخل پیام‌رسان یا حالت ناشناس ممکن است نصب را پشتیبانی نکند.'
      return
    }
    const event=promptEvent
    promptEvent=null
    try{
      await event.prompt()
      const choice=await event.userChoice
      if(choice?.outcome==='accepted')gateStatus.textContent='یلدانه را از آیکون نصب‌شده باز کن تا وارد بازی شوی.'
      else gateStatus.textContent='برای بازی باید نصب را تأیید کنی.'
    }catch{gateStatus.textContent='پنجرهٔ نصب در دسترس نبود؛ از منوی مرورگر نصب کن.';if(!installPage)window.location.assign('/install.html')}
    display()
  }
  install.addEventListener('click',askInstall)
  gateInstall.addEventListener('click',askInstall)
  window.addEventListener('pageshow',display)
  document.addEventListener('visibilitychange',display)
  if(!('serviceWorker' in navigator)){display();return}
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(requestedUpdate&&!reloading){reloading=true;location.reload()}
  })
  update.addEventListener('click',()=>{
    if(!registration?.waiting||requestedUpdate)return
    requestedUpdate=true
    update.disabled=true
    status.textContent='در حال به‌روزرسانی…'
    registration.waiting.postMessage({type:'SKIP_WAITING'})
  })
  // Wait for the next launch or an explicit update; never reload mid-play.
  navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(reg=>{
    registration=reg
    const watch=worker=>worker?.addEventListener('statechange',()=>display())
    watch(reg.installing)
    reg.addEventListener('updatefound',()=>watch(reg.installing))
    display()
    const check=()=>{if(!document.hidden)reg.update().catch(()=>{})}
    window.addEventListener('pageshow',check)
    document.addEventListener('visibilitychange',check)
    window.addEventListener('online',check)
    setInterval(check,120000)
    check()
  }).catch(()=>{status.textContent='آماده‌سازی نصب کامل نشد؛ اتصال اینترنت را بررسی کن.';if(installPage)gateStatus.textContent=status.textContent})
  display()
})()
