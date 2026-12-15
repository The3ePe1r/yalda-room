import {smokeLayer} from './pocket.js'
import {ticker} from './tehran.js'
import {crowd} from './people.js'
import {clock,finish} from './lighting.js'
import {feast} from './feast.js'
import {details,paint,teaTime} from './winter.js'
import {controls,paused,prefs,touch} from './controls.js'
import {mail,heavens} from './magic.js'
import * as T from './three.module.js'
import {plaza,build,wood,dark,gold,red,blue,cream,parcel,present,envelope,jewel} from './models.js'
import {furnish} from './house.js'
import {street,nearby} from './street.js'
import {frontage,landscape,extension,grove,vacantPlot} from './village.js'
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.03,80)
camera.rotation.order='YXZ'
const drawWorld=finish(renderer,scene,camera)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

await document.fonts.load('30px title')
function texture(w,h,paint){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  const c=el.getContext('2d')
  c.imageSmoothingEnabled=false
  paint(c)
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=map.minFilter=T.NearestFilter
  return map
}

function put(o,x,y,z,parent=scene){
  parent.add(o);o.position.set(x,y,z);return o
}
const group=(...args)=>put(new T.Group(),...args)
function box(x,y,z,w,h,d,color,p){
  return put(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color})),x,y,z,p)
}

function sign(x,y,z,label,p,number){
  const map=texture(240,64,c=>{
    c.fillStyle='#30182a';c.fillRect(0,0,240,64)
    c.strokeStyle='#edb366';c.lineWidth=3;c.strokeRect(4,4,232,56)
    c.fillStyle='#ffe2a1';c.font='34px title';c.textAlign='center';c.fillText(label,120,number?37:43,205)
    if(number){
      c.font='17px title';c.textAlign='left';c.fillStyle='#8fe2cc'
      c.fillText('پلاک '+Number(number).toLocaleString('fa'),12,53)
    }
  })
  const edge=new T.MeshLambertMaterial({color:dark})
  const front=new T.MeshBasicMaterial({map})
  return put(new T.Mesh(new T.BoxGeometry(1.66,.44,.085),[edge,edge,edge,edge,front,edge]),x,y,z,p)
}
scene.add(new T.HemisphereLight(0xffe6f4,0xba8ba8,1.28))
put(new T.DirectionalLight(0xaccaff,1.05),-6,9,5)
put(new T.PointLight(0xffbc75,15,7),0,2.7,.2)
for(const s of [-1,1])put(new T.PointLight(0xff9238,3.8,3.6),s*1.52,2.49,-2.04)

const obstacles=[]
function solid(x,z,w,d){obstacles.push([x,z,w/2+.19,d/2+.19])}
const interior=group(0,0,0)
furnish(interior,solid)
export const life=details(scene)
solid(-1.8,-.71,1,.62)
export const table=feast(scene,camera,solid)
const tea=teaTime(scene,camera)
// Only indoor solids participate in the overhead shadow pass.
scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.layers.enable(1)})
let layout,center,ownActor,guestActor=null,liveHomes=false
let openHomes=new Set(),lastDoorAttempt=0
let drawSmoke
export const pocket={active:false}
const woods=[-1,1].map(side=>({side,root:group(0,0,0),target:null}))
function moveWoods(dt,still){
  for(const end of woods){
    if(end.target===null)continue
    const p=end.root.position
    p.x=still?end.target:T.MathUtils.damp(p.x,end.target,4.2,dt)
    if(Math.abs(p.x-end.target)<.01)p.x=end.target
    end.root.visible=Math.abs(camera.position.x-p.x)<82
  }
}
const tiles=new Map()
let weather,offset=0,market=20
const built=new Map(),vents=[]
function neighborhood(data){
  layout=street(data)
  ownActor=data.actor
  liveHomes=!!data.live
  if(!weather){
    offset=10*layout.origin
    market-=offset
    plaza.value=market
    weather=landscape(scene,offset,solid,vents)
    for(const [x,title,action] of [[15,'هدیه‌سرا','shop'],[20,'ادارهٔ پست','post'],[25,'خانهٔ رنگ','theme']]){
      const marker=group(x-offset,2.7,19.61)
      marker.rotation.y=Math.PI
      sign(0,0,0,title,marker).userData.action=action
    }
    for(const s of [-1,1]){
      const marker=group(market+s*8.19,2.87,16.56)
      marker.rotation.y=-s*Math.PI/2
      sign(0,0,0,s<0?'شیرینی‌سرا':'آجیل‌فروشی',marker).userData.action=s<0?'bakery':'roaster'
    }
    // Suspend the plaque from the existing garland, readable in both directions.
    const route=group(market-4.2,3.524,10)
    build(route,b=>{
      b(0,0,0,2.14,.6,.102,wood)
      for(const x of [-.88,.88])b(x,.34,0,.044,.32,.05,gold)
      for(const y of [-.303,.303])b(0,y,0,2.2,.045,.155,gold)
      b(0,.35,0,2.24,.052,.18,'#dce7ff')
    })
    for(const side of [-1,1]){
      const plaque=sign(0,0,side*.075,'میدان انار',route)
      plaque.rotation.y=side<0?Math.PI:0
      plaque.scale.set(1.22,1.22,1)
    }
  }
  for(const end of woods){
    const slot=end.side<0?layout.left:layout.right
    const x=slot*10+end.side*4.5-offset
    if(end.target===null){
      grove(end.root,end.side)
      end.root.position.x=x
    }
    end.target=x
  }
  stream(true)
}
function discard(root){
  root.removeFromParent()
  root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(o.userData.nickname){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}
    if(Array.isArray(o.material)){
      o.geometry.dispose()
      for(const mat of new Set(o.material)){mat.map?.dispose();mat.dispose()}
    }
  })
}
function nickname(x,y,z,name,parent){
  const map=texture(192,64,c=>{
    c.fillStyle='#160f26a6'
    c.beginPath()
    c.roundRect(2,5,188,54,27)
    c.fill()
    c.font='42px body'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#fff5dc'
    c.fillText(name,96,31,165)
  })
  map.minFilter=map.magFilter=T.LinearFilter
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  const tag=new T.Mesh(new T.PlaneGeometry(.85,.25),material)
  tag.userData.nickname=true
  return put(tag,x,y,z,parent)
}
const people=crowd(scene,camera,nickname,discard)
function roomId(){return camera.position.z<3.32?(guestActor??ownActor):null}
export function guestHome(){return guestActor}
export function outsidePosition(){
  const {x,z}=camera.position
  if(!layout||paused()||document.hidden)return null
  return {x:x+offset,z,yaw:camera.rotation.y,seated:seated(),room:roomId()}
}
export function showNeighbors(players){people.update(players,offset)}
export function setDoors(doors){
  if(!Array.isArray(doors))return
  const next=new Set(doors.filter(Number.isSafeInteger))
  const changed=next.size!==openHomes.size||[...next].some(id=>!openHomes.has(id))
  openHomes=next
  doorOpen=next.has(ownActor)
  if(changed){stream(true);painted=false}
}
function guestInterior(at,entry){
  if(!liveHomes||entry.own)return
  const x=at*10-offset
  const needed=guestActor===entry.id||(openHomes.has(entry.id)&&Math.abs(camera.position.x-x)<32)
  if(needed&&!entry.guestRoom){
    const room=group(x,0,0),blocks=[]
    furnish(room,(a,b,w,d)=>blocks.push([a,b,w/2+.19,d/2+.19]))
    paint(room,entry.theme)
    put(new T.PointLight(0xffbc75,15,7),0,2.7,.2,room)
    for(const s of [-1,1])put(new T.PointLight(0xff9238,3.8,3.6),s*1.52,2.49,-2.04,room)
    const plaque=group(0,2.74,2.74,room);plaque.rotation.y=Math.PI
    sign(0,0,0,entry.name,plaque,entry.id)
    entry.guestRoom=room;entry.blocks=blocks
  }else if(!needed&&entry.guestRoom){discard(entry.guestRoom);entry.guestRoom=null;entry.blocks=null}
}
function visitEvent(id){
  if(performance.now()-lastDoorAttempt<950)return
  lastDoorAttempt=performance.now()
  canvas.dispatchEvent(new CustomEvent('use',{detail:'visit:'+id}))
}
export function homeRequest(kind,id){
  const pos=outsidePosition()
  if(!liveHomes||!pos||delivery.placing||table.busy||tea.busy)return null
  if(kind==='door'){
    if(guestActor!==null||Math.abs(camera.position.x)>2.5||pos.z<.6||pos.z>7)return null
    if(doorOpen&&Math.abs(pos.z-3)<.27&&Math.abs(camera.position.x)<1)return null
    return {kind:'door',packet:{...pos,door:!doorOpen}}
  }
  if(guestActor!==null){
    if(id!==guestActor)return null
    return {kind:'exit',id,packet:{...pos,room:null,z:4.25,x:layout.plates.get(String(id))*10,seated:false}}
  }
  if(id===ownActor||!openHomes.has(id)||pos.room!==null||delivery.carrying||seated())return null
  const slot=layout.plates.get(String(id))
  if(slot==null||Math.abs(pos.x-slot*10)>2.5||pos.z<3.32||pos.z>7.5)return null
  return {kind:'enter',id,from:pos,packet:{...pos,room:id,x:slot*10,z:2.17,seated:false,enter:true}}
}
export function finishHomeRequest(req,data){
  setDoors(data.doors)
  if(req.kind==='door')return
  guestActor=req.kind==='enter'?req.id:null
  delete camera.userData.seat
  camera.position.set(req.packet.x-offset,1.59,req.packet.z)
  camera.rotation.set(.05,req.kind==='enter'?0:Math.PI,0,'YXZ')
  camera.userData.room=roomId()
  people.update([],offset);stream(true);painted=false
}
export function leaveGuest(){
  if(guestActor===null)return
  const x=layout.plates.get(String(guestActor))*10-offset
  guestActor=null;delete camera.userData.seat
  camera.position.set(x,1.59,4.25);camera.userData.room=null
  people.update([],offset);stream(true);painted=false
}

function directions(tile,at){
  // The plaque faces the street (-Z). Increasing world X is to the right.
  const side=Math.sign(2-at)
  const board=group(2.2,0,0,tile)
  build(board,b=>{
    b(0,1.52,4.52,.118,3.04,.12,wood)
    b(0,2.77,4.52,2.23,.59,.16,dark)
    b(0,3.075,4.52,2.3,.063,.21,gold)
    b(0,3.13,4.52,2.33,.06,.24,'#e1efff')
    b(.801*side,2.77,4.63,.43,.075,.05,cream)
    for(const dir of [-1,1])b(.922*side,2.77+dir*.077,4.63,.25,.07,.05,cream,dir*side*-.78)
  })
  sign(-.244*side,2.77,4.63,'میدان انار',board).scale.x=.92
}
function stream(force=false){
  if(!layout)return
  const next=Math.round((camera.position.x+offset)/10)
  if(next===center&&!force)return
  center=next
  const visible=new Set(nearby(layout,center))
  for(const [at,tile] of tiles)if(!visible.has(at)){discard(tile);tiles.delete(at)}
  // Keep the player's interior and facade intact while visiting the square.
  visible.add(layout.origin)
  for(const [at,old] of built){
    const home=layout.homes.get(at)
    if(!visible.has(at)||old.name!==home?.name||old.theme!==home.theme){
      discard(old.house)
      if(old.inside)discard(old.inside)
      if(old.guestRoom)discard(old.guestRoom)
      built.delete(at)
    }
  }
  for(const at of visible){
    const x=at*10-offset
    if(!tiles.has(at)&&Math.abs(at-center)<=8){
      const tile=group(x,0,0)
      if(Math.abs(at)>7)extension(tile,at)
      if((at-2)%3===0&&at!==2)directions(tile,at)
      if(!layout.homes.has(at)){
        const trees=group(0,0,0,tile)
        vacantPlot(trees,at)
        tile.userData.trees=trees
      }
      tiles.set(at,tile)
    }
    if(built.has(at)){guestInterior(at,built.get(at));continue}
    if(!layout.homes.has(at))continue
    const tile=tiles.get(at)
    if(tile?.userData.trees){
      discard(tile.userData.trees)
      delete tile.userData.trees
    }
    const {id,name,index,theme,own}=layout.homes.get(at)
    const house=group(x,0,3)
    frontage(house,index,own||liveHomes)
    if(house.userData.vent)house.userData.vent[3]=own
    paint(house,theme)
    sign(0,2.78,.53,name,house,id)
    let inside
    if(own){
      paint(interior,theme)
      inside=group(0,2.74,2.74)
      inside.rotation.y=Math.PI
      sign(0,0,0,name,inside,id)
    }
    const entry={house,theme,name,inside,own,id:Number(id)}
    if(liveHomes&&!own){
      const otherDoor=makeDoor(house,0)
      otherDoor.userData.action='visit:'+id
      otherDoor.rotation.y=openHomes.has(Number(id))?-Math.PI/2:0
      entry.otherDoor=otherDoor
      // An invisible interaction plane keeps an open doorway selectable from the street.
      const trigger=box(0,1.24,.27,1.72,2.48,.03,0xffffff,house)
      trigger.material.transparent=true;trigger.material.opacity=0;trigger.material.depthWrite=false
      trigger.userData.action='visit:'+id
    }
    built.set(at,entry);guestInterior(at,entry)
  }
  vents.length=0
  for(const {house} of built.values())vents.push(house.userData.vent)
}
export function travel(place){
  if(!layout||table.busy||tea.busy||delivery.placing)return false
  const slot=layout.plates.get(place)
  if(place!=='square'&&place!=='home'&&slot==null)return false
  leaveGuest()
  delete camera.userData.seat
  const square=place==='square'
  camera.position.set(square?market:place==='home'?0:slot*10-offset,1.59,square?8:7)
  camera.rotation.set(.05,square?Math.PI:0,0,'YXZ')
  stream()
  return true
}
function makeDoor(parent=scene,z=3){
  const d=group(-.9,0,z,parent)
  for(let i=0;i<9;i++)box(.1+i*.2,1.24,0,.195,2.48,.1,i%2?wood:'#703437',d)
  for(const y of [.23,2.26])box(.9,y,0,1.8,.12,.14,dark,d)
  box(1.55,1.18,0,.12,.12,.27,gold,d)
  build(d,b=>{
    for(const s of [-1,1])for(let i=0;i<5;i++){
      b(.18+i*.36,1.24,s*.062,.29,1.79,.035,wood)
      for(const y of [.5,1.22,1.94])jewel(b,.18+i*.36,y,s*.102,.148,i%2?blue:dark)
    }
  })
  d.userData.action='door'
  return d
}
const door=makeDoor()
const panes=[-1,1].map(s=>{
  const hinge=group(s,1.736,-2.97)
  hinge.rotation.y=s*1.48
  hinge.userData.action='window'
  for(let i=0;i<5;i++)box(-s*(.1+i*.2),0,0,.196,1.96,.06,wood,hinge)
  for(const y of [-.8,.8])box(-s*.5,y,0,1,.09,.09,gold,hinge)
  return hinge
})
export const delivery=mail(scene,camera,canvas)
const sky=heavens(scene)
let doorOpen=false,windowOpen=true
export function update(data){
  painted=false
  neighborhood(data)
  if(!data.pack)pocket.active=false
  delivery.update(data)
}
export function toggle(which){
  if(which==='window')return windowOpen=!windowOpen
  if(Math.abs(camera.position.z-3)<.27 && Math.abs(camera.position.x)<1)return null
  return doorOpen=!doorOpen
}
const advance=controls(canvas,camera,delivery,hit,free)
const ray=new T.Raycaster()
function hit(x,y){
  const action=guestActor===null?delivery.aim(x,y):null
  if(delivery.placing || (windowOpen && action)){
    if(action)canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
    return
  }
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  for(const h of ray.intersectObjects(scene.children)){
    if(!h.object.visible || h.object.parent.visible===false || h.object.parent.parent?.visible===false)continue
    for(let o=h.object;o;o=o.parent){
      if(o.userData.action){
        const action=o.userData.action
        if(guestActor!==null&&!['sit'].includes(action)&&!action.startsWith('visit:'))return
        if(['hafez','anar','orange','nuts','seeds','melon','stove'].includes(action) && h.distance>3.5)return
        if(['hafez','anar','orange','nuts','seeds','melon'].includes(action) && (tea.busy||!table.take(o)))return
        if(action==='bakery'||action==='roaster'){
          const side=action==='bakery'?-1:1
          const counter=new T.Vector3(market+side*8.74,1.52,Math.max(13,Math.min(19.2,h.point.z)))
          if(camera.position.distanceTo(counter)>4.5||tea.busy||!table.sample(action,counter))return
        }
        if(action==='sit'){
          if(camera.position.y>1.63 || camera.userData.seat || h.distance>3.7)return
          const target=o.getWorldPosition(new T.Vector3())
          const outside=target.z>4
          target.y=outside?1.39:1.24
          target.x+=.12*o.userData.facing
          camera.userData.seat={origin:camera.position.clone(),target}
          camera.rotation.set(outside?-.09:-.18,-o.userData.facing*Math.PI/2,0,'YXZ')
        }
        if(action==='sugar' && (h.distance>3.4||table.busy||!tea.sweeten(o)))return
        if(action==='tea' && (h.distance>3.4||table.busy||!tea.drink(o)))return
        if((action==='shop'||action==='post') && camera.position.z<4)return
        if(action==='shelf' && h.point.x<0){canvas.dispatchEvent(new CustomEvent('use',{detail:'left'}));return}
        if(h.distance<5.7)canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
        return
      }
    }
    return
  }
}
canvas.onpointerleave=()=>delivery.aim(-500,-500)
export function seated(){return !!camera.userData.seat}
export function near(){
  const {x,z}=camera.position
  if(z>15 && Math.abs(x-market)<7.6)return x<market-2.5?'shop':x>market+2.5?'theme':'post'
  if(z>3.32)return 'street'
  if(Math.abs(x)>1.45 && z<-.22)return x<0?'left':'shelf'
  if(z>1 && Math.cos(camera.rotation.y)<0)return 'door'
  return 'window'
}
function free(x,z){
  if(guestActor!==null){
    const at=layout.plates.get(String(guestActor)),dx=x-(at*10-offset)
    if(z>=3.32){if(Math.abs(dx)<.9)visitEvent(guestActor);return false}
    if(z< -2.26||Math.abs(dx)>4.09)return false
    return !(built.get(at)?.blocks||[]).some(([a,b,w,d])=>Math.abs(dx-a)<w&&Math.abs(z-b)<d)
  }
  if(z<3.32&&Math.abs(x)>4.09){
    if(liveHomes&&camera.position.z>=3.32){
      const at=Math.round((x+offset)/10),home=layout.homes.get(at)
      if(home&&openHomes.has(Number(home.id))&&Math.abs(x+offset-at*10)<.72)visitEvent(Number(home.id))
    }
    return false
  }
  if(z< -2.26)return false
  const worldX=x+offset
  const post=Math.round(worldX/10)
  if(post!==2&&(post-2)%3===0&&Math.abs(worldX-post*10-2.2)<.26&&Math.abs(z-4.52)<.26)return false
  if(layout&&(x<woods[0].root.position.x+.5||x>woods[1].root.position.x-.5))return false
  if(Math.abs(worldX)>75&&Math.abs(Math.abs(worldX)%10-5)<.65&&(Math.abs(z-4.24)<.45||z>11.1))return false
  if(z>(Math.abs(x-market)<9.36?19.39:12.24))return false
  if(Math.abs(z-3)<.28 && (!doorOpen||Math.abs(x)>.68))return false
  if(doorOpen && Math.abs(x+.9)<.24 && z>2.8 && z<5)return false
  return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
camera.position.set(0,1.59,2.17)
camera.rotation.x=-.164
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const k=Math.min(touch?1.65:1.2,(touch?1344:1728)/innerWidth,(touch?860:1152)/innerHeight)*prefs.quality
  renderer.setSize(innerWidth*k,innerHeight*k,false)
}
window.addEventListener('resize',resize)
resize()
let serverOffset=0
export function syncTime(ms){serverOffset=ms-Date.now()}
const readClock=ticker(),displayTime=document.querySelector('#time')
let last=0
let elapsed=0,painted=false
window.addEventListener("resize",()=>painted=false)
renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.12,(now-last)/1000)),still=!prefs.motion
  last=now
  if(paused()&&painted)return
  painted=paused()
  if(!paused())elapsed+=dt*1000
  const ms=elapsed
  moveWoods(dt,still)
  advance(dt)
  camera.userData.room=roomId()
  stream()
  people.tick(dt,still)
  life.tick(ms*.001,still)
  table.tick(ms*.001,still)
  tea.tick(ms*.001,still)
  const ease=(a,b)=>still?b:T.MathUtils.damp(a,b,9,dt)
  door.rotation.y=ease(door.rotation.y,doorOpen?-Math.PI/2:0)
  for(const entry of built.values())if(entry.otherDoor)entry.otherDoor.rotation.y=ease(entry.otherDoor.rotation.y,openHomes.has(entry.id)?-Math.PI/2:0)
  panes.forEach((p,i)=>p.rotation.y=ease(p.rotation.y,windowOpen?(i?1:-1)*1.48:0))
  sky(camera.position,still?0:ms*.001)
  delivery.animate(now,still,windowOpen)
  const time=readClock(Date.now()+serverOffset)
  if(displayTime.textContent!==time.label)displayTime.textContent=time.label
  if(time.ring&&!paused()&&!document.hidden)document.dispatchEvent(new CustomEvent('gameSound',{detail:'tower'}))
  weather?.(camera.position,still?0:ms*.001,time,table.fire.on)
  clock.value=still?0:ms*.001
  drawWorld(prefs.quality)
  if(!tea.busy&&!table.busy){
    if(pocket.active&&!delivery.carrying&&!delivery.placing){
      drawSmoke??=smokeLayer()
      drawSmoke(renderer,camera.aspect,dt,still)
    }else delivery.overlay(renderer)
  }
})
