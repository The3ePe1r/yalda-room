// Installation and updates, independent from the multiplayer game.
(()=>{
  const install=document.querySelector('#installPwa')
  const help=document.querySelector('#installHelp')
  const update=document.querySelector('#updatePwa')
  const status=document.querySelector('#pwaStatus')
  const modes=['fullscreen','standalone','minimal-ui'].map(m=>matchMedia('(display-mode: '+m+')'))
  const installed=()=>navigator.standalone===true||modes.some(m=>m.matches)
  let promptEvent,registration,reloading=false,requestedUpdate=false
  const display=()=>{
    install.hidden=installed()
    help.hidden=installed()||!!promptEvent
    update.hidden=!registration?.waiting
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    promptEvent=event
    display()
  })
  window.addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true;help.hidden=true;status.textContent='یلدانه نصب شد.'})
  modes.forEach(m=>m.addEventListener?.('change',display))
  install.addEventListener('click',async()=>{
    if(!promptEvent){help.hidden=false;return}
    const event=promptEvent
    promptEvent=null
    try{await event.prompt();await event.userChoice}catch{}
    display()
  })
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
  }).catch(()=>{status.textContent='آماده‌سازی نصب کامل نشد؛ اتصال اینترنت را بررسی کن.'})
  display()
})()
