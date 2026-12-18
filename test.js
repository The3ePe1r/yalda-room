import service from './worker.js'
import {local} from './db.js'
import assert from 'node:assert/strict'
const DB=local(':memory:')
async function api(url,body,status=200){
const r=await service.fetch(new Request('https://example.org/api/'+url,{method:'POST',body:JSON.stringify(body)}),{DB})
assert.equal(r.status,status)
return r.json()
}
Date.now=()=>Date.parse('2026-12-21T14:29Z')
for(let kind=0;kind<20;kind++){
const {id,key}=await api('create',{name:'یلدا'})
const data={id,kind,letter:'محرمانه',sender:'مهمان'}
await api('gift',{...data,slot:28},403)
for(let slot=0;slot<29;slot++)await api('gift',{...data,slot})
await api('gift',{...data,slot:0},409)
const room=await api('room',{id})
assert.equal(room.gifts.length,29)
assert(!JSON.stringify(room).includes(data.letter))
await api('read',{id,key,slot:0},403)
Date.now=()=>Date.parse('2026-12-21T14:30Z')
await api('read',{id,slot:0},403)
assert.equal((await api('read',{id,key,slot:0})).letter,data.letter)
Date.now=()=>Date.parse('2026-12-21T14:29Z')
}
console.log('20 x 29 placements, collisions, privacy and time lock OK')

// Camera stops keep all four columns visible without revealing the end of the room.
const {stopPose}=await import('./world.js')
for(const [w,h] of [[210,455],[210,380],[507,380],[676,380],[798,380]]){
 for(let extra=0;extra<=2;extra++){
  assert.equal(stopPose(99,extra,w,h).index,1)
  assert.equal(stopPose(-99,extra,w,h).index,-1-extra)
  for(let i=-1-extra;i<=1;i++){
   const {x,z}=stopPose(i,extra,w,h)
   const half=w/(2*Math.min(h/350,w/206)*(1+z*.5))
   assert(Math.abs(i*258-x)+78<=half)
   assert(x+half<=387.01&&x-half>=-387.01-extra*258)
  }
 }
}
console.log('Camera framing and limits OK')

const {frameSize,skySize,composition}=await import('./world.js')
for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,768],[1600,800],[430,932]]){
 const [w,h]=frameSize(width,height)
 assert(Math.abs(w/h-width/height)<.003)
 const a=composition(w,h),b=composition(w+1,h)
 assert(Math.abs(a.anchor-b.anchor)<.004 && Math.abs(a.table-b.table)<.01)
 assert(a.anchor+(240+64*a.table-168)*Math.min(1/350,w/h/206)<.925)
}
console.log("Scene aspect, cat clearance and scaling OK")

const {pane}=await import('./interior.js')
assert.equal(pane.width,pane.right-pane.left)
assert.equal(pane.height,pane.bottom-pane.top)
assert.equal(pane.width/pane.height,(pane.right-pane.left)/(pane.bottom-pane.top))
assert(pane.width<200 && pane.height>=130)
const {casement}=await import('./interior.js')
for(const phase of [0,.45,1]){
 const scales=[]
 const c=new Proxy({scale(x,y){scales.push([x,y])}}, {get(obj,k){return obj[k]??(()=>{})}})
 const gradient={addColorStop(){}}
 c.createLinearGradient=c.createRadialGradient=()=>gradient
 casement(c,0,1,phase)
 assert(scales.every(([x,y])=>Math.abs(x)===Math.abs(y)))
}
console.log('Window opens with uniform horizontal and vertical scale')
assert(frameSize(1366,768)[1]>=475)
assert(frameSize(390,844)[0]>=264)
assert.deepEqual(skySize(1366,768),[676,380])
const {constellation}=await import('./constellation.js')
for(const [w,h,header] of [[320,568,105],[390,844,110],[844,390,52],[640,320,52],[1366,768,105]]){
 const stars=constellation(w,h,header,24)
 const four=constellation(w,h,header,4)
 assert.deepEqual(four.map(p=>[p.x,p.y]),stars.slice(0,4).map(p=>[p.x,p.y]))
 assert(four[1].x-four[0].x>w*.5 && four[2].y-four[3].y>h*.14)
 for(const p of stars){
 assert(p.y>header && p.y<=h*.55 && p.x>=22 && p.x<=w-22)
 assert(p.hit>=24 && Math.hypot(p.x-w*.756,p.y-h*.242)>Math.min(h*.074,w*.089)+15)
 for(const q of stars)if(q!==p)assert(Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>=(p.hit+q.hit)/2)
 }
}
console.log('Star spread, moon clearance and separate touch targets OK')
const {catReaction}=await import('./world.js')
assert.deepEqual(catReaction(-Infinity),{eye:0,twitch:0})
assert.deepEqual(catReaction(.35),{eye:1,twitch:0})
assert(catReaction(.84).twitch>1 && catReaction(.84).eye===1)
assert.deepEqual(catReaction(2.7),{eye:0,twitch:0})
console.log('Cat wakes, flicks ear and falls asleep OK')
for(const [w,h,dpr] of [[390,844,3],[1366,768,1.25],[1920,1080,1],[768,1024,2]]){
 assert.deepEqual(frameSize(w,h,dpr),[Math.round(w*dpr),Math.round(h*dpr)])
}
assert(frameSize(3840,2160,2)[0]<=4096)
assert.deepEqual(skySize(390,844),skySize(1170,2532))
const {windowMotion}=await import('./world.js')
assert.deepEqual(windowMotion(0),{leaves:0,open:0})
assert(windowMotion(300).leaves>0 && windowMotion(300).open===0)
assert(windowMotion(950).leaves===1 && windowMotion(950).open<.5)
assert(windowMotion(1550).open<1)
assert.deepEqual(windowMotion(1700),{leaves:1,open:1})
const {lanternMotion}=await import('./world.js')
for(const i of [-1,0]){
 let low=1,high=-1
 for(let frame=0;frame<300;frame++){
 const {swing,tilt}=lanternMotion(frame/30,i)
 low=Math.min(low,swing);high=Math.max(high,swing)
 assert(Math.abs(swing)<.09 && Math.abs(tilt)<.07)
 assert(Math.abs(swing-lanternMotion((frame+1)/30,i).swing)<.007)
 }
 assert(high-low>.09)
}
console.log('Smooth independent lantern swings OK')

// A code and both generations of owner links must grant the same room access.
{
 const {id,key,code}=await api('create',{name:'آزمایش'})
 assert.match(code,/^\d{6}$/)
 const guest=await api('room',{id})
 assert.equal(guest.owner,false)
 assert(!('code' in guest))
 assert.equal((await api('room',{id,key:code})).owner,false)
 for(let n=0;n<2;n++){
  const session=await api('login',{code})
  assert.equal(session.id,id)
  const owner=await api('room',session)
  assert(owner.owner)
  assert.equal(owner.code,code)
  await api('read',{...session,slot:0},403)
 }
 assert.equal((await api('room',{id,key})).code,code)
 DB.prepare('DELETE FROM access_codes WHERE room=?').bind(id).run()
 assert(!('code' in await api('room',{id})))
 const restored=await api('room',{id,key})
 assert.match(restored.code,/^\d{6}$/)
 assert.equal((await api('login',{code:restored.code})).id,id)
 let wrong='000000'
 while(DB.prepare('SELECT room FROM access_codes WHERE code=?').bind(wrong).first())wrong=String(Number(wrong)+1).padStart(6,'0')
 for(let i=0;i<5;i++)await api('login',{code:wrong},401)
 await api('login',{code:restored.code},429)
 const now=Date.now()
 Date.now=()=>now+901000
 assert.equal((await api('login',{code:restored.code})).id,id)
 console.log('Private links, reusable codes, existing rooms, guest privacy and throttling OK')
}

{
 const {play}=await import('./world.js')
 const surface=new EventTarget(),stops=[],game={extra:2,onStop:n=>stops.push(n)}
 globalThis.window=new EventTarget()
 globalThis.requestAnimationFrame=()=>1
 globalThis.cancelAnimationFrame=()=>{}
 const canvas={parentElement:surface,width:1000,height:600,getContext:()=>({}),getBoundingClientRect:()=>({left:50,width:1000})}
 const engine=play(canvas,()=>game,()=>{})
 function wheel(clientX,deltaY,ctrlKey=false){
 surface.dispatchEvent(Object.assign(new Event('wheel'),{clientX,deltaY,deltaX:0,ctrlKey}))
 }
 wheel(800,-100);wheel(800,-100);wheel(100,100)
 wheel(520,-3);wheel(520,-3);wheel(900,-3);wheel(900,1)
 wheel(100,-3,true)
 game.modal=true;wheel(900,-3);game.modal=false
 game.sky=true;wheel(100,-3);game.sky=false
 engine.go(-3);wheel(100,100)
 engine.destroy();wheel(100,-3)
 assert.deepEqual(stops,[1,0,-1,1,0,-3,0])
 console.log('Wheel targets, repeated ticks, return, modal and sky guards OK')
}
{
 const {id,key}=await api('create',{name:'رنگ'})
 await api('theme',{id,theme:1},403)
 await api('theme',{id,key,theme:4},400)
 for(const theme of [1,2,3,0]){
  await api('theme',{id,key,theme})
  const room=await api('room',{id})
  assert.equal(room.theme,theme)
  assert.equal(room.unlock-room.now,Date.parse('2026-12-21T14:30Z')-Date.now())
 }
 console.log('Owner-only themes, persistence and server countdown OK')
}
