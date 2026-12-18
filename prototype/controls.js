import * as T from './three.module.js'
import {mayorMotion} from './mayor.js'
export const touch=matchMedia('(pointer:coarse)').matches
export const prefs={speed:1,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:touch?.74:1,sound:true,remoteSteps:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('winter-prefs')))}catch{}
const panel=document.querySelector('#menu')
const portrait=matchMedia('(pointer:coarse) and (orientation:portrait)')
// The text-chat modal is usable in portrait; movement remains blocked by modal().
export function paused(){return (portrait.matches&&!document.querySelector('#chatPanel[open]'))||!panel.hidden}
// A fast dialog close can precede the browser's pointerlockchange event.
let releasing=false
const photoActive=()=>!!document.querySelector('#photoMode:not([hidden])')
// Each action has its own physical keyboard code (works with Persian layouts).
export const shortcutButtons=Object.freeze({KeyZ:'#homeEdit',
  Space:'#jump',KeyT:'#chat',KeyV:'#voice',KeyB:'#emote',KeyF:'#snowball',
  KeyI:'#bag',KeyM:'#taxiPhoneButton',KeyK:'#taxiBoard',KeyJ:'#taxiExit',KeyX:'#taxiCancel'
})
export const shortcutTargets=Object.freeze({KeyG:'shop',KeyL:'post',KeyR:'box',KeyQ:'shelf',KeyO:'door',KeyU:'window'})
export function unlockForUI(){
  if(!document.pointerLockElement)return
  releasing=true
  document.exitPointerLock()
}
export function lock(){
  if(!touch && !paused() && !releasing && !photoActive() && !document.querySelector('dialog[open]')){
    try{document.querySelector('canvas').requestPointerLock()?.catch(()=>{})}catch{}
  }
}
export function controls(canvas,camera,delivery,hit,free,ground=()=>0){
  const keys=new Set(),velocity=new T.Vector3(),stick=document.querySelector('#stick')
  let pointer,walking,dx=0,dz=0,phase=0,wasLocked=false
  const modal=()=>document.querySelector('dialog[open]')
  function clear(){
    pointer=null;walking=null;dx=dz=0
    stick.style.transform=''
    keys.clear();velocity.setScalar(0)
  }
  function orient(){
    panel.inert=portrait.matches
    if(portrait.matches){clear();document.dispatchEvent(new Event('quiet'))}
  }
  portrait.addEventListener('change',orient)
  orient()
  function pause(){
    document.dispatchEvent(new Event('quiet'))
    if(modal()||paused())return
    clear();document.body.classList.remove('photo')
    panel.hidden=false
    document.exitPointerLock?.()
  }
  document.querySelector('#pause').onclick=pause
  const root=document.documentElement
  const screenButton=document.querySelector('#fullscreen')
  const help=document.querySelector('#screenHelp')
  const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
  const full=()=>document.fullscreenElement||document.webkitFullscreenElement||installed()
  const supported=!!(root.requestFullscreen&&document.fullscreenEnabled!==false||
    root.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false)
  function screenStatus(){
    screenButton.hidden=!touch||!supported||!!full()
    help.hidden=!touch||!!full()||supported
    if(!help.hidden)help.textContent='برای بازی بدون نوار مرورگر، از منوی اشتراک‌گذاری یا مرورگر «افزودن به صفحهٔ اصلی» رو انتخاب کن و بازی رو از آیکونش باز کن.'
  }
  async function enterScreen(){
    if(!touch||full()||!supported)return
    try{
      // Keep the request inside the tap, before any asynchronous work.
      if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
      else await root.webkitRequestFullscreen()
    }catch{
      help.hidden=false
      help.textContent='مرورگر اجازهٔ تمام‌صفحه نداد. بازی رو در مرورگر اصلی گوشی باز کن و دوباره امتحان کن.'
    }
  }
  screenButton.onclick=enterScreen
  for(const name of ['fullscreenchange','webkitfullscreenchange']){
    document.addEventListener(name,()=>{
      screenStatus()
      requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
    })
  }
  screenStatus()
  document.querySelector('#start').onclick=()=>{
    enterScreen()
    panel.hidden=true
    document.querySelector('#start').textContent='ادامهٔ بازی'
    document.querySelector('#headline').textContent='مکث'
    lock()
  }
  for(const section of panel.querySelectorAll('details')){
    section.name='alley-menu'
    section.addEventListener('toggle',()=>{
      if(section.open){
        for(const other of panel.querySelectorAll('details[open]'))if(other!==section)other.open=false
      }
      panel.scrollTop=panel.querySelector('article').scrollTop=0
    })
  }
  function describeQuality(){
    document.querySelector('#sensitivity').textContent=Math.round(prefs.speed*100).toLocaleString('fa')+'٪'
    document.querySelector('#qualityName').textContent=prefs.quality<.7?'سبک':prefs.quality<.85?'متعادل':'بالا'
  }
  describeQuality()
  for(const field of panel.querySelectorAll('input[name]')){
    const name=field.name,flag=field.type==='checkbox'
    field[flag?'checked':'value']=prefs[name]
    field.oninput=()=>{
      prefs[name]=flag?field.checked:Number(field.value)
      if(name==='sound'&&!prefs.sound)document.dispatchEvent(new Event('quiet'))
      describeQuality()
      try{localStorage.setItem('winter-prefs',JSON.stringify(prefs))}catch{}
      window.dispatchEvent(new Event('resize'))
    }
  }
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===canvas
    if(!locked && wasLocked && !releasing && !delivery.placing && !modal())pause()
    releasing=false
    wasLocked=locked
    clear()
  })
  window.addEventListener('blur',()=>{
    clear()
    // Native microphone permission prompts may blur the browser briefly.
    if(document.documentElement.dataset.micPermission==='pending')return
    pause()
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if(document.documentElement.dataset.micPermission!=='pending')pause()}})
  let air=0
  function jump(){
    if(air||photoActive()||modal()||paused()||delivery.placing||camera.userData.seat||camera.userData.taxiRide)return
    air=.66
    document.dispatchEvent(new Event('leap'))
  }
  const jumpButton=document.querySelector('#jump')
  // Secondary touch pointers do not reliably synthesize click events.
  // Jump immediately on its own pointer, without interrupting the stick.
  jumpButton.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    jump()
  }
  // Preserve keyboard, assistive technology and programmatic .click().
  // Physical pointers already jumped on pointerdown.
  jumpButton.onclick=e=>{if(e.detail===0)jump()}
  window.onkeydown=e=>{
    if(photoActive()||modal()||paused())return
    if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('photo')
    if(delivery.placing){
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.code]
      if(step)delivery.move(step)
      if(e.code==='Escape')emit('cancel')
      if(e.code==='KeyE'||e.code==='Enter'){e.preventDefault();emit('slot')}
      return
    }
    if(['Escape','KeyP'].includes(e.code))return pause()
    if(Object.hasOwn(shortcutButtons,e.code)){
      e.preventDefault()
      if(!e.repeat){
        const button=document.querySelector(shortcutButtons[e.code])
        if(button&&!button.hidden&&!button.disabled)button.click()
        // Jump's desktop button is CSS-hidden, not hidden by attribute.
      }
      return
    }
    if(Object.hasOwn(shortcutTargets,e.code)){
      e.preventDefault()
      if(!e.repeat)hit(innerWidth/2,innerHeight/2,shortcutTargets[e.code])
      return
    }
    if(e.code==='KeyE'&&!document.querySelector('#eatHeld').hidden){
      e.preventDefault()
      if(!e.repeat)document.querySelector('#eatHeld').click()
      return
    }
    keys.add(e.code)
    if(e.code==='KeyE'&&!e.repeat){e.preventDefault();hit(innerWidth/2,innerHeight/2)}
  }
  function emit(detail){canvas.dispatchEvent(new CustomEvent('use',{detail}))}
  window.onkeyup=e=>keys.delete(e.code)
  function look(x,y){
    camera.rotation.y-=x
    camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-y,-1.34,1.35)
  }
  document.onmousemove=e=>{
    if(document.pointerLockElement===canvas&&!photoActive()&&!paused()&&!modal()&&!delivery.placing)
      look(e.movementX*.00235*prefs.speed,e.movementY*.00235*prefs.speed)
  }
  const pad=stick.parentElement
  function move(e){
    const r=pad.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
    const l=Math.max(42,Math.hypot(x,z))
    dx=x/l;dz=z/l
    stick.style.transform='translate('+dx*38+'px,'+dz*38+'px)'
  }
  pad.onpointerdown=e=>{
    if(walking!=null||e.button!==0||photoActive()||paused()||modal()||delivery.placing)return
    e.preventDefault()
    walking=e.pointerId
    pad.setPointerCapture(walking)
    move(e)
  }
  pad.onpointermove=e=>{if(e.pointerId===walking)move(e)}
  function releaseWalk(e){
    if(e.pointerId!==walking)return
    walking=null;dx=dz=0;stick.style.transform=''
  }
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=releaseWalk
  canvas.onpointerdown=e=>{
    if(photoActive()||paused()||modal()||pointer||e.button!==0)return
    if(document.pointerLockElement===canvas)return hit(innerWidth/2,innerHeight/2)
    canvas.setPointerCapture(e.pointerId)
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}
  }
  canvas.onpointermove=e=>{
    if(photoActive()||document.pointerLockElement||paused())return
    if(!pointer||delivery.placing){
      canvas.style.cursor=delivery.aim(e.clientX,e.clientY)?'pointer':'grab'
      return
    }
    if(pointer.id!==e.pointerId)return
    const x=e.clientX-pointer.x,y=e.clientY-pointer.y
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,d:pointer.d+Math.abs(x)+Math.abs(y)}
    const k=prefs.speed*(e.pointerType==='touch'?.006:.004)
    look(x*k,y*k)
  }
  canvas.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return
    const tap=pointer.d<8
    pointer=null
    if(tap){
      // A browser may reject re-locking after an asynchronous modal close.
      // A fresh user click restores camera control without a separate toggle.
      if(!touch&&!delivery.placing&&!document.pointerLockElement&&canvas.requestPointerLock)lock()
      else hit(e.clientX,e.clientY)
    }
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointer?.id===e.pointerId)pointer=null
  }
  const pressed=k=>Number(keys.has(k))
  return dt=>{
    if(photoActive()||paused()||modal()||delivery.placing){clear();return}
    const p=camera.position
    look((pressed('ArrowRight')-pressed('ArrowLeft'))*dt*2,(pressed('ArrowDown')-pressed('ArrowUp'))*dt)
    const v=new T.Vector3(dx+pressed('KeyD')-pressed('KeyA'),0,dz+pressed('KeyS')-pressed('KeyW'))
    if(camera.userData.taxiRide){air=0;velocity.setScalar(0);return}
    const seat=camera.userData.seat
    if(seat){
      air=0
      velocity.setScalar(0)
      if(v.lengthSq()>.01&&!seat.leaving){
        seat.leaving=true
        if(seat.campSeat)document.dispatchEvent(new Event('campSeatChanged'))
      }
      const goal=seat.leaving?seat.origin:seat.target
      p.lerp(goal,prefs.motion?1-Math.exp(-9*dt):1)
      if(seat.leaving && p.distanceTo(goal)<.025){
        p.copy(goal)
        delete camera.userData.seat
      }
      return
    }
    const powers=ground()>0||p.z>12.24&&camera.userData.communityInside?null:mayorMotion(p,camera.userData.mayorPowers)
    v.clampLength(0,1).multiplyScalar((p.z>4.5?5:2.6)*(powers?.speed||1)).applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y)
    velocity.lerp(v,1-Math.exp(-dt*(v.lengthSq()?10:16)))
    const stride=velocity.length()*dt
    const startX=p.x,startZ=p.z,previous=phase
    const steps=Math.ceil(stride/.07)||1
    for(let i=0;i<steps;i++){
      const x=p.x+velocity.x*dt/steps,z=p.z+velocity.z*dt/steps
      if(free(x,p.z,true))p.x=x
      if(free(p.x,z,true))p.z=z
    }
    // Count actual travel so walking against a wall is silent.
    phase+=Math.hypot(p.x-startX,p.z-startZ)*3.1
    if(!air&&Math.floor(previous/Math.PI)!==Math.floor(phase/Math.PI)){
      const surface=p.z<3.32?'rug':p.z<5.55?'snow':'stone'
      document.dispatchEvent(new CustomEvent('gameSound',{detail:surface}))
    }
    air=Math.max(0,air-dt)
    p.y=powers?.fly?powers.altitude:ground()+1.59+6*air*(.66-air)*(powers?.jump||1)+(prefs.motion?.009*Math.min(3,velocity.length())*Math.sin(phase*2):0)
    if(powers?.fly)air=0
    if(document.pointerLockElement)delivery.aim(innerWidth/2,innerHeight/2)
  }
}
