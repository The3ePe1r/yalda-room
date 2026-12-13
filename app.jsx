import {Hafez,Countdown} from './rituals.jsx'
import React,{useEffect,useRef,useState as state} from 'react'
import {createRoot} from 'react-dom/client'
import {constellation} from './constellation.js'
import {roomSound} from './sound.js'
import {play,icon,point,setItems} from './world.js'
const quietMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const kinds='ساعت|صندوقچه|گلدان|فانوس|قاب منظره|دیوان حافظ|کادو|شمع|خرگوش|گل رز|رادیو|نامه|کرهٔ زمین|کشتی|خرس|شمعدانی|گوی برفی|پرنده|ماه|خانه'.split('|')
const fa=x=>x.toLocaleString('fa-IR')
const storage=localStorage,id=new URLSearchParams(location.search).get('r'),key=storage['key'+id]
const incoming=new URLSearchParams(location.hash.slice(1)).get('owner')
if(incoming)history.replaceState(null,'','/')
const digits=s=>s.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
function remember(room,suffix=''){
 storage['key'+room.id]=room.key
 storage.last=room.id
 location.replace('/?r='+room.id+suffix)
}
const demo=[{slot:1,kind:5},{slot:5,kind:2},{slot:18,kind:0},{slot:22,kind:15}]
function Gift({n}){return <canvas width="80" height="80" role="img" aria-label={kinds[n]} ref={el=>{if(el)icon(el,n)}}/>}
const icons={help:'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3v.2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',music:'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0',plus:'M12 4v16M4 12h16',back:'M15 5l-7 7 7 7',close:'M5 5l14 14M19 5L5 19'}
function Icon({n}){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icons[n]}/></svg>}
function Meteor({pos,delay,onBorn}){
 const finished=useRef(false)
 function finish(){
 if(!finished.current){finished.current=true;onBorn()}
 }
 useEffect(()=>{
 const fallback=setTimeout(finish,quietMotion()?20:1100+delay*1000)
 return ()=>clearTimeout(fallback)
 },[delay])
 const dx=(pos.x<innerWidth/2?1:-1)*innerWidth*.48,dy=-pos.y-24
 const style={left:pos.x,top:pos.y,'--dx':dx+'px','--dy':dy+'px','--angle':Math.atan2(dy,dx)+'rad',animationDelay:delay+'s'}
 return <i aria-hidden="true" className="meteor" style={style} onAnimationEnd={finish}/>
}
function Letters({letters,page,slot,star,pending,born}){
 const field=useRef(),[points,setPoints]=state([])
 React.useLayoutEffect(()=>{
 const area=field.current,caption=area.previousElementSibling
 const place=()=>setPoints(constellation(area.clientWidth,area.clientHeight,caption.offsetTop+caption.offsetHeight,letters.length))
 const observer=new ResizeObserver(place)
 observer.observe(area);observer.observe(caption);place()
 return ()=>observer.disconnect()
 },[letters.length])
 return <div className="stars" ref={field}>{letters.map(({slot:n},j)=>{
 const pos=points[j]
 if(!pos)return null
 const color=storage[id+'fav'+n]?'#ff6469':storage[id+'seen'+n]?'white':'#ffce68'
 const arriving=pending.includes(n)
 return <React.Fragment key={n}>
 {arriving&&<Meteor pos={pos} delay={.15+j*.045} onBorn={()=>born(n)}/>}
 <button key={arriving?"incoming":"ready"} disabled={arriving} className={arriving?'arriving':n===slot?'active':''} style={{color,left:pos.x,top:pos.y,width:pos.hit,height:pos.hit,animationDelay:-j*1.63+'s','--size':15+(j*5)%8+'px'}} onClick={()=>star(n,pos)} aria-label={'نامهٔ '+fa(page*24+j+1)}><span className="pixelStar"/></button></React.Fragment>
 })}</div>
}
function App(){
 const [room,R]=state({name:'',gifts:id?[]:demo}),[modal,M]=state(''),[kind,K]=state(null),[slot,S]=state(null),[sky,Y]=state(false),[msg,T]=state(''),[busy,B]=state(false),[music,U]=state(false),[page,P]=state(0),[read,D]=state(null)
 const scene=useRef(),timer=useRef(),letter=useRef(''),sender=useRef(''),audio=useRef(),[fav,V]=state(0)
 const [pending,setPending]=state([]),[landing,land]=state(null),[flight,fly]=state(null)
 const last=useRef(null)
 function born(n){
 setPending(prev=>prev.filter(x=>x!==n))
 storage[id+'born'+n]=1
 audio.current?.sparkle()
 }
 const {owner,open,gifts,name}=room,extra=Math.floor(Math.max(0,gifts.length-16)/12),placing=kind!==null
 const note=s=>{T(s);clearTimeout(timer.current);timer.current=setTimeout(()=>T(''),3500)}
 async function api(route,body={}){
 const r=await fetch('/api/'+route,{method:'POST',body:JSON.stringify({id,key,...body})})
 const v=await r.json()
 if(!r.ok)throw Object.assign(new Error(v.error),{status:r.status})
 return v
 }
 async function act(fn){if(busy)return;B(true);try{await fn()}catch(e){note(e.status?e.message:'اتصال برقرار نشد، دوباره امتحان کن')}finally{B(false)}}
 async function refresh(){
 const v=await api('room')
 v.deadline=Date.now()+v.unlock-v.now
 // Remember arrivals between visits, without replaying the entire room on first load.
 if(last.current&&last.current.gifts.length>v.gifts.length)return last.current
 if(v.owner){
 const fresh=v.gifts.filter(g=>!storage[id+'born'+g.slot])
 if(last.current||storage[id+'visited']){
 setPending(prev=>[...new Set([...prev,...fresh.map(g=>g.slot)])])
 const added=last.current&&fresh.find(g=>!last.current.gifts.some(old=>old.slot===g.slot))
 if(added&&!current.current.sky){
 land({slot:added.slot,start:performance.now()/1000})
 audio.current?.land(added.kind,.39)
 note('یه یادگاری تازه رسید')
 }
 }else for(const g of fresh)storage[id+'born'+g.slot]=1
 storage[id+'visited']=1
 }
 last.current=v;R(v);return v
 }
 useEffect(()=>{

 if(incoming){M('recover');act(()=>login(incoming));return}
 if(id){act(async()=>{const v=await refresh();if(v.owner&&location.hash==='#new'){M('share');history.replaceState(null,'',location.search)}})
 const interval=setInterval(()=>refresh().catch(()=>{}),15000);return()=>clearInterval(interval)}
 },[])
 useEffect(()=>{
 if(!room.deadline||room.open)return
 const timer=setTimeout(()=>refresh().catch(()=>{}),Math.max(500,Math.min(2147483000,room.deadline-Date.now()+100)))
 return ()=>clearTimeout(timer)
 },[room.deadline,room.open])
 const [preview,paint]=state(null),[book,markBook]=state(null)
 function fal(n=null){markBook(n);M('hafez')}
 const quiet=useRef(quietMotion())
 const [stop,setStop]=state(0),engine=useRef(),current=useRef()
 current.current={quiet:quiet.current,theme:modal==='theme'?preview:room.theme,landing,creak:()=>audio.current?.window(),onStop:setStop,gifts,extra,placing,slot,kind,modal,sky,show:()=>Y(true),select(n){
 if(n==null){if(!placing)enter();return}
 if(!placing&&gifts.find(g=>g.slot===n)?.kind===5)return fal(n)
 if(gifts.some(g=>g.slot===n)){if(!placing)enter(n)}else if(placing)S(n)
 }}
 useEffect(()=>{engine.current=play(scene.current,()=>current.current,n=>current.current.select(n));return()=>engine.current.destroy()},[])
 useEffect(()=>{audio.current?.sky(sky)},[sky])
 useEffect(()=>()=>audio.current?.close(),[])
 function sound(){
 if(audio.current){audio.current.close();audio.current=null;U(false);return}
 try{audio.current=roomSound();audio.current.sky(sky);U(true)}
 catch{note('صدا روی این دستگاه در دسترس نیست')}
 }
 function enter(n,list=gifts){
 const target=n??pending[0]
 S(n??null);P(Math.max(0,Math.floor(list.findIndex(g=>g.slot===target)/24)));engine.current.open()
 }
 function pick(n){
 K(n);M('');S(null)
 const first=Array.from({length:28+extra*12},(_,i)=>i).find(i=>!gifts.some(g=>g.slot===i)&&(i<12||i>=16))
 engine.current.go(point(first??12).pos)
 }
 async function send(){
 await act(async()=>{
 try{await api('gift',{kind,slot,sender:sender.current,letter:letter.current})}
 catch(e){if(e.status===409){await refresh();M('');S(null)}throw e}
 const latest=last.current||room
 const updated=latest.gifts.some(g=>g.slot===slot)?latest:{...latest,gifts:[...latest.gifts,{slot,kind}]}
 last.current=updated;R(updated)
 land({slot,start:performance.now()/1000})
 audio.current?.land(kind,.39)
 setPending(prev=>[...new Set([...prev,slot])])
 M('');K(null);letter.current='';sender.current=''
 await new Promise(resolve=>setTimeout(resolve,760))
 enter(slot,last.current.gifts)
 note('یه ستاره به آسمون '+name+' اضافه کردی')
 })
 }
 const copy=async value=>{try{await navigator.clipboard.writeText(value);note('کپی شد')}catch{prompt('کپی کن',value)}}
 function star(n,pos){
 if(busy||flight)return
 S(n)
 act(async()=>{
 fly(pos);audio.current?.paper()
 try{
 const [letter]=await Promise.all([
 id&&owner&&open?api('read',{slot:n}):null,
 new Promise(resolve=>setTimeout(resolve,quietMotion()?100:1050))
 ])
 if(!id)return M('create')
 if(!owner||!open)return M('locked')
 if(!quietMotion()){
 fly({...pos,unseal:true})
 await new Promise(resolve=>setTimeout(resolve,820))
 }
 D(letter);storage[id+'seen'+n]=1;M('letter')
 }finally{fly(null)}
 })
 }
 function locate(){Y(false);M('');engine.current.go(point(slot).pos)}
 async function login(value){
 const raw=digits(value.trim())
 if(/^\d{6}$/.test(raw))return remember(await api('login',{code:raw}))
 let credential=raw
 if(raw.includes('#owner=')){
 const url=new URL(raw,location.origin)
 if(url.origin!==location.origin)return note('لینک ورود معتبر نیست')
 credential=url.hash.slice(7)
 }
 if(!/^[a-f0-9-]{36}\.(?:[a-f0-9-]{36}|[a-f0-9]{64})$/.test(credential))return note('کد ۶ رقمی یا لینک خصوصی رو وارد کن')
 const [id,key]=credential.split('.')
 if(!(await api('room',{id,key})).owner)return note('لینک ورود معتبر نیست')
 remember({id,key})
 }
 const recovery=location.origin+'/#owner='+id+'.'+key
 return <main>
 <canvas className="world" aria-label="اتاق یلدا، حرکت با کشیدن یا کلیدهای جهت‌دار" ref={scene}/>
 {!sky&&<><div className="shade"/>
 <header><h1><a href="/"><Gift n={22}/>یلدانه<span className="accessible">، اتاق شب یلدا و نامه‌های دوستان</span></a></h1><div className="tools"><button className="falIcon" aria-label="فال حافظ" title="فال حافظ" onClick={()=>fal()}><Gift n={5}/></button><button aria-label="راهنما" onClick={()=>M('help')}><Icon n="help"/></button><button className={music?'on':''} aria-label="موسیقی و صدای محیط" aria-pressed={music} onClick={sound}><Icon n="music"/></button></div></header>
 {[-1,1].map(d=><button key={d} disabled={d>0?stop===1:stop===-1-extra} aria-label={d>0?'راست':'چپ'} className={'arrow '+(d>0?'right':'left')} onClick={()=>engine.current.walk(d)}><span className="step"/></button>)}
 <button className="look" onClick={()=>enter()} disabled={placing}><Gift n={11}/>آسمون نامه‌ها</button>
 <footer>
 {!id?<><button className="primary" onClick={()=>M('create')}><Gift n={6}/>اتاق منو بساز</button><button className="link" onClick={()=>M('recover')}>ورود به اتاقم</button></>:placing?<><button className="primary" disabled={slot==null} onClick={()=>M('write')}>{slot==null?'یه جای خالی انتخاب کن':'نامه‌مو بنویسم'}</button><button className="link" onClick={()=>{K(null);S(null);M('choose')}}>تغییر هدیه</button></>:<><strong>{name?'یلدای '+name+' · '+fa(gifts.length)+' هدیه':'در حال دریافت اتاق…'}</strong><button className="primary" disabled={!name} onClick={()=>M(owner?'share':'choose')}>{owner?'دعوت و کد ورود':'یه یادگاری بذار'}</button><button className="link" onClick={()=>owner?(paint(room.theme??0),M('theme')):M('create')}>{owner?'رنگ اتاق':'اتاق خودمو بسازم'}</button></>}
 </footer></>}
 {sky&&<section className="sky" inert={!!flight}>
 <div className="caption"><h1>آسمون {name||'یلدانه'}</h1>
 <p>{id&&!open&&room.deadline?<Countdown deadline={room.deadline}/>:!gifts.length?'اولین ستاره با یه هدیه روشن می‌شه':'هر ستاره یه نامه‌ست'}</p></div>
 <Letters letters={gifts.slice(page*24,page*24+24)} page={page} slot={slot} star={star} pending={pending} born={born}/>
 <div className="tools skySound"><button aria-label="صدای محیط" aria-pressed={music} className={music?"on":""} onClick={sound}><Icon n="music"/></button></div>
 <footer>{gifts.length>24&&<div><button disabled={!page} onClick={()=>P(page-1)}>قبلی</button> {fa(page+1)} <button disabled={(page+1)*24>=gifts.length} onClick={()=>P(page+1)}>بعدی</button></div>}<button className="primary" onClick={()=>Y(false)}>برگشت به اتاق</button></footer>
 
 </section>}
 {flight&&<div className="flight" aria-hidden="true" style={{'--x':flight.x+'px','--y':flight.y+'px'}}>
 <span className="pixelStar"/><div className={'envelope'+(flight.unseal?' unseal':'')}><span/><i/></div></div>}
 {modal&&<div className={"veil "+modal} onClick={e=>e.target===e.currentTarget&&M('')}><article role="dialog" aria-modal="true">
 <button className="close" aria-label="بستن" onClick={()=>M('')}><Icon n="close"/></button>
 {modal==='hafez'&&<Hafez Gift={Gift} onLetter={book==null?null:()=>{M('');enter(book)}}/>}
 {modal==='theme'&&owner&&<><h2>رنگ اتاق</h2><div className="samples">
 {['اناری','فیروزه‌ای','نیلی','دارچینی'].map((title,i)=><button key={i} aria-pressed={preview===i} onClick={()=>paint(i)} disabled={busy}><i/>{title}</button>)}</div>
 <button className="primary" disabled={busy} onClick={()=>act(async()=>{
 const {theme}=await api('theme',{theme:preview})
 R(old=>({...old,theme}));M('');note('رنگ اتاق ذخیره شد')
 })}>ذخیرهٔ رنگ</button></>}
 {modal==='help'&&<><h2>شب یلدا چطور می‌گذره؟</h2><p>با هر بار کشیدن به چپ یا راست، به بخش کناری می‌ری. با فلش‌های چپ و راست هم می‌تونی بین طاقچه‌ها و پنجره جابه‌جا بشی. با اسکرول رو به جلو به طاقچهٔ سمت نشانگر می‌ری و با اسکرول رو به عقب به پنجره برمی‌گردی. اتاقت رو بساز و لینک دعوت رو برای دوستات بفرست. هر مهمون یه هدیه روی طاقچه یا لبهٔ پنجره می‌ذاره و یه نامه برات می‌نویسه.</p><p>روی پنجره بزن تا ستاره‌ها رو ببینی. فقط خودت می‌تونی از ساعت ۱۸ شب یلدا به وقت ایران نامه‌ها رو بخونی.</p><button className="primary" onClick={()=>M('')}>فهمیدم</button><p><a className="link" href="/guide.html" target="_blank" rel="noopener">راهنمای ساخت اتاق و ارسال هدیه</a></p></>}
 {modal==='create'&&<form onSubmit={e=>{e.preventDefault();let name=e.target.person.value.trim();if(name)act(async()=>{let v=await api('create',{name});remember(v,'#new')})}}><Gift n={0}/><h2>اتاق یلدای تو</h2><input name="person" required autoFocus maxLength="30" placeholder="اسمت چیه؟"/><button className="primary" disabled={busy}>اتاق منو بساز</button></form>}
 {modal==='recover'&&<form onSubmit={e=>{e.preventDefault();const raw=e.currentTarget.elements.login.value;act(()=>login(raw))}}>
 <h2>ورود به اتاقم</h2>
 <label htmlFor="access">کد ۶ رقمی یا لینک خصوصی‌ت رو وارد کن</label>
 <input id="access" name="login" autoFocus required dir="ltr" autoComplete="off" maxLength={300} placeholder="کد یا لینک ورود" />
 <button className="primary" disabled={busy}>{busy?'در حال ورود…':'ورود به اتاقم'}</button>
 {storage.last&&<a className="link" href={'/?r='+storage.last}>باز کردن آخرین اتاق من</a>}
 </form>}
 {modal==='share'&&owner&&<><h2>یلدای {name}</h2>
 <button className="link" onClick={()=>{paint(room.theme??0);M('theme')}}>تغییر رنگ اتاق</button>
 <section className="accessBox">
 <strong>ورود خصوصی به اتاقم</strong>
 <b dir="ltr">{room.code}</b>
 <div><button className="link" onClick={()=>copy(room.code)}>کپی کد</button>
 <button className="link" onClick={()=>copy(recovery)}>کپی لینک خصوصی</button></div>
 <p>کد یا لینک خصوصی رو پیش خودت نگه دار. هر کدوم برای ورود به‌عنوان صاحب اتاق کافیه.</p>
 </section>
 <p>برای دوستات فقط لینک دعوت رو بفرست.</p>
 <button className="primary" onClick={()=>copy(location.origin+'/?r='+id)}>کپی لینک دعوت</button></>}
 {modal==='choose'&&<><h2>یه هدیه انتخاب کن</h2><div className="grid">{kinds.map((k,n)=><button key={n} title={k} onClick={()=>pick(n)}><Gift n={n}/><small>{k}</small></button>)}</div></>}
 {modal==='write'&&<form onSubmit={e=>{e.preventDefault();if(letter.current.trim())send()}}><Gift n={kind}/><h2>نامه برای {name}</h2><textarea required maxLength={1000} defaultValue={letter.current} onChange={e=>letter.current=e.target.value} placeholder="حرف دلت رو بنویس…"/><input maxLength={30} defaultValue={sender.current} onChange={e=>sender.current=e.target.value} placeholder="اسم تو، برای ناشناس موندن خالی بذار"/><button disabled={busy} className="primary">فرستادن نامه و هدیه</button><button type="button" className="link" onClick={()=>M('')}>تغییر جای هدیه</button></form>}
 {modal==='locked'&&<><h2>نامهٔ مهر و موم شده</h2>{!open&&room.deadline&&<Countdown deadline={room.deadline}/>}<p>{owner?(open?'وقتشه نامه‌ت رو بخونی.':'۳۰ آذر، ساعت ۱۸ به وقت ایران بیا و نامه‌ت رو بخون.'):'فقط صاحب اتاق می‌تونه این نامه رو بخونه.'}</p><button className="primary" onClick={locate}>دیدن یادگاری</button></>}
 {modal==='letter'&&<><h2>از طرف {read.sender||'ناشناس'}</h2><p className="paper">{read.letter}</p><button className="link" onClick={()=>{let k=id+'fav'+slot;if(storage[k])storage.removeItem(k);else storage[k]=1;V(fav+1)}}>{storage[id+'fav'+slot]?'حذف از علاقه‌مندی‌ها':'افزودن به علاقه‌مندی‌ها'}</button><button className="primary" onClick={locate}>دیدن یادگاری</button></>}
 </article></div>}
 {msg&&<output>{msg}</output>}
 </main>
}
const root=createRoot(document.getElementById('root'))
function boot(){
 const art=new Image(),table=new Image()
 art.src='/items.webp'
 table.src='/table.webp'
 Promise.all([art.decode(),table.decode().catch(()=>null)]).then(()=>{
 setItems(art,table.naturalWidth?table:null)
 root.render(<App/>)
 }).catch(()=>root.render(<main><button className="primary" onClick={boot}>بارگذاری دوبارهٔ وسایل</button></main>))
}
boot()
