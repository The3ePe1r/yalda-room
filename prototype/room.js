import {groceries} from './pantry.js'
import {servingHand} from './models.js'
import {mist} from './effects.js'
import {ticker,tehranSun} from './tehran.js'
import {COMMUNITY,COMMUNITY_FLOORS,COMMUNITY_ROOMS,COMMUNITY_TEA,communityGround,communityRoomAt,communityArea,communityInterior,communityWalkable,communityFloorAllowed,communityFloorHeight,nearCommunityLift} from './community.js'
import {crowd,photoAvatar,localPet} from './people.js'
import {photoOrbit,photoCameraPose,initialPhotoOrbit} from './photo-orbit.js'
import {smokingView} from './smoking-view.js'
import {clock,finish} from './lighting.js'
import {feast} from './feast.js'
import {details,paint,teaTime} from './winter.js'
import {controls,paused,prefs,touch} from './controls.js'
import {mail,heavens} from './magic.js'
import * as T from './three.module.js'
import {plaza,ownHomeX,build,wood,dark,gold,red,blue,cream,parcel,present,envelope,jewel} from './models.js'
import {furnish} from './house.js'
import {readLayout,floorBounds} from './home-layout.js'
import {renderHomeDecor} from './home-decor.js'
import {street,nearby,rebaseX,nearDoor,ownDoorNearby,doorwayPassage,ownInteriorSpawn,retreatFromClosedDoor,snowballPath,scenerySlots,campWalkable,CINEMA_X,cinemaWalkable,outdoorWalkable,roadCenter,CAMP_AREA} from './street.js'
import {frontage,landscape,extension,grove,vacantPlot,scenery} from './village.js'
import {campSeat,homeSofaSeat,homeSofaSeats,CAMPS,taxiPreview} from './city.js'
import {taxiController,remoteTaxis} from './taxi.js'
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.03,80)
camera.rotation.order='YXZ'
const drawWorld=finish(renderer,scene,camera)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let townView=null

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
  map.generateMipmaps=false
  return map
}

function put(o,x,y,z,parent=scene){
  parent.add(o);o.position.set(x,y,z);return o
}
const group=(...args)=>put(new T.Group(),...args)
function box(x,y,z,w,h,d,color,p){
  return put(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color})),x,y,z,p)
}

function sign(x,y,z,label,p,number,own=false){
  const map=texture(480,128,c=>{
    c.scale(2,2)
    const mayor=number!=null&&Number(number)===townView?.mayorActor
    c.fillStyle=mayor?'#3e4b38':own?'#203c40':'#30182a';c.fillRect(0,0,240,64)
    c.strokeStyle=mayor?'#ffcf68':own?'#ffdc93':'#edb366';c.lineWidth=mayor?4:own?3:2;c.strokeRect(4,4,232,56)
    c.direction='rtl';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffe2a1';c.font=number?'29px title':'34px title'
    c.fillText(String(label),120,number?23:33,210)
    if(number){
      c.font='17px title';c.fillStyle='#a5e5d7'
      if(mayor){
        c.font='15px title';c.fillStyle='#ffdc86'
        c.fillText('شهردار · پلاک '+Number(number).toLocaleString('fa'),120,47,210)
      }else if(own){
        c.font='15px title';c.fillStyle='#ffdfa1'
        c.fillText('خانهٔ من · پلاک '+Number(number).toLocaleString('fa'),120,47,210)
      }else c.fillText('پلاک '+Number(number).toLocaleString('fa'),120,47,210)
    }
  })
  const edge=new T.MeshLambertMaterial({color:dark})
  const front=new T.MeshBasicMaterial({map,transparent:false,depthTest:true,depthWrite:true})
  return put(new T.Mesh(new T.BoxGeometry(1.66,.44,.085),[edge,edge,edge,edge,front,edge]),x,y,z,p)
}
// A double-sided, hand-painted sign on a supported timber entrance frame.
function campEntranceSign(parent){
  const map=texture(960,256,c=>{
    c.scale(2,2)
    c.fillStyle='#422b34';c.fillRect(0,0,480,128)
    for(let i=0;i<8;i++){c.fillStyle=i%2?'#492e38':'#4c3239';c.fillRect(0,i*16,480,15)}
    c.fillStyle='#233f41';c.fillRect(13,13,454,102)
    c.strokeStyle='#c89155';c.lineWidth=3;c.strokeRect(7,7,466,114)
    c.strokeStyle='#ffe1a0';c.lineWidth=1;c.strokeRect(16,16,448,96)
    for(const x of [36,444]){
      c.fillStyle='#e3ad68';c.fillRect(x-3,28,6,6);c.fillRect(x-3,94,6,6)
      c.fillStyle='#a92f48';c.fillRect(x-13,48,26,23);c.fillRect(x-9,44,18,31)
      c.fillStyle='#d35362';c.fillRect(x-9,49,6,14)
      c.fillStyle='#e3b46b';c.fillRect(x-6,40,12,5);c.fillRect(x-4,36,3,7);c.fillRect(x+2,36,3,7)
      c.fillStyle='#f9d99a';for(const [dx,dy] of [[-5,0],[4,2],[0,9]])c.fillRect(x+dx,56+dy,3,3)
    }
    c.direction='rtl';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffdc9a';c.font='38px title';c.fillText('کمپ شب‌نشینی',240,48,342)
    c.fillStyle='#a9e3ce';c.font='18px body';c.fillText('آتش  ·  چای  ·  موسیقی',240,91,340)
  })
  const edge=new T.MeshLambertMaterial({color:'#492a2b'})
  const front=new T.MeshBasicMaterial({map,transparent:false,depthTest:true,depthWrite:true})
  put(new T.Mesh(new T.BoxGeometry(4.44,1.10,.14),[edge,edge,edge,edge,front,front]),0,0,0,parent)
  build(parent,b=>{
    for(const x of [-2.46,2.46]){
      b(x,-1.81,0,.26,3.62,.29,wood)
      b(x,-3.39,0,.49,.42,.49,dark)
      b(x,-3.12,0,.36,.13,.36,gold)
      b(x,-.64,0,.38,.16,.38,gold)
      b(x,.55,0,.38,.18,.38,dark)
      b(x,.67,0,.44,.10,.44,'#dce7ff')
      for(const z of [-.23,.23]){b(x,-.33,z,.18,.28,.13,dark);b(x,-.34,z*1.35,.105,.17,.055,'!#ffc978')}
    }
    b(0,.62,0,5.25,.18,.48,wood)
    b(0,.745,0,5.35,.10,.57,'#dce7ff')
    b(0,-.59,0,4.76,.12,.25,dark)
    for(const x of [-2.06,2.06]){
      b(x,.0,0,.09,1.08,.22,gold)
      for(const z of [-.10,.10])for(const y of [-.43,.43])b(x,y,z,.105,.105,.035,gold)
    }
  })
}
const ambient=put(new T.HemisphereLight(0xffe6f4,0xba8ba8,1.28),0,1,0)
const sunlight=put(new T.DirectionalLight(0xaccaff,1.05),-6,9,5)
const moonDirection=new T.Vector3(-6,9,4.2).normalize(),direction=new T.Vector3()
const noonFog=new T.Color('#b6d6ee'),warmFog=new T.Color('#e49b85')
const white=new T.Color('#fff5df'),apricot=new T.Color('#ff9c55'),blueSky=new T.Color('#d7edff')
let sunSecond,solar
function updateDaylight(ms){
  const second=Math.floor(ms/1000)
  if(sunSecond===second&&scene.fog===solar.fog)return solar
  sunSecond=second
  solar=tehranSun(ms)
  const {x,y,z,day,dusk,night}=solar
  direction.set(x,Math.max(.22,y),z).normalize()
  sunlight.position.copy(moonDirection).lerp(direction,1-night).normalize().multiplyScalar(23)
  scene.userData.shadowLight=sunlight.position
  sunlight.color.setHex(0xaccaff).lerp(white,day).lerp(apricot,dusk)
  sunlight.intensity=1.05+.77*day-.26*dusk
  ambient.color.setHex(0xffe6f4).lerp(blueSky,day)
  ambient.intensity=1.28+.49*day
  solar.fog=scene.fog
  if(scene.fog)scene.fog.color.setHex(0x586799).lerp(noonFog,day).lerp(warmFog,dusk*.8)
  return solar
}
put(new T.PointLight(0xffbc75,15,7),0,2.7,.2)
for(const s of [-1,1])put(new T.PointLight(0xff9238,3.8,3.6),s*1.52,2.49,-2.04)

const obstacles=[]
function solid(x,z,w,d){obstacles.push([x,z,w/2+.19,d/2+.19])}
const interior=group(0,0,0)
furnish(interior,solid)
const roomDecor=group(0,0,0)
const customDecor=group(0,0,0)
let committedDecor=[],draftDecor=null,customBounds=[]
export function canEditHome(){return !!layout&&layout.homeAt===layout.origin&&Math.abs(camera.position.x)<4.09&&camera.position.z>=-2.26&&camera.position.z<2.72&&!seated()&&!table.busy&&!tea.busy&&!delivery.placing&&!camera.userData.taxiRide&&!photoSession&&!paused()&&!document.hidden}
export function previewHomeDecor(items){draftDecor=items;renderHomeDecor(customDecor,items??committedDecor);painted=false}
function applyHomeDecor(data){
  committedDecor=readLayout(data.homeLayout).items
  customBounds=floorBounds(committedDecor)
  if(data.home!==data.actor)draftDecor=null
  renderHomeDecor(customDecor,draftDecor??committedDecor)
}
function customBlocked(x,z){return z<2.72&&customBounds.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d&&!(Math.abs(camera.position.x-a)<w&&Math.abs(camera.position.z-b)<d&&Math.hypot(x-a,z-b)>Math.hypot(camera.position.x-a,camera.position.z-b)))}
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
export function homePreviewDecor(){return renderCopy(decorTemplate)}
let guestEntered=false,publicDecor={},publicLayouts={}
const guestDecor=group(0,0,0)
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
let layout,center,communityLevel=0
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
const tiles=new Map(),horizon=new Map()
let weather,offset=0,market=20,exteriorObstacleStart=0
const exteriorMarkers=[]
const built=new Map(),vents=[]
function neighborhood(data){
  const previousHome=layout?.homeAt
  publicDecor=data.decor||{}
  publicLayouts=data.homeLayouts||{}
  layout=street(data)
  // The camp stays reachable even when few accounts have registered.
  layout.left=Math.min(layout.left,CINEMA_X/10)
  layout.right=Math.max(layout.right,8)
  if(previousHome!==layout.homeAt)guestEntered=false
  showShelfDecor(guestDecor,layout.home!==data.actor?publicDecor[layout.home]:[])
  if(!weather){
    offset=10*layout.homeAt
    market=20-offset
    exteriorObstacleStart=obstacles.length
    plaza.value=market
    weather=landscape(scene,offset,solid,vents)
    // Original food meshes, real portions and animated glass/sugar controllers.
    for(const [x,z] of [[-48,26],[-32,26]]){
      const y=x===-48?.797:.8
      for(const [name,dx,dz,angle] of [
        ['melon',-.34,-.53,.1],['orange',.28,-.48,.2],['anar',.29,-.13,0],
        ['nuts',-.31,.13,0],['seeds',.29,.37,0],['cake',-.28,.67,0],
        ['berry',.31,-.66,0],['donut',-.32,.40,0],['baklava',.29,.67,0]
      ])table.addCampFood(name,x+dx-offset,y,z+dz,angle)
      tea.addCampCup(x-.29-offset,y+.016,z-.92,-1)
      tea.addCampCup(x+.27-offset,y+.016,z+.9,1)
    }
    for(const x of [45.5,64.5])for(const [i,name] of Object.keys(groceries).entries())
      table.addCampFood(name,x-offset+(i%2?.26:-.26),1.022,18.71+Math.floor(i/2)*.66)
    for(const cup of COMMUNITY_TEA)tea.addCampCup(cup.x-offset,cup.y,cup.z,cup.side)
    for(const [y,z,title] of [[3.48,12.76,'سینما مهتاب'],[2.62,24.51,'برای تماشا بزن']]){
      const marker=group(CINEMA_X-offset,y,z)
      exteriorMarkers.push(marker)
      marker.rotation.y=Math.PI
      const titleBoard=sign(0,0,0,title,marker)
      titleBoard.scale.set(1.65,1.35,1)
      if(z>20){titleBoard.userData.action='cinema';marker.name='cinema-poster'}
    }
    const hallSign=group(COMMUNITY.x-offset,3.56,14.99);exteriorMarkers.push(hallSign)
    hallSign.rotation.y=Math.PI;sign(0,0,0,'خانهٔ انار',hallSign).scale.set(2.05,1.5,1)
    for(let level=0;level<3;level++){const marker=group(COMMUNITY.x-offset,communityFloorHeight(level)+2.55,26.18);exteriorMarkers.push(marker);marker.rotation.y=Math.PI;sign(0,0,0,'آسانسور · انتخاب طبقه',marker).userData.action='communityLift'}
    const notice=group(57.76-offset,2.78,17.4);exteriorMarkers.push(notice);notice.rotation.y=-Math.PI/2;sign(0,0,0,'تابلوی اعلانات',notice).userData.action='communityNotice'
    // Clear the ceiling trim and shift rear signs away from the lift posts.
    for(const r of COMMUNITY_ROOMS){
      const marker=group(r.doorX-offset-r.side*.26,communityFloorHeight(r.floor)+2.70,r.doorZ-(r.back?.26:0))
      exteriorMarkers.push(marker)
      marker.rotation.y=-r.side*Math.PI/2
      sign(0,0,0,r.name,marker).scale.y=.86
    }
    const campSign=group(CAMP_AREA.x-offset,3.62,13.1);exteriorMarkers.push(campSign)
    campSign.rotation.y=Math.PI
    campEntranceSign(campSign)
    for(const x of [-2.46,2.46])solid(CAMP_AREA.x+x-offset,13.1,.49,.49)
    for(const [x,title,action] of [[15,'هدیه‌سرا','shop'],[20,'ادارهٔ پست','post'],[25,'خانهٔ رنگ','theme']]){
      const marker=group(x-offset,2.7,19.61)
      exteriorMarkers.push(marker)
      marker.rotation.y=Math.PI
      sign(0,0,0,title,marker).userData.action=action
    }
    const fruitSign=group(market+9.74,2.87,11.08)
    exteriorMarkers.push(fruitSign)
    fruitSign.rotation.y=Math.PI
    sign(0,0,0,'میوه‌فروشی',fruitSign).userData.action='greengrocer'
    for(const s of [-1,1]){
      const marker=group(market+s*8.19,2.87,16.56)
      exteriorMarkers.push(marker)
      marker.rotation.y=-s*Math.PI/2
      sign(0,0,0,s<0?'شیرینی‌سرا':'آجیل‌فروشی',marker).userData.action=s<0?'bakery':'roaster'
    }
    // Suspend the plaque from the existing garland, readable in both directions.
    const route=group(market-4.2,3.524,10)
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
  }else if(offset!==10*layout.homeAt){
    const delta=offset-10*layout.homeAt
    offset-=delta
    market=20-offset
    plaza.value=market
    weather.rebase(delta)
    table.rebaseCamp(delta);tea.rebaseCamp(delta)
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
    if(camera.userData.seat?.campSeat?.startsWith('yalda-')||camera.userData.seat?.campSeat?.startsWith('community-')){
      camera.userData.seat.origin.x+=delta
      camera.userData.seat.target.x+=delta
    }
    people.rebase(delta)
    snowPeers=snowPeers.filter(p=>p.home==null)
    center=undefined
  }
  ownHomeX.value=Number.isFinite(layout.origin)?layout.origin*10-offset:-1e8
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
    if(Array.isArray(o.material)){
      o.geometry.dispose()
      for(const mat of new Set(o.material)){mat.map?.dispose();mat.dispose()}
    }
  })
}
const otherTaxis=remoteTaxis(scene,camera,()=>offset,discard)
const companion=localPet(scene,camera,discard,free)
export function changeCompanion(person){companion.change(person)}
export const handItems=smokingView(scene,camera)
const people=crowd(scene,camera,discard,(actor,id)=>otherTaxis.pose(actor,id),()=>offset)
export function outsidePosition(){
  const {x,z}=camera.position
  if(!layout||paused()||document.hidden||z<3.35)return null
  return {x:x+offset,z,yaw:camera.rotation.y,seated:seated()}
}
let pendingCampSeat=null
export function requestCampSeat(id){
  if(id.startsWith('home-sofa-'))return requestHomeSeat(id)
  const seat=campSeat(id),pos=outsidePosition()
  if(!seat||!pos||seated()||table.busy||tea.busy||delivery.placing||(seat.zone==='community'?(seat.floor!==communityLevel||camera.position.y>communityFloorHeight(seat.floor)+1.8):camera.position.y>1.8)||camera.userData.mayorPowers?.invisible||Math.hypot(pos.x-seat.x,pos.z-seat.z)>2.2)return false
  // New camp chairs respond immediately; the exclusive presence lease is
  // still checked by the server, without a separate visible reservation step.
  if(seat.zone){
    if(snowPeers.some(p=>p.campSeat===id))return false
    const origin=camera.position.clone()
    const target=new T.Vector3(seat.x-offset,seat.zone==='community'?communityFloorHeight(seat.floor)+1.52:1.39,seat.z)
    camera.userData.seat={origin,target,campSeat:seat.id,optimistic:true}
    camera.position.copy(target)
    camera.rotation.set(-.09,seat.yaw,0,'YXZ')
  }
  pendingCampSeat=id
  if(seat.zone)document.dispatchEvent(new Event('campSeatChanged'))
  return true
}
function requestHomeSeat(id){
  const seat=homeSofaSeat(id,layout?.home),p=camera.position
  if(!seat||p.z>=3.35||p.y>1.63||seated()||table.busy||tea.busy||delivery.placing||Math.hypot(p.x-seat.x,p.z-seat.z)>2.2)return false
  if(snowPeers.some(peer=>peer.home===seat.home&&peer.campSeat===id))return false
  const origin=p.clone(),target=new T.Vector3(seat.x,1.24,seat.z)
  camera.userData.seat={origin,target,campSeat:id,optimistic:true}
  p.copy(target)
  camera.rotation.set(-.18,seat.yaw,0,'YXZ')
  pendingCampSeat=id
  document.dispatchEvent(new Event('campSeatChanged'))
  return true
}
export function confirmCampSeat(requested,granted){
  const active=camera.userData.seat
  if(active?.campSeat===requested){
    if(pendingCampSeat===requested)pendingCampSeat=null
    if(granted!==requested){active.leaving=true;return false}
    active.optimistic=false
    return !active.leaving
  }
  if(pendingCampSeat!==requested)return false
  pendingCampSeat=null
  const seat=campSeat(granted),pos=outsidePosition()
  if(granted!==requested||!seat||!pos||seated()||Math.hypot(pos.x-seat.x,pos.z-seat.z)>2.2)return false
  camera.userData.seat={origin:camera.position.clone(),target:new T.Vector3(seat.x-offset,1.39,seat.z),campSeat:seat.id}
  camera.rotation.set(-.09,seat.yaw,0,'YXZ')
  return true
}
let presenceStarted=false
export function presencePosition(home){
  const {x,z}=camera.position
  if(!paused()&&layout&&!document.hidden)presenceStarted=true
  if(!layout||!presenceStarted||document.hidden){pendingCampSeat=null;if(camera.userData.seat?.campSeat)camera.userData.seat.leaving=true;return null}
  const active=camera.userData.seat
  if(active?.campSeat&&active.leaving&&pendingCampSeat===active.campSeat)pendingCampSeat=null
  const candidate=active?.campSeat&&!active.leaving?active.campSeat:pendingCampSeat
  const indoors=z<3.35
  const seat=indoors?homeSofaSeat(candidate,Number(home)):campSeat(candidate)
  if(pendingCampSeat&&(!seat||Math.hypot(x+(indoors?0:offset)-seat.x,z-seat.z)>2.2))pendingCampSeat=null
  const requested=active?.campSeat&&!active.leaving?active.campSeat:pendingCampSeat
  const position={x,z,yaw:camera.rotation.y,seated:seated()&&!(active?.campSeat&&active.leaving)}
  return indoors?{...position,home:Number(home),...(requested&&homeSofaSeat(requested,Number(home))?{campSeat:requested}:{})}:{...position,x:x+offset,...(communityInterior(x+offset,z)?{communityFloor:communityLevel}:{}),...(requested?{campSeat:requested}:{}),taxi:taxi.snapshot()}
}
let snowPeers=[]
export function showNeighbors(players,taxis=[]){snowPeers=players;otherTaxis.update(taxis);people.update(players,offset)}
export function cancelUnconfirmedCampSeat(){
  const active=camera.userData.seat
  if(active?.optimistic&&active.campSeat){
    active.leaving=true
    pendingCampSeat=null
  }
}
// Fixed pools for powder and fragments, shared by local and remote throws.
const snowGeometry=new T.IcosahedronGeometry(.106,2)
const vertices=snowGeometry.attributes.position
const frost=[]
for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
  const grain=Math.sin(x*147+y*105)*Math.cos(z*185)
  const k=1+.047*grain,light=.5+4*y-1.6*x+.08*grain
  vertices.setXYZ(i,x*k,y*k,z*k)
  frost.push(.48+.5*light,.65+.34*light,.88+.12*light)
}
snowGeometry.setAttribute('color',new T.Float32BufferAttribute(frost,3))
const snowMaterial=new T.MeshBasicMaterial({vertexColors:true})
const snowEffects=[],particle=new T.Object3D()
const fragments=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#e4f2ff'}),40*20)
const powder=mist(scene,40*6,'#ddeaff',.35)
fragments.frustumCulled=false
fragments.raycast=()=>{}
fragments.count=powder.count=0
scene.add(fragments)
const snowHand=group(0,0,0),heldSnow=new T.Mesh(snowGeometry,snowMaterial)
const palmLayer=group(0,0,0)
const palm=servingHand(palmLayer,camera)
heldSnow.position.y=.083
snowHand.add(heldSnow)
snowHand.visible=false
heldSnow.raycast=()=>{}
let packedSnow=false,packing=0,releaseTime=0
export function setPackedSnow(value){
  packedSnow=!!value
  if(value)packing=0
}
export function playSnowball(shot,local=false,impact=null){
  if(!shot||!Number.isFinite(shot.duration)||shot.duration<=0||shot.duration>1.201)return
  if(snowEffects.length>=40)snowEffects.shift().ball.removeFromParent()
  const ball=new T.Mesh(snowGeometry,snowMaterial)
  ball.visible=false
  ball.raycast=()=>{}
  scene.add(ball)
  snowEffects.push({ball,shot,local,impact,age:prefs.motion?-.18:0})
}
export function throwSnowball(){
  const pos=outsidePosition()
  if(!pos||communityInterior(pos.x,pos.z)||seated()||table.busy||tea.busy||delivery.placing)return null
  const pitch=camera.rotation.x
  const shot=snowballPath(pos.x,pos.z,pos.yaw,pitch,snowPeers)
  playSnowball(shot,true)
  releaseTime=prefs.motion?.46:0
  setPackedSnow(false)
  return {pitch,yaw:pos.yaw}
}
function tickSnow(dt){
  packing=Math.min(1,packing+dt*3.6)
  releaseTime=Math.max(0,releaseTime-dt)
  const motion=prefs.motion
  const draw=(packedSnow||releaseTime>0)&&!!outsidePosition()&&!tea.busy&&!table.busy&&!delivery.placing&&!seated()
  snowHand.visible=draw&&(!releaseTime||releaseTime>.28)
  if(draw){
    const t=.46-releaseTime
    const load=motion?1-T.MathUtils.smoothstep(packing,0,1):0
    const reach=releaseTime?T.MathUtils.smoothstep(t,.055,.21):0
    const lower=releaseTime?T.MathUtils.smoothstep(t,.21,.46):0
    const wind=releaseTime?Math.sin(Math.PI*Math.min(1,t/.16)):0
    snowHand.position.set(.236+.06*wind-.17*reach,-.248-.29*load-.09*wind+.13*reach-.62*lower,-.62+.1*wind-.19*reach)
      .applyQuaternion(camera.quaternion).add(camera.position)
    snowHand.quaternion.copy(camera.quaternion)
    heldSnow.scale.setScalar(.96-.22*load)
    heldSnow.rotation.x=-load*1.6
    palm(snowHand,1,.62*(1-reach),.068,1.45)
  }else palm(snowHand,0)
  let chips=0,fog=0
  for(let i=snowEffects.length-1;i>=0;i--){
    const effect=snowEffects[i],{ball,shot}=effect
    effect.age+=dt
    const t=effect.age,burst=t-shot.duration
    const outside=camera.position.z>=3.35
    ball.visible=outside&&t>=0&&burst<0
    if(t<0)continue
    if(burst<0){
      const blend=1-T.MathUtils.smoothstep(t,0,Math.min(.24,shot.duration))
      const speed=Math.hypot(shot.vx,shot.vz)||1
      const forward=Math.min(effect.local?.76:.32,shot.duration*speed*.52)*blend
      ball.position.set(shot.x-offset+shot.vx*(t+forward/speed)-shot.vz*.066*blend/speed,
        Math.max(.09,shot.y+shot.vy*t-7*t*t+blend*(.20+forward*(shot.vy-2)/speed)),
        shot.z+shot.vz*(t+forward/speed)+shot.vx*.066*blend/speed)
      ball.rotation.x=t*10
      ball.scale.setScalar(1-.32*blend)
      continue
    }
    const x=shot.endX-offset,y=shot.endY,z=shot.endZ
    if(!effect.done){
      effect.done=true
      if(outside&&Math.hypot(x-camera.position.x,z-camera.position.z)<14){
        document.dispatchEvent(new CustomEvent('gameSound',{detail:'snowBurst'}))
        effect.impact?.()
      }
    }
    if(burst>.64){ball.removeFromParent();snowEffects.splice(i,1);continue}
    if(!outside||Math.abs(x-camera.position.x)>36)continue
    const fade=1-T.MathUtils.smoothstep(burst,.12,.64)
    for(let j=0;j<(motion?20:5);j++){
      const a=j*2.39996,r=(motion?burst:.05)*(.45+(j%7)*.32)
      const h=motion?(1+j%5*.53)*burst-5.8*burst*burst:0
      particle.position.set(x+Math.sin(a)*r,Math.max(.024,y+h),z+Math.cos(a)*r)
      particle.scale.setScalar((.024+j%4*.009)*fade)
      particle.updateMatrix()
      fragments.setMatrixAt(chips++,particle.matrix)
      if(j<6&&motion){
        particle.position.y=Math.max(.08,y)+burst*.37
        particle.scale.setScalar(.08+burst*.51)
        particle.updateMatrix()
        powder.geometry.attributes.density.setX(fog,fade)
        powder.setMatrixAt(fog++,particle.matrix)
      }
    }
  }
  fragments.count=chips;powder.count=fog
  if(chips)fragments.instanceMatrix.needsUpdate=true
  if(fog)powder.instanceMatrix.needsUpdate=powder.geometry.attributes.density.needsUpdate=true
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
  // Landscape persists beyond either street end and is independent of home count.
  const distant=new Set(scenerySlots(center))
  for(const [at,tile] of horizon)if(!distant.has(at)){discard(tile);horizon.delete(at)}
  for(const at of distant)if(!horizon.has(at)){
    const tile=group(at*10-offset,0,0)
    scenery(tile,at)
    horizon.set(at,tile)
  }
  const visible=new Set(nearby(layout,center))
  for(const [at,tile] of tiles)if(!visible.has(at)){discard(tile);tiles.delete(at)}
  // Keep the player's lot and the currently authorized host lot available.
  visible.add(layout.origin)
  if(layout.homeAt!=null)visible.add(layout.homeAt)
  for(const [at,old] of built){
    const home=layout.homes.get(at)
    if(!visible.has(at)||old.name!==home?.name||old.theme!==home.theme||old.room!==home.inside||old.own!==home.own){
      discard(old.house)
      if(old.inside)discard(old.inside)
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
    const house=group(x,0,3)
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
    sign(0,2.78,.53,name,house,id,own)
    if(own){
      // Small golden studs on the path, outside the doorway and walkable.
      build(house,b=>{for(const s of [-1,1])for(const z of [.85,1.55,2.25]){
        b(s*.96,.035,z,.21,.045,.23,'#a46b43')
        b(s*.96,.065,z,.13,.025,.13,'!#ffd18a',0,Math.PI/4)
      }})
    }
    let inside
    if(room){
      paint(interior,theme)
      inside=group(0,2.74,2.74)
      inside.rotation.y=Math.PI
      sign(0,0,0,name,inside,id)
    }
    built.set(at,{house,theme,name,inside,room,own,remoteDoor,preview:null})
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
      entry.customDecor=group(0,0,0,preview)
      entry.preview=preview
    }else if(!show&&entry.preview){
      discard(entry.preview)
      entry.preview=null
      entry.shelfDecor=null
      entry.customDecor=null
    }
    if(entry.shelfDecor)showShelfDecor(entry.shelfDecor,publicDecor[layout.homes.get(at).id])
    if(entry.customDecor)renderHomeDecor(entry.customDecor,publicLayouts[layout.homes.get(at).id]||[])
  }
  vents.length=0
  for(const {house} of built.values())vents.push(house.userData.vent)
}
let buildState={stage:0,until:0}
export function setBuildState(value){if(value)buildState=value}
export function snowStage(){return buildState.until>Date.now()+serverOffset?buildState.stage:0}
export function campActivity(action){return weather?.campActivity?.(action,camera.position)??false}
function destinationX(place){
  if(!layout)return null
  if(place==='cinema')return CINEMA_X
  if(place==='square')return 20
  if(place==='community')return COMMUNITY.x
  if(place==='home')return layout.origin*10
  if(typeof place==='string'&&place.startsWith('camp:'))return CAMPS.find(c=>c.id===place.slice(5))?.x
  const slot=layout.plates.get(String(place))
  return slot==null?null:slot*10
}
export function taxiQuote(place){
  if(!layout)return {reason:'هنوز به کوچه وصل نشدی.'}
  const x=destinationX(place),from=camera.position.x+offset
  const preview=Number.isFinite(x)?taxiPreview(from,x,layout.left*10-4,layout.right*10+4):null
  let reason=''
  if(taxi.active())reason='یک تاکسی هنوز در حال انجام سفر است.'
  else if(camera.position.z<3.35)reason='برای درخواست، اول از خانه بیرون بیا.'
  else if(camera.position.z>12.24&&(campWalkable(from,camera.position.z)||cinemaWalkable(from,camera.position.z)||communityArea(from,camera.position.z)))reason='به خیابان اصلی برگرد.'
  else if(camera.userData.mayorPowers?.fly||camera.userData.mayorPowers?.invisible)reason='برای تاکسی اول پرواز یا حالت نامرئی رو خاموش کن.'
  else if(seated()||table.busy||tea.busy||delivery.placing)reason='اول کار فعلی را تمام کن و بلند شو.'
  else if(place!=null&&!preview)reason='مقصد در دسترس نیست.'
  return {preview,reason,from}
}
export function taxiRequest(place,label){
  const quote=taxiQuote(place)
  if(quote.reason||!quote.preview)return false
  pendingCampSeat=null
  return taxi.request(quote.preview.from,quote.preview.to,layout.left*10-4,layout.right*10+4,label)
}
export function taxiAction(action){return taxi.action(action)}
export function taxiInfo(){return taxi.info()}
export function travel(place){
  if(!layout||table.busy||tea.busy||delivery.placing)return false
  const slot=layout.plates.get(place)
  if(place!=='square'&&place!=='community'&&place!=='home'&&slot==null)return false
  communityLevel=0
  delete camera.userData.seat
  pendingCampSeat=null
  taxi.abort()
  const square=place==='square'
  camera.position.set(square?market:place==='community'?COMMUNITY.x-offset:place==='home'?layout.origin*10-offset:slot*10-offset,1.59,square?8:place==='community'?12:7)
  camera.rotation.set(.05,square||place==='community'?Math.PI:0,0,'YXZ')
  stream()
  return true
}
export function outsideDoor(host){
  const slot=layout?.plates.get(String(host))
  if(slot==null)return false
  communityLevel=0
  taxi.abort()
  delete camera.userData.seat
  camera.position.set(slot*10-offset,1.59,3.8)
  camera.rotation.set(.05,Math.PI,0,'YXZ')
  stream(true)
  return true
}
export function restoreOwnInterior(){
  const spawn=ownInteriorSpawn(layout,offset)
  if(!spawn||table.busy||tea.busy||delivery.placing)return false
  communityLevel=0
  taxi.abort();delete camera.userData.seat;pendingCampSeat=null
  camera.position.set(spawn.x,spawn.y,spawn.z)
  camera.rotation.set(-.164,0,0,'YXZ')
  // The furnished room is persistent, independent of streamed exterior shells.
  interior.visible=true;roomDecor.visible=true
  door.rotation.y=doorOpen?-Math.PI/2:0
  stream(true);painted=false
  document.dispatchEvent(new Event('campSeatChanged'))
  return true
}
export function ownDoorAccess(){
  return ownDoorNearby(layout,camera.position.x,camera.position.z,offset)&&!table.busy&&!tea.busy&&!delivery.placing&&!seated()
}
export function canWalkEntry(host){
  const slot=layout?.plates.get(String(host))
  return slot!=null&&nearDoor(camera.position.x,camera.position.z,offset,slot)&&!table.busy&&!tea.busy&&!delivery.placing
}
export function enterHouse(){
  if(!layout)return false
  communityLevel=0
  taxi.abort()
  delete camera.userData.seat
  windowOpen=true
  // neighborhood() has already rebased the camera. Preserve its exact
  // position, height, view direction and joystick velocity at the threshold.
  door.rotation.y=doorOpen?-Math.PI/2:0
  stream(true)
  return true
}
const door=group(-.9,0,3)
for(let i=0;i<9;i++)box(.1+i*.2,1.24,0,.195,2.48,.1,i%2?wood:'#703437',door)
for(const y of [.23,2.26])box(.9,y,0,1.8,.12,.14,dark,door)
box(1.55,1.18,0,.12,.12,.27,gold,door)
door.userData.action='door'
const panes=[-1,1].map(s=>{
  const hinge=group(s,1.736,-2.97)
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
export const delivery=mail(scene,camera,canvas)
const sky=heavens(scene)
let doorOpen=false,windowOpen=true
export function setMayorState(data){
  const before=camera.userData.mayorPowers
  townView=data?.town??null
  camera.userData.mayorPowers=data?.mayor===true?data.mayorPowers:null
  taxi.setMayor(!!camera.userData.mayorPowers?.taxi)
  const powers=camera.userData.mayorPowers
  if(powers?.fly||powers?.invisible){if(taxi.active())taxi.abort();if(camera.userData.seat)camera.userData.seat.leaving=true}
  if((before?.fly||before?.noclip)&&!powers?.fly&&!powers?.noclip&&layout&&camera.position.z>=3.35&&!free(camera.position.x,camera.position.z)){
    // Land at a free public road point instead of inside a solid object.
    const x=Math.max(layout.left*10-3,Math.min(layout.right*10+3,camera.position.x+offset))
    for(const dx of [0,.8,-.8,1.6,-1.6,2.4,-2.4]){
      if(free(x+dx-offset,8)){communityLevel=0;camera.position.set(x+dx-offset,1.59,8);break}
    }
  }
}
export function mayorTeleport(x,z){
  if(!camera.userData.mayorPowers||!layout||layout.homeAt!==layout.origin||table.busy||tea.busy||delivery.placing||!outdoorWalkable(x,z))return false
  if(x<layout.left*10-3||x>layout.right*10+3)return false
  const candidates=[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]]
  const target=candidates.map(([dx,dz])=>[x+dx,z+dz]).find(([xx,zz])=>outdoorWalkable(xx,zz)&&free(xx-offset,zz))
  if(!target)return false
  taxi.abort();delete camera.userData.seat;pendingCampSeat=null
  communityLevel=0
  camera.position.set(target[0]-offset,1.59,target[1])
  stream(true)
  document.dispatchEvent(new Event('campSeatChanged'))
  return true
}
export function update(data){
  identityPerson=data
  painted=false
  const wasOpen=doorOpen
  doorOpen=!!data.doorOpen
  setMayorState(data)
  const previousRoom=layout?.homeAt
  neighborhood(data)
  setBuildState(data.snowman)
  companion.change(data)
  applyHomeDecor(data)
  if(wasOpen&&!doorOpen&&previousRoom===layout.homeAt&&!seated()){
    const retreat=retreatFromClosedDoor(camera.position.x,camera.position.z)
    if(retreat)camera.position.set(retreat.x,1.59,retreat.z)
  }
  delivery.update(data.home===data.actor?data:{...data,inbox:[],mine:null,hidePrivate:true})
}
export function setDoorOpen(open){doorOpen=!!open;return doorOpen}
export function toggle(which){
  if(which==='window')return windowOpen=!windowOpen
  // Opening is always safe; only prevent closing on the player's body.
  if(doorOpen&&retreatFromClosedDoor(camera.position.x,camera.position.z))return null
  return doorOpen=!doorOpen
}
const advance=controls(canvas,camera,delivery,hit,free,()=>communityGround(camera.position.x+offset,camera.position.z,communityLevel))
export function communityLocation(){if(!layout||!communityInterior(camera.position.x+offset,camera.position.z))return null;return {floor:communityLevel,room:communityRoomAt(camera.position.x+offset,camera.position.z,communityLevel)?.id??'hall'}}
export function communityLiftAvailable(){return !!layout&&!seated()&&!table.busy&&!tea.busy&&!delivery.placing&&communityInterior(camera.position.x+offset,camera.position.z)&&nearCommunityLift(camera.position.x+offset,camera.position.z)}
export function communityGoFloor(floor){if(!communityLiftAvailable()||!Number.isInteger(floor)||floor<0||floor>=COMMUNITY_FLOORS.length)return false;communityLevel=floor;camera.position.set(COMMUNITY.liftX-offset,1.59+communityFloorHeight(floor),COMMUNITY.liftZ);camera.rotation.set(.03,0,0,'YXZ');document.dispatchEvent(new Event('campSeatChanged'));return true}
const ray=new T.Raycaster()
function hit(x,y,expected){
  if(camera.userData.taxiRide)return
  if(expected==='door'&&ownDoorAccess()){canvas.dispatchEvent(new CustomEvent('use',{detail:'door'}));return}
  const action=delivery.aim(x,y)
  if(delivery.placing || (windowOpen && action)){
    if(action&&(!expected||action.split(':')[0]===expected))canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
    return
  }
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},viewActive?photoCamera:camera)
  for(const h of ray.intersectObjects(scene.children)){
    if(!h.object.visible || h.object.parent.visible===false || h.object.parent.parent?.visible===false)continue
    for(let o=h.object;o;o=o.parent){
      if(o.userData.action){
        let action=o.userData.action
        if(o.userData.seatIds){
          const slots=o.userData.seatIds.map(campSeat).filter(s=>s&&!snowPeers.some(p=>p.campSeat===s.id))
          slots.sort((a,b)=>Math.abs(a.x-h.point.x-offset)-Math.abs(b.x-h.point.x-offset))
          if(slots.length)action='campSeat:'+slots[0].id
        }
        if(expected&&action.split(':')[0]!==expected&&!(expected==='door'&&action.startsWith('entry:')))return
        if(['hafez','anar','orange','nuts','seeds','melon','cake','stove'].includes(action) && h.distance>3.5)return
        if(['hafez','anar','orange','nuts','seeds','melon','cake'].includes(action) && (tea.busy||!table.take(o)))return
        if(action==='fridge'&&(h.distance>3.5||tea.busy||table.busy))return
        if(Object.hasOwn(groceries,action)&&(h.distance>3.5||tea.busy||!table.take(o)))return
        if(action==='greengrocer'){
          if(camera.position.z>12.4||h.distance>4.5||tea.busy||table.busy)return
          table.counter.set(market+9.74,1.2,11.35)
        }
        if(action==='bakery'||action==='roaster'){
          const side=action==='bakery'?-1:1
          const counter=new T.Vector3(market+side*8.74,1.52,Math.max(13,Math.min(19.2,h.point.z)))
          if(camera.position.distanceTo(counter)>4.5||tea.busy||table.busy)return
          table.counter.copy(counter)
        }
        if(action.startsWith('campSeat:')&&h.distance>3.7)return
        if(action.startsWith('libraryBook:')&&(communityLocation()?.room!=='library'||communityLevel!==1||h.distance>3.7))return
        if(action==='communityMayor'&&(communityLevel!==1||communityLocation()?.room!=='mayor'||h.distance>3.5))return
        if(action==='sit'){
          if(camera.position.y>1.63 || camera.userData.seat || h.distance>3.7)return
          const target=o.getWorldPosition(new T.Vector3())
          if(target.z<3.35){
            if(camera.position.z>=3.35)return
            const slots=homeSofaSeats(layout?.home).filter(s=>Math.sign(s.x)===Math.sign(target.x)&&!snowPeers.some(p=>p.home===s.home&&p.campSeat===s.id))
            slots.sort((a,b)=>Math.abs(a.z-h.point.z)-Math.abs(b.z-h.point.z))
            if(slots.length)action='campSeat:'+slots[0].id
            else return
          }else{
            target.y=1.39
            target.x+=.12*o.userData.facing
            camera.userData.seat={origin:camera.position.clone(),target}
            camera.rotation.set(-.09,-o.userData.facing*Math.PI/2,0,'YXZ')
          }
        }
        if(action==='sugar' && (h.distance>3.4||table.busy||!tea.sweeten(o)))return
        if(action==='tea' && (h.distance>3.4||table.busy||!tea.drink(o)))return
        if((action==='shop'||action==='post') && camera.position.z<4)return
        if(action==='shelf' && h.point.x<0){canvas.dispatchEvent(new CustomEvent('use',{detail:'left'}));return}
        if(h.distance<5.7||action==='cinema'&&cinemaWalkable(camera.position.x+offset,camera.position.z))canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
        return
      }
    }
    return
  }
}
canvas.onpointerleave=()=>delivery.aim(-500,-500)
let projection
export function projectMovie(video){
  if(projection){
    projection.removeFromParent()
    projection.material.map.dispose()
    projection.material.dispose()
    projection.geometry.dispose()
    projection=null
  }
  const poster=scene.getObjectByName('cinema-poster')
  if(poster)poster.visible=!video
  if(!video)return
  const screen=scene.getObjectByName('mahtab-screen')
  if(!screen)return
  const texture=new T.VideoTexture(video)
  texture.colorSpace=T.SRGBColorSpace
  projection=new T.Mesh(new T.PlaneGeometry(7.36,4.14),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
  projection.position.set(0,2.88,24.54)
  projection.rotation.y=Math.PI
  screen.add(projection)
}
export function inCinema(){return cinemaWalkable(camera.position.x+offset,camera.position.z)}
export function seated(){return !!(camera.userData.seat||camera.userData.taxiRide)}
export function near(){
  const {x,z}=camera.position
  if(z>15 && z<19.39 && Math.abs(x-market)<7.6)return x<market-2.5?'shop':x>market+2.5?'theme':'post'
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
function free(x,z,mayorMove=false){
  const powers=mayorMove?camera.userData.mayorPowers:null
  const worldX=x+offset
  if(communityLevel>0||z>12.24&&(communityArea(worldX,z)||communityInterior(camera.position.x+offset,camera.position.z)))return communityWalkable(worldX,z,communityLevel,!!camera.userData.mayorPowers)
  if(powers&&camera.position.z>=3.35){
    if((powers.fly||powers.noclip)&&z<3.35)return false
    if((powers.noclip||powers.fly&&camera.position.y>3)&&layout&&x>=woods[0].root.position.x+.5&&x<=woods[1].root.position.x-.5&&outdoorWalkable(x+offset,z))return true
  }
  if(layout&&camera.position.z>=3.35&&z<3.35){
    const at=Math.round((x+offset)/10),home=layout.homes.get(at)
    if(home&&!home.inside){
      if(home.open&&Math.abs(x+offset-at*10)<.68&&canWalkEntry(home.id))doorwayAction('walkEntry:'+home.id)
      return false
    }
  }
  if(z< -2.26 || (z<3.32 && Math.abs(x)>4.09))return false
  const post=Math.round(worldX/10)
  if(post!==2&&(post-2)%3===0&&Math.abs(worldX-post*10-2.2)<.26&&Math.abs(z-4.52)<.26)return false
  if(layout&&(x<woods[0].root.position.x+.5||x>woods[1].root.position.x-.5))return false
  if(z>12.24&&(cinemaWalkable(worldX,z)||campWalkable(worldX,z)))return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
  if(Math.abs(worldX)>75&&Math.abs(Math.abs(worldX)%10-5)<.65&&(Math.abs(z-4.24)<.45||z>11.1))return false
  if(z>(Math.abs(x-market)<9.36?19.39:12.24))return false
  const passage=doorOpen||guestExitDoor()
  if(Math.abs(z-3)<.28 && (!passage||Math.abs(x)>.68))return false
  // Keep the real doorway corridor clear even when decorative solids overlap.
  // Only the active room's open doorway qualifies; guest authorization is unchanged.
  if(doorwayPassage(x,z,passage))return true
  if(passage && Math.abs(x+.9)<.24 && z>2.8 && z<5)return false
  if(customBlocked(x,z))return false
  return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
const taxi=taxiController(scene,camera,()=>offset,free,message=>document.dispatchEvent(new CustomEvent('taxiNote',{detail:message})),name=>document.dispatchEvent(new CustomEvent('gameSound',{detail:name})))
// A short connection outage does not cancel the local taxi trip. The next
// authenticated presence frame reconciles it with the server.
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
export function townNow(){return Date.now()+serverOffset}
export function syncTime(ms){serverOffset=ms-Date.now()}
const readClock=ticker(),displayTime=document.querySelector('#time')
// A single instanced mesh stores short-lived tracks in world coordinates.
// Footprints are decorative, do not write to storage, and never affect physics.
const footprintMesh=new T.InstancedMesh(new T.PlaneGeometry(.14,.28),new T.MeshBasicMaterial({color:0x7082aa,transparent:true,opacity:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),160)
footprintMesh.count=0;footprintMesh.frustumCulled=false;footprintMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(footprintMesh)
const footprintMarks=[],footprintObject=new T.Object3D();let footprintSide=1,walkDistance=0,previousFoot=null,lastFootCount=-1,lastFootOffset=null
function leaveFootprint(x,z,yaw,actor){
  if(!prefs.motion||!outdoorWalkable(x,z)||Math.abs(z-roadCenter(x))<2.15)return
  const side=actor==null?(footprintSide*=-1):((Math.floor(performance.now()/300)+actor)%2?1:-1)
  const px=x+Math.cos(yaw)*side*.105,pz=z-Math.sin(yaw)*side*.105
  if(!outdoorWalkable(px,pz))return
  footprintMarks.push({x:px,z:pz,yaw,until:performance.now()+24000})
  if(footprintMarks.length>160)footprintMarks.shift()
  lastFootCount=-1
}
document.addEventListener('remoteStep',e=>{const p=e.detail;if(p.home==null&&Number.isFinite(p.x)&&Number.isFinite(p.z))leaveFootprint(p.x,p.z,p.yaw,p.actor)})
function tickFootprints(){
  const x=camera.position.x+offset,z=camera.position.z,now=performance.now(),grounded=!paused()&&!seated()&&!camera.userData.taxiRide&&camera.position.y<1.78&&z>=3.35
  if(grounded&&previousFoot){const d=Math.hypot(x-previousFoot.x,z-previousFoot.z);if(d<.8)walkDistance+=d;else walkDistance=0;if(walkDistance>.72){walkDistance=0;leaveFootprint(x,z,camera.rotation.y,null)}}else walkDistance=0
  previousFoot=grounded?{x,z}:null
  while(footprintMarks.length&&footprintMarks[0].until<=now)footprintMarks.shift()
  footprintMesh.visible=prefs.motion&&z>=3.35
  if(lastFootCount===footprintMarks.length&&lastFootOffset===offset)return
  lastFootCount=footprintMarks.length;lastFootOffset=offset
  footprintMarks.forEach((m,i)=>{footprintObject.position.set(m.x-offset,.105,m.z);footprintObject.rotation.set(-Math.PI/2,0,-m.yaw);footprintObject.updateMatrix();footprintMesh.setMatrixAt(i,footprintObject.matrix)})
  footprintMesh.count=footprintMarks.length;footprintMesh.instanceMatrix.needsUpdate=true
}
const photoCamera=new T.PerspectiveCamera(60,1,.04,80)
let identityPerson,viewMode=0,selfModel,selfLook,viewActive=false
const viewButton=document.querySelector('#viewMode')
viewButton.onclick=()=>{viewMode=(viewMode+1)%3;viewButton.textContent=['اول‌شخص','سوم‌شخص','روبه‌رو'][viewMode]}
function renderPlayerView(now,still){
  viewActive=false
  if(selfModel)selfModel.root.visible=false
  if(!viewMode||!identityPerson||delivery.placing||seated()||table.busy||tea.busy)return camera
  const a=photoAnchor(),yaw=camera.rotation.y+(viewMode===2?Math.PI:0)
  let distance=.25
  while(distance<3.1&&photoAllowed(a,{x:a.x+Math.sin(yaw)*distance,y:a.y+.18*distance,z:a.z+Math.cos(yaw)*distance}))distance+=.16
  if(distance<.95)return camera
  if(!selfModel||selfLook!==identityPerson.look){
    if(selfModel)discard(selfModel.root)
    selfModel=photoAvatar(scene,identityPerson)
    selfLook=identityPerson.look
  }
  selfModel.root.visible=!camera.userData.mayorPowers?.invisible
  selfModel.root.position.set(a.x,a.ground,a.z)
  selfModel.body.rotation.y=camera.rotation.y+Math.PI
  const stride=still?0:Math.min(1,Math.hypot(a.x-(selfModel.lastX??a.x),a.z-(selfModel.lastZ??a.z))*15)
  selfModel.lastX=a.x;selfModel.lastZ=a.z
  for(const {limb,arm,s} of selfModel.limbs)limb.rotation.x=s*(arm?1:-1)*stride*.5*Math.sin(now*.009)
  photoCamera.aspect=camera.aspect;photoCamera.updateProjectionMatrix()
  photoCamera.position.set(a.x+Math.sin(yaw)*(distance-.16),a.y+.18*distance,a.z+Math.cos(yaw)*(distance-.16))
  photoCamera.lookAt(a.x,a.y,a.z);photoCamera.updateMatrixWorld()
  viewActive=true
  return photoCamera
}
let photoSession=null,photoJob=null
function photoAnchor(){
  const p=camera.position,seat=seated(),ground=seat?(camera.userData.seat?.campSeat?.startsWith('community-')?communityFloorHeight(communityLevel)+.18:0):Math.max(0,p.y-1.59)
  return {x:p.x,y:ground+(seat?1.03:1.24),z:p.z,ground}
}
function photoAllowed(anchor,p){
  const outside=anchor.z>=3.35
  if(p.y<.35||p.y>(outside?11:2.79))return false
  if(outside){if(p.z<3.45||!outdoorWalkable(p.x+offset,p.z))return false
    if(communityInterior(anchor.x+offset,anchor.z)&&!communityWalkable(p.x+offset,p.z,communityLevel,!!camera.userData.mayorPowers))return false}
  else if(Math.abs(p.x)>4.02||p.z< -2.05||p.z>3.1)return false
  // Do not orbit through walls/furniture. An obstacle already containing the
  // subject (e.g. a seat) is ignored so the camera can move away from it.
  return ![...obstacles,...customBounds].some(([x,z,w,d])=>Math.abs(p.x-x)<w+.08&&Math.abs(p.z-z)<d+.08&&!(Math.abs(anchor.x-x)<w&&Math.abs(anchor.z-z)<d))
}
export function beginGroupPhoto(person){
  if(photoSession||!layout||paused()||document.hidden||delivery.placing||camera.userData.taxiRide||table.busy||tea.busy)return null
  const anchor=photoAnchor(),allowed=p=>photoAllowed(anchor,p)
  const orbit=initialPhotoOrbit(anchor,camera.rotation.y,allowed)
  const pose=photoCameraPose(anchor,orbit,allowed)
  if(pose.distance<1.15)return null
  const avatar=photoAvatar(scene,person)
  photoSession={avatar,orbit,pose,anchor,offset,homeAt:layout.homeAt,outside:anchor.z>=3.35}
  return {...orbit}
}
export function changeGroupPhoto(change){
  if(!photoSession)return null
  const orbit=photoOrbit(photoSession.orbit,change),anchor=photoAnchor()
  const pose=photoCameraPose(anchor,orbit,p=>photoAllowed(anchor,p))
  // Retain the last usable view instead of putting the camera in the avatar.
  if(pose.distance>=1.15)Object.assign(photoSession,{orbit,pose,anchor,offset})
  return {...photoSession.orbit}
}
export function endGroupPhoto(){
  if(photoJob){clearTimeout(photoJob.timer);photoJob.reject(Error('عکس لغو شد.'));photoJob=null}
  if(photoSession){discard(photoSession.avatar.root);photoSession=null}
}
export function captureGroupPhoto(){
  if(!photoSession||photoJob||paused()||document.hidden)return Promise.reject(Error('دوربین آماده نیست.'))
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{if(photoJob?.resolve===resolve){photoJob=null;reject(Error('ثبت عکس انجام نشد.'))}},3000)
    photoJob={resolve,reject,timer}
  })
}
function renderGroupPhoto(){
  const session=photoSession,anchor=photoAnchor(),avatar=session.avatar
  avatar.root.position.set(anchor.x,anchor.ground,anchor.z)
  avatar.body.rotation.y=camera.rotation.y+Math.PI
  const sit=seated();avatar.body.position.y=sit?-.15:0
  for(const {limb,arm} of avatar.limbs)limb.rotation.x=sit?(arm?-.31:-1.35):0
  if(session.offset!==offset||Math.hypot(anchor.x-session.anchor.x,anchor.y-session.anchor.y,anchor.z-session.anchor.z)>.03){
    const allowed=p=>photoAllowed(anchor,p)
    let orbit=session.orbit,pose=photoCameraPose(anchor,orbit,allowed)
    if(pose.distance<1.15){orbit=initialPhotoOrbit(anchor,camera.rotation.y,allowed);pose=photoCameraPose(anchor,orbit,allowed)}
    if(pose.distance<1.15){endGroupPhoto();document.dispatchEvent(new Event('groupPhotoEnded'));drawWorld(prefs.quality);return}
    Object.assign(session,{orbit,pose,anchor,offset})
  }
  const pose=session.pose
  if(photoCamera.aspect!==camera.aspect){photoCamera.aspect=camera.aspect;photoCamera.updateProjectionMatrix()}
  photoCamera.position.set(pose.x,pose.y,pose.z)
  photoCamera.lookAt(anchor.x,anchor.y,anchor.z)
  photoCamera.updateMatrixWorld()
  const snowVisible=snowHand.visible
  palmLayer.visible=false
  snowHand.visible=false
  try{
    drawWorld(prefs.quality,photoCamera)
    if(photoJob){
      const job=photoJob;photoJob=null;clearTimeout(job.timer)
      // Copy the rendered framebuffer during the same frame; WebGL may clear
      // its drawing buffer after compositing. The UI never enters this canvas.
      try{
        const snapshot=document.createElement('canvas');snapshot.width=canvas.width;snapshot.height=canvas.height
        const context=snapshot.getContext('2d')
        if(!context)throw Error('ساخت تصویر ممکن نشد.')
        context.drawImage(canvas,0,0)
        snapshot.toBlob(blob=>blob?job.resolve({blob,selfIncluded:true}):job.reject(Error('ساخت فایل عکس ناموفق بود.')),'image/png')
      }catch(e){job.reject(e)}
    }
  }finally{snowHand.visible=snowVisible;palmLayer.visible=true}
}
let last=0
let elapsed=0,painted=false
window.addEventListener("resize",()=>painted=false)
renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.12,(now-last)/1000)),still=!prefs.motion
  last=now
  if(photoSession&&(paused()||document.hidden||!layout||layout.homeAt!==photoSession.homeAt||(camera.position.z>=3.35)!==photoSession.outside)){
    endGroupPhoto();document.dispatchEvent(new Event('groupPhotoEnded'))
  }
  if(document.querySelector('#homeEditor[open]')){painted=false;return}
  if(paused()&&painted)return
  painted=paused()
  if(!paused())elapsed+=dt*1000
  const ms=elapsed
  moveWoods(dt,still)
  camera.userData.communityInside=communityArea(camera.position.x+offset,camera.position.z)&&camera.position.z>12.24
  advance(dt)
  if(!paused()&&!document.hidden)taxi.tick(dt,still)
  if(layout&&layout.homeAt!==layout.origin){
    if(camera.position.z<3.35)guestEntered=true
    else if(guestEntered||camera.position.z>4.3||Math.abs(camera.position.x)>1.5)doorwayAction('walkLeave')
  }
  stream()
  otherTaxis.tick(dt,still)
  people.tick(dt,still)
  companion.tick(dt,still,communityLevel===2?7.04:communityLevel*3.4+.12)
  tickFootprints()
  tickSnow(dt)
  life.tick(ms*.001,still)
  table.tick(ms*.001,still)
  tea.tick(ms*.001,still)
  const ease=(a,b)=>still?b:T.MathUtils.damp(a,b,9,dt)
  door.rotation.y=ease(door.rotation.y,doorOpen||guestExitDoor()?-Math.PI/2:0)
  for(const [at,house] of built)if(house.remoteDoor)house.remoteDoor.rotation.y=ease(house.remoteDoor.rotation.y,layout.homes.get(at)?.open?-Math.PI/2:0)
  panes.forEach((p,i)=>p.rotation.y=ease(p.rotation.y,windowOpen?(i?1:-1)*1.48:0))
  const realNow=townNow(),sun=updateDaylight(realNow)
  sky(camera.position,still?0:ms*.001,sun)
  delivery.animate(now,still,windowOpen)
  const time=readClock(realNow)
  if(displayTime.textContent!==time.label)displayTime.textContent=time.label
  if(time.ring&&!paused()&&!document.hidden)document.dispatchEvent(new CustomEvent('gameSound',{detail:'tower'}))
  weather?.snowBuild(snowStage(),buildState.until-realNow)
  weather?.(camera.position,still?0:ms*.001,time,table.fire.on,townView,realNow,sun.night)
  clock.value=still?0:ms*.001
  handItems.tick(dt,!!photoSession||tea.busy||table.busy||delivery.placing||packedSnow,still)
  viewButton.hidden=paused()||!identityPerson||!!photoSession
  if(photoSession){if(selfModel)selfModel.root.visible=false;renderGroupPhoto()}
  else{
    drawWorld(prefs.quality,renderPlayerView(ms,still))
    if(!tea.busy&&!table.busy)delivery.overlay(renderer)
  }
})
