import {update,toggle,near,face,carry} from './room.js'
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
  $('p').textContent=''
  $('#submit').hidden=!button
  $('#submit').textContent=button||''
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy||!save)return
    busy=true
    try{await save(new FormData(form));dialog.close();await sync()}
    catch(err){$('p').textContent=err.message}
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
function inventory(){
  $('aside').replaceChildren()
  const {received:r,mine,ready}=state
  if(mine)action(mine.posted?'ارسال شد ✓':'بستهٔ آماده',()=>note(mine.posted?'تحویل خانهٔ '+mine.recipient+' شد':'برو پیشخوان ادارهٔ پست'))
  if(!r)return
  action(ready?'نامه در خانه':'نامه در آسمان',()=>use('letter'))
  if(!r.opened)action('باز کردن بسته',()=>use('gift'))
  action(held?'در دست • انتخاب جای هدیه':r.opened?'هدیهٔ من':'برداشتن بسته',()=>use(held?'shelf':'pickup'))
  if(held)action('برگردان',()=>{held=false;carry(false);inventory()})
}
async function sync(){
  if(loading)return
  loading=true
  try{
    const next=await api('state')
    if(JSON.stringify(next)===JSON.stringify(state))return
    if(!state)note('برای بیرون رفتن «رو به در» رو بزن • حرکت با WASD و کشیدن تصویر')
    else if(next.ready&&!state.ready){play(990,784,659,523);note('یلدا رسید!')}
    else if(next.received&&!state.received){play(523,784);note('یه بسته از راه رسید!')}
    state=next
    $('#name').textContent=state.homes[state.actor]+' • '+state.actor
    $('#time').textContent=state.ready?'شب یلدا':'آزمایشی • ۱۷:۵۹'
    update(state);inventory()
  }catch{note('با لینک تازهٔ ترمینال نمونه وارد شو')}
  finally{loading=false}
}
async function use(kind){
  if(!state||dialog.open)return
  const {mine,received:r,ready,actor,homes}=state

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
    show('هدیه‌سرا',`<label>طرح پاکت<select name="design"><option value="0">اناری</option><option value="1">فیروزه‌ای</option></select></label>
    <label>هدیه<select name="gift"><option value="2">گلدان مینا</option><option value="14">خرس کوچولو</option><option value="15">شبدر</option></select></label>
    <label>نامهٔ یلدا<textarea required maxlength="1000" name="body"></textarea></label>`,'ببند و کادو کن',async f=>{
      await api('prepare',{id,body:f.get('body'),design:+f.get('design'),gift:+f.get('gift')})
      play(330,494,660);note('حالا بسته رو به پست ببر')
    })
  }
  if(kind==='post'){
    if(!mine||mine.posted||ready)return note(!mine?'اول در هدیه‌سرا بسته بساز':mine.posted?'قبلاً ارسال شده':'زمان ارسال تمام شده')
    show('ادارهٔ پست',`<label>شمارهٔ خانهٔ گیرنده • ${Object.keys(homes).filter(n=>+n!==actor).join('، ')}<input required inputmode="numeric" name="to"></label>`,'تحویل به پست',async f=>{
      const address=Number(f.get('to').replace(/[۰-۹]/g,n=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(n)))
      if(!homes[address] || address===actor)throw Error('این آدرس معتبر نیست. بسته پیش توست.')
      await api('post',{id:mine.id,to:address})
      play(150,520,784);note('نامه به آسمان '+homes[address]+' رسید')
    })
  }
  if(kind==='letter'&&r){
    if(!ready)return note('پاکت تا شب یلدا توی آسمون می‌مونه')
    try{
      const data=await api('read',{id:r.id})
      play(440,554,659)
      show('نامه‌ای از '+homes[r.sender],'<p></p>')
      $('section p').textContent=data.body
    }catch{note('نامه فعلاً در دسترس نیست')}
  }
  if((kind==='gift'||kind==='pickup')&&r){
    if(!r.opened && kind==='gift'){
      try{await api('open',{id:r.id});play(660,880,1320);await sync();return note('هدیه باز شد. برای چیدن، هدیهٔ من رو بزن')}
      catch{return note('بسته باز نشد')}
    }
    held=true;carry(true);inventory();note('به طاقچهٔ راست پنجره برو و جای هدیه رو انتخاب کن')
  }
  if(kind==='shelf'){
    if(!r)return note('هنوز هدیه‌ای نرسیده')
    if(near()!=='shelf'){face('shelf');return note('به طاقچهٔ سمت راست نزدیک‌تر شو')}
    if(!held)return note('اول هدیه‌ات رو بردار')
    show('جای هدیه رو انتخاب کن','<div id="grid"></div>')
    for(let i=0;i<12;i++){
      const b=document.createElement('button')
      b.type='button';b.textContent=i===r.slot?'◆':i+1
      b.onclick=async()=>{
        try{await api('place',{id:r.id,slot:i});held=false;carry(false);dialog.close();play(247,370);await sync();inventory()}
        catch{$('[role=alert]').textContent='جای هدیه ثبت نشد'}
      }
      $('#grid').append(b)
    }
  }
}
$('canvas').addEventListener('use',e=>use(e.detail))
$('#turn').onclick=()=>face('door')
$('#act').onclick=()=>{const target=near();face(target);use(target)}
setInterval(()=>$('#act').textContent=names[near()],150)
$('#new').onclick=()=>Object.keys(state?.homes||{}).length>=9?note('تمام پلاک‌های این کوچه پر شده'):show('خانهٔ آزمایشی تازه','<label>نام نمایشی<input required maxlength="18" name="name"></label>','ساکن شو',async f=>{
  const {key}=await api('create',{name:f.get('name')})
  location.hash=key
})
window.addEventListener('hashchange',()=>location.reload())
await sync()
setInterval(sync,1100)
