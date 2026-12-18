import {projectMovie,inCinema} from './room.js'
import {groceries,stores} from './pantry.js'
import {TRACKS,createCampMusic} from './camp-music.js'
import {campWalkable,EMOTES} from './street.js'
import {youtubeId,movieLimit} from './mayor.js'
import {townNow,changeCompanion,snowStage,setBuildState} from './room.js'
import {outfitPicker} from './people.js'
import {appearance} from './appearance.js'
import {voiceRoom} from "./voice.js"
import {createPlayer} from './sounds.js'
import {prefs,paused,lock,unlockForUI,touch} from './controls.js'
import {burnTime,choices,stage} from './smoking.js'
import {HOME_THEMES,homeTheme,validHomeTheme} from './home-themes.js'
import {handItems,taxiRequest,taxiQuote,taxiAction,taxiInfo,campActivity,requestCampSeat,confirmCampSeat,cancelUnconfirmedCampSeat,setMayorState,mayorTeleport,syncTime,outsidePosition,presencePosition,beginGroupPhoto,changeGroupPhoto,endGroupPhoto,captureGroupPhoto,setPackedSnow,throwSnowball,playSnowball,canWalkEntry,ownDoorAccess,restoreOwnInterior,enterHouse,outsideDoor,showNeighbors,travel,table,seated,update,toggle,setDoorOpen,near,life,delivery} from './room.js'
import {catalog} from './magic.js'
import {dressHands,titles} from './models.js'
import {CAMPS} from './city.js'
import {COMMUNITY_FLOORS} from './community.js'
import {LIBRARY_BOOKS,libraryBook,libraryPage} from './library-books.js'
import {communityGoFloor,communityLiftAvailable,communityLocation} from './room.js'
import {readChatHistory,saveChatHistory,mergeChatHistory} from './chat-history.js'
import {mayorPanel} from './mayor-panel.js'
import {presenceTransport} from './live-connection.js'
import {PAIR_KINDS,pairNearby} from './pair-actions.js'
import {canEditHome,previewHomeDecor,homePreviewDecor} from './room.js'
import {installHomeEditor} from './home-editor.js'
const $=s=>document.querySelector(s)
function fitVisibleViewport(){
  const viewport=window.visualViewport
  document.documentElement.style.setProperty('--ui-height',Math.round(viewport?.height||innerHeight)+'px')
  document.documentElement.style.setProperty('--ui-offset-top',Math.round(viewport?.offsetTop||0)+'px')
}
fitVisibleViewport()
window.visualViewport?.addEventListener('resize',fitVisibleViewport)
window.visualViewport?.addEventListener('scroll',fitVisibleViewport)
window.addEventListener('resize',fitVisibleViewport)
const names={market:'رو به بازار',door:'در خانه',window:'پنجره',shop:'هدیه‌سرا',post:'ادارهٔ پست',shelf:'طاقچه'}
const dialog=$('#gameDialog'),form=dialog.querySelector('#gameForm'),dialogContent=form.querySelector('#gameDialogContent'),dialogTitle=form.querySelector('#gameDialogTitle')
let state, timer, busy=false, loading=false, held=false, activeHome=null, doorSaving=false, doorRevision=0, visitChanging=false, civicRevision=0
function note(msg){
  clearTimeout(timer)
  $('#note').textContent=msg
  timer=setTimeout(()=>$('#note').textContent='',4700)
}
// Keep unrelated foley muted while allowing the hand item cues.
const audio=createPlayer(()=>prefs.sound&&!document.hidden)
const remoteAudio=createPlayer(()=>prefs.remoteSteps&&prefs.sound&&!document.hidden)
const music=createCampMusic()
const squareMusic=createCampMusic()
let squareListen=false,squareLoading=false,dismissedTownNotice=''
function stopSquareMusic(){squareListen=false;squareMusic.stop()}
const play=()=>{}
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,()=>{audio.unlock();remoteAudio.unlock()},true)
document.addEventListener('gameSound',e=>play(e.detail))
document.addEventListener('itemSound',e=>audio.play(e.detail))
document.addEventListener('remoteStep',e=>remoteAudio.play(e.detail.surface,e.detail))
document.addEventListener('quiet',()=>{audio.stop();remoteAudio.stop();music.stop();stopSquareMusic()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.stop();stopSquareMusic()}})
setInterval(()=>{if(music.current){const p=outsidePosition();if(!p||!campWalkable(p.x,p.z)||!prefs.sound)music.stop()}},500)
dialog.addEventListener('close',()=>{if(!delivery.placing)lock()})
$('#bag').onclick=()=>use('inventory')
const hosted=false
const connectionBadge=$('#connectionBadge')
const transport=hosted?presenceTransport({url:(location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/api/live',onStatus:({kind,ms,quality})=>{
  const label={socket:'زنده',http:'HTTP',connecting:'در حال اتصال',reconnecting:'اتصال مجدد',offline:'آفلاین'}[kind]
  connectionBadge.hidden=false;connectionBadge.dataset.quality=quality||kind
  connectionBadge.textContent=label+(Number.isFinite(ms)?' · '+ms+' ms':'')
  connectionBadge.title='زمان رفت و برگشت درخواست کوچه'
}}):null
window.addEventListener('offline',()=>{transport?.close();transport?.offline()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)transport?.close()})
let token
async function deviceToken(){
  if(token)return token
  const getOrCreate=()=>{
    let key=localStorage.getItem('alley-key')
    if(!key||!(/^[a-f0-9-]{36}$/).test(key)){
      key=crypto.randomUUID()
      localStorage.setItem('alley-key',key)
    }
    return key
  }
  // Serialize the initial key creation across tabs of the same browser.
  token=navigator.locks?await navigator.locks.request('alley-device-key',getOrCreate):getOrCreate()
  return token
}
async function api(action,data={},override){
  if(hosted){
    let key
    try{key=override||await deviceToken()}catch{throw Error('برای ورود، ذخیره‌سازی مرورگر را فعال کن.')}
    const start=performance.now(),live=action==='presence'&&transport?.request(data,key)
    let r
    if(live){const frame=await live;r={ok:frame.status>=200&&frame.status<300,status:frame.status,json:async()=>frame.body}}
    else{r=await fetch('/api/game',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({...data,action}),...((action==='presence'||action.startsWith('mayor'))&&typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(action==='presence'?6500:12000)}:{})});if(action==='presence'&&r.ok)transport?.http(performance.now()-start)}
    if(!r.ok){
      const detail=await r.json().catch(()=>({}))
      if(detail.code==='TOWN_BLOCKED')handleTownBlock(detail)
      const message=detail.code==='TOWN_BLOCKED'?'ورود موقتاً محدود شده.':
        detail.code==='STORAGE_UNAVAILABLE'?'ذخیره‌سازی کوچه موقتاً در دسترس نیست؛ هیچ تغییری تأیید نشده. چند لحظه بعد دوباره تلاش کن.':
        detail.code==='RETRY_JOIN'?'هم‌زمانی درخواست‌ها زیاد بود؛ دوباره تلاش کن.':
        action.startsWith('mayor')&&r.status===403?'دسترسی مجاز نیست یا عملیات معتبر نیست.':
        r.status===409?'درخواست پذیرفته نشد. نام، کلید یا اجازهٔ ورود رو بررسی کن.':
        'ارتباط با کوچه برقرار نشد؛ دوباره تلاش می‌کنیم…'
      const error=new Error(message)
      error.status=r.status
      error.detail=detail
      throw error
    }
    const result=await r.json()
    if(result.code==='BAD_NAME')throw Error(result.error)
    return result
  }
  const r=await fetch('/'+action,{method:'POST',headers:{Authorization:location.hash.slice(1)},body:JSON.stringify(data)})
  if(!r.ok){
    const error=new Error('درخواست پذیرفته نشد. لینک، زمان آزمایشی یا اجازهٔ ورود را بررسی کن.')
    error.status=r.status
    throw error
  }
  return r.json()
}
let dialogRevision=0,dialogSaving=false
function show(title,html,button,save,panel=''){
  const revision=++dialogRevision
  dialogSaving=false
  dialog.dataset.panel=panel
  dialogTitle.textContent=title
  dialogContent.innerHTML=html
  dialogContent.scrollTop=0
  $('#close').disabled=false
  dialog.querySelector('[role=alert]').textContent=''
  $('#submit').disabled=false
  $('#submit').hidden=!button
  $('#submit').textContent=button||''
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy||!save||dialogSaving)return
    const data=new FormData(form)
    busy=true;dialogSaving=true;doorRevision++
    $('#submit').disabled=true;$('#close').disabled=true
    try{
      await save(data)
      if(revision===dialogRevision&&dialog.open)dialog.close()
    }catch(err){
      if(revision===dialogRevision&&dialog.open)dialog.querySelector('[role=alert]').textContent=err.message
      else note(err.message)
    }finally{
      busy=false;doorRevision++
      if(revision===dialogRevision){dialogSaving=false;$('#submit').disabled=false;$('#close').disabled=false}
      void sync()
    }
  }
  unlockForUI()
  if(!dialog.open)dialog.showModal()
}
$('#close').onclick=()=>{if(!dialogSaving)dialog.close()}
dialog.addEventListener('cancel',e=>{if(dialogSaving)e.preventDefault()})
let active
// Update only the private delivery scene, not the entire streamed village.
function patchInbox(id,patch){
  if(!state||state.home!==state.actor)return false
  const item=state.inbox.find(r=>r.id===id)
  if(!item)return false
  state.inbox=state.inbox.map(r=>r.id===id?{...r,...patch}:r)
  delivery.update(state);inventory();return true
}
async function openGift(item){
  if(busy||!state||state.home!==state.actor)return
  busy=true;doorRevision++
  const actor=state.actor,id=item.id,old=item.opened
  patchInbox(id,{opened:1});play('unwrap');note('در حال ثبت باز شدن کادو…')
  try{
    const result=await api('open',{id});if(result.error)throw Error(result.error)
    if(state?.actor===actor)note(titles[item.gift]+' از طرف '+(state.homes[item.sender]||'همسایه'))
  }catch{
    if(state?.actor===actor)patchInbox(id,{opened:old})
    note('باز شدن کادو تأیید نشد؛ دوباره امتحان کن.')
  }finally{doorRevision++;busy=false;void sync()}
}
let desiredDoor=null
async function flushDoor(){
  if(doorSaving||!state)return
  doorSaving=true;doorRevision++
  const actor=state.actor
  let confirmed=!!state.doors?.[actor]
  try{
    while(desiredDoor!==null&&state?.actor===actor){
      const target=desiredDoor;desiredDoor=null
      const result=await api('doorState',{open:target})
      if(result.error||typeof result.doorOpen!=='boolean')throw Error('door')
      confirmed=result.doorOpen
      state.doors={...state.doors,[actor]:confirmed}
      if(desiredDoor===null){state.doorOpen=confirmed;setDoorOpen(confirmed)}
      renderVisitControls()
    }
  }catch{
    desiredDoor=null
    if(state?.actor===actor){state.doorOpen=confirmed;setDoorOpen(confirmed)}
    note('وضعیت در تأیید نشد؛ دوباره امتحان کن.')
  }finally{doorRevision++;doorSaving=false;void sync()}
}
function inventory(){
  refreshQuickBar()
  $('#bag').textContent=held?'در دست':state.inbox.some(r=>!r.collected)?'صندوق ●':'کیف'
}
let visitControlsKey=''
function renderVisitControls(){
  if(!state)return
  const leave=state.home===state.actor
  if($('#leaveVisit').hidden!==leave)$('#leaveVisit').hidden=leave
  const key=JSON.stringify([state.actor,Object.entries(state.homes).filter(([id])=>Number(id)!==state.actor&&state.doors?.[id])])
  if(key===visitControlsKey)return
  visitControlsKey=key
  const links=$('#visitLinks')
  links.replaceChildren()
  for(const [id,name] of Object.entries(state.homes)){
    if(Number(id)===state.actor||!state.doors?.[id])continue
    const button=document.createElement('button')
    button.type='button'
    button.textContent='خانهٔ '+name+' • در باز • پلاک '+Number(id).toLocaleString('fa')
    button.onclick=()=>visit(id)
    links.append(button)
  }
}
async function enterVisit(host){
  if(busy||doorSaving||!state||host===state.home||!canWalkEntry(host))return
  busy=true;visitChanging=true;doorRevision++
  try{
    const next=await api('state',{home:host,enter:true})
    if(next.error)throw Error(next.error)
    activeHome=host
    acceptState(next)
    refreshCinema()
    update(state)
    if(!enterHouse())throw Error('ورود به خانه انجام نشد.')
    renderVisitControls()
    $('#routes').open=false
  }catch(err){note(err.message)}
  finally{busy=false;visitChanging=false;doorRevision++}
}
async function leaveVisit(walking=false){
  if(busy||doorSaving||!state||state.home===state.actor)return
  busy=true;visitChanging=true;doorRevision++
  const host=state.home
  try{
    await api('visitLeave')
    const next=await api('state',{home:state.actor})
    activeHome=state.actor
    acceptState(next)
    update(state)
    if(!walking)outsideDoor(host)
    renderVisitControls()
    $('#routes').open=false
  }catch(err){note(err.message)}
  finally{busy=false;visitChanging=false;doorRevision++}
}

$('#wardrobe').onclick=()=>{
  if(!hosted||!state||busy||dialog.open)return
  outfitPicker(state,show,async look=>{
    const result=await api('look',{look})
    if(result.look!==look)throw Error('ظاهر ذخیره نشد.')
    state.look=look
    changeCompanion(state)
    dressHands(appearance(state))
    note('ظاهر کاراکتر ذخیره شد.')
  })
}

$('#leaveVisit').onclick=()=>{if(state&&state.home!==state.actor){$('#start').click();note('از در خانه بیرون برو.')}}
const smokeLabels={pack:'برداشتن پاکت',open:'باز کردن پاکت',stow:'بستن و گذاشتن در کیف',
  take:'برداشتن یک نخ سیگار',lighter:'برداشتن فندک',light:'روشن کردن · ۱٫۲ ثانیه نگه دار',
  puff:'پک زدن',ash:'تکاندن خاکستر',out:'خاموش کردن',discard:'دور انداختن'}
const smokeStatus={unlit:'خاموش',lighter:'فندک در دست',lighting:'در حال روشن شدن',lit:'روشن',
  puffing:'در حال پک زدن',exhaling:'بازدم',finished:'ته‌سیگار',extinguished:'خاموش‌شده'}
let smokeClock=0,smokePending=false
const smokeNow=()=>performance.now()+smokeClock
function acceptKit(data){
  if(!data)return
  state.smoking=data
  smokeClock=data.now-performance.now()
  if(data.action)document.dispatchEvent(new Event('kitActive'))
  handItems.set(data)
  refreshQuickBar()
}
function acceptState(next){
  if(next.actor===state?.actor&&next.fridge?.revision<state?.fridge?.revision)next.fridge=state.fridge
  const older=next.actor===state?.actor&&next.smoking?.rev<=state?.smoking?.rev
  if(older)next.smoking=state.smoking
  state=next
  if(!older)acceptKit(next.smoking)
}
function handsFull(){
  const s=state?.smoking
  return table.busy||smokePending||s&&(stage(s,smokeNow())!=='idle'||!choices(s,smokeNow()).length)
}
async function smokeAction(move){
  if(smokePending||held||table.busy||busy||!choices(state.smoking,smokeNow()).includes(move))return
  smokePending=true
  refreshQuickBar()
  try{
    const result=await api('smoke',{move,rev:state.smoking.rev})
    if(result.smoking.rev>=state.smoking.rev)acceptKit(result.smoking)
    if(move==='take')note(state.smoking.count.toLocaleString('fa')+' نخ باقی مانده')
  }catch{
    await sync()
    note('وضعیت کیف را دوباره بررسی کن.')
  }finally{smokePending=false;refreshQuickBar()}
}
function strike(e){
  if((!e.code&&e.button!==0)||busy||smokePending)return
  e.preventDefault()
  const started=e.timeStamp
  if(dialog.open)dialog.close()
  const request=smokeAction('light')
  const listeners=new AbortController()
  function release(event){
    if(event.type==='keyup'&&event.code!==e.code)return
    if(event.pointerId!=null&&event.pointerId!==e.pointerId)return
    listeners.abort()
    if(event.timeStamp-started<1150)request.then(()=>smokeAction('cancel'))
  }
  for(const name of e.code?['keyup','blur']:['pointerup','pointercancel','blur'])
    window.addEventListener(name,release,{capture:name!=='blur',signal:listeners.signal})
}
// Reuse the inventory transitions and clock, including automatic burnout.
const quickLabels={pack:'پاکت',open:'باز کردن',take:'برداشتن نخ',lighter:'فندک',
  light:'روشن کردن · نگه دار',puff:'پک زدن',ash:'خاکستر',out:'خاموش',discard:'دور انداختن',stow:'بستن'}
let quickBar,quickTimer
function refreshQuickBar(){
  clearTimeout(quickTimer)
  const s=state?.smoking
  if(!s||held||!$('#eatHeld').hidden){
    quickBar?.remove()
    quickBar=null
    return
  }
  if(!quickBar){
    quickBar=document.createElement('div')
    quickBar.id='handActions'
    quickBar.setAttribute('role','group')
    quickBar.setAttribute('aria-label','کنترل سیگار')
    document.body.append(quickBar)
  }
  const time=smokeNow()
  const moves=smokePending?[]:choices(s,time).filter(move=>move!=='cancel')
  const label=smokeStatus[stage(s,time)]||'…'
  const signature=[s.rev,label,...moves].join('/')
  if(quickBar.dataset.signature!==signature){
    quickBar.dataset.signature=signature
    quickBar.replaceChildren()
    if(!moves.length){
      const status=document.createElement('span')
      status.textContent=label
      quickBar.append(status)
    }
    for(const [index,move] of moves.entries()){
      const button=document.createElement('button')
      button.type='button'
      button.dataset.move=move
      button.title=smokeLabels[move]
      button.setAttribute('aria-label',button.title)
      button.setAttribute('aria-keyshortcuts',String(index+1))
      const shortcut=document.createElement('kbd')
      shortcut.textContent=index+1
      button.append(shortcut,quickLabels[move]+(['pack','open','take'].includes(move)?' · '+s.count.toLocaleString('fa'):''))
      if(move==='light'){
        button.onpointerdown=strike
        button.oncontextmenu=e=>e.preventDefault()
      }
      button.onclick=e=>{if(move!=='light'||e.detail===0)smokeAction(move)}
      quickBar.append(button)
    }
  }
  if(!smokePending){
    if(!moves.length)quickTimer=setTimeout(refreshQuickBar,120)
    else if(moves.includes('puff'))quickTimer=setTimeout(refreshQuickBar,Math.max(1,s.lit+burnTime-time+5))
  }
}
window.addEventListener('keydown',e=>{
  if(!quickBar||!/^Digit[1-4]$/.test(e.code)||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
    paused()||document.querySelector('dialog[open]')||quickBar.offsetWidth===0||
    e.target.closest?.('input,textarea,select,[contenteditable]'))return
  const button=quickBar.querySelectorAll('button')[Number(e.code[5])-1]
  if(!button)return
  e.preventDefault()
  if(button.dataset.move==='light')strike(e)
  else button.click()
})
function smokingCard(card,choice){
  const s=state.smoking
  if(!s||held)return
  const actions=card('پاکت سیگار · یلدا','')
  const caption=actions.previousElementSibling
  let signature
  function refresh(){
    if(!actions.isConnected||!dialog.open)return
    const item=state.smoking,time=smokeNow(),phase=stage(item,time)
    const moves=smokePending?[]:choices(item,time).filter(m=>m!=='cancel')
    const key=[item.rev,phase,...moves].join('/')
    if(key!==signature){
      signature=key
      caption.textContent=[item.count?item.count.toLocaleString('fa')+' نخ':'پاکت خالی',smokeStatus[phase],
        !item.lighter?'بدون فندک':phase==='idle'?'فندک':null,!moves.length?'کمی صبر کن…':null].filter(Boolean).join(' · ')
      actions.replaceChildren()
      for(const move of moves){
        choice(actions,smokeLabels[move],()=>smokeAction(move))
        if(move==='light'){
          const button=actions.lastChild
          button.style.touchAction='none'
          button.onpointerdown=strike
          button.oncontextmenu=e=>e.preventDefault()
        }
      }
    }
    setTimeout(refresh,180)
  }
  refresh()
}
function confirmRecall(id,recipient,title){
  show(title,'<p>نامه و هدیه با هم حذف شوند؟ این کار برگشت ندارد. بعد می‌توانی در هدیه‌سرا بستهٔ تازه بسازی.</p>','تأیید حذف',async()=>{
    try{await api('recall',{id,recipient})}
    catch{throw Error('حذف تأیید نشد. کیف را دوباره بررسی کن.')}
    if(state.mine?.id===id)state.mine=null
    state.outgoing=state.outgoing?.filter(item=>item.id!==id)
    if(recipient!==null)state.sent=state.sent.filter(n=>n!==recipient)
    note('بسته حذف شد. می‌تونی دوباره در هدیه‌سرا نامه و هدیه انتخاب کنی.')
  })
}
$('#eatHeld').onclick=()=>{
  if(table.eatHeld()){
    $('#eatHeld').hidden=true
    refreshQuickBar()
  }
}
function foodMenu(kind){
  const fridge=kind==='fridge'
  if(fridge&&state.home!==state.actor)return note('فقط صاحب خانه به یخچال دسترسی دارد.')
  const {revision,stock}=state.fridge
  const list=Object.entries(groceries).filter(([key])=>fridge?stock[key]:stores[kind].items.includes(key))
  if(!list.length)return note('یخچال خالیه. از میوه‌فروشی، شیرینی‌سرا یا آجیل‌فروشی رایگان خرید کن.')
  const title=fridge?'یخچال خانه':stores[kind].title
  const cards=list.map(([key,[label,icon]],i)=>{
    const count=stock[key]||0
    return `<label><input type="radio" name="food" value="${key}" ${fridge&&i===0?'checked':''} data-full="${count>=99}"><span aria-hidden="true">${icon}</span><strong>${label}</strong><small>${count.toLocaleString('fa')} در یخچال</small></label>`
  }).join('')
  const target=fridge?'':'<label class="food-target"><input type="checkbox" name="stockUp">فرستادن به یخچال خانه (انتخاب چندتایی)</label>'
  show(title,'<p id="foodHint">'+(fridge?'یکی رو برای خوردن انتخاب کن.':'یک خوراکی انتخاب کن تا بیاد توی دستت.')+'</p><div class="food-grid">'+cards+'</div>'+target,fridge?'بردار و بخور':'خرید رایگان و برداشتن',async f=>{
    const order=f.getAll('food')
    if(!order.length)throw Error('یک خوراکی انتخاب کن.')
    const stockUp=!fridge&&f.has('stockUp')
    if(!stockUp&&(held||handsFull()||table.busy))throw Error('اول دستت رو خالی کن.')
    // Free counter servings use no fridge stock or network request.
    if(!fridge&&!stockUp){
      const name=order[0]
      if(!table.serve(name,table.counter))throw Error('اول دستت رو خالی کن.')
      $('#eatHeld').textContent='خوردن '+groceries[name][0]+(touch?'':' · E')
      $('#eatHeld').hidden=false
      refreshQuickBar()
      play('pick')
      return
    }
    const result=await api('groceries',fridge?{revision,eat:order[0]}:{revision,order,store:kind})
    if(result.fridge.revision>=state.fridge.revision)state.fridge=result.fridge
    if(fridge)table.serve(order[0])
    note(fridge?'نوش جان!':order.length.toLocaleString('fa')+' خوراکی به یخچال خانه اضافه شد.')
  },'groceries')
  if(!fridge)form.elements.stockUp.onchange=({target:{checked}})=>{
    for(const input of form.querySelectorAll('input[name=food]')){
      input.type=checked?'checkbox':'radio'
      input.disabled=checked&&input.dataset.full==='true'
      if(input.disabled)input.checked=false
    }
    $('#foodHint').textContent=checked?'از هر مورد انتخابی یک عدد رایگان به یخچالت می‌ره.':'یک خوراکی انتخاب کن تا بیاد توی دستت.'
    $('#submit').textContent=checked?'خرید رایگان برای یخچال':'خرید رایگان و برداشتن'
  }
}
function bag(){
  show('کیف','<div id="inventory"></div>',null,null,'inventory')
  const list=$('#inventory')
  function choice(parent,text,fn){
    const button=document.createElement('button')
    button.type='button';button.textContent=text
    button.onclick=()=>{
      if(busy)return
      dialog.close()
      fn()
    }
    parent.append(button)
  }
  function card(name,detail){
    const el=document.createElement('div')
    el.className='inventory-card'
    const title=document.createElement('strong')
    title.textContent=name
    const caption=document.createElement('small')
    caption.textContent=detail
    const actions=document.createElement('div')
    actions.className='inventory-actions'
    el.append(title,caption,actions)
    list.append(el)
    return actions
  }
  if(!state.ready){
    const drafts=state.mine&&!state.mine.posted?[state.mine]:[]
    for(const item of [...drafts,...(state.outgoing||[])]){
      const recipient=item.posted===0?null:item.recipient
      const title=recipient===null?'بستهٔ آماده':'ارسالی به پلاک '+recipient.toLocaleString('fa')
      const actions=card(title,titles[item.gift]||'هدیه')
      choice(actions,'حذف نامه و هدیه',()=>confirmRecall(item.id,recipient,title))
    }
  }
  smokingCard(card,choice)
  if(held){
    const actions=card('هدیه در دست','هدیه را روی طاقچه بگذار یا برگردان.')
    choice(actions,'گذاشتن روی طاقچه',()=>use(near()==='left'?'left':'shelf'))
    choice(actions,'برگرداندن هدیه',()=>{held=false;delivery.carry(null);inventory()})
  }
  for(const item of state.inbox){
    const sender=state.homes[item.sender]||'همسایه'
    const actions=card(sender,!item.collected?'بسته در صندوق پستی':item.opened?'هدیه باز شده':'هدیه آمادهٔ باز کردن')
    choice(actions,state.ready?'خواندن نامه':'مشاهدهٔ ستاره',()=>use('letter:'+item.id))
    if(!item.collected)choice(actions,'محل صندوق',()=>note('صندوق قرمز کنار در خانه است'))
    else if(!held)choice(actions,item.opened?'برداشتن '+(titles[item.gift]||'هدیه'):'باز کردن کادو',()=>use('gift:'+item.id))
  }
  if(!list.children.length){
    const empty=document.createElement('p')
    empty.className='inventory-empty'
    empty.textContent='هنوز نامه یا هدیه‌ای نرسیده.'
    list.append(empty)
  }
}
function mailbox(){
  const pending=state.inbox.filter(r=>!r.collected)
  if(!pending.length)return note('صندوق خالیه')
  show('صندوق پستی','<div id="inventory"></div>',null,null,'inventory')
  for(const r of pending){
    const b=document.createElement('button')
    b.type='button';b.textContent='دریافت بسته از '+state.homes[r.sender]
    b.onclick=async()=>{
      if(busy)return
      busy=true;doorRevision++
      b.disabled=true;b.textContent='در حال دریافت…'
      try{
        const result=await api('collect',{id:r.id});if(result.error)throw Error(result.error)
        patchInbox(r.id,{collected:1})
        dialog.close();life.release();play('parcel');note('بسته کنار در افتاد. روش بزن')
      }catch{dialog.querySelector('[role=alert]').textContent='بسته دریافت نشد؛ دوباره امتحان کن.';b.disabled=false;b.textContent='دوباره دریافت کن'}
      finally{doorRevision++;busy=false;void sync()}
    }
    $('#inventory').append(b)
  }
}
function placing(on){
  delivery.placeMode(on,near()==='left')
  document.body.classList.toggle('placing',on)
  if(on)unlockForUI();else lock()
}
const cancel=document.createElement('button')
cancel.id='cancel';cancel.textContent='برگشت';cancel.onclick=()=>placing(false)
$('footer').append(cancel)
function shop(){
  dialog.style.setProperty('--art','url('+catalog()+')')
  return '<div class="shop"><div class="gallery">'+titles.map((title,n)=>
    '<label class="card"><input type="radio" name="gift" value="'+n+'" '+(n===2?'checked':'')+'><div class="art" style="background-position:'+n%5*25+'% '+Math.floor(n/5)*100/3+'%"></div>'+title+'</label>'
  ).join('')+'</div>'+ `<div class="wrap"><div class="chosen"><div class="art"></div><b></b></div><div>رنگ پاکت<div class="envelopes">
    <label class="card"><input type="radio" name="design" value="0" checked><div class="mail">◆</div>اناری</label>
    <label class="card"><input type="radio" name="design" value="1"><div class="mail sea">◆</div>فیروزه‌ای</label>
  </div></div><label>نامهٔ یلدا<textarea required maxlength="1000" name="body" placeholder="برای بلندترین شب سال…"></textarea></label></div></div>`
}
let creating=false
if(hosted){
  window.addEventListener('storage',e=>{if(e.key==='alley-key'&&e.newValue!==token)location.reload()})
  function mode(recover){
    $('#restore').hidden=!recover
    $('#createPane').hidden=recover
    $('#oldHome').setAttribute('aria-pressed',String(recover))
    $('#newHome').setAttribute('aria-pressed',String(!recover))
    $('#accountError').textContent=''
    $('#welcome').textContent=recover?'کلید خصوصی رو از تنظیمات دستگاه قبلی کپی کن.':$('#welcome').dataset.intro
    if(!recover)$('#privateKey').value=''
  }
  $('#oldHome').onclick=()=>mode(true)
  $('#newHome').onclick=()=>mode(false)
  $('#register').onclick=async()=>{
    const name=$('#nickname').value.trim()
    if(!name)return $('#accountError').textContent='اول یه اسم انتخاب کن.'
    $('#register').disabled=true
    try{
      await api('join',{name})
      creating=false
      await sync()
    }catch(err){$('#accountError').textContent=err.message}
    finally{$('#register').disabled=false}
  }
  $('#recover').onclick=async()=>{
    const key=$('#privateKey').value.trim()
    try{
      if(!/^[a-f0-9-]{36}$/.test(key))throw Error()
      await api('state',{},key)
      localStorage.setItem('alley-key',key)
      location.reload()
    }catch{$('#accountError').textContent='ورود انجام نشد. کلید خصوصی و اتصال اینترنت رو بررسی کن.'}
  }
  $('#backup').onclick=async()=>{
    try{await navigator.clipboard.writeText(token);$('#backup').textContent='کلید کپی شد، جای امن نگهش دار'}
    catch{prompt('کلید خصوصی رو در جای امن ذخیره کن',token)}
  }
  $('#logout').onclick=()=>{
    if(confirm('کلید خصوصی رو ذخیره کردی؟ بدون اون برگشت به خانه ممکن نیست.')){
      localStorage.removeItem('alley-key')
      location.reload()
    }
  }
}
function handleTownBlock(detail){
  if(!state&&$('#townBlock').dataset.until===String(detail.until))return
  state=null;activeHome=null;held=false
  refreshQuickBar()
  setMayorState(null);showNeighbors([])
  document.dispatchEvent(new Event('quiet'))
  for(const d of document.querySelectorAll('dialog[open]'))d.close()
  document.exitPointerLock?.()
  $('#menu').hidden=false
  $('#start').disabled=true;$('#account').hidden=true
  $('#mayorOpen').hidden=$('#mayorMenuOpen').hidden=true
  $('#mayorShortcut').hidden=true
  $('#townBlock').hidden=false;$('#townBlock').dataset.until=String(detail.until)
  $('#townBlock').textContent=(detail.kind==='ban'?'حساب موقتاً محدود شده.':'از جلسه خارج شدی.')+' تا '+new Date(detail.until).toLocaleString('fa-IR')+' · '+(detail.reason||'')
  $('#welcome').textContent='بعد از پایان محدودیت می‌تونی دوباره وارد بشی.'
}
function updateTownUI(){
  if(!state)return
  const t=state.town,mayor=hosted&&state.mayor===true
  $('#mayorOpen').hidden=$('#mayorMenuOpen').hidden=!mayor
  $('#mayorOpen').title=mayor&&!touch?'پنل شهرداری · C':'پنل شهرداری'
  $('#mayorShortcut').hidden=!mayor||touch
  document.body.classList.toggle('is-mayor',mayor)
  $('#townWelcome').hidden=!t?.welcome;$('#townWelcome').textContent=t?.welcome||''
  const announcement=t?.notice?.until>Date.now()?t.notice:null,event=t?.event?.until>Date.now()?t.event:null
  const id=(announcement?.id||'')+':'+(event?.id||'')
  const banner=$('#townNotice'),message=$('#townNoticeText')
  banner.hidden=(!announcement&&!event)||dismissedTownNotice===id
  if(!banner.hidden){const value=[announcement?'اعلان شهرداری: '+announcement.text:'',event?(event.kind==='festival'?'جشن انار در میدان برپاست!':'آتش‌بازی در میدان انار!'):''].filter(Boolean).join(' · ');if(message.textContent!==value)message.textContent=value}
  $('#townNoticeClose').onclick=()=>{dismissedTownNotice=id;banner.hidden=true}
}
const civicPanel=mayorPanel({api,eligible:()=>hosted&&state?.mayor===true,teleport:async(x,z)=>{
  if(state?.home!==state?.actor){await leaveVisit();if(state?.home!==state?.actor)return false}
  const ok=mayorTeleport(x,z)
  if(ok&&!$('#menu').hidden)$('#start').click()
  return ok
},refreshState:sync,currentState:()=>state,applyState:municipal=>{
  if(!state?.mayor||!municipal?.powers||!municipal?.town||municipal.revision<(state.mayorRevision??0))return
  civicRevision++
  state={...state,mayorPowers:municipal.powers,mayorRevision:municipal.revision,town:municipal.town}
  setMayorState(state);updateTownUI()
},unlock:unlockForUI,lock,titles,notify:note,callTaxi:()=>{
  if(!$('#menu').hidden)$('#start').click()
  $('#taxiPhoneButton').click()
}})
$('#mayorOpen').onclick=$('#mayorMenuOpen').onclick=()=>civicPanel.open()
// The server-authenticated mayor flag is required; a keyboard key never grants privileges.
window.addEventListener('keydown',e=>{
  if(e.code!=='KeyC'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||touch||!hosted||state?.actor!==101||state?.mayor!==true)return
  if(e.defaultPrevented||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')||e.target?.isContentEditable||document.querySelector('dialog[open]')||!$('#photoMode').hidden||delivery.placing)return
  e.preventDefault();civicPanel.open()
})
async function updateSquareMusic(){
  const p=state&&outsidePosition(),t=state?.town
  const available=!!(p&&Math.hypot(p.x-20,p.z-12)<13&&t?.music&&prefs.sound&&!document.hidden)
  $('#squareMusicListen').hidden=!available
  if(!available){if(squareListen||squareMusic.current)stopSquareMusic();return}
  squareMusic.setVolume((t.musicVolume??45)/100)
  $('#squareMusicListen').textContent=squareListen?'توقف موسیقی میدان':'موسیقی میدان'
  if(squareListen&&squareMusic.current!==t.music&&!squareLoading){squareLoading=true;try{if(!await squareMusic.play(t.music))stopSquareMusic()}catch{stopSquareMusic()}finally{squareLoading=false}}
}
$('#squareMusicListen').onclick=()=>{if(squareListen)stopSquareMusic();else squareListen=true;updateSquareMusic()}
setInterval(updateSquareMusic,700)
async function sync(){
  if(loading||doorSaving||visitChanging||busy)return
  loading=true
  const revision=doorRevision,civic=civicRevision
  try{
    const requested=activeHome
    const next=await api(hosted&&!state?'join':'state',{...(state?{home:activeHome??state.actor}:{}),...(hosted?{visible:!document.hidden}:{})})
    if(requested!==activeHome||revision!==doorRevision||doorSaving||civic!==civicRevision)return
    if(next.serverTime){syncTime(next.serverTime);delete next.serverTime}
    $('#townBlock').hidden=true;delete $('#townBlock').dataset.until
    if(next.setup){
      if(state&&next.renameRequired){location.reload();return}
      creating=true
      $('#account').hidden=false
      $('#start').hidden=$('#copyPlate').hidden=true
      $('#welcome').textContent=next.renameRequired?'نام کاربری قبلی مناسب نیست. نام جدید انتخاب کن؛ پلاک و هدیه‌ها محفوظ هستند.':next.previous?'نامت رو انتخاب کن. پلاک و هدیه‌هات حفظ می‌شن.':'نام و پلاکت برای همسایه‌ها دیده می‌شه.'
      $('#welcome').dataset.intro=$('#welcome').textContent
      if(next.previous||next.renameRequired){
        $('#nickname').value=next.previous||''
        $('#register').textContent='تأیید نام و ادامه'
      }
      return
    }
    if(!activeHome)activeHome=next.home??next.actor
    if(next.smoking&&next.smoking.rev===state?.smoking?.rev)next.smoking=state.smoking
    if(JSON.stringify(next)===JSON.stringify(state)){renderVisitControls();updateTownUI();return}
    if(!state){
      $('#account').hidden=true
      $('#start').hidden=$('#copyPlate').hidden=false
      $('#identity').hidden=!hosted
      $('#wardrobe').hidden=!hosted
      $('#routes').hidden=false
      $('#playersMenu').hidden=!hosted
      $('#start').disabled=false
      const copy=$('#copyPlate')
      const plate='پلاک '+next.actor.toLocaleString('fa')
      const address=(hosted?location.origin+' • ':'')+'آدرس من در یلدانه، '+next.homes[next.actor]+'، '+plate+' — توی ادارهٔ پست شمارهٔ پلاک رو جست‌وجو کن.'
      copy.disabled=false
      copy.textContent='کپی آدرس خانه • '+plate
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(address);copy.textContent='آدرس کپی شد • '+plate}
        catch{window.prompt('آدرس عمومی خانه رو کپی کن',address)}
      }
      $('#welcome').textContent='خانهٔ '+next.homes[next.actor]+' • '+plate+'\n'+(touch?'با شست چپ راه برو و با انگشت راست نگاه کن':'حرکت با WASD، نگاه با موس و مکث با Esc')
    }
    else if(next.ready&&!state.ready){play('yalda');note('یلدا رسید!')}
    else if(next.inbox.length>state.inbox.length){play('arrival');note('بسته توی صندوقه و نامه داره ستاره می‌شه!')}
    acceptState(next)
    refreshCinema()
    dressHands(appearance(next))
    $('#name').textContent=state.homes[state.actor]
    $('#plate').textContent=(state.mayor?'شهردار · ':'')+'پلاک '+state.actor.toLocaleString('fa')
    update(state);inventory();renderVisitControls();updateTownUI()
  }catch(err){
    if(revision!==doorRevision||doorSaving)return
    console.error(err.message)
    if(state&&activeHome!==state.actor&&(err.status===409||err.status===403)){
      const former=activeHome
      activeHome=state.actor
      try{
        const home=await api('state',{home:activeHome})
        acceptState(home)
        update(state)
        travel('home')
        renderVisitControls()
        note('اجازهٔ ورود به خانهٔ '+(state.homes[former]||'دوستت')+' پایان یافت.')
      }catch{}
    }
    if(!state&&err.detail?.code!=='TOWN_BLOCKED')$('#welcome').textContent=hosted?err.message:'با لینک کامل ترمینال وارد شو'
  }
  finally{loading=false}
}
function openCampMusic(){
  show('رادیوی شب‌نشینی','<div id="campTrackList" class="camp-track-list"></div><label>بلندی موسیقی<input id="campVolume" type="range" min="0" max="100" step="1"></label><p id="campMusicStatus" role="status"></p><button id="campMusicStop" type="button">توقف موسیقی</button>',null,null,'campMusic')
  const list=$('#campTrackList'),status=$('#campMusicStatus'),vol=$('#campVolume')
  function refresh(){
    status.textContent=music.current?'در حال پخش: '+TRACKS.find(t=>t.id===music.current).title:'موسیقی متوقف است.'
    for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.track===music.current))
  }
  for(const t of TRACKS){
    const b=document.createElement('button');b.type='button';b.dataset.track=t.id
    const title=document.createElement('strong'),detail=document.createElement('small')
    title.textContent=t.title;detail.textContent=t.detail;b.append(title,detail)
    b.onclick=async()=>{
      if(!prefs.sound){status.textContent='موسیقی را در تنظیمات فعال کن.';return}
      if(!campActivity('music')){status.textContent='به رادیو نزدیک‌تر شو.';return}
      status.textContent='در حال آماده‌سازی قطعه…'
      try{if(await music.play(t.id))refresh();else status.textContent='پخش شروع نشد.'}
      catch{status.textContent='پخش موسیقی در این مرورگر ممکن نشد.'}
    }
    list.append(b)
  }
  vol.value=Math.round(music.volume*100);vol.oninput=()=>music.setVolume(Number(vol.value)/100)
  $('#campMusicStop').onclick=()=>{music.stop();refresh()}
  refresh()
}
// Read locally; no account secrets or progress sent to the server.
function readingKey(id){return 'yaldane-reading:'+state.actor+':'+id}
function savedPage(book){try{return libraryPage(book,Number(localStorage.getItem(readingKey(book.id))??0))}catch{return 0}}
function openLibrary(id){
  if(communityLocation()?.room!=='library')return note('برای مطالعه وارد کتابخانه شو.')
  const book=libraryBook(id)
  if(!book){
    show('کتابخانهٔ هزار و یک شب','<p class="library-intro">هر جلد یک حکایت مستقل · برای خواندن انتخاب کن.</p><div id="libraryCatalog"></div>',null,null,'library-catalog')
    const shelf=$('#libraryCatalog')
    for(const item of LIBRARY_BOOKS){
      const b=document.createElement('button');b.type='button';b.className='library-cover';b.style.setProperty('--cover',item.color)
      const title=document.createElement('strong');title.textContent=item.title
      const series=document.createElement('small');series.textContent='هزار و یک شب'
      const progress=document.createElement('small');progress.textContent='صفحهٔ '+(savedPage(item)+1).toLocaleString('fa')+' از '+item.pages.length.toLocaleString('fa')
      b.append(series,title,progress);b.onclick=()=>openLibrary(item.id);shelf.append(b)
    }
    return
  }
  const actor=state.actor
  let page=savedPage(book)
  show(book.title,'<div class="library-reader" dir="rtl"><div class="library-edition">هزار و یک شب · بازگویی فارسی</div><article id="libraryText" tabindex="0"></article><div class="library-nav"><button type="button" id="libraryPrev">صفحهٔ قبل</button><b id="libraryPage" aria-live="polite"></b><button type="button" id="libraryNext">صفحهٔ بعد</button></div><div class="library-tools"><button type="button" id="libraryBack">فهرست کتاب‌ها</button><button type="button" id="librarySize">اندازهٔ متن</button></div><small class="library-credit">بازگویی آزاد از روایت کلاسیک؛ متن کامل ترجمهٔ تاریخی نیست.</small></div>',null,null,'library-reader')
  let size=17
  const render=()=>{
    page=libraryPage(book,page);$('#libraryText').textContent=book.pages[page];$('#libraryPage').textContent=(page+1).toLocaleString('fa')+' / '+book.pages.length.toLocaleString('fa')
    $('#libraryPrev').disabled=page===0;$('#libraryNext').disabled=page===book.pages.length-1
    try{if(state?.actor===actor)localStorage.setItem(readingKey(book.id),String(page))}catch{}
    dialogContent.scrollTop=0
  }
  $('#libraryPrev').onclick=()=>{page--;render()};$('#libraryNext').onclick=()=>{page++;render()}
  $('#libraryBack').onclick=()=>openLibrary();$('#librarySize').onclick=()=>{size=size===17?20:size===20?23:17;$('#libraryText').style.fontSize=size+'px'}
  const source=document.createElement('a');source.href=book.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent='منبع روایت کلاسیک';source.className='library-source';dialogContent.querySelector('.library-credit').after(source)
  render()
}
async function use(kind){
  if(!state||dialog.open)return
  const [type,id]=kind.split(':')
  if(type==='cinema'&&state.town?.cinema?.file&&!state.mayor&&state.town.cinema.started){if(theaterVideo){theaterVideo.muted=!prefs.sound;void theaterVideo.play().catch(()=>note('برای پخش دوباره روی پرده بزن.'))}return}
  if(type==='cinema')return openCinema()
  if(type==='entry'||type==='walkEntry'){
    const target=Number(id)
    if(target===state.actor&&Number(state.home??state.actor)===state.actor)return use('door')
    if(type==='walkEntry')return enterVisit(target)
    return note(state.doors?.[target]?'از در باز عبور کن.':'در خانه بسته است.')
  }
  if(type==='walkLeave')return leaveVisit(true)
  if(type==='libraryBook')return openLibrary(id)
  if(type==='libraryCatalog')return openLibrary()
  if(type==='communityLift'){
    if(!communityLiftAvailable())return note('به آسانسور نزدیک شو و ابتدا بلند شو.')
    show('آسانسور خانهٔ انار','<div class="community-floor-list">'+COMMUNITY_FLOORS.map((name,i)=>'<label class="card"><input type="radio" name="floor" value="'+i+'" '+(i===(communityLocation()?.floor??0)?'checked':'')+'><strong>'+['همکف','طبقهٔ اول','پشت‌بام'][i]+'</strong><small>'+name+'</small></label>').join('')+'</div>','رفتن به طبقه',async f=>{if(!communityGoFloor(Number(f.get('floor'))))throw Error('به آسانسور نزدیک‌تر شو.')})
    return
  }
  if(type==='communityNotice'){
    show('تابلوی اعلانات','<div id="communityNoticeText" class="community-notice"></div>',null,null)
    const el=$('#communityNoticeText');el.textContent=state.town?.notice?.text||'به خانهٔ انار خوش آمدید! اطلاعیهٔ جدیدی نیست.';return
  }
  if(type==='communityMayor'){if(state.mayor===true&&state.actor===101)civicPanel.open();else note('این دفتر مخصوص شهردار است.');return}
  if(type==='campSeat'){
    const isNew=id.startsWith('yalda-')||id.startsWith('community-')||id.startsWith('home-sofa-')
    if((hosted||isNew)&&requestCampSeat(id)){
      if(isNew)return note('برای بلند شدن حرکت کن.')
      return note('در حال رزرو جای نشستن…')
    }
    return note(isNew?'صندلی پره یا باید نزدیک‌تر بشی و اول بلند شی.':'به صندلی نزدیک‌تر شو یا ابتدا بلند شو.')
  }
  if(type==='campActivity'){
    if(id==='music'){if(campActivity(id))openCampMusic();else note('به رادیو نزدیک‌تر شو.');return}
    if(id==='snowman'&&campActivity(id)&&!busy){
      const stage=snowStage()
      if(stage===3)return note('آدم‌برفی آماده‌ست! نیم ساعت بعد از ساخت آب می‌شه.')
      busy=true
      try{
        const {snowman}=await api('snowman',{stage})
        setBuildState(snowman)
        play('snow')
        note(['برای ساختن دوباره بزن','پایه آماده شد؛ حالا تنه رو بساز','فقط سر و کلاه مونده','آدم‌برفی کمپ کامل شد!'][snowman.stage])
      }catch{note('ساخت آدم‌برفی ذخیره نشد. دوباره بزن.')}
      finally{busy=false}
    }
    else note('به وسیله نزدیک‌تر شو یا صبر کن.')
    return
  }
  kind=type
  if(id && !held){active=id;inventory()}
  const {mine,inbox,ready,actor,homes}=state
  const r=inbox.find(x=>x.id===(id||active))
  if(delivery.placing){
    if(kind==='cancel')return placing(false)
    if(kind!=='slot'||busy)return
    const slot=delivery.slot
    if(delivery.occupied(slot))return note('این جا پره')
    busy=true;doorRevision++;note('در حال ثبت جای هدیه…')
    try{
      const result=await api('place',{id:r.id,slot});if(result.error)throw Error(result.error)
      placing(false);held=false;delivery.carry(null);patchInbox(r.id,{slot});play('place');inventory();note('هدیه روی طاقچه قرار گرفت.')
    }catch{note('جای دیگه‌ای انتخاب کن')}
    finally{doorRevision++;busy=false;void sync()}
    return
  }
  if(held && id && id!==active && kind==='gift')return note('اول هدیهٔ توی دستت رو بذار')
  if(kind==='sit'){play('sit');return note('برای بلند شدن حرکت کن')}
  if(kind==='sugar'){play('sugar');return note('یه حبه قند برای چای')}
  if(kind==='seeds'){play('bowl');return note(table.pouring?'دارم پیاله رو پر می‌کنم…':'انار دون‌شده، نوش جان!')}
  if(kind==='tea'){play('glass');return note('چای داغ، نوش جان!')}
  if(Object.hasOwn(stores,kind)||kind==='fridge')return foodMenu(kind)
  if(Object.hasOwn(groceries,kind))return note(groceries[kind][0]+'، نوش جان!')
  if(kind==='hafez'){play('book');return}
  if(['melon','anar','orange','nuts','cake'].includes(kind)){
    play('pick')
    return note('نوش جان!')
  }
  if(kind==='stove'){
    const on=table.fire.toggle()
    play(on?'heaterOn':'heaterOff')
    return note(on?'بخاری روشن شد':'بخاری خاموش شد')
  }
  if(kind==='cat'){life.wake();play('cat');return}
  if(kind==='inventory'){play('bag');return bag()}
  if(kind==='box'){play('mailbox');return mailbox()}
  if(kind==='theme'){
    const current=homeTheme(state.themes[actor]).id
    const samples=HOME_THEMES.map(({id,name,palette:[a,c,wall,timber]})=>
      '<label class="card theme-card"><input type="radio" name="theme" value="'+id+'" '+(current===id?'checked':'')+'><svg viewBox="0 0 120 76" aria-hidden="true"><path fill="'+timber+'" d="M10 10h100v53H10z"/><path fill="'+wall+'" d="M15 15h90v34H15z"/><path fill="'+timber+'" d="m15 49 90 0 10 18H5z"/><path fill="'+c+'" d="M48 18h24v22H48z"/><path fill="#f3d9a0" d="M52 22h7v7h-7zm9 0h7v7h-7zm-9 10h7v5h-7zm9 0h7v5h-7z"/><path fill="'+a+'" d="M18 45h29v11H18zm55 0h29v11H73zM41 57h38l5 8H36z"/><path fill="'+c+'" d="M46 50h28v8H46z"/><path fill="#e1ae6f" d="M20 43h8v3h-8zm72 0h8v3h-8z"/></svg><strong>'+name+'</strong><div class="theme-swatches">'+[a,c,wall,timber].map(t=>'<em style="background:'+t+'"></em>').join('')+'</div></label>').join('')
    show('خانهٔ رنگ','<p class="theme-intro">۱۶ پالت برای نمای بیرونی و بخش‌های رنگی دکور خانه؛ تم فعلی: '+HOME_THEMES[current].name+'</p><div class="theme-gallery">'+samples+'</div>','اعمال رنگ خانه',async f=>{
      const selected=f.get('theme'),theme=Number(selected);if(selected==null||!validHomeTheme(theme))throw Error('یک تم معتبر انتخاب کن.')
      await api('theme',{theme});play('theme');note('رنگ خانه: '+HOME_THEMES[theme].name)
    })
    return
  }
  if(kind==='door'||kind==='window'){
    if(kind==='door'&&Number(state.home??state.actor)!==state.actor)return note(state.doorOpen?'از در عبور کن.':'از صاحب خانه بخواه در را باز کند.')
    if(kind==='door'&&busy)return note('در حال ثبت عملیات قبلی؛ دوباره امتحان کن.')
    const open=toggle(kind)
    if(open==null)return note('یک قدم از در فاصله بگیر')
    play(kind+(open?'Open':'Close'))
    if(kind==='door'){
      state.doorOpen=open
      desiredDoor=open
      void flushDoor()
    }
    return note(names[kind]+(open?' باز شد':' بسته شد'))
  }
  if(kind==='shop'){
    if(!ready&&mine&&!mine.posted)return confirmRecall(mine.id,null,'بستهٔ آماده')
    if(state.sent.length&&state.sent.length>=Object.keys(homes).length-1)return note('برای همهٔ همسایه‌ها نامه فرستادی')
    if(ready||(mine&&!mine.posted))return note(ready?'ارسال آزمایشی به پایان رسید':mine.posted?'بسته ارسال شده':'بسته آماده است، به پست برو')
    const id=crypto.randomUUID()
    show('هدیه‌سرا',shop(),'ببند و کادو کن',async f=>{
      await api('prepare',{id,body:f.get('body'),design:+f.get('design'),gift:+f.get('gift')})
      play('wrap');note('حالا بسته رو به پست ببر')
    })
    const preview=()=>{
      const n=+form.elements.gift.value
      $('.chosen b').textContent=titles[n]
      $('.chosen .art').style.backgroundPosition=n%5*25+'% '+Math.floor(n/5)*100/3+'%'
    }
    $('.gallery').onchange=preview
    preview()
  }
  if(kind==='post'){
    if(hosted&&Object.keys(homes).length===1)return note('آدرس خانه رو از منوی مکث برای دوستت بفرست تا وارد کوچه بشه.')
    if(!mine||mine.posted||ready)return note(!mine?'اول در هدیه‌سرا بسته بساز':mine.posted?'قبلاً ارسال شده':'زمان ارسال تمام شده')
    const addresses=Object.keys(homes).filter(n=>+n!==actor)
    show('بسته برای کیه؟','<input id="findHome" placeholder="نام یا شمارهٔ پلاک" aria-label="جست‌وجوی خانه" autocomplete="off"><p id="matches">برای هر دوست یک نامه و یک هدیه می‌تونی بفرستی.</p><div class="addresses">'+addresses.map(n=>
      '<label class="card"><input required type="radio" name="to" value="'+n+'" '+(state.sent.includes(+n)?'disabled':'')+'><strong></strong><small>پلاک '+Number(n).toLocaleString('fa')+(state.sent.includes(+n)?' • ارسال شده':'')+'</small></label>').join('')+'</div>','تحویل به پست',async f=>{
      const address=Number(f.get('to').replace(/[۰-۹]/g,n=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
      if(!homes[address] || address===actor)throw Error('این آدرس معتبر نیست. بسته پیش توست.')
      await api('post',{id:mine.id,to:address})
      play('stamp');note('نامه به آسمان '+homes[address]+' رسید')
    })
    const cards=[...dialogContent.querySelectorAll('.addresses .card')]
    cards.forEach((card,i)=>card.querySelector('strong').textContent=homes[addresses[i]])
    const normalize=s=>s.trim().replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15).replace(/ي/g,'ی').replace(/ك/g,'ک')
    const refresh=()=>{
      const q=normalize($('#findHome').value).replace(/^پلاک */,'')
      const visible=cards.filter((card,i)=>{
        const id=addresses[i]
        card.hidden=!!q && id!==q && !normalize(homes[id]).includes(q)
        if(card.hidden)card.querySelector('input').checked=false
        return !card.hidden
      })
      $('#matches').textContent=visible.length?'برای هر دوست یک نامه و یک هدیه می‌تونی بفرستی.':'خانه‌ای پیدا نشد. پلاک رو از دوستت بپرس.'
      $('#submit').disabled=!$('.addresses input:checked')
    }
    $('#findHome').oninput=refresh
    $('.addresses').onchange=refresh
    refresh()
  }
  if(kind==='letter'&&r){
    if(!ready){play('star');return note('ستارهٔ '+homes[r.sender]+' • شب یلدا باز می‌شه')}
    try{
      const data=await api('read',{id:r.id})
      play('letter')
      show('نامه‌ای از '+homes[r.sender],'<p class="paper"></p>')
      dialogContent.querySelector('p.paper').textContent=data.body
    }catch{note('نامه فعلاً در دسترس نیست')}
  }
  if((kind==='gift'||kind==='pickup')&&r){
    if(!r.collected)return note('اول بسته رو از صندوق کنار در بگیر')
    if(!r.opened && kind==='gift')return openGift(r)
    if(busy)return note('در حال ثبت هدیه…')
    if(handsFull())return note('اول دستت را خالی کن')
    play('pick');active=r.id;held=true;delivery.carry(r.id);inventory();note('به یکی از دو طاقچه نزدیک شو و روش بزن')
  }
  if(kind==='shelf'||kind==='left'){
    if(!r)return note('هنوز هدیه‌ای نرسیده')
    if(seated())return note('اول از روی مبل بلند شو')
    if(!['shelf','left'].includes(near()))return note('به طاقچه نزدیک‌تر شو')
    if(!held)return note('اول هدیه‌ات رو بردار')
    placing(true)
    note('روی جای دلخواه بزن یا با فلش‌ها انتخاب کن و Enter بزن')
  }
}
$('canvas').addEventListener('use',e=>use(e.detail))
// Accessible owner-only control bypasses decorative mesh raycasts on all devices.
const ownDoorButton=$('#ownDoorButton')
function refreshOwnDoor(){
  const available=!!state&&Number(state.home??state.actor)===state.actor&&$('#menu').hidden&&!document.querySelector('dialog[open]')&&ownDoorAccess()
  if(ownDoorButton.hidden===available)ownDoorButton.hidden=!available
  if(available){const label=state.doorOpen?'بستن در خانه‌ام':'باز کردن در خانه‌ام';if(ownDoorButton.textContent!==label)ownDoorButton.textContent=label;if(ownDoorButton.disabled)ownDoorButton.disabled=false}
}
ownDoorButton.onclick=()=>{if(ownDoorAccess()&&state?.actor===Number(state.home??state.actor))use('door')}
setInterval(refreshOwnDoor,200)
const liftButton=$('#communityLiftButton'),hallHint=$('#communityHallHint'),libraryButton=$('#communityLibraryButton')
libraryButton.onclick=()=>use('libraryCatalog')
liftButton.onclick=()=>use('communityLift')
setInterval(()=>{const loc=state&&$('#menu').hidden&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('photo')?communityLocation():null;liftButton.hidden=!loc||!communityLiftAvailable();libraryButton.hidden=loc?.room!=='library';hallHint.hidden=!loc;if(loc){hallHint.textContent=loc.room==='library'?'کتابخانه · روی کتاب‌ها بزن یا فهرست را باز کن':loc.room==='tea'?'چایخانه · روی استکان یا قند بزن':loc.room==='event'?'اتاق رویداد · برای نشستن روی صندلی بزن؛ سن از سمت راهرو پله دارد':['همکف','طبقهٔ اول','پشت‌بام'][loc.floor]+' · '+(loc.floor===2?'میزهای دورهمی · برای نشستن روی صندلی بزن':'آسانسور در انتهای راهروی مرکزی')}},200)
$('#act').onclick=()=>use('slot')
window.addEventListener('hashchange',()=>location.reload())
installHomeEditor({getState:()=>state,allowed:()=>hosted&&!!state&&state.home===state.actor&&canEditHome(),preview:previewHomeDecor,getDecor:homePreviewDecor,save:async input=>{civicRevision++;try{return await api('saveHomeLayout',input)}finally{civicRevision++}},committed:layout=>{if(state&&state.home===state.actor){state={...state,homeLayout:layout};update(state)}},unlock:unlockForUI,lock,note})
await sync()
setInterval(()=>{if(!document.hidden&&!creating)sync()},hosted?6000:1100)
if(hosted){
  // The final best-effort renewal records the actual departure. Abrupt
  // disconnects still expire on the server after the last successful heartbeat.
  const finalHeartbeat=()=>{
    if(!token||!state?.doors?.[state.actor])return
    fetch('/api/game',{method:'POST',keepalive:true,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'doorHeartbeat',visible:true})}).catch(()=>{})
  }
  window.addEventListener('pagehide',finalHeartbeat)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)finalHeartbeat()
    else if(!creating)sync()
  })
}

const verses=[
  ['یوسف گمگشته بازآید به کنعان غم مخور','کلبهٔ احزان شود روزی گلستان غم مخور','اگر از کسی دور افتادی، امشب برایش چند خط بنویس.'],
  ['درخت دوستی بنشان که کام دل به بار آرد','نهال دشمنی برکن که رنج بی‌شمار آرد','با یک احوال‌پرسی ساده برای آشتی پیش‌قدم شو.'],
  ['بر سر آنم که گر ز دست برآید','دست به کاری زنم که غصه سر آید','کاری را که به فردا می‌اندازی با یک قدم کوچک شروع کن.'],
  ['سال‌ها دل طلب جام جم از ما می‌کرد','وان چه خود داشت ز بیگانه تمنا می‌کرد','پیش از جست‌وجوی راهی تازه، به تجربه‌های خودت برگرد.'],
  ['بیا تا گل برافشانیم و می در ساغر اندازیم','فلک را سقف بشکافیم و طرحی نو دراندازیم','وقتشه ایده‌ای رو که توی دلت نگه داشتی با دوستی در میون بذاری.'],
  ['دوش دیدم که ملائک در میخانه زدند','گل آدم بسرشتند و به پیمانه زدند','به خودت اجازهٔ اشتباه بده و دوباره امتحان کن.']
]
let lastVerse=-1
function fortune(){
  show('فال حافظ','<div class="fal"><p>چشم‌هات رو ببند و نیت کن…</p><button class="primary" type="button">دیوان رو باز کن</button></div>')
  $('.fal button').onclick=()=>{
    const i=lastVerse<0?Math.floor(Math.random()*verses.length):(lastVerse+1+Math.floor(Math.random()*(verses.length-1)))%verses.length
    lastVerse=i
    const [a,b,meaning]=verses[i]
    $('.fal').innerHTML='<div>❖</div><strong>'+a+'<br>'+b+'</strong><p>برداشت از فال</p>'+meaning
    play('pages')
  }
}
document.addEventListener('fortune',()=>{
  if(dialog.open)dialog.addEventListener('close',fortune,{once:true})
  else fortune()
})

document.addEventListener('bowlReady',()=>{play('bowl');note('پیاله پر شد! برای خوردن روش بزن')})
document.addEventListener('bite',e=>play(e.detail))

document.addEventListener('teaDrop',()=>play('drop'))

async function visit(destination){
  if(!state||busy)return
  if(state.home!==state.actor){
    await leaveVisit()
    if(state.home!==state.actor)return
  }
  const target=Number(destination)
  if(destination!=='home'&&destination!=='square'&&destination!=='community'&&(!Number.isSafeInteger(target)||!state.homes[target])){
    $('#routeNote').textContent='پلاک پیدا نشد.'
    return
  }
  if(!travel(destination==='community'?'community':destination==='square'?'square':destination==='home'||target===state.actor?'home':String(target))){
    $('#routeNote').textContent='مقصد پیدا نشد یا هنوز مشغول کاری هستی.'
    return
  }
  $('#routes').open=false
  $('#routeNote').textContent=''
  $('#start').click()
}
$('#squareRoute').onclick=()=>visit('square')
$('#communityRoute').onclick=()=>visit('community')
$('#homeRoute').onclick=()=>visit('home')
$('#insideHomeRoute').onclick=async()=>{
  if(!state||busy)return note('چند لحظه بعد دوباره امتحان کن.')
  if(state.home!==state.actor){await leaveVisit();if(!state||state.home!==state.actor)return}
  if(!restoreOwnInterior()){ $('#routeNote').textContent='اول فعالیت فعلی رو تمام کن.';return }
  $('#routes').open=false;$('#routeNote').textContent='';$('#start').click();note('به داخل خانهٔ خودت برگشتی.')
}
$('#goRoute').onclick=()=>visit($('#routePlate').value.trim().replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15).replace(/[^0-9]/g,''))

/* SVG icons from https://github.com/lucide-icons/lucide/tree/0.468.0/icons
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
*/
const lucideIcons=Object.freeze({film:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 4v16M18 4v16M2 9h4m12 0h4M2 15h4m12 0h4"/><path fill="currentColor" stroke="none" d="M10 8v8l6-4z"/></svg>',"car-front":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\" />\n  <path d=\"M7 14h.01\" />\n  <path d=\"M17 14h.01\" />\n  <rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\" />\n  <path d=\"M5 18v2\" />\n  <path d=\"M19 18v2\" />\n</svg>","house":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n</svg>","map-pin":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" />\n  <circle cx=\"12\" cy=\"10\" r=\"3\" />\n</svg>","tent-tree":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"4\" cy=\"4\" r=\"2\" />\n  <path d=\"m14 5 3-3 3 3\" />\n  <path d=\"m14 10 3-3 3 3\" />\n  <path d=\"M17 14V2\" />\n  <path d=\"M17 14H7l-5 8h20Z\" />\n  <path d=\"M8 14v8\" />\n  <path d=\"m9 14 5 8\" />\n</svg>","search":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />\n  <path d=\"m21 21-4.3-4.3\" />\n</svg>","x":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />\n</svg>","users-round":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M18 21a8 8 0 0 0-16 0\" />\n  <circle cx=\"10\" cy=\"8\" r=\"5\" />\n  <path d=\"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3\" />\n</svg>","map-pin-house":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 22a1 1 0 0 1-1-1v-4a1 1 0 0 1 .445-.832l3-2a1 1 0 0 1 1.11 0l3 2A1 1 0 0 1 22 17v4a1 1 0 0 1-1 1z\" />\n  <path d=\"M18 10a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 .601.2\" />\n  <path d=\"M18 22v-3\" />\n  <circle cx=\"10\" cy=\"10\" r=\"3\" />\n</svg>","refresh-cw":"<svg aria-hidden=\"true\" focusable=\"false\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n  <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" />\n  <path d=\"M8 16H3v5\" />\n</svg>"})
// An explicit selection/confirmation flow; names always enter the DOM as text.
const phone=$('#taxiPhone'),phoneSearch=$('#taxiSearch'),phoneList=$('#taxiDestinations')
let taxiSelection=null
const normalizeTaxi=s=>String(s).trim().toLowerCase().replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)&15)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ')
const taxiNumber=n=>Math.round(n).toLocaleString('fa')
function taxiChoices(){
  if(!state)return []
  return [{id:'home',name:'خانهٔ من',detail:'پلاک '+state.actor,icon:'house',quick:true},
    {id:'square',name:'میدان انار',detail:'مرکز کوچه',icon:'map-pin',quick:true},
    {id:'community',name:'خانهٔ انار',detail:'خانهٔ همگانی · سه تراز',icon:'users-round',quick:true},
    {id:'cinema',name:'سینما مهتاب',detail:'انتهای غربی کوچه · بعد از کمپ',icon:'film',quick:true},
    ...CAMPS.map(c=>({id:'camp:'+c.id,name:c.name,detail:'دورهمی یلدایی',icon:'tent-tree',quick:true})),
    ...Object.entries(state.homes).filter(([id])=>Number(id)!==Number(state.actor)).map(([id,name])=>({id,name,detail:'پلاک '+id,icon:'map-pin-house'}))]
}
function drawTaxiPreview(preview){
  const road=$('#taxiMapRoad'),line=$('#taxiMapLine'),from=$('#taxiMapFrom'),to=$('#taxiMapTo')
  if(!preview){
    road.setAttribute('d','M15 57H305');line.setAttribute('d','')
    from.setAttribute('cx','30');from.setAttribute('cy','57');to.setAttribute('visibility','hidden');return
  }
  const span=Math.max(12,Math.abs(preview.to-preview.from)),mid=(preview.from+preview.to)/2
  const x=p=>160+(p.x-mid)*266/span,y=p=>56+(p.z-8)*14
  const d=preview.points.map((p,i)=>(i?'L':'M')+x(p).toFixed(2)+' '+y(p).toFixed(2)).join(' ')
  road.setAttribute('d',preview.distance<.05?'M15 56H305':d)
  line.setAttribute('d',d)
  const p=preview.points[0],q=preview.points.at(-1)
  from.setAttribute('cx',x(p));from.setAttribute('cy',y(p))
  to.removeAttribute('hidden');to.setAttribute('visibility','visible');to.setAttribute('cx',x(q));to.setAttribute('cy',y(q))
}
function refreshTaxiSelection(){
  const quote=taxiQuote(taxiSelection?.id),preview=quote.preview,info=taxiInfo()
  $('#taxiSelected').textContent=info?'سفر به '+info.label:taxiSelection?.name??'هنوز مقصدی انتخاب نشده'
  $('#taxiDistance').textContent=preview?taxiNumber(preview.distance)+' واحد':'—'
  $('#taxiDuration').textContent=preview?taxiNumber(preview.seconds)+' ثانیه':'—'
  $('#taxiConfirm').disabled=!info&&(!taxiSelection||!preview||!!quote.reason)
  $('#taxiConfirm').textContent=info?'برگشت به سفر':taxiSelection?'درخواست تاکسی':'انتخاب مقصد'
  $('#taxiPhoneNote').textContent=info?'سفر در حال انجام است؛ از کنترل‌های سفر استفاده کن.':quote.reason||(!taxiSelection?'از مقصدهای زیر یکی را انتخاب کن.':'مسیر را بررسی و درخواست را تأیید کن.')
  drawTaxiPreview(preview)
  for(const btn of phone.querySelectorAll('[data-destination]'))btn.setAttribute('aria-pressed',String(btn.dataset.destination===taxiSelection?.id))
}
function renderTaxiDestinations(){
  if(!state)return
  const choices=taxiChoices(),query=normalizeTaxi(phoneSearch.value)
  const filtered=choices.filter(c=>query.split(' ').every(word=>normalizeTaxi(c.name+' '+c.detail).includes(word)))
  const quick=$('#taxiQuick')
  phoneList.replaceChildren();quick.replaceChildren()
  function card(c){
    const button=document.createElement('button'),icon=document.createElement('div'),text=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small')
    button.type='button';button.dataset.destination=c.id;button.className='taxi-destination'
    icon.className='taxi-dest-icon';icon.innerHTML=lucideIcons[c.icon]||lucideIcons.house;icon.setAttribute('aria-hidden','true')
    text.className='taxi-dest-copy';name.textContent=c.name;meta.textContent=c.detail;text.append(name,meta)
    button.append(icon,text);button.onclick=()=>{taxiSelection=c;refreshTaxiSelection()}
    return button
  }
  for(const c of choices.filter(c=>c.quick))quick.append(card(c))
  const houses=filtered.filter(c=>!c.quick)
  $('#taxiResultCount').textContent=taxiNumber(houses.length)
  for(const c of houses.slice(0,80))phoneList.append(card(c))
  if(!houses.length){const p=document.createElement('p');p.className='taxi-empty';p.textContent='خانه‌ای با این نام یا پلاک پیدا نشد.';phoneList.append(p)}
  if(houses.length>80){const p=document.createElement('p');p.className='taxi-empty';p.textContent='برای خانه‌های بیشتر نام یا پلاک را جست‌وجو کن.';phoneList.append(p)}
  refreshTaxiSelection()
}
$('#taxiPhoneButton').onclick=()=>{
  if(!state||paused()||dialog.open||phone.open||delivery.placing)return
  taxiSelection=null;phoneSearch.value=''
  renderTaxiDestinations()
  unlockForUI();phone.showModal()
}
phoneSearch.oninput=renderTaxiDestinations
$('#taxiConfirm').onclick=()=>{
  if(taxiInfo()){phone.close();return}
  if(!taxiSelection)return
  if(!taxiRequest(taxiSelection.id,taxiSelection.name)){refreshTaxiSelection();return}
  phone.close();note('درخواست ثبت شد؛ تاکسی در راهه.')
}
$('#taxiPhoneClose').onclick=()=>phone.close()
phone.addEventListener('close',()=>{taxiSelection=null;lock()})
// Refresh only while the player directory is visible.
const playersMenu=$('#playersMenu'),playersList=$('#playersList'),playersSearch=$('#playersSearch')
let directory=null,directoryLoading=false,directoryOnlineOnly=false,directoryGeneration=0
function directoryVisible(){return playersMenu.open&&!$('#menu').hidden&&!document.hidden}
function renderDirectory(){
  $('#playersAll').setAttribute('aria-pressed',String(!directoryOnlineOnly))
  $('#playersOnlyOnline').setAttribute('aria-pressed',String(directoryOnlineOnly))
  playersList.replaceChildren()
  if(!directory)return
  $('#playersOnline').textContent=taxiNumber(directory.onlineCount)
  $('#playersTotal').textContent=taxiNumber(directory.total)
  const q=normalizeTaxi(playersSearch.value)
  const filtered=directory.players.filter(p=>(!directoryOnlineOnly||p.online)&&q.split(' ').every(word=>normalizeTaxi(p.name+' '+p.actor).includes(word)))
  for(const p of filtered){
    const row=document.createElement('div'),avatar=document.createElement('div'),copy=document.createElement('div'),name=document.createElement('strong'),plate=document.createElement('small'),status=document.createElement('span')
    row.className='player-row';avatar.className='player-avatar';avatar.textContent=Array.from(p.name)[0]||'؟';avatar.setAttribute('aria-hidden','true')
    copy.className='player-copy';name.textContent=p.name+(p.actor===state?.actor?' (من)':'');plate.textContent='پلاک '+taxiNumber(p.actor);copy.append(name,plate)
    status.className='player-status';status.dataset.online=String(p.online);status.textContent=p.online?'آنلاین':'آفلاین'
    row.append(avatar,copy,status);playersList.append(row)
  }
  if(!filtered.length){const p=document.createElement('p');p.className='players-empty';p.textContent='بازیکنی با این فیلتر پیدا نشد.';playersList.append(p)}
}
async function refreshDirectory(){
  if(!hosted||!state||!directoryVisible()||directoryLoading)return
  const generation=directoryGeneration
  directoryLoading=true;$('#playersRefresh').disabled=true
  try{
    const next=await api('playerDirectory')
    if(generation!==directoryGeneration||!directoryVisible())return
    if(!Array.isArray(next.players)||!Number.isInteger(next.total)||!Number.isInteger(next.onlineCount))throw Error('directory')
    directory=next;renderDirectory()
    $('#playersStatus').textContent='به‌روز شد.'
  }catch{
    if(generation===directoryGeneration&&directoryVisible()){
      directory=null;playersList.replaceChildren();$('#playersOnline').textContent=$('#playersTotal').textContent='—'
      $('#playersStatus').textContent='فهرست دریافت نشد؛ دوباره تلاش کن.'
    }
  }finally{
    directoryLoading=false;$('#playersRefresh').disabled=false
    if(generation!==directoryGeneration&&directoryVisible())refreshDirectory()
  }
}
playersMenu.addEventListener('toggle',()=>{
  directoryGeneration++
  if(playersMenu.open){
    directory=null;playersSearch.value='';directoryOnlineOnly=false
    $('#playersOnline').textContent=$('#playersTotal').textContent='—'
    $('#playersStatus').textContent='در حال دریافت فهرست…'
    renderDirectory();refreshDirectory()
  }
})
playersSearch.oninput=renderDirectory
$('#playersAll').onclick=()=>{directoryOnlineOnly=false;renderDirectory()}
$('#playersOnlyOnline').onclick=()=>{directoryOnlineOnly=true;renderDirectory()}
$('#playersRefresh').onclick=refreshDirectory
setInterval(refreshDirectory,5000)
document.addEventListener('taxiNote',e=>note(e.detail))
$('#taxiBoard').onclick=()=>{if(!taxiAction('board'))note('به در تاکسی نزدیک‌تر شو و دوباره بزن.');lock()}
$('#taxiExit').onclick=()=>{taxiAction('exit');lock()}
$('#taxiCancel').onclick=()=>{taxiAction('cancel');lock()}
const taxiLabels={approaching:'تاکسی در راه است',waiting:'تاکسی منتظر توست',boarding:'در حال سوار شدن',riding:'در مسیر',arrived:'به مقصد رسیدی',exiting:'در حال پیاده شدن'}
setInterval(()=>{
  const info=taxiInfo(),hud=$('#taxiStatus')
  hud.hidden=!info
  if(!info)return
  $('#taxiStatusLabel').textContent=(taxiLabels[info.phase]||'سفر')+' · '+info.label
  $('#taxiRemaining').textContent=['approaching','riding'].includes(info.phase)?Math.ceil(info.remaining).toLocaleString('fa')+' واحد باقی‌مانده':''
  $('#taxiProgress').value=info.progress
  $('#taxiBoard').hidden=info.phase!=='waiting'
  $('#taxiExit').hidden=info.phase!=='arrived'
  $('#taxiCancel').hidden=!['approaching','waiting'].includes(info.phase)
},150)

if(hosted){
  let active=false,busy=false,last=0,chat=null,jump=false,lastChat=-Infinity,scope=null,lastSent=-Infinity,lastPosition=null
  const seen=new Set()
  const chatPanel=$('#chatPanel'),chatList=$('#chatList'),chatInput=$('#chatInput'),chatSend=$('#chatSend'),chatStatus=$('#chatStatus'),chatBadge=$('#chatUnread')
  let history=[],historyAll=false,unread=0,historyKey=null,historySaved=true
  try{
    const key=await deviceToken()
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
    historyKey='alley-chat-v1:'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
    history=readChatHistory(localStorage,historyKey)
  }catch{historySaved=false}
  const scopeName=loc=>loc==='street'?'کوچه':typeof loc==='string'&&/^community:[0-2]$/.test(loc)?'خانهٔ انار · '+COMMUNITY_FLOORS[Number(loc.at(-1))]:loc!=null?'خانهٔ '+(state?.homes?.[loc]||Number(loc).toLocaleString('fa')):'گفت‌وگو'
  function renderHistory(forceBottom=false){
    const atBottom=chatList.scrollHeight-chatList.scrollTop-chatList.clientHeight<60
    const top=chatList.scrollTop
    chatList.replaceChildren()
    const items=history.filter(m=>historyAll||m.scope===scope)
    if(!items.length){const empty=document.createElement('p');empty.className='chat-empty';empty.textContent='هنوز پیامی اینجا ذخیره نشده.';chatList.append(empty)}
    for(const m of items){
      const bubble=document.createElement('div')
      bubble.className='chat-bubble'+(m.actor===state?.actor?' mine':'')
      const meta=document.createElement('div');meta.className='chat-meta'
      const name=document.createElement('strong');name.textContent=m.actor===state?.actor?'من':m.name
      const time=document.createElement('time');time.dateTime=new Date(m.at).toISOString()
      time.textContent=new Date(m.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})
      meta.append(name,time)
      if(historyAll){const place=document.createElement('small');place.textContent=scopeName(m.scope);meta.append(place)}
      const body=document.createElement('div');body.className='chat-message';body.dir='auto';body.textContent=m.text
      bubble.append(meta,body);chatList.append(bubble)
    }
    chatList.scrollTop=forceBottom||atBottom?chatList.scrollHeight:top
    $('#chatRoom').textContent=scopeName(scope)
    $('#chatAll').setAttribute('aria-pressed',String(historyAll))
    $('#chatAll').textContent=historyAll?'همین محیط':'همهٔ پیام‌های من'
    $('#chatStorageNote').textContent=historySaved?'تا ۳۰۰ پیام روی همین مرورگر ذخیره می‌شن.':'ذخیرهٔ مرورگر در دسترس نیست؛ پیام‌ها ممکنه با خروج از بازی پاک بشن.'
  }
  function updateUnread(){
    chatBadge.hidden=!unread
    chatBadge.textContent=unread>99?'۹۹+':unread.toLocaleString('fa')
  }
  function rememberMessage(message){
    const existed=history.some(m=>m.actor===message.actor&&m.scope===message.scope&&(message.id?m.id===message.id:m.at===message.at))
    if(existed)return false
    history=mergeChatHistory(history,[message])
    if(historyKey){try{const result=saveChatHistory(localStorage,historyKey,history);history=result.messages;historySaved=result.saved}catch{historySaved=false}}
    if(chatPanel.open)renderHistory(message.actor===state?.actor)
    else if(message.actor!==state?.actor){unread++;updateUnread()}
    return true
  }
  window.addEventListener('storage',e=>{
    if(historyKey&&e.key===historyKey){history=mergeChatHistory(history,readChatHistory(localStorage,historyKey));if(chatPanel.open)renderHistory()}
  })
  const waiting=[],failed=[]
  const recover=document.createElement('button')
  recover.type='button'
  recover.hidden=true
  chatStatus.after(recover)
  function updateComposer(message){
    const count=waiting.length+Number(!!chat)
    const tail=waiting.at(-1)||chat
    if(tail&&chatPanel.open){
      chatStatus.title=tail.text
    }else chatStatus.removeAttribute('title')
    chatSend.disabled=!chatInput.value.trim()||scope==null||count>=8
    $('#chatCount').textContent=chatInput.value.length.toLocaleString('fa')+' / ۱۴۰'
    recover.hidden=!failed.length
    recover.textContent='بازیابی ('+failed.length.toLocaleString('fa')+')'
    if(count>=8)chatStatus.textContent='صف پره، متن بعدی رو نگه دار'
    else if(count)chatStatus.textContent=message||count.toLocaleString('fa')+' در صف · '+tail.text
    else if(message!==undefined)chatStatus.textContent=message
    chatInput.style.height='44px'
    if(chatInput.value)chatInput.style.height=Math.min(74,chatInput.scrollHeight+2)+'px'
  }
  function abandonChat(message){
    if(!chat)return
    failed.push(chat.text,...waiting.splice(0).map(m=>m.text))
    chat=null
    if(!chatInput.value)chatInput.value=failed.shift()
    updateComposer(message||'ارسال تأیید نشد.')
  }
  recover.onclick=()=>{
    if(chatInput.value)return updateComposer('اول کادر پیام رو خالی کن.')
    chatInput.value=failed.shift()||''
    updateComposer('متن بازیابی شد.')
    chatInput.focus({preventScroll:true})
  }
  chatInput.addEventListener('input',()=>updateComposer(''))
  $('#chatAll').onclick=()=>{historyAll=!historyAll;renderHistory(true)}
  $('#chatClose').onclick=()=>chatPanel.close()
  chatPanel.addEventListener('close',()=>{if(!delivery.placing)lock()})
  chatPanel.addEventListener('click',e=>{
    if(e.target!==chatPanel)return
    const r=chatPanel.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)chatPanel.close()
  })
  chatSend.onpointerdown=e=>e.preventDefault()
  $('#chatForm').onsubmit=e=>{
    e.preventDefault()
    const loc=refreshScope(),text=chatInput.value.trim().slice(0,140)
    if(loc==null||!text||waiting.length>=7)return
    const next={text,loc,id:crypto.randomUUID(),actor:state.actor,started:Date.now()}
    const first=!chat
    if(first)chat=next
    else waiting.push(next)
    chatInput.value=''
    chatInput.focus({preventScroll:true})
    updateComposer()
    if(first)presence()
  }
  let multiline=false
  chatInput.addEventListener('keydown',e=>{
    multiline=e.key==='Enter'&&e.shiftKey
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#chatForm').requestSubmit()}
  })
  chatInput.addEventListener('keyup',()=>{multiline=false})
  chatInput.addEventListener('beforeinput',e=>{
    if(touch&&!multiline&&['insertParagraph','insertLineBreak'].includes(e.inputType)&&!e.isComposing){e.preventDefault();$('#chatForm').requestSubmit()}
  })
  let follow=true
  chatList.addEventListener('scroll',()=>{follow=chatList.scrollHeight-chatList.scrollTop-chatList.clientHeight<48})
  function sizeChat(){
    if(!chatPanel.open)return
    const height=window.visualViewport?.height||innerHeight
    chatPanel.classList.toggle('short-chat',height<350)
    chatPanel.classList.toggle('tiny-chat',height<205)
    if(follow)requestAnimationFrame(()=>{chatList.scrollTop=chatList.scrollHeight})
  }
  window.visualViewport?.addEventListener('resize',sizeChat)
  window.addEventListener('resize',sizeChat)
  let pendingEmote=null,lastEmote=-Infinity
  let packed=false,pendingSnow=null,lastSnow=-Infinity
  const seenSnow=new Set()
  const snowButton=$('#snowball')
  function packSnow(value){
    packed=value
    setPackedSnow(value)
    snowButton.setAttribute('aria-pressed',String(value))
    snowButton.title=value?'پرتاب گلوله برفی · F':'برداشتن برف · F'
    snowButton.setAttribute('aria-label',snowButton.title)
  }
  document.addEventListener('kitActive',()=>packSnow(false))
  function snowAction(){
    if(handsFull())return note('اول دستت را خالی کن')
    if(!outsidePosition()||dialog.open||delivery.placing||seated())return
    if(held)return note("اول هدیه رو بذار کنار.")
    if(pendingSnow||performance.now()-lastSnow<1100)return
    if(!packed){packSnow(true);play('snow');note('گلوله آماده‌ست؛ نشانه بگیر و دوباره بزن.');return}
    const shot=throwSnowball()
    if(!shot)return
    packSnow(false)
    lastSnow=performance.now()
    pendingSnow={id:crypto.randomUUID(),pitch:shot.pitch,yaw:shot.yaw}
    play('snowThrow')
    presence()
  }
  snowButton.onpointerdown=e=>{if(e.button===0){e.preventDefault();snowAction()}}
  snowButton.onclick=e=>{if(e.detail===0)snowAction()}
  const emotes=EMOTES
  const emoteIcons=Object.freeze({"wave":"<path d=\"M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v7-3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-13 3l-3-4a1.6 1.6 0 0 1 2.5-2L8 14\"/><path d=\"M3 5a5 5 0 0 0-1 4M20 3l2 3\"/>","dance":"<circle cx=\"13\" cy=\"4\" r=\"2\"/><path d=\"m3 8 6 3 4-2 4 3 4-2M12 9l-2 6 5 3-2 4M10 15l-4 3-3-1\"/><path d=\"m19 2 3-1v5m-3 0h.01\"/>","laugh":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m6.5 10 2-2 2 2m3 0 2-2 2 2M7 13h10a5 5 0 0 1-10 0Z\"/>","bow":"<circle cx=\"16\" cy=\"5\" r=\"2\"/><path d=\"m14 8-7 4 3 5-2 5m2-5 5 1 2 4m-5-13 5 4 4-1\"/><path d=\"M3 10h3M3 14h2\"/>","sit":"<circle cx=\"10\" cy=\"4\" r=\"2\"/><path d=\"M10 7v7h7l3 5M10 10l5 2h3M5 10v10m0-4h12v5M3 21h4\"/>","clap":"<path d=\"m4 15 3-5 3-4a1.3 1.3 0 0 1 2 1.5l-2 4 4-5a1.3 1.3 0 0 1 2 1.6l-4 6 3-2a1.4 1.4 0 0 1 1.5 2.3l-4.5 5a5 5 0 0 1-8-4Z\"/><path d=\"m15 19 3-3 3-6a1.4 1.4 0 0 0-2.5-1.2L17 11M5 3l1 3M11 1v3M2 7l3 1\"/>","cheer":"<circle cx=\"12\" cy=\"8\" r=\"2.5\"/><path d=\"m3 3 1 7 5 3v8m12-18-1 7-5 3v8M9 16h6M1 2l2 1m18 0 2-1\"/>","heart":"<path d=\"M12 20 4.5 12.5a4.5 4.5 0 0 1 6.4-6.4L12 7.3l1.1-1.2a4.5 4.5 0 0 1 6.4 6.4Z\"/><path d=\"M8 10.5c0-1 .6-1.7 1.5-1.9\"/>","salute":"<circle cx=\"10\" cy=\"6\" r=\"3\"/><path d=\"M5 21v-6a5 5 0 0 1 8-4m-3 2v8m3-10 4 3 4-7-2-2-5 4M3 6h2\"/>","shrug":"<circle cx=\"12\" cy=\"5\" r=\"2.5\"/><path d=\"M9 10 5 15 2 13m13-3 4 5 3-2M9 10v11m6-11v11M9 18h6M2 10v3m20-3v3\"/>","facepalm":"<circle cx=\"12\" cy=\"10\" r=\"7\"/><path d=\"M5 22v-3a7 7 0 0 1 4-6l1-7a1.4 1.4 0 0 1 2.8.2l-.2 4 1.4-5a1.3 1.3 0 0 1 2.5.7l-1 6 3-3a1.4 1.4 0 0 1 2 2l-4 5-2 5\"/>","cry":"<circle cx=\"12\" cy=\"11\" r=\"8.5\"/><path d=\"m6.5 9 2-1.5 2 1.5m3 0 2-1.5 2 1.5M9 15q3-4 6 0M5 13c-1 2-2 3-2 4a2 2 0 0 0 4 0c0-1-1-2-2-4Zm14 0c-1 2-2 3-2 4a2 2 0 0 0 4 0c0-1-1-2-2-4Z\"/>","angry":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m6.5 8 4 2m7-2-4 2M9 15q3-3 6 0M8.5 11h.01m7 0h.01\"/>","shiver":"<path d=\"M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4.5l3 3 3-3M9 19.5l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4m10-14-1 4 4 1\"/>","think":"<circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"M6.5 8h2m3 0h2M8 12h3m8-10a2.5 2.5 0 0 1 2 4c-1.5 1-2 1.5-2 3m0 2h.01M8 21l2-5 4-3 2 2-3 3 1 3\"/>","dab":"<circle cx=\"13\" cy=\"6\" r=\"2.5\"/><path d=\"m10 10-5-5-3 2 7 7 7-3 6-7M10 13l-2 9m5-9 5 9M12 5l-3 4\"/>","party":"<path d=\"m3 21 4-15 11 11-15 4Zm3-8 5 6m5-12 2-4m2 8 3-1M11 3l1-2m10 16 1 1M9 6l1-2m8 8 2-2\"/><path d=\"M16 3h.01M22 5h.01M21 21h.01\"/>"})
  const emoteIcon=id=>'<svg class="emote-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(emoteIcons[id]||'')+'</svg>'
  const emoteLocation=()=>{const pos=state&&presencePosition(state.home);return pos?(pos.home??(pos.communityFloor!=null?'community:'+pos.communityFloor:'street')):null}
  let nearbyPeers=[],pendingPair=null,currentInvite=null,lastPair=null,photoBusy=false
  const pairPrompt=$('#pairPrompt')
  function localPairPosition(){const pos=state&&presencePosition(state.home);return pos?{...pos,actor:state.actor,invisible:pos.home==null&&state.mayorPowers?.invisible,elevation:pos.home==null&&state.mayorPowers?.fly}:null}
  function clearPair(){nearbyPeers=[];pendingPair=null;currentInvite=null;pairPrompt.hidden=true}
  function pairMenu(){
    const local=localPairPosition(),eligible=nearbyPeers.filter(p=>pairNearby(local,p))
    show('حرکت دونفره','<p>نزدیک دوستت بایست و یک حرکت انتخاب کن. فقط بعد از پذیرش او اجرا می‌شود.</p><div id="pairChoices"></div>','',null,'pairs')
    const list=$('#pairChoices')
    if(!eligible.length){list.textContent='هیچ بازیکن آزادی در فاصلهٔ مناسب نیست.';return}
    for(const peer of eligible){
      const row=document.createElement('div'),label=document.createElement('strong');row.className='pair-choice';label.textContent=peer.name+' · '+peer.actor;row.append(label)
      for(const [kind,name] of Object.entries(PAIR_KINDS)){
        const b=document.createElement('button');b.type='button';b.textContent=name
        b.onclick=()=>{if(pendingPair)return;dialog.close();pendingPair={type:'pairInvite',data:{id:crypto.randomUUID(),to:peer.actor,kind},loc:emoteLocation(),started:Date.now()};presence()};row.append(b)
      }
      list.append(row)
    }
  }
  function replyPair(accept){
    if(!currentInvite||pendingPair)return
    const offer=currentInvite;currentInvite=null;pairPrompt.hidden=true
    pendingPair={type:'pairReply',data:{id:offer.id,from:offer.from,accept},loc:emoteLocation(),started:Date.now()};presence()
  }
  $('#pairAccept').onclick=()=>replyPair(true);$('#pairDecline').onclick=()=>replyPair(false)
  window.addEventListener('keydown',e=>{if(!currentInvite||e.repeat||document.querySelector('dialog[open]')||/INPUT|TEXTAREA/.test(e.target?.tagName||''))return;if(e.code==='KeyY'||e.code==='KeyN'){e.preventDefault();replyPair(e.code==='KeyY')}})
  function updatePairUI(data){
    nearbyPeers=data.players
    const local=localPairPosition(),invite=nearbyPeers.find(p=>p.pairInvite&&pairNearby(local,p))
    currentInvite=invite?{...invite.pairInvite,from:invite.actor}:null
    pairPrompt.hidden=!currentInvite||!!pendingPair
    if(invite)$('#pairPromptText').textContent=invite.name+' · درخواست '+PAIR_KINDS[invite.pairInvite.kind]
    if(data.selfPair&&lastPair!==data.selfPair.id){lastPair=data.selfPair.id;note('حرکت دونفره: '+PAIR_KINDS[data.selfPair.kind])}
  }
  const photoMode=$('#photoMode'),photoView=$('#photoView'),photoShutter=$('#photoShutter'),photoZoom=$('#photoZoom')
  let photoDrag=null,photoGeneration=0
  function closePhoto(relock=true){
    if(photoMode.hidden)return
    photoGeneration++;photoBusy=false;photoDrag=null
    photoMode.hidden=true;document.body.classList.remove('group-photo')
    endGroupPhoto();photoShutter.disabled=false
    if(relock)lock()
  }
  function photo(){
    if(!photoMode.hidden||!state||paused()||delivery.placing)return
    const orbit=beginGroupPhoto(state)
    if(!orbit){note('برای عکس گرفتن در جای بازتری بایست و از تاکسی پیاده شو.');return}
    photoGeneration++;photoMode.hidden=false;document.body.classList.add('group-photo')
    unlockForUI();photoZoom.value=orbit.distance;photoShutter.disabled=false
    $('#photoStatus').textContent='زاویهٔ دوربین را تنظیم کن و شاتر را بزن.'
    photoView.focus({preventScroll:true})
  }
  function adjustPhoto(change){
    if(photoMode.hidden||document.querySelector('dialog[open]'))return
    const orbit=changeGroupPhoto(change);if(orbit)photoZoom.value=orbit.distance
  }
  photoView.onpointerdown=e=>{
    if(e.button!==0||photoDrag)return
    e.preventDefault();photoDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
    photoView.setPointerCapture(e.pointerId)
  }
  photoView.onpointermove=e=>{
    if(photoDrag?.id!==e.pointerId)return
    adjustPhoto({yaw:-(e.clientX-photoDrag.x)*.008,pitch:(e.clientY-photoDrag.y)*.006})
    photoDrag.x=e.clientX;photoDrag.y=e.clientY
  }
  function releasePhotoDrag(e){if(photoDrag?.id===e.pointerId)photoDrag=null}
  photoView.onpointerup=photoView.onpointercancel=photoView.onlostpointercapture=releasePhotoDrag
  photoView.addEventListener('wheel',e=>{e.preventDefault();adjustPhoto({distance:Number(photoZoom.value)+Math.sign(e.deltaY)*.35})},{passive:false})
  photoZoom.oninput=()=>adjustPhoto({distance:Number(photoZoom.value)})
  $('#photoExit').onclick=()=>closePhoto()
  $('#photoLeft').onclick=()=>adjustPhoto({yaw:.25})
  $('#photoRight').onclick=()=>adjustPhoto({yaw:-.25})
  $('#photoUp').onclick=()=>adjustPhoto({pitch:.13})
  $('#photoDown').onclick=()=>adjustPhoto({pitch:-.13})
  window.addEventListener('keydown',e=>{
    if(photoMode.hidden||document.querySelector('dialog[open]'))return
    const actions={ArrowLeft:()=>adjustPhoto({yaw:.16}),ArrowRight:()=>adjustPhoto({yaw:-.16}),ArrowUp:()=>adjustPhoto({pitch:.08}),ArrowDown:()=>adjustPhoto({pitch:-.08}),Escape:()=>closePhoto(),Space:()=>photoShutter.click()}
    if(Object.hasOwn(actions,e.code)){e.preventDefault();if(!e.repeat||e.code.startsWith('Arrow'))actions[e.code]()}
  })
  document.addEventListener('groupPhotoEnded',()=>closePhoto(false))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)closePhoto(false)})
  document.addEventListener('quiet',()=>closePhoto(false))
  photoShutter.onclick=async()=>{
    if(photoBusy||photoMode.hidden)return
    photoBusy=true;photoShutter.disabled=true
    const generation=photoGeneration
    $('#photoStatus').textContent='در حال ثبت عکس…'
    try{
      const captured=await captureGroupPhoto()
      if(generation!==photoGeneration||photoMode.hidden)return
      const url=URL.createObjectURL(captured.blob)
      show('عکس یادگاری','<div id="photoPreview"></div><div class="photo-result-actions"><a id="photoDownload" class="primary" download="yaldane-group.png">ذخیرهٔ عکس PNG</a><button type="button" id="photoRetake">بازگشت به دوربین</button></div>','',null,'photo')
      const image=document.createElement('img');image.src=url;image.alt='عکس ثبت‌شده در کوچهٔ انار';$('#photoPreview').append(image);$('#photoDownload').href=url
      $('#photoRetake').onclick=()=>dialog.close()
      dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
      $('#photoStatus').textContent='عکس ثبت شد. می‌توانی دوباره عکس بگیری.'
    }catch(e){if(generation===photoGeneration)$('#photoStatus').textContent=e.message||'ثبت عکس ممکن نشد.'}
    finally{if(generation===photoGeneration){photoBusy=false;photoShutter.disabled=false}}
  }
  $('#emote').onclick=()=>{
    if(handsFull())return note('اول دستت را خالی کن')
    if(dialog.open||delivery.placing||emoteLocation()==null)return
    show('حرکات نمایشی','<div class="emote-grid">'+Object.entries(emotes).map(([id,label])=>'<button type="button" data-emote="'+id+'">'+emoteIcon(id)+'<span>'+label+'</span></button>').join('')+'<button type="button" id="pairMenuOpen"><span>حرکت دونفره</span></button><button type="button" id="groupPhotoOpen"><span>عکس گروهی</span></button></div>','',null,'emotes')
    $('#pairMenuOpen').onclick=()=>{dialog.close();pairMenu()}
    $('#groupPhotoOpen').onclick=()=>{dialog.close();photo()}
    for(const button of dialog.querySelectorAll('[data-emote]'))button.onclick=()=>{
      dialog.close()
      const loc=emoteLocation()
      if(loc==null)return
      if(performance.now()-lastEmote<1100){note('یه لحظه صبر کن.');return}
      lastEmote=performance.now()
      pendingEmote={kind:button.dataset.emote,loc}
      note(emotes[pendingEmote.kind])
      presence()
    }
  }
  const voice=voiceRoom($('#voice'),note,presence,emoteLocation,show,()=>api('voiceConfig'),$('#micLevel'))
  function refreshScope(){
    const current=emoteLocation()
    if(current!==scope){
      if(current==null&&voice.pending)return scope
      voice.stop()
      $('#feed').replaceChildren()
      seen.clear()
      abandonChat('محیط عوض شد؛ متن پیام محفوظ است.')
      jump=false
      pendingEmote=null
      pendingSnow=null
      clearPair()
      packSnow(false)
      scope=current
      showNeighbors([])
      updateComposer()
      if(chatPanel.open)renderHistory(true)
    }
    return current
  }
  function line(name,text){
    const el=document.createElement('div')
    el.textContent=name+' ◂ '+text
    const feed=$('#feed')
    el.onclick=()=>$('#chat').click()
    feed.append(el)
    if(feed.children.length>3)feed.firstChild.remove()
    setTimeout(()=>el.remove(),8500)
  }
  $('#chat').onclick=()=>{
    const loc=refreshScope()
    if(loc==null||document.querySelector('dialog[open]'))return
    unread=0;updateUnread()
    historyAll=false
    unlockForUI()
    chatPanel.showModal()
    follow=true
    sizeChat()
    chatInput.focus({preventScroll:true})
    renderHistory(true)
    updateComposer()
  }
  document.addEventListener('leap',()=>{if(outsidePosition()){jump=true;presence()}})
  function clearStreet(){
    voice.stop()
    $('#feed').replaceChildren()
    abandonChat()
    jump=false
    pendingEmote=null
    pendingSnow=null
    clearPair()
    packSnow(false)
    showNeighbors([])
  }
  async function presence(){
    if(!state||busy||document.hidden)return
    const current=refreshScope()
    const location=presencePosition(state.home)
    const outdoors=!!outsidePosition()
    if(!location){
      if(voice.pending)return
      clearStreet()
      if(!active)return
    }
    if(performance.now()-lastSent<450)return
    busy=true;lastSent=performance.now();lastPosition=location
    active=!!location
    if(chat&&Date.now()-chat.started>12000)abandonChat('ارسال تأیید نشد؛ دوباره امتحان کن.')
    const sent=chat?.loc===current&&performance.now()-lastChat>=1050?chat:null
    if(pendingEmote&&(!location||pendingEmote.loc!==(location.home??(location.communityFloor!=null?'community:'+location.communityFloor:'street'))))pendingEmote=null
    const sentEmote=pendingEmote
    const sentSnow=outdoors?pendingSnow:null
    if(pendingPair&&(pendingPair.loc!==current||Date.now()-pendingPair.started>10000))pendingPair=null
    const sentPair=pendingPair
    const invisible=outdoors&&state?.mayorPowers?.invisible===true
    if(invisible)voice.stop()
    else if(location)voice.listen()
    const packet=location?{...location,...voice.data(),chat:sent?.text||'',...(sent?{chatId:sent.id}:{}),jump:outdoors&&jump,...(sentEmote?{emote:sentEmote.kind}:{}),...(sentSnow?{snowball:sentSnow}:{}),...(sentPair?{[sentPair.type]:sentPair.data}:{})}:{leave:true}
    jump=false
    try{
      const data=await api('presence',packet)
      last=Date.now()
      if(sentEmote===pendingEmote)pendingEmote=null
      if(sentSnow===pendingSnow)pendingSnow=null
      if(sent&&data.chatAck?.id===sent.id&&data.chatAck.accepted){
        const m={actor:sent.actor,name:'من',scope:sent.loc,id:sent.id,at:data.chatAck.at,text:sent.text}
        if(state?.actor===sent.actor)rememberMessage(m)
        if(chat===sent){
          chat=waiting.shift()||null
          if(chat)chat.started=Date.now()
          lastChat=performance.now()
          updateComposer(chat?undefined:'ارسال شد ✓')
        }
        if(emoteLocation()===current)line('من',sent.text)
      }else if(sent&&chat===sent){
        if(data.chatAck?.reason==='rate')lastChat=performance.now()
        else abandonChat()
      }
      if(emoteLocation()!==current){refreshScope();showNeighbors([]);return}
      if(!location){clearStreet();return}
      if(packet.campSeat){
        const wasSeated=location.seated,ok=confirmCampSeat(packet.campSeat,data.campSeat)
        if(packet.campSeat.startsWith('yalda-')||packet.campSeat.startsWith('community-')||packet.campSeat.startsWith('home-sofa-')){
          if(data.campSeat!==packet.campSeat)note('این صندلی پر شده؛ یه جای دیگه رو امتحان کن.')
        }else if(!wasSeated)note(ok?'کنار آتش خوش بگذره! برای بلند شدن حرکت کن.':'این جایگاه آزاد نیست یا از آن دور شدی.')
      }
      if(sentPair&&pendingPair===sentPair&&data.pairAck?.id===sentPair.data.id){pendingPair=null;note(data.pairAck.ok?(sentPair.type==='pairInvite'?'درخواست ارسال شد.':data.pairAck.accepted?'درخواست پذیرفته شد.':'درخواست رد شد.'):'درخواست معتبر نیست یا دوستت از محدوده خارج شده.')}
      updatePairUI(data)
      showNeighbors(data.players,data.taxis||[])
      voice.update(state.actor,data.players)
      if(outdoors)for(const player of data.players)for(const shot of player.snowballs||[]){
        const key=player.actor+'-'+shot.id
        if(seenSnow.has(key))continue
        seenSnow.add(key)
        setTimeout(()=>seenSnow.delete(key),15000)
        playSnowball(shot,false,shot.target===state.actor?()=>note('یه گلوله برفی بهت خورد!'):null)
      }
      for(const player of data.players)for(const m of player.messages||[]){
        const key=player.actor+'-'+(m.id||m.at)
        if(seen.has(key))continue
        seen.add(key)
        setTimeout(()=>seen.delete(key),30000)
        if(rememberMessage({actor:player.actor,name:player.name,scope:current,id:m.id,at:m.at,text:m.text}))line(player.name,m.text)
      }
    }catch(err){
      if(!navigator.onLine)transport?.offline();else transport?.reconnecting()
      if(sent&&chat===sent){
        if(err.status===403||err.status===409||Date.now()-sent.started>12000)abandonChat('ارسال تأیید نشد؛ متن پیام محفوظ است.')
        else updateComposer('در حال تلاش دوباره برای ارسال…')
      }
      if(sentSnow&&pendingSnow===sentSnow){pendingSnow=null;note('پرتاب برای بقیه تأیید نشد.')}
      if(err.status===403&&state&&state.home!==state.actor)note('ارتباط با خانه برقرار نشد.')
      // A lost response is not a departure. Keep the last authoritative scene;
      // the next successful snapshot removes players who actually left.
      if(Date.now()-last>12000&&!chat){cancelUnconfirmedCampSeat();voice.stop()}
    }finally{busy=false}
  }
  setInterval(()=>{
    const current=refreshScope()
    const invisible=current==='street'&&state?.mayorPowers?.invisible===true
    $('#social').hidden=current==null||delivery.placing||invisible
    $('#emote').hidden=emoteLocation()==null||delivery.placing||invisible
    if(invisible||current==null)clearPair()
    snowButton.hidden=current!=='street'||delivery.placing||invisible
  },150)
  // Immediately publish phase changes; retain the normal heartbeat for motion.
  let taxiDirty=false,taxiTimer=null
  function publishTaxi(){
    taxiDirty=true
    if(taxiTimer!==null)return
    taxiTimer=setTimeout(async()=>{
      taxiTimer=null
      if(!taxiDirty)return
      if(busy){publishTaxi();return}
      taxiDirty=false;await presence()
      if(taxiDirty)publishTaxi()
    },100)
  }
  document.addEventListener('taxiChanged',publishTaxi)
  document.addEventListener('campSeatChanged',publishTaxi)
  // One request at a time; faster movement snapshots without piling up requests.
  setInterval(()=>{
    const pos=state&&presencePosition(state.home),moving=pos&&lastPosition&&(pos.home!==lastPosition.home||pos.communityFloor!==lastPosition.communityFloor||Math.hypot(pos.x-lastPosition.x,pos.z-lastPosition.z)>.15||Math.abs(pos.yaw-lastPosition.yaw)>.12||pos.taxi?.phase!==lastPosition.taxi?.phase)
    const interval=chat||pendingEmote||pendingSnow||pendingPair||jump?450:(moving||nearbyPeers.length)?(transport?.ready()?700:900):1500
    if(performance.now()-lastSent>=interval)presence()
  },250)
  window.addEventListener('online',()=>{transport?.reconnecting();if(!creating)sync();presence()})
  document.addEventListener('visibilitychange',presence)
}

// Load YouTube only for viewers who deliberately enter the screening.
const cinemaOrigin='https://www.youtube-nocookie.com'
let theaterVideo=null,theaterKey='',theaterURL
async function theater(){
  const film=state?.town?.cinema
  const key=inCinema()&&film?.file&&film.started?film.file+film.started:''
  if(key===theaterKey){if(theaterVideo&&!theaterVideo.paused&&Math.abs(theaterVideo.currentTime-filmTime(film))>4&&filmTime(film)<theaterVideo.duration)theaterVideo.currentTime=filmTime(film);return}
  theaterKey=key
  projectMovie(null)
  if(theaterVideo){theaterVideo.pause();theaterVideo.removeAttribute('src');theaterVideo.load();theaterVideo=null}
  if(theaterURL){URL.revokeObjectURL(theaterURL);theaterURL=null}
  if(!key)return
  try{
    const hit=await window.caches?.match('/cinema-cache/'+film.file)
    const blob=hit&&await hit.blob()
    const src=blob?null:(await api('moviePlayback',{file:film.file})).presignedUrl
    if(theaterKey!==key)return
    const v=document.createElement('video')
    theaterVideo=v
    v.crossOrigin='anonymous';v.playsInline=true;v.muted=!prefs.sound
    v.onloadedmetadata=()=>{
      if(theaterVideo!==v)return
      v.currentTime=Math.min(v.duration,filmTime(film))
      v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})
    }
    v.src=src||(theaterURL=URL.createObjectURL(blob))
    projectMovie(v)
  }catch{if(theaterKey===key)note('دریافت فیلم ممکن نشد. دوباره وارد سالن شو.')}
}
setInterval(theater,600)
let screening=''
let releaseMovie=()=>{},uploading=false
function clearMovie(){
  releaseMovie()
  releaseMovie=()=>{}
}
function sendMovie(url,file,progress){
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest()
    xhr.open('PUT',url)
    xhr.setRequestHeader('Content-Type','video/mp4')
    xhr.upload.onprogress=e=>progress(Math.floor(100*e.loaded/file.size))
    xhr.onerror=xhr.onabort=()=>reject(Error('ارتباط قطع شد. دوباره آپلود کن.'))
    xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(Error('آپلود پذیرفته نشد. حجم فایل و اتصال را بررسی کن.'))
    xhr.send(file)
  })
}
function movieUploadControls(){
  const pick=$('#moviePick'),btn=$('#movieUpload'),msg=$('#movieStatus')
  btn.disabled=uploading
  if(uploading)msg.textContent='در حال آپلود… این صفحه را نبند.'
  btn.onclick=async()=>{
    const file=pick.files[0]
    if(uploading)return
    if(!file||!/[.]mp4$/i.test(file.name)||!file.size||file.size>movieLimit){
      msg.textContent='یک فایل MP4 تا ۵۰۰ مگابایت انتخاب کن.'
      return
    }
    if(state.town?.cinema&&!confirm('بعد از آپلود، این فیلم جای اکران فعلی را بگیرد؟'))return
    uploading=true
    btn.disabled=true
    msg.textContent='در حال آماده‌سازی…'
    try{
      const ticket=await api('movieUpload',{size:file.size})
      const chunk=12*1024*1024
      for(let offset=0;offset<file.size;offset+=chunk){
        const part=file.slice(offset,offset+chunk,'video/mp4')
        for(let attempt=0;;attempt++){
          try{await sendMovie(ticket.presignedUrl+'&part='+offset/chunk,part,n=>msg.textContent='آپلود '+Math.floor((offset+part.size*n/100)*100/file.size)+'٪');break}
          catch(err){if(attempt>=1)throw err;await new Promise(r=>setTimeout(r,1500))}
        }
      }
      await changeFilm({file:ticket.file,size:file.size,prepare:true})
      note('فیلم آماده است. برای پخش، شروع اکران را بزن.')
    }catch(err){
      msg.textContent=err.message
      note(err.message)
    }finally{
      uploading=false
      if($('#movieUpload'))$('#movieUpload').disabled=false
    }
  }
}
async function fileScreen(box,film){
  const waiting=film.started===null
  const label=document.createElement('p'),status=document.createElement('p')
  label.textContent=(waiting?'فیلم آماده است · منتظر شروع اکران':'اکران مشترک')+' · '+Math.ceil(film.size/1048576).toLocaleString('fa')+' مگابایت'
  const video=document.createElement('video')
  video.controls=true
  video.playsInline=true
  video.muted=!prefs.sound
  video.preload='metadata'
  video.hidden=waiting&&!state.mayor
  box.append(label,video,status)
  let disposed=false,localURL,source,cache
  const controller=new AbortController()
  const path='/cinema-cache/'+film.file
  releaseMovie=()=>{
    disposed=true
    controller.abort()
    video.pause()
    video.removeAttribute('src')
    video.load()
    if(localURL)URL.revokeObjectURL(localURL)
  }
  function button(text,action){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=text
    b.onclick=action
    box.append(b)
    return b
  }
  function syncVideo(){
    if(waiting||!video.readyState)return
    const t=filmTime(film)
    if(t>=video.duration){status.textContent='اکران به پایان رسیده است.';return}
    video.currentTime=t
    video.play().catch(()=>{if(!disposed)status.textContent='برای پخش روی ▶ بزن.'})
  }
  function attach(src){
    video.onloadedmetadata=syncVideo
    video.onplaying=()=>{
      if(waiting||disposed)return
      const t=filmTime(film)
      if(t<video.duration&&Math.abs(video.currentTime-t)>3)video.currentTime=t
    }
    video.onerror=()=>{if(!disposed)status.textContent='فیلم باز نشد. اتصال یا سازگاری MP4 را بررسی کن و دوباره تلاش کن.'}
    video.src=src
  }
  if(state.mayor)button(waiting?'شروع اکران برای همه':'شروع دوباره برای همه',async e=>{
    if(!waiting&&!confirm('پخش برای همه از ابتدا شروع شود؟'))return
    const b=e.currentTarget
    b.disabled=true
    try{await changeFilm({file:film.file})}catch(err){status.textContent=err.message;b.disabled=false}
  })
  if(!waiting)button('همگام‌سازی با سالن',syncVideo)
  button('تلاش دوباره',()=>{screening='';refreshCinema()})
  try{
    try{cache=await caches.open('mahtab-video-v1')}catch{}
    const saved=await cache?.match(path)
    if(saved){
      const blob=await saved.blob()
      if(disposed)return
      if(blob.size===film.size){
        localURL=URL.createObjectURL(blob)
        status.textContent='نسخهٔ ذخیره‌شده روی این دستگاه آماده است.'
        if(!video.hidden)attach(localURL)
        button('حذف از این دستگاه',async()=>{await cache.delete(path);screening='';refreshCinema()})
        return
      }
    }
    if(disposed)return
    if(!video.hidden){
      source=(await api('moviePlayback',{file:film.file})).presignedUrl
      if(disposed)return
      attach(source)
    }
    if(cache)button('ذخیره روی این دستگاه',async e=>{
      const b=e.currentTarget
      b.disabled=true
      status.textContent='در حال ذخیره… تا پایان دانلود سینما را نبند.'
      try{
        const r=await fetch((await api('moviePlayback',{file:film.file})).presignedUrl,{signal:controller.signal})
        if(r.status!==200)throw Error()
        const blob=await r.blob()
        if(blob.size!==film.size||disposed)throw Error()
        await cache.put(path,new Response(blob,{headers:{'Content-Type':'video/mp4'}}))
        for(const key of await cache.keys())if(new URL(key.url).pathname!==path)await cache.delete(key)
        if(!disposed){screening='';refreshCinema()}
      }catch{
        status.textContent='ذخیره نشد. فضای خالی و اتصال را بررسی کن.'
        b.disabled=false
      }
    })
    else status.textContent='این مرورگر ذخیرهٔ محلی را پشتیبانی نمی‌کند.'
  }catch{if(!disposed)status.textContent='دریافت فیلم ممکن نشد. دوباره تلاش کن.'}
}
function openCinema(){
  const controls=state.mayor?'<section class="movie-admin"><strong>آماده‌سازی فیلم</strong><small>MP4 با تصویر H.264 و صدای AAC · حداکثر ۵۰۰ مگابایت · نگهداری ۷۲ ساعت</small><input id="moviePick" aria-label="انتخاب فیلم" type="file" accept="video/mp4,.mp4"><button type="button" id="movieUpload">آپلود برای اکران</button><span id="movieStatus" role="status"></span><button type="button" id="endFilm">پایان اکران</button></section><details><summary>پخش با لینک یوتیوب</summary><input type="url" name="movie" dir="ltr" placeholder="https://youtu.be/…" aria-label="لینک یوتیوب"><button type="submit">شروع برای همه</button></details>':''
  show('سینما مهتاب','<div id="screening"></div>'+controls,null,state.mayor?async data=>{
    const url=data.get('movie')
    if(!youtubeId(url))throw Error('لینک معتبر یک ویدیوی یوتیوب رو وارد کن.')
    await changeFilm({url})
  }:null,'cinema')
  if(state.mayor)movieUploadControls()
  if(state.mayor)$('#endFilm').onclick=async e=>{
    e.currentTarget.disabled=true
    try{await changeFilm({stop:true})}catch(err){note(err.message)}
    finally{if($('#endFilm'))$('#endFilm').disabled=false}
  }
  refreshCinema()
}
async function changeFilm(params){
  const revision=dialogRevision
  const result=await api('mayorCommand',{command:'cinema',requestId:crypto.randomUUID(),...params})
  civicRevision++
  state.town=result.municipal.town
  if(dialog.open&&dialogRevision===revision&&$('#screening'))openCinema()
}
function filmTime(film){return Math.max(0,(townNow()-film.started)/1000)}
function refreshCinema(){
  const box=$('#screening')
  if(!dialog.open||!box)return
  const film=state.town?.cinema,key=film?(film.file||film.id)+':'+film.started:'empty'
  if(key===screening&&box.childElementCount)return
  clearMovie()
  screening=key
  box.replaceChildren()
  if(!film){
    const p=document.createElement('p')
    p.textContent='منتظر شروع اکران شهردار هستیم…'
    box.append(p)
    return
  }
  if(film.file&&film.started&&inCinema()){box.textContent='فیلم روی پردهٔ سالن در حال نمایش است.';return}
  if(film.file)return fileScreen(box,film)
  const frame=document.createElement('iframe')
  frame.title='اکران مشترک سینما مهتاب'
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src=cinemaOrigin+'/embed/'+film.id+'?'+new URLSearchParams({origin:location.origin,enablejsapi:1,playsinline:1,autoplay:1,mute:prefs.sound?0:1,start:Math.floor(filmTime(film)),rel:0})
  frame.onload=()=>frame.contentWindow?.postMessage(JSON.stringify({event:'listening',id:1}),cinemaOrigin)
  box.append(frame)
  const resume=document.createElement('button')
  resume.type='button'
  resume.textContent='همگام‌سازی با سالن'
  resume.onclick=()=>{screening='';refreshCinema()}
  box.append(resume)
}
window.addEventListener('message',e=>{
  if(e.origin!==cinemaOrigin||!dialog.open)return
  const player=$('#screening iframe')?.contentWindow,film=state?.town?.cinema
  if(!player||player!==e.source||!film)return
  let info
  try{info=JSON.parse(e.data)?.info}catch{return}
  if(info?.playerState!==1||!Number.isFinite(info.currentTime)||!info.duration)return
  const time=filmTime(film)
  if(time<info.duration&&Math.abs(time-info.currentTime)>3&&Date.now()-(playerSeekAt||0)>8000){
    playerSeekAt=Date.now()
    player.postMessage(JSON.stringify({event:'command',func:'seekTo',args:[time,true]}),cinemaOrigin)
  }
})
let playerSeekAt=0
dialog.addEventListener('close',()=>{if(!dialog.open){clearMovie();$('#screening')?.replaceChildren();screening=''}})
