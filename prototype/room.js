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
import {street,nearby,rebaseX,nearDoor,snowballPath,scenerySlots,roadCenter} from './street.js'
import {frontage,landscape,extension,grove,vacantPlot,scenery,campScene,districtGround,districtRoadGeometry,connectorGeometry} from './village.js'
import {campSeat,allCamps} from './city.js'
import {DISTRICTS,cityBlock,cityBlocks,districtRoads,cityCamp,cityZone,districtAt,districtLotAt,districtLandmarkSolid,connectorSolid,lotKey,toRoom,fromRoom,districtDoorNear,GATE_X} from './alley-district-map.js'
import {taxiController} from './taxi.js'
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.03,80)
camera.rotation.order='YXZ'
const drawWorld=finish(renderer,scene,camera)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

await Promise.all([document.fonts.load('30px title'),document.fonts.load('30px body')])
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
const interiorRoot=group(0,0,0),exteriorRoot=group(0,0,0),cityRoot=group(0,0,0,exteriorRoot)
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
const interior=group(0,0,0,interiorRoot)
furnish(interior,solid)
const roomDecor=group(0,0,0,interiorRoot)
export const life=details(roomDecor)
solid(-1.8,-.71,1,.62)
export const table=feast(roomDecor,camera,solid)
const tea=teaTime(roomDecor,camera)
// Capture the same initial render geometry used by the playable room.
// Copy render objects only; gameplay references in userData are never cloned.
function renderCopy(source){
  const data=source.userData
  let copy
  try{source.userData={};copy=source.clone(false)}finally{source.userData=data}
  copy.userData={}
  copy.raycast=()=>{}
  for(const child of source.children)if(child.visible)copy.add(renderCopy(child))
  return copy
}
const roomTemplate=renderCopy(interior),decorTemplate=renderCopy(roomDecor)
let guestEntered=false,publicDecor={}
const guestDecor=group(0,0,0,interiorRoot)
function showShelfDecor(root,items){
  const key=JSON.stringify(items||[])
  if(root.userData.key===key)return
  root.userData.key=key
  for(const child of [...root.children])discard(child)
  for(const {slot,gift} of items||[]){
    const display=group((slot>=12?-3.66:2.34)+slot%4*.44,2.144-Math.floor(slot%12/4)*.672,-2.78,root)
    build(display,b=>present(b,gift,0,-.18,0))
    display.traverse(o=>o.raycast=()=>{})
  }
}
// Only indoor solids participate in the overhead shadow pass.
scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.layers.enable(1)})
let layout,center,activeDistrict=null,districtInterior=false,districtExitPending=false,cityEnabled=false
const woods=[-1,1].map(side=>({side,root:group(0,0,0,exteriorRoot),target:null}))
function moveWoods(dt,still){
  for(const end of woods){
    if(end.target===null)continue
    const p=end.root.position
    p.x=still?end.target:T.MathUtils.damp(p.x,end.target,4.2,dt)
    if(Math.abs(p.x-end.target)<.01)p.x=end.target
    end.root.visible=Math.abs(worldView().x-offset-p.x)<82
  }
}
const tiles=new Map(),horizon=new Map()
let weather,offset=0,market=20,exteriorObstacleStart=0
const exteriorMarkers=[]
const built=new Map(),vents=[]
const cityTiles=new Map(),cityHouses=new Map()
let cityRoadRoot,cityStreamKey='',insideCitySign=null
function neighborhood(data){
  const previousHome=layout?.homeAt
  publicDecor=data.decor||{}
  layout=street(data)
  cityEnabled=!!data.live
  activeDistrict=layout.districtHomes.get(String(layout.home))?.address??null
  if(!weather)districtInterior=!!activeDistrict
  else if(previousHome!==layout.homeAt)districtInterior=false
  const nextOffset=activeDistrict?.x??10*layout.homeAt
  if(previousHome!==layout.homeAt)guestEntered=false
  showShelfDecor(guestDecor,layout.home!==data.actor?publicDecor[layout.home]:[])
  if(!weather){
    offset=nextOffset
    market=20-offset
    exteriorObstacleStart=obstacles.length
    plaza.value=market
    weather=landscape(exteriorRoot,offset,solid,vents,cityEnabled)
    scene.background=exteriorRoot.background;scene.fog=exteriorRoot.fog
    if(cityEnabled){
      const marker=group(GATE_X-offset,2.95,11,exteriorRoot);exteriorMarkers.push(marker)
      sign(0,0,0,'محله‌های یلدانه',marker).scale.set(1.7,1.4,1)
      sign(0,0,-.10,'محله‌های یلدانه',marker).rotation.y=Math.PI
      build(marker,b=>{for(const s of [-1,1])b(s*1.8,-1.47,0,.13,2.94,.13,wood)})
    }
    for(const [x,title,action] of [[15,'هدیه‌سرا','shop'],[20,'ادارهٔ پست','post'],[25,'خانهٔ رنگ','theme']]){
      const marker=group(x-offset,2.7,19.61,exteriorRoot)
      exteriorMarkers.push(marker)
      marker.rotation.y=Math.PI
      sign(0,0,0,title,marker).userData.action=action
    }
    for(const s of [-1,1]){
      const marker=group(market+s*8.19,2.87,16.56,exteriorRoot)
      exteriorMarkers.push(marker)
      marker.rotation.y=-s*Math.PI/2
      sign(0,0,0,s<0?'شیرینی‌سرا':'آجیل‌فروشی',marker).userData.action=s<0?'bakery':'roaster'
    }
    // Suspend the plaque from the existing garland, readable in both directions.
    const route=group(market-4.2,3.524,10,exteriorRoot)
    exteriorMarkers.push(route)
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
  }else if(offset!==nextOffset){
    const delta=offset-nextOffset
    offset-=delta
    market=20-offset
    plaza.value=market
    weather.rebase(delta)
    for(const marker of exteriorMarkers)marker.position.x+=delta
    for(const obstacle of obstacles.slice(exteriorObstacleStart))obstacle[0]+=delta
    for(const end of woods){end.root.position.x+=delta;if(end.target!==null)end.target+=delta}
    for(const tile of tiles.values())discard(tile)
    tiles.clear()
    for(const tile of horizon.values())discard(tile)
    horizon.clear()
    for(const old of built.values()){discard(old.house);if(old.inside)discard(old.inside)}
    built.clear()
    camera.position.x=rebaseX(camera.position.x,offset+delta,offset)
    showNeighbors([])
    center=undefined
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
  cityRoot.position.x=-offset
  applyDistrictMode()
  stream(true)
}
function discard(root){
  root.removeFromParent()
  root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(Array.isArray(o.material)){
      o.geometry.dispose()
      for(const mat of new Set(o.material)){mat.map?.dispose();mat.dispose()}
    }
  })
}

function worldView(){
  const {x,z}=camera.position
  return districtInterior&&activeDistrict?fromRoom(activeDistrict,x,z,camera.rotation.y):{x:x+offset,z,yaw:camera.rotation.y}
}
function applyDistrictMode(){
  const inside=!!(districtInterior&&activeDistrict)
  districtInterior=inside
  interiorRoot.visible=!activeDistrict||inside
  exteriorRoot.rotation.y=inside?-activeDistrict.yaw:0
  exteriorRoot.position.z=inside?3-(activeDistrict.side==='south'?-1:1)*activeDistrict.z:0
  // All exterior objects share the same world frame. Interior decorations,
  // letters, players and furniture keep their original local coordinates.
  if(!inside&&insideCitySign){discard(insideCitySign);insideCitySign=null}
  if(inside){
    const home=layout.districtHomes.get(String(layout.home)),key=home.id+':'+home.name
    if(insideCitySign?.userData.key!==key){
      if(insideCitySign)discard(insideCitySign)
      insideCitySign=group(0,2.74,2.74,interiorRoot);insideCitySign.rotation.y=Math.PI
      sign(0,0,0,home.name,insideCitySign,home.id);insideCitySign.userData.key=key
    }
    paint(interior,home.theme)
  }
}
function districtMode(on){
  districtInterior=!!on
  applyDistrictMode()
  cityStreamKey=''
}
function syncCity(force=false){
  if(!cityEnabled||!layout)return
  const view=worldView(),tier=Math.max(0,Math.floor((view.z-74)/136))
  const key=tier+':'+layout.districtMax+':'+Math.floor(view.x/30)+':'+Math.floor(view.z/30)
  if(!force&&cityStreamKey===key)return
  const changed=cityStreamKey!==key
  cityStreamKey=key
  const blocks=cityBlocks(layout.districtMax,view.z).filter(b=>Math.abs(view.x-b.x)<=125&&Math.abs(view.z-b.z)<=105),wanted=new Set(blocks.map(b=>b.key))
  const roadKey=tier+':'+layout.districtMax+':'+Math.floor(view.z/68)
  if(!cityRoadRoot||cityRoadRoot.userData.key!==roadKey){
    if(cityRoadRoot)discard(cityRoadRoot)
    cityRoadRoot=group(0,0,0,cityRoot)
    cityRoadRoot.userData.key=roadKey
    districtRoadGeometry(cityRoadRoot,districtRoads(layout.districtMax,roadCenter(GATE_X),view.z))
    connectorGeometry(cityRoadRoot,layout.districtMax,view.z)
  }
  for(const [id,t] of cityTiles)if(!wanted.has(id)){
    discard(t.root);discard(t.camp.root);cityTiles.delete(id)
  }
  const occupied=new Set(layout.districtByLot.keys())
  for(const block of blocks){
    const ids=[...layout.districtHomes.values()].filter(h=>h.address.index===block.index&&h.address.tier===block.tier)
    const stamp=ids.map(h=>h.id).join(',')
    const existing=cityTiles.get(block.key)
    if(existing?.stamp===stamp)continue
    if(existing){discard(existing.root);discard(existing.camp.root)}
    const root=group(0,0,0,cityRoot)
    districtGround(root,block,occupied)
    for(const dz of [-9,9]){
      const marker=group(block.x-5.3,2.5,block.z+dz,root)
      marker.rotation.y=dz<0?Math.PI:0
      sign(0,0,0,block.label,marker).scale.set(1.5,1.25,1)
      build(marker,b=>{b(-.85,-1.25,0,.13,2.5,.13,wood);b(.85,-1.25,0,.13,2.5,.13,wood)})
    }
    const camp=campScene(cityRoot,cityCamp(block.index,block.tier),offset,()=>{})
    cityTiles.set(block.key,{root,camp,stamp})
  }
  const wantedHomes=new Set([...layout.districtHomes.values()].filter(h=>wanted.has(h.address.district+':'+h.address.tier)).map(h=>h.id))
  for(const [id,entry] of cityHouses){
    const h=layout.districtHomes.get(id),inside=!!(districtInterior&&h?.inside)
    if(!wantedHomes.has(id)||!h||entry.name!==h.name||entry.theme!==h.theme||entry.inside!==inside){
      discard(entry.house);cityHouses.delete(id)
    }
  }
  for(const id of wantedHomes){
    const h=layout.districtHomes.get(id),a=h.address,inside=!!(districtInterior&&h.inside)
    let entry=cityHouses.get(id)
    if(!entry){
      const house=group(a.x,0,a.z,cityRoot)
      house.rotation.y=a.yaw
      frontage(house,h.index,inside,!inside)
      paint(house,h.theme)
      sign(0,2.78,.53,h.name,house,h.id)
      let remoteDoor
      if(!inside){
        remoteDoor=door.clone(true);remoteDoor.position.set(-.9,0,0)
        remoteDoor.rotation.y=h.open?-Math.PI/2:0
        remoteDoor.userData.action='entry:'+h.id
        house.add(remoteDoor)
      }
      entry={house,remoteDoor,name:h.name,theme:h.theme,inside,preview:null}
      cityHouses.set(id,entry)
    }
    const show=entry.remoteDoor&&h.open&&Math.hypot(view.x-a.x,view.z-a.z)<26
    if(show&&!entry.preview){
      const preview=group(0,0,-3,entry.house),furniture=renderCopy(roomTemplate)
      preview.add(furniture,renderCopy(decorTemplate));paint(furniture,h.theme)
      for(const pane of panes)preview.add(renderCopy(pane))
      entry.shelfDecor=group(0,0,0,preview);entry.preview=preview
    }else if(!show&&entry.preview){
      discard(entry.preview);entry.preview=null;entry.shelfDecor=null
    }
    if(entry.shelfDecor)showShelfDecor(entry.shelfDecor,publicDecor[id])
  }
}
function exitDistrict(x,z){
  if(!districtInterior||!activeDistrict)return
  const p=fromRoom(activeDistrict,x,Math.max(3.43,z),camera.rotation.y)
  districtMode(false)
  camera.position.set(p.x-offset,camera.position.y,p.z)
  camera.rotation.y=p.yaw
  showNeighbors([]);stream(true)
}
function districtFree(x,z){
  const worldX=x+offset
  if(!cityZone(worldX,z,layout.districtMax))return false
  const lot=districtLotAt(worldX,z,layout.districtMax)
  if(lot){
    const h=layout.districtByLot.get(lotKey(lot))
    const old=toRoom(lot,camera.position.x+offset,camera.position.z),next=toRoom(lot,worldX,z)
    if(h?.open&&!camera.userData.taxiRide&&Math.abs(next.x)<.68&&old.z>=3.35&&old.z<=4.4&&next.z<3.35&&canWalkEntry(h.id))
      doorwayAction('walkEntry:'+h.id)
    return false
  }
  if(districtLandmarkSolid(worldX,z,layout.districtMax)||connectorSolid(worldX,z,layout.districtMax))return false
  return !obstacles.slice(exteriorObstacleStart).some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}

const people=crowd(scene,camera,discard)
export function outsidePosition(){
  const {x,z}=camera.position
  if(!layout||paused()||document.hidden||z<3.35)return null
  return {x:x+offset,z,yaw:camera.rotation.y,seated:seated()}
}
let pendingCampSeat=null
export function requestCampSeat(id){
  const seat=campSeat(id),pos=outsidePosition()
  if(!seat||!pos||seated()||table.busy||tea.busy||delivery.placing||Math.hypot(pos.x-seat.x,pos.z-seat.z)>2.2)return false
  pendingCampSeat=id
  return true
}
export function confirmCampSeat(requested,granted){
  const active=camera.userData.seat
  if(active?.campSeat===requested){
    if(granted!==requested)active.leaving=true
    return granted===requested
  }
  if(pendingCampSeat!==requested)return false
  pendingCampSeat=null
  const seat=campSeat(granted),pos=outsidePosition()
  if(granted!==requested||!seat||!pos||seated()||Math.hypot(pos.x-seat.x,pos.z-seat.z)>2.2)return false
  camera.userData.seat={origin:camera.position.clone(),target:new T.Vector3(seat.x-offset,1.39,seat.z),campSeat:seat.id}
  camera.rotation.set(-.09,seat.yaw,0,'YXZ')
  return true
}
export function presencePosition(home){
  const {x,z}=camera.position
  if(!layout||paused()||document.hidden){pendingCampSeat=null;if(camera.userData.seat?.campSeat)camera.userData.seat.leaving=true;return null}
  const active=camera.userData.seat
  const candidate=active?.campSeat&&!active.leaving?active.campSeat:pendingCampSeat
  const seat=campSeat(candidate)
  if(pendingCampSeat&&(!seat||z<3.35||Math.hypot(x+offset-seat.x,z-seat.z)>2.2))pendingCampSeat=null
  const requested=active?.campSeat&&!active.leaving?active.campSeat:pendingCampSeat
  const position={x,z,yaw:camera.rotation.y,seated:seated()&&!(active?.campSeat&&active.leaving)}
  return z<3.35?{...position,home:Number(home)}:{...position,x:x+offset,...(requested?{campSeat:requested}:{})}
}
let snowPeers=[]
export function showNeighbors(players){snowPeers=players;people.update(players,offset)}
// Reusable particle meshes; projectiles use world coordinates so a room
// origin change cannot move a snowball to another house.
const snowGeometry=new T.IcosahedronGeometry(.115,1)
const snowMaterial=new T.MeshBasicMaterial({color:0xe9f4ff})
const snowEffects=[]
let packedSnow=false
const snowHand=group(0,0,0)
const heldSnow=new T.Mesh(snowGeometry,snowMaterial)
heldSnow.scale.setScalar(1.25)
snowHand.add(heldSnow)
snowHand.visible=false
snowHand.traverse(o=>o.raycast=()=>{})
export function setPackedSnow(value){packedSnow=!!value;snowHand.visible=false}
export function playSnowball(shot){
  if(!shot||!Number.isFinite(shot.duration)||shot.duration<=0||shot.duration>1.2)return
  if(snowEffects.length>=40){const old=snowEffects.shift();old.root.removeFromParent()}
  const root=group(0,0,0)
  const ball=new T.Mesh(snowGeometry,snowMaterial)
  root.add(ball)
  const pieces=Array.from({length:10},(_,i)=>{
    const mesh=new T.Mesh(snowGeometry,snowMaterial)
    mesh.scale.setScalar(.23+(i%3)*.10)
    mesh.visible=false
    root.add(mesh)
    return mesh
  })
  root.traverse(o=>o.raycast=()=>{})
  snowEffects.push({root,ball,pieces,shot,age:0})
}
export function throwSnowball(){
  const pos=outsidePosition()
  if(!pos||seated()||table.busy||tea.busy||delivery.placing)return null
  const pitch=camera.rotation.x
  const shot=snowballPath(pos.x,pos.z,pos.yaw,pitch,snowPeers,layout.districtMax)
  playSnowball(shot)
  setPackedSnow(false)
  return {pitch,yaw:pos.yaw}
}
function tickSnow(dt){
  snowHand.visible=packedSnow&&!!outsidePosition()
  if(snowHand.visible){
    snowHand.position.set(.32,-.28,-.63).applyQuaternion(camera.quaternion).add(camera.position)
    snowHand.quaternion.copy(camera.quaternion)
  }
  for(let i=snowEffects.length-1;i>=0;i--){
    const effect=snowEffects[i],{root,ball,pieces,shot}=effect
    effect.age+=dt
    const t=Math.min(effect.age,shot.duration),burst=effect.age-shot.duration
    root.visible=camera.position.z>=3.35
    if(burst<0){
      root.position.set(shot.x+shot.vx*t-offset,Math.max(.08,shot.y+shot.vy*t-7*t*t),shot.z+shot.vz*t)
      ball.rotation.x+=dt*8
    }else{
      root.position.set(shot.endX-offset,shot.endY,shot.endZ)
      ball.visible=false
      pieces.forEach((p,j)=>{
        const a=j*2.399
        p.visible=true
        p.position.set(Math.sin(a)*burst*(.8+j%3*.38),Math.max(-shot.endY,.7*burst-2.4*burst*burst),Math.cos(a)*burst*(.8+j%3*.38))
        p.scale.setScalar((.23+j%3*.10)*Math.max(0,1-burst/.45))
      })
    }
    if(burst>.48){root.removeFromParent();snowEffects.splice(i,1)}
  }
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
  syncCity(force)
  const next=Math.round(worldView().x/10)
  if(next===center&&!force)return
  center=next
  // Landscape persists beyond either street end and is independent of home count.
  const distant=new Set(scenerySlots(center))
  for(const [at,tile] of horizon)if(!distant.has(at)){discard(tile);horizon.delete(at)}
  for(const at of distant)if(!horizon.has(at)){
    const tile=group(at*10-offset,0,0,exteriorRoot)
    scenery(tile,at,cityEnabled)
    horizon.set(at,tile)
  }
  const visible=new Set(nearby(layout,center))
  for(const [at,tile] of tiles)if(!visible.has(at)){discard(tile);tiles.delete(at)}
  // Keep the player's lot and the currently authorized host lot available.
  if(layout.homes.has(layout.origin))visible.add(layout.origin)
  if(layout.homes.has(layout.homeAt))visible.add(layout.homeAt)
  for(const [at,old] of built){
    const home=layout.homes.get(at)
    if(!visible.has(at)||old.name!==home?.name||old.theme!==home.theme||old.room!==home.inside){
      discard(old.house)
      if(old.inside)discard(old.inside)
      built.delete(at)
    }
  }
  for(const at of visible){
    const x=at*10-offset
    if(!tiles.has(at)&&Math.abs(at-center)<=8){
      const tile=group(x,0,0,exteriorRoot)
      if(Math.abs(at)>7)extension(tile,at)
      if((at-2)%3===0&&at!==2)directions(tile,at)
      if(!layout.homes.has(at)){
        const trees=group(0,0,0,tile)
        vacantPlot(trees,at)
        tile.userData.trees=trees
      }
      tiles.set(at,tile)
    }
    const tile=tiles.get(at)
    if(!layout.homes.has(at)&&tile&&!tile.userData.trees){
      const trees=group(0,0,0,tile)
      vacantPlot(trees,at)
      tile.userData.trees=trees
    }
    if(built.has(at)||!layout.homes.has(at))continue
    if(tile?.userData.trees){
      discard(tile.userData.trees)
      delete tile.userData.trees
    }
    const {id,name,index,theme,own,inside:room}=layout.homes.get(at)
    const house=group(x,0,3,exteriorRoot)
    frontage(house,index,room,!room)
    paint(house,theme)
    let remoteDoor
    if(!room){
      remoteDoor=door.clone(true)
      remoteDoor.position.set(-.9,0,0)
      remoteDoor.userData.action='entry:'+id
      remoteDoor.rotation.y=layout.homes.get(at).open?-Math.PI/2:0
      house.add(remoteDoor)
    }
    sign(0,2.78,.53,name,house,id)
    let inside
    if(room){
      paint(interior,theme)
      inside=group(0,2.74,2.74,interiorRoot)
      inside.rotation.y=Math.PI
      sign(0,0,0,name,inside,id)
    }
    built.set(at,{house,theme,name,inside,room,remoteDoor,preview:null})
  }
  // Only nearby open houses need a rendered interior. The preview has no
  // interaction targets, private mail, or collision entries.
  for(const [at,entry] of built){
    const show=entry.remoteDoor&&layout.homes.get(at)?.open&&Math.abs(at-center)<=2
    if(show&&!entry.preview){
      const preview=group(0,0,-3,entry.house)
      const furniture=renderCopy(roomTemplate)
      preview.add(furniture,renderCopy(decorTemplate))
      paint(furniture,entry.theme)
      for(const pane of panes)preview.add(renderCopy(pane))
      entry.shelfDecor=group(0,0,0,preview)
      entry.preview=preview
    }else if(!show&&entry.preview){
      discard(entry.preview)
      entry.preview=null
      entry.shelfDecor=null
    }
    if(entry.shelfDecor)showShelfDecor(entry.shelfDecor,publicDecor[layout.homes.get(at).id])
  }
  vents.length=0
  for(const {house} of built.values())vents.push(house.userData.vent)
}

function destinationPoint(place){
  if(!layout)return null
  if(place==='square')return {x:20,z:8}
  if(place.startsWith('camp:'))return allCamps(layout.districtMax).find(c=>c.id===place.slice(5))??null
  if(place.startsWith('district:')){
    const [,id,tier='0']=place.split(':'),i=DISTRICTS.findIndex(d=>d.id===id)
    const n=Number(tier)
    if(i<0||!Number.isSafeInteger(n)||n<0||!cityBlocks(layout.districtMax).some(b=>b.index===i&&b.tier===n))return null
    return cityBlock(i,n)
  }
  const id=place==='home'?String(stateActor()):String(place)
  const addr=layout.districtHomes.get(id)?.address
  if(addr)return {x:addr.x,z:addr.roadZ}
  const slot=layout.plates.get(id)
  return slot==null?null:{x:slot*10,z:roadCenter(slot*10)}
}
function stateActor(){
  for(const [id,slot] of layout.plates)if(slot===layout.origin)return id
  return ''
}
export function taxiRequest(place,label){
  if(!layout||camera.position.z<3.35||districtInterior||seated()||table.busy||tea.busy||delivery.placing)return false
  const p=destinationPoint(place)
  if(!p)return false
  pendingCampSeat=null
  const origin=worldView(),maxPlate=layout.districtMax
  return taxi.request({...origin,maxPlate},{x:p.x,z:p.z,maxPlate},layout.left*10-4,layout.right*10+4,label)
}
export function taxiAction(action){return taxi.action(action)}
export function taxiInfo(){return taxi.info()}
export function travel(place){
  if(!layout||table.busy||tea.busy||delivery.placing)return false
  const p=destinationPoint(place)
  if(!p)return false
  delete camera.userData.seat
  pendingCampSeat=null;taxi.abort();districtMode(false)
  camera.position.set(p.x-offset,1.59,p.z)
  camera.rotation.set(.05,place==='square'?Math.PI:0,0,'YXZ')
  stream(true)
  return true
}
export function outsideDoor(host){
  const slot=layout?.plates.get(String(host))
  if(slot==null)return false
  taxi.abort();delete camera.userData.seat;districtMode(false)
  const a=layout.districtHomes.get(String(host))?.address
  const p=a?fromRoom(a,0,3.8,Math.PI):{x:slot*10,z:3.8,yaw:Math.PI}
  camera.position.set(p.x-offset,1.59,p.z);camera.rotation.set(.05,p.yaw,0,'YXZ')
  stream(true)
  return true
}
export function canWalkEntry(host){
  const slot=layout?.plates.get(String(host))
  if(slot==null||districtInterior||table.busy||tea.busy||delivery.placing||seated())return false
  const a=layout.districtHomes.get(String(host))?.address
  return a?districtDoorNear(a,camera.position.x+offset,camera.position.z):nearDoor(camera.position.x,camera.position.z,offset,slot)
}
export function enterHouse(){
  if(!layout)return false
  taxi.abort();delete camera.userData.seat;windowOpen=true
  if(activeDistrict&&!districtInterior){
    const p=toRoom(activeDistrict,camera.position.x+offset,camera.position.z,camera.rotation.y)
    if(Math.abs(p.x)>.8||p.z<3.2||p.z>4.5)return false
    districtMode(true)
    camera.position.set(p.x,camera.position.y,3.29);camera.rotation.y=p.yaw
    guestEntered=layout.homeAt!==layout.origin
    showNeighbors([])
  }
  door.rotation.y=doorOpen?-Math.PI/2:0
  stream(true)
  return true
}
const door=group(-.9,0,3,interiorRoot)
for(let i=0;i<9;i++)box(.1+i*.2,1.24,0,.195,2.48,.1,i%2?wood:'#703437',door)
for(const y of [.23,2.26])box(.9,y,0,1.8,.12,.14,dark,door)
box(1.55,1.18,0,.12,.12,.27,gold,door)
door.userData.action='door'
const panes=[-1,1].map(s=>{
  const hinge=group(s,1.736,-2.97,interiorRoot)
  hinge.rotation.y=s*1.48
  hinge.userData.action='window'
  for(let i=0;i<5;i++)box(-s*(.1+i*.2),0,0,.196,1.96,.06,wood,hinge)
  for(const y of [-.8,.8])box(-s*.5,y,0,1,.09,.09,gold,hinge)
  return hinge
})
build(door,b=>{
  for(const s of [-1,1])for(let i=0;i<5;i++){
    b(.18+i*.36,1.24,s*.062,.29,1.79,.035,wood)
    for(const y of [.5,1.22,1.94])jewel(b,.18+i*.36,y,s*.102,.148,i%2?blue:dark)
  }
})
export const delivery=mail(interiorRoot,camera,canvas)
const sky=heavens(scene)
let doorOpen=false,windowOpen=true
export function update(data){
  painted=false
  doorOpen=!!data.doorOpen
  neighborhood(data)
  delivery.update(data.home===data.actor?data:{...data,inbox:[],mine:null,hidePrivate:true})
}
export function setDoorOpen(open){doorOpen=!!open;return doorOpen}
export function toggle(which){
  if(which==='window')return windowOpen=!windowOpen
  // Opening is always safe; only prevent closing on the player's body.
  const pos=activeDistrict&&!districtInterior?toRoom(activeDistrict,camera.position.x+offset,camera.position.z):camera.position
  if(doorOpen&&Math.abs(pos.z-3)<.27 && Math.abs(pos.x)<1)return null
  return doorOpen=!doorOpen
}
const advance=controls(canvas,camera,delivery,hit,free)
const ray=new T.Raycaster()
function hit(x,y,expected){
  if(camera.userData.taxiRide)return
  const action=delivery.aim(x,y)
  if(delivery.placing || (windowOpen && action)){
    if(action&&(!expected||action.split(':')[0]===expected))canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
    return
  }
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  for(const h of ray.intersectObjects(scene.children)){
    let visible=true
    for(let o=h.object;o;o=o.parent)if(!o.visible){visible=false;break}
    if(!visible)continue
    for(let o=h.object;o;o=o.parent){
      if(o.userData.action){
        const action=o.userData.action
        if(expected&&action.split(':')[0]!==expected&&!(expected==='door'&&action.startsWith('entry:')))return
        if(['hafez','anar','orange','nuts','seeds','melon','stove'].includes(action) && h.distance>3.5)return
        if(['hafez','anar','orange','nuts','seeds','melon'].includes(action) && (tea.busy||!table.take(o)))return
        if(action==='bakery'||action==='roaster'){
          const side=action==='bakery'?-1:1
          const counter=new T.Vector3(market+side*8.74,1.52,Math.max(13,Math.min(19.2,h.point.z)))
          if(camera.position.distanceTo(counter)>4.5||tea.busy||!table.sample(action,counter))return
        }
        if(action.startsWith('campSeat:')&&h.distance>3.7)return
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
export function seated(){return !!(camera.userData.seat||camera.userData.taxiRide)}
export function near(){
  const {x,z}=camera.position
  if(z>15 && z<=19.39 && Math.abs(x-market)<7.6)return x<market-2.5?'shop':x>market+2.5?'theme':'post'
  if(z>3.32)return 'street'
  if(Math.abs(x)>1.45 && z<-.22)return x<0?'left':'shelf'
  if(z>1 && Math.cos(camera.rotation.y)<0)return 'door'
  return 'window'
}
let lastEntry=0
function doorwayAction(action){
  if(performance.now()-lastEntry<800)return
  lastEntry=performance.now()
  queueMicrotask(()=>canvas.dispatchEvent(new CustomEvent('use',{detail:action})))
}
function guestExitDoor(){
  return !!layout&&layout.homeAt!==layout.origin&&guestEntered&&camera.position.z<3.35&&camera.position.z>1.8&&Math.abs(camera.position.x)<1.1
}
function free(x,z){
  if(districtInterior&&activeDistrict){
    const passage=doorOpen||guestExitDoor()
    if(z>=3.35){
      if(passage&&Math.abs(x)<.68&&!districtExitPending){
        districtExitPending=true
        queueMicrotask(()=>{districtExitPending=false;exitDistrict(x,z)})
      }
      return false
    }
    if(z< -2.26||Math.abs(x)>4.09)return false
    if(Math.abs(z-3)<.28&&(!passage||Math.abs(x)>.68))return false
    if(passage&&Math.abs(x+.9)<.24&&z>2.8)return false
    return !obstacles.slice(0,exteriorObstacleStart).some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
  }
  if(cityEnabled&&layout&&z>12.24&&cityZone(x+offset,z,layout.districtMax))return districtFree(x,z)
  if(layout&&camera.position.z>=3.35&&z<3.35){
    const at=Math.round((x+offset)/10),home=layout.homes.get(at)
    if(home&&!home.inside){
      if(home.open&&Math.abs(x+offset-at*10)<.68&&canWalkEntry(home.id))doorwayAction('walkEntry:'+home.id)
      return false
    }
  }
  if(activeDistrict&&!districtInterior&&z<3.35)return false
  if(z< -2.26 || (z<3.32 && Math.abs(x)>4.09))return false
  const worldX=x+offset
  const post=Math.round(worldX/10)
  if(post!==2&&(post-2)%3===0&&Math.abs(worldX-post*10-2.2)<.26&&Math.abs(z-4.52)<.26)return false
  if(layout&&(x<woods[0].root.position.x+.5||x>woods[1].root.position.x-.5))return false
  if(Math.abs(worldX)>75&&Math.abs(Math.abs(worldX)%10-5)<.65&&(Math.abs(z-4.24)<.45||z>11.1))return false
  if(z>(Math.abs(x-market)<9.36?19.39:12.24))return false
  const passage=doorOpen||guestExitDoor()
  if(Math.abs(z-3)<.28 && (!passage||Math.abs(x)>.68))return false
  if(passage && Math.abs(x+.9)<.24 && z>2.8 && z<5)return false
  return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
const taxi=taxiController(scene,camera,()=>offset,free,message=>document.dispatchEvent(new CustomEvent('taxiNote',{detail:message})),name=>document.dispatchEvent(new CustomEvent('gameSound',{detail:name})))
window.addEventListener('offline',()=>taxi.abort())
document.addEventListener('visibilitychange',()=>{if(document.hidden)taxi.abort()})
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
  if(!paused()&&!document.hidden)taxi.tick(dt,still)
  if(layout&&layout.homeAt!==layout.origin){
    if(camera.position.z<3.35)guestEntered=true
    else if(guestEntered||camera.position.z>4.3||Math.abs(camera.position.x)>1.5)doorwayAction('walkLeave')
  }
  stream()
  people.tick(dt,still)
  tickSnow(dt)
  life.tick(ms*.001,still)
  table.tick(ms*.001,still)
  tea.tick(ms*.001,still)
  const ease=(a,b)=>still?b:T.MathUtils.damp(a,b,9,dt)
  door.rotation.y=ease(door.rotation.y,doorOpen||guestExitDoor()?-Math.PI/2:0)
  for(const [at,house] of built)if(house.remoteDoor)house.remoteDoor.rotation.y=ease(house.remoteDoor.rotation.y,layout.homes.get(at)?.open?-Math.PI/2:0)
  for(const [id,h] of cityHouses)if(h.remoteDoor)h.remoteDoor.rotation.y=ease(h.remoteDoor.rotation.y,layout.districtHomes.get(id)?.open?-Math.PI/2:0)
  panes.forEach((p,i)=>p.rotation.y=ease(p.rotation.y,windowOpen?(i?1:-1)*1.48:0))
  sky(camera.position,still?0:ms*.001)
  delivery.animate(now,still,windowOpen)
  const time=readClock(Date.now()+serverOffset)
  if(displayTime.textContent!==time.label)displayTime.textContent=time.label
  if(time.ring&&!paused()&&!document.hidden)document.dispatchEvent(new CustomEvent('gameSound',{detail:'tower'}))
  const view=worldView(),viewPosition=districtInterior?new T.Vector3(view.x-offset,camera.position.y,view.z):camera.position
  weather?.(viewPosition,still?0:ms*.001,time,table.fire.on)
  for(const t of cityTiles.values())t.camp(viewPosition,still?0:ms*.001)
  const area=cityEnabled&&layout?districtAt(view.x,view.z,layout.districtMax):null
  const locationLabel=document.querySelector('#districtLocation')
  if(locationLabel){const text=area?area.label:view.z>23?'مسیر بین محله‌ها':'محلهٔ انارستان';if(locationLabel.textContent!==text)locationLabel.textContent=text}
  clock.value=still?0:ms*.001
  drawWorld(prefs.quality)
  if(!tea.busy&&!table.busy)delivery.overlay(renderer)
})
