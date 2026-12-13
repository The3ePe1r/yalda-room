import {update,toggle,near,face,delivery} from './room.js'
import {catalog} from './magic.js'
import {titles} from './models.js'
const $=s=>document.querySelector(s)
const names={market:'رو به بازار',door:'در خانه',window:'پنجره',shop:'هدیه‌سرا',post:'ادارهٔ پست',shelf:'طاقچه'}
const dialog=$('dialog'),form=$('form')
let state, sound, silent=false, timer, busy=false, loading=false, held=false
function note(msg){
  clearTimeout(timer)
  $('#note').textContent=msg
  timer=setTimeout(()=>$('#note').textContent='',4700)
}
document.addEventListener('pointerdown',()=>{sound??=new AudioContext()})
function play(...notes){
  if(!sound||silent)return
  notes.forEach((f,i)=>{
    const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+i*.1
    o.type=f<200?'triangle':'sine'
    o.frequency.value=f
    g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.32)
    o.connect(g).connect(sound.destination);o.start(t);o.stop(t+.34)
  })
}
$('#mute').onclick=()=>$('#mute').textContent=(silent=!silent)?'بی‌صدا':'صدا روشن'
async function api(action,data={}){
  const r=await fetch('/'+action,{method:'POST',headers:{Authorization:location.hash.slice(1)},body:JSON.stringify(data)})
  if(!r.ok)throw Error('درخواست پذیرفته نشد. لینک و زمان آزمایشی را بررسی کن.')
  return r.json()
}
function show(title,html,button,save){
  $('h2').textContent=title
  $('section').innerHTML=html
  $('[role=alert]').textContent=''
  $('#submit').hidden=!button
  $('#submit').textContent=button||''
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy||!save)return
    busy=true
    try{await save(new FormData(form));dialog.close();await sync()}
    catch(err){$('[role=alert]').textContent=err.message}
    finally{busy=false}
  }
  dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>show('کوچهٔ انار',`<p>برای مخفی‌کردن و برگردوندن دکمه‌ها H رو بزن. با کشیدن روی تصویر یا کلیدهای جهت نگاه کن. با WASD یا فلش‌های پایین راه برو. روی شیء بزن یا با E انتخابش کن.</p>
<p>رو به در بچرخ، در رو باز کن و مستقیم تا سنگ‌فرش برو و «رو به بازار» رو بزن. تا میدان پیش برو. سمت راست هدیه‌سراست. بسته رو آماده کن و سمت چپ در ادارهٔ پست تحویل بده.</p>
<p>با لینک دوم وارد خونهٔ دوستت شو. هدیه رو بردار، به طاقچهٔ سمت راست پنجره نزدیک شو و جاش رو انتخاب کن. برای رسیدن یلدا توی ترمینال نمونه Enter بزن.</p>`)
function action(label,fn){
  const b=document.createElement('button')
  b.textContent=label;b.onclick=fn;$('aside').append(b)
}
let active
function inventory(){
  $('aside').replaceChildren()
  const {inbox,mine,ready,homes}=state
  if(mine)action(mine.posted?'ارسال شد ✓':'بستهٔ آماده',()=>note(mine.posted?'تحویل خانهٔ '+mine.recipient+' شد':'برو پیشخوان ادارهٔ پست'))
  if(!inbox.length)return
  const r=inbox.find(x=>x.id===active)||inbox[0]
  active=r.id
  if(inbox.length>1)action('از '+homes[r.sender]+'  ‹  '+(inbox.indexOf(r)+1)+' / '+inbox.length,()=>{
    if(held)return note('اول هدیه رو بذار یا برگردون')
    active=inbox[(inbox.indexOf(r)+1)%inbox.length].id
    inventory()
  })
  action(ready?'✉  نامه در خانه':'✦  ستارهٔ نامه',()=>use('letter'))
  if(!r.opened)action('باز کردن بسته',()=>use('gift'))
  if(!held && r.slot==null)action('دیدن بسته دم در',()=>face('gift'))
  action(held?'چیدن روی طاقچه':r.opened?'برداشتن '+titles[r.gift]:'برداشتن بسته',()=>use(held?'shelf':'pickup'))
  if(held)action('برگردان',()=>{held=false;delivery.carry(null);inventory()})
}
function placing(on){
  delivery.placeMode(on)
  document.body.classList.toggle('placing',on)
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
async function sync(){
  if(loading)return
  loading=true
  try{
    const next=await api('state')
    if(JSON.stringify(next)===JSON.stringify(state))return
    if(!state)note('برای بیرون رفتن «رو به در» رو بزن • حرکت با WASD و کشیدن تصویر')
    else if(next.ready&&!state.ready){play(990,784,659,523);note('یلدا رسید!')}
    else if(next.inbox.length>state.inbox.length){play(523,784);note('بسته دم دره و نامه داره ستاره می‌شه!')}
    state=next
    $('#name').textContent=state.homes[state.actor]+' • '+state.actor
    $('#time').textContent=state.ready?'شب یلدا':'آزمایشی • ۱۷:۵۹'
    update(state);inventory()
  }catch{note('با لینک تازهٔ ترمینال نمونه وارد شو')}
  finally{loading=false}
}
async function use(kind){
  if(!state||dialog.open)return
  const [type,id]=kind.split(':')
  kind=type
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
      placing(false);held=false;delivery.carry(null);play(247,370,494);await sync();inventory()
    }catch{note('جای دیگه‌ای انتخاب کن')}
    finally{busy=false}
    return
  }
  if(held && id && id!==active && kind==='gift')return note('اول هدیهٔ توی دستت رو بذار')
  if(kind==='market'){face(kind);return note('مسیر رو تا دو پیشخوان میدان ادامه بده')}
  if(kind==='door'||kind==='window'){
    const open=toggle(kind)
    if(open==null)return note('یک قدم از در فاصله بگیر')
    play(...(kind==='door'?[96,132,81]:[390,520]))
    return note(names[kind]+(open?' باز شد':' بسته شد'))
  }
  if(kind==='shop'){
    if(ready||mine)return note(ready?'ارسال آزمایشی به پایان رسید':mine.posted?'بسته ارسال شده':'بسته آماده است، به پست برو')
    const id=crypto.randomUUID()
    show('هدیه‌سرا',shop(),'ببند و کادو کن',async f=>{
      await api('prepare',{id,body:f.get('body'),design:+f.get('design'),gift:+f.get('gift')})
      play(330,494,660);note('حالا بسته رو به پست ببر')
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
    if(!mine||mine.posted||ready)return note(!mine?'اول در هدیه‌سرا بسته بساز':mine.posted?'قبلاً ارسال شده':'زمان ارسال تمام شده')
    const addresses=Object.keys(homes).filter(n=>+n!==actor)
    show('بسته برای کیه؟','<div class="addresses">'+addresses.map((n,i)=>
      '<label class="card"><input required type="radio" name="to" value="'+n+'"><b>⌂ '+Number(n).toLocaleString('fa')+'</b><strong></strong></label>').join('')+'</div>','تحویل به پست',async f=>{
      const address=Number(f.get('to').replace(/[۰-۹]/g,n=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
      if(!homes[address] || address===actor)throw Error('این آدرس معتبر نیست. بسته پیش توست.')
      await api('post',{id:mine.id,to:address})
      play(150,520,784);note('نامه به آسمان '+homes[address]+' رسید')
    })
    document.querySelectorAll('.addresses strong').forEach((el,i)=>el.textContent=homes[addresses[i]])
  }
  if(kind==='letter'&&r){
    if(!ready){face('window');play(784,1175);return note('ستارهٔ '+homes[r.sender]+' • شب یلدا باز می‌شه')}
    try{
      const data=await api('read',{id:r.id})
      play(440,554,659)
      show('نامه‌ای از '+homes[r.sender],'<p class="paper"></p>')
      $('section p').textContent=data.body
    }catch{note('نامه فعلاً در دسترس نیست')}
  }
  if((kind==='gift'||kind==='pickup')&&r){
    if(!r.opened && kind==='gift'){
      try{await api('open',{id:r.id});play(660,880,1320);await sync();return note(titles[r.gift]+' از طرف '+homes[r.sender])}
      catch{return note('بسته باز نشد')}
    }
    held=true;delivery.carry(r.id);inventory();note('به طاقچهٔ راست پنجره برو و جای هدیه رو انتخاب کن')
  }
  if(kind==='shelf'){
    if(!r)return note('هنوز هدیه‌ای نرسیده')
    if(near()!=='shelf'){face('shelf');return note('به طاقچهٔ سمت راست نزدیک‌تر شو')}
    if(!held)return note('اول هدیه‌ات رو بردار')
    placing(true)
    note('روی جای دلخواه بزن یا با فلش‌ها انتخاب کن و Enter بزن')
  }
}
$('canvas').addEventListener('use',e=>use(e.detail))
$('#turn').onclick=()=>face('door')
$('#act').onclick=()=>{if(delivery.placing)return use('slot');const target=near();face(target);use(target)}
setInterval(()=>$('#act').textContent=delivery.placing?'گذاشتن هدیه':names[near()],150)
$('#new').onclick=()=>Object.keys(state?.homes||{}).length>=9?note('تمام پلاک‌های این کوچه پر شده'):show('خانهٔ آزمایشی تازه','<label>نام نمایشی<input required maxlength="18" name="name"></label>','ساکن شو',async f=>{
  const {key}=await api('create',{name:f.get('name')})
  location.hash=key
})
window.addEventListener('hashchange',()=>location.reload())
await sync()
setInterval(sync,1100)
