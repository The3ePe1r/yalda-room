if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(console.warn)
}
const installed=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
if(!installed){
  const button=document.createElement('button')
  button.textContent='نصب یلدانه'
  button.hidden=true
  button.style.gridColumn='1'
  document.querySelector('#welcome').after(button)
  if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1){
    button.hidden=false
    button.onclick=()=>alert('در Safari، از منوی اشتراک‌گذاری گزینهٔ Add to Home Screen رو بزن و با Add تأیید کن.')
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    button.hidden=false
    button.onclick=async()=>{
      button.hidden=true
      await event.prompt()
    }
  })
  window.addEventListener('appinstalled',()=>button.remove())
}
