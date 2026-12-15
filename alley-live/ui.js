import {voiceRoom} from "./voice.js"
import {createPlayer} from './sounds.js'
import {prefs,paused,lock,unlockForUI,touch} from './controls.js'
import {colors} from './winter.js'
import {pocket,syncTime,outsidePosition,showNeighbors,travel,table,seated,update,toggle,near,life,delivery,setDoors,guestHome,homeRequest,finishHomeRequest,leaveGuest} from './room.js'
import {catalog} from './magic.js'
import {outfitPicker} from './people.js'
import {appearance} from './appearance.js'
import {dressHands,titles} from './models.js'
const $=s=>document.querySelector(s)
const names={market:'رو به بازار',door:'در خانه',window:'پنجره',shop:'هدیه‌سرا',post:'ادارهٔ پست',shelf:'طاقچه'}
const dialog=$('dialog'),form=$('form')
let state, timer, busy=false, loading=false, held=false
let requestHome=()=>{}
function note(msg){
  clearTimeout(timer)
  $('#note').textContent=msg
  timer=setTimeout(()=>$('#note').textContent='',4700)
}
const audio=createPlayer(()=>prefs.sound&&!document.hidden)
const play=name=>{if(!paused())audio.play(name)}
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,audio.unlock,true)
document.addEventListener('gameSound',e=>play(e.detail))
document.addEventListener('quiet',audio.stop)
dialog.addEventListener('close',()=>{if(!delivery.placing)lock()})
$('#bag').onclick=()=>use('inventory')
const hosted=false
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
    const retryable=action==='state'||(action==='join'&&data.name==null)
    const body=JSON.stringify({...data,action})
    for(let attempt=0;;attempt++){
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),action==='presence'?8000:15000)
      try{
        const r=await fetch('/api/game',{method:'POST',signal:controller.signal,cache:'no-store',
          headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body})
        if(r.ok)return await r.json()
        if(r.status===409)throw Object.assign(Error(action==='presence'?'در بسته است یا ورود تأیید نشد.':'نام یا کلید واردشده رو بررسی کن.'),{status:409})
        if(r.status<500)throw Error('درخواست پذیرفته نشد. دوباره امتحان کن.')
      }catch(err){
        if(!['AbortError','TypeError','SyntaxError'].includes(err.name))throw err
      }finally{clearTimeout(timer)}
      if(!retryable||attempt>=2||!navigator.onLine)
        throw Error('اتصال به کوچه قطع شد. اینترنت رو بررسی کن و دوباره امتحان کن.')
      await new Promise(resolve=>setTimeout(resolve,700*2**attempt))
    }
  }
  const r=await fetch('/'+action,{method:'POST',headers:{Authorization:location.hash.slice(1)},body:JSON.stringify(data)})
  if(!r.ok)throw Error('درخواست پذیرفته نشد. لینک و زمان آزمایشی را بررسی کن.')
  return r.json()
}
function show(title,html,button,save){
  $('h2').textContent=title
  $('section').innerHTML=html
  $('dialog [role=alert]').textContent=''
  $('#submit').disabled=false
  $('#submit').hidden=!button
  $('#submit').textContent=button||''
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy||!save)return
    busy=true
    try{await save(new FormData(form));dialog.close();await sync()}
    catch(err){$('dialog [role=alert]').textContent=err.message}
    finally{busy=false}
  }
  dialog.showModal()
  unlockForUI()
}
$('#wardrobe').onclick=()=>outfitPicker(state,show,look=>api('look',{look}))
$('#close').onclick=()=>dialog.close()
let active
function inventory(){
  $('#bag').textContent=held?'در دست':state.inbox.some(r=>!r.collected)?'صندوق ●':'کیف'
}
function toggleSmoke(){
  if(!state?.pack||delivery.placing)return
  if(held&&!pocket.active)return note('اول هدیه رو از دستت بذار کنار.')
  pocket.active=!pocket.active
  $('#smoke').textContent=pocket.active?'خاموش کردن':'سیگار'
  $('#smoke').setAttribute('aria-pressed',String(pocket.active))
}
$('#smoke').onclick=toggleSmoke
function bag(){
  show('یادگاری‌ها','<div id="inventory"></div>')
  const list=$('#inventory')
  function choice(text,fn){
    const button=document.createElement('button')
    button.type='button';button.textContent=text
    button.onclick=()=>{dialog.close();fn()}
    list.append(button)
  }
  if(state.pack)choice($('#smoke').textContent,toggleSmoke)
  if(held){
    choice('گذاشتن روی طاقچه',()=>use(near()==='left'?'left':'shelf'))
    choice('برگرداندن به جای قبلی',()=>{held=false;delivery.carry(null);inventory()})
  }
  for(const item of state.inbox){
    const sender=state.homes[item.sender]
    choice((state.ready?'✉ نامه از ':'✦ ستارهٔ ')+sender,()=>use('letter:'+item.id))
    if(!item.collected)choice('بستهٔ '+sender+' در صندوق',()=>note('صندوق قرمز کنار در خانه است'))
    else if(!held)choice((item.opened?'برداشتن '+titles[item.gift]:'باز کردن کادو')+' • '+sender,()=>use('gift:'+item.id))
  }
  if(!list.children.length)list.textContent='هنوز نامه یا هدیه‌ای نرسیده'
}
function mailbox(){
  const pending=state.inbox.filter(r=>!r.collected)
  if(!pending.length)return note('صندوق خالیه')
  show('صندوق پستی','<div id="inventory"></div>')
  for(const r of pending){
    const b=document.createElement('button')
    b.type='button';b.textContent='دریافت بسته از '+state.homes[r.sender]
    b.onclick=async()=>{
      if(busy)return
      busy=true
      try{
        await api('collect',{id:r.id})
        dialog.close();life.release();play('parcel')
        await sync();note('بسته کنار در افتاد. روش بزن')
      }catch{note('بسته دریافت نشد')}
      finally{busy=false}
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
async function sync(){
  if(loading)return
  loading=true
  try{
    const next=await api(hosted&&!state?'join':'state')
    $('#retryConnection').hidden=true
    if(next.serverTime){syncTime(next.serverTime);delete next.serverTime}
    if(next.setup){
      creating=true
      $('#account').hidden=false
      $('#start').hidden=$('#copyPlate').hidden=true
      $('#welcome').textContent=next.previous?'نامت رو انتخاب کن. پلاک و هدیه‌هات حفظ می‌شن.':'نام و پلاکت برای همسایه‌ها دیده می‌شه.'
      $('#welcome').dataset.intro=$('#welcome').textContent
      if(next.previous){
        $('#nickname').value=next.previous
        $('#register').textContent='تأیید نام و ادامه'
      }
      return
    }
    if(JSON.stringify(next)===JSON.stringify(state))return
    if(!state){
      $('#account').hidden=true
      $('#start').hidden=$('#copyPlate').hidden=false
      $('#identity').hidden=!hosted
      $('#routes').hidden=false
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
    state=next
    $('#smoke').hidden=!next.pack
    dressHands(appearance(next))
    $('#wardrobe').hidden=false
    $('#name').textContent=state.homes[state.actor]
    $('#plate').textContent='پلاک '+state.actor.toLocaleString('fa')
    update(state);inventory()
  }catch(err){console.error(err.message);if(!state)$('#retryConnection').hidden=false;if(!state)$('#welcome').textContent=hosted?err.message:'با لینک کامل ترمینال وارد شو'}
  finally{loading=false}
}
async function use(kind){
  if(!state||dialog.open)return
  const [type,id]=kind.split(':')
  kind=type
  if(hosted&&kind==='visit')return requestHome('visit',Number(id))
  if(hosted&&kind==='door')return requestHome('door')
  if(guestHome()!==null&&['inventory','box','letter','gift','pickup','shelf','left','slot','theme','window','stove','cat'].includes(kind))return note('این وسایل خصوصیِ صاحب خانه است.')
  if(id && !held){active=id;inventory()}
  const {mine,inbox,ready,actor,homes}=state
  const r=inbox.find(x=>x.id===(id||active))
  if(delivery.placing){
    if(kind==='cancel')return placing(false)
    if(kind!=='slot'||busy)return
    const slot=delivery.slot
    if(delivery.occupied(slot))return note('این جا پره')
    busy=true
    try{
      await api('place',{id:r.id,slot})
      placing(false);held=false;delivery.carry(null);play('place');await sync();inventory()
    }catch{note('جای دیگه‌ای انتخاب کن')}
    finally{busy=false}
    return
  }
  if(held && id && id!==active && kind==='gift')return note('اول هدیهٔ توی دستت رو بذار')
  if(kind==='sit'){play('sit');return note('برای بلند شدن حرکت کن')}
  if(kind==='sugar'){play('sugar');return note('یه حبه قند برای چای')}
  if(kind==='seeds'){play('bowl');return note(table.pouring?'دارم پیاله رو پر می‌کنم…':'انار دون‌شده، نوش جان!')}
  if(kind==='tea'){play('glass');return note('چای داغ، نوش جان!')}
  if(kind==='bakery'||kind==='roaster')play('pick')
  if(kind==='bakery')return note('شیرینی پسته‌ای، مهمون شیرینی‌سرا!')
  if(kind==='roaster')return note('یه مشت آجیل تازه، مهمون مغازه!')
  if(kind==='hafez'){play('book');return}
  if(['melon','anar','orange','nuts'].includes(kind)){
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
    show('خانهٔ رنگ','<div class="addresses">'+colors.map((palette,i)=>
      '<label class="card"><input type="radio" name="theme" value="'+i+'" '+((state.themes[actor]||0)===i?'checked':'')+'><div class="swatches">'+palette.map(c=>'<em style="background:'+c+'"></em>').join('')+'</div>'+['اناری','فیروزه‌ای','شب نیلی','دارچینی'][i]+'</label>').join('')+'</div>','رنگ خانه‌ام رو عوض کن',async f=>{
        await api('theme',{theme:+f.get('theme')});play('theme');note('رنگ خانه عوض شد')
    })
    return
  }
  if(kind==='door'||kind==='window'){
    const open=toggle(kind)
    if(open==null)return note('یک قدم از در فاصله بگیر')
    play(kind+(open?'Open':'Close'))
    return note(names[kind]+(open?' باز شد':' بسته شد'))
  }
  if(kind==='shop'){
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
    const cards=[...document.querySelectorAll('.addresses .card')]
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
      $('section p').textContent=data.body
    }catch{note('نامه فعلاً در دسترس نیست')}
  }
  if((kind==='gift'||kind==='pickup')&&r){
    if(!r.collected)return note('اول بسته رو از صندوق کنار در بگیر')
    if(!r.opened && kind==='gift'){
      try{await api('open',{id:r.id});play('unwrap');await sync();return note(titles[r.gift]+' از طرف '+homes[r.sender])}
      catch{return note('بسته باز نشد')}
    }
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
$('#act').onclick=()=>use('slot')
window.addEventListener('hashchange',()=>location.reload())
const reconnect=()=>{if(!document.hidden&&!creating)sync()}
$('#retryConnection').onclick=reconnect
window.addEventListener('online',reconnect)
document.addEventListener('visibilitychange',reconnect)
await sync()
setInterval(()=>{if(!document.hidden&&!creating)sync()},hosted?15000:1100)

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

function visit(destination){
  if(!travel(destination)){
    $('#routeNote').textContent='پلاک پیدا نشد یا هنوز مشغول کاری هستی.'
    return
  }
  $('#routes').open=false
  $('#routeNote').textContent=''
  $('#start').click()
}
$('#squareRoute').onclick=()=>visit('square')
$('#homeRoute').onclick=()=>visit('home')
$('#goRoute').onclick=()=>visit($('#routePlate').value.trim().replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15).replace(/[^0-9]/g,''))

if(hosted){
  let active=false,busy=false,homeBusy=false,last=0,chat='',jump=false,lastChat=-Infinity,lastScope=undefined
  const seen=new Set()
  const voice=voiceRoom($('#voice'),note,presence,outsidePosition,show)
  function line(name,text){
    const el=document.createElement('div')
    el.textContent=name+' ◂ '+text
    const feed=$('#feed')
    feed.append(el)
    if(feed.children.length>3)feed.firstChild.remove()
    setTimeout(()=>el.remove(),8500)
  }
  $('#chat').onclick=()=>{
    if(!outsidePosition()||dialog.open)return
    show('گفت‌وگو با بازیکن‌های نزدیک','<label>پیامت رو بازیکن‌های نزدیک می‌بینن<input name="message" maxlength="140" required autofocus autocomplete="off"></label>','ارسال',async f=>{
      const text=f.get('message').trim()
      if(!text)throw Error('یه پیام بنویس.')
      if(chat||performance.now()-lastChat<1300)throw Error('یه لحظه صبر کن.')
      chat=text
      presence()
    })
  }
  document.addEventListener('leap',()=>{if(outsidePosition()){jump=true;presence()}})
  function clearStreet(){
    voice.stop()
    $('#feed').replaceChildren()
    showNeighbors([])
    chat=''
    jump=false
  }
  requestHome=async(kind,id)=>{
    if(homeBusy)return
    homeBusy=true
    try{
      const deadline=Date.now()+8500
      while(busy&&Date.now()<deadline)await new Promise(r=>setTimeout(r,35))
      if(busy)return note('ارتباط هنوز در حال برقراریه.')
      const req=homeRequest(kind,id)
      if(!req)return note(kind==='door'?'کمی از در فاصله بگیر یا نزدیک خانهٔ خودت برو.':'در بسته است؛ نزدیک در باز خانه برو.')
      if(req.kind==='enter'){
        clearStreet()
        const before=await api('presence',req.from)
        setDoors(before.doors)
      }
      if(req.kind==='exit')clearStreet()
      const data=await api('presence',req.packet)
      if(data.room!==(req.packet.room??null))throw Error('ورود تأیید نشد.')
      finishHomeRequest(req,data)
      lastScope=data.room
      last=Date.now();active=true
      showNeighbors(data.players)
      if(req.kind==='door'){play(req.packet.door?'doorOpen':'doorClose');note(req.packet.door?'در بازه؛ دوستات می‌تونن وارد شن.':'در بسته شد؛ مهمون‌های داخل می‌تونن خارج شن.')}
      else{play('doorOpen');note(req.kind==='enter'?'به خانهٔ '+state.homes[req.id]+' خوش اومدی!':'به کوچه برگشتی.')}
    }catch(err){
      if(kind==='visit'&&guestHome()!==null){leaveGuest();clearStreet()}
      note(err.message||'ارتباط برقرار نشد.')
    }finally{homeBusy=false}
  }
  async function presence(){
    if(!state||busy||homeBusy)return
    const location=outsidePosition()
    if(location&&lastScope!==undefined&&lastScope!==location.room)clearStreet()
    if(location)lastScope=location.room
    if(!location){
      clearStreet()
      if(!active)return
    }
    busy=true
    active=!!location
    const sent=chat
    const packet=location?{...location,...voice.data(),chat,jump}:{leave:true}
    jump=false
    try{
      const data=await api('presence',packet)
      last=Date.now()
      if(!location){setDoors([]);return}
      setDoors(data.doors)
      if(!outsidePosition()||outsidePosition().room!==location.room){clearStreet();return}
      if(sent){
        chat=''
        lastChat=performance.now()
        line('من',sent)
      }
      showNeighbors(data.players)
      voice.update(state.actor,data.players)
      for(const player of data.players)for(const m of player.messages||[]){
        const key=player.actor+'-'+m.at
        if(seen.has(key))continue
        seen.add(key)
        setTimeout(()=>seen.delete(key),30000)
        line(player.name,m.text)
      }
    }catch{
      if(sent){chat='';note('ارسال پیام تأیید نشد.')}
      if(err.status===409&&guestHome()!==null){leaveGuest();clearStreet();note('نشست مهمانی منقضی شد؛ دوباره از در باز وارد شو.')}
      if(Date.now()-last>12000){clearStreet();setDoors([])}
    }finally{busy=false}
  }
  setInterval(()=>{
    const outside=!!outsidePosition()
    if(!outside&&!$('#social').hidden)clearStreet()
    $('#social').hidden=!outside
  },150)
  setInterval(presence,1600)
  document.addEventListener('visibilitychange',presence)
}
