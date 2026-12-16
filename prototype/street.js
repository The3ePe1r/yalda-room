// One public recreation complex off the original street. No housing coordinates change.
export const CAMP_AREA=Object.freeze({id:'yalda',name:'کمپ شب‌نشینی',x:-40,z:28,entryX:-40,entryZ:12.24,minX:-54,maxX:-26,minZ:20,maxZ:40})
export function campWalkable(x,z){
  const c=CAMP_AREA
  return Number.isFinite(x)&&Number.isFinite(z)&&(
    Math.abs(x-c.entryX)<=3.4&&z>=11.5&&z<=c.minZ+.5||
    x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ)
}
export function outdoorWalkable(x,z){
  return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=1e7&&(
    z>=3.35&&z<=(Math.abs(x-20)<9.36?19.39:12.24)||campWalkable(x,z))
}
// Alternate left and right from the first lot, without moving existing homes.
export function lot(index){
  return index===0?0:Math.ceil(index/2)*(index%2?-1:1)
}
export function street(data){
  const homes=new Map(),plates=new Map()
  // Keep the square accessible before the first homes opposite it are built.
  let left=0,right=3
  const home=Number(data.home??data.actor)
  Object.entries(data.homes).forEach(([id,name],index)=>{
    const at=lot(data.live?Number(id)-101:index)
    homes.set(at,{id,name,index:data.live?Number(id)-101:index,theme:data.themes[id]||0,own:Number(id)===data.actor,inside:Number(id)===home,open:!!data.doors?.[id]})
    plates.set(id,at)
    left=Math.min(left,at)
    right=Math.max(right,at)
  })
  return {homes,plates,left,right,origin:plates.get(String(data.actor)),home,homeAt:plates.get(String(home))}
}
// Rebase the active room without changing the player's world position.
export function rebaseX(x,oldOffset,newOffset){return x+oldOffset-newOffset}
export function nearDoor(x,z,offset,lot){return Math.abs(x+offset-lot*10)<.7&&z>=3.3&&z<=4.3}
// Ownership is based on the active room and plate, not facade variant or raycast.
export function ownDoorNearby(layout,x,z,offset){
  return !!layout&&layout.homeAt===layout.origin&&Number.isFinite(layout.origin)&&Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x+offset-layout.origin*10)<=1.25&&z>=1.8&&z<=4.8
}
export function doorwayPassage(x,z,open){return Math.abs(x)<=.68&&Math.abs(z-3)<=.35&&open===true}
// The entry aisle is clear of the korsi and all other indoor furniture.
export function ownInteriorSpawn(layout,offset){
  if(!layout||layout.homeAt!==layout.origin||!Number.isFinite(layout.origin)||!Number.isFinite(offset))return null
  return {x:layout.origin*10-offset,y:1.59,z:2.1}
}
// A door may close on a player during a server update (lease expiry).
export function retreatFromClosedDoor(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>1.05||z<2.66||z>3.34)return null
  return {x:0,z:z<3?2.48:3.72}
}
// Shared, bounded snowball trajectory in world coordinates. The server
// supplies the origin and the eligible outdoor players, never the client.
export function snowballPath(x,z,yaw,pitch,players=[]){
  const angle=Math.max(-.55,Math.min(.65,pitch))
  const vx=-Math.sin(yaw)*10*Math.cos(angle),vz=-Math.cos(yaw)*10*Math.cos(angle)
  const vy=2+10*Math.sin(angle),y=1.35
  let duration=.05,target=null,endX=x,endZ=z,endY=y
  for(let i=1;i<=24;i++){
    const t=i*.05,px=x+vx*t,pz=z+vz*t,py=y+vy*t-7*t*t
    if(!outdoorWalkable(px,pz))break
    duration=t;endX=px;endZ=pz;endY=Math.max(.08,py)
    if(py<=.08)break
    if(t>=.1&&py<1.95){
      const hit=players.find(p=>p.home==null&&Math.hypot(p.x-px,p.z-pz)<.56)
      if(hit){target=hit.actor;break}
    }
  }
  return {x,z,y,vx,vz,vy,duration,endX,endZ,endY,target}
}
export function nearby({left,right},center){
  const slots=[]
  for(let i=Math.max(left,center-8);i<=Math.min(right,center+8);i++)slots.push(i)
  return slots
}

// The same world-space road curve is used in the original village and all new lots.
// Keep the square flat and the existing doorway/world coordinates unchanged.
export function roadCenter(x){
  const blend=Math.max(0,Math.min(1,(Math.abs(x-20)-10)/6))
  return 8+.94*Math.sin(x*.18/.87)*blend
}
export const ROAD_STEP=.625
export function roadSamples(left,right){
  const samples=[]
  for(let n=Math.round(left/ROAD_STEP);n<Math.round(right/ROAD_STEP);n++){
    const x=(n+.5)*ROAD_STEP
    samples.push({x,z:roadCenter(x),n})
  }
  return samples
}
// Distant scenery is independent of the last occupied lot. Stream a bounded
// horizon on both sides, including behind the woodland at the end of the road.
export function scenerySlots(center){
  return Array.from({length:19},(_,i)=>center+i-9).filter(at=>Math.abs(at)>7)
}


// Shared catalog: UI, presence validation and avatar animation agree on IDs.
export const EMOTES=Object.freeze({
  wave:'دست تکون دادن',dance:'رقصیدن',laugh:'خندیدن',bow:'سلام کردن',sit:'نشستن',
  clap:'دست زدن',cheer:'تشویق',heart:'قلب ساختن',salute:'احترام نظامی',
  shrug:'نمی‌دونم',facepalm:'ای بابا!',cry:'گریه',angry:'عصبانیت',
  shiver:'لرزیدن',think:'فکر کردن',dab:'دَب',party:'شادی و جشن'
})
export function extraEmotePose(kind,t,sit=false){
  const sin=Math.sin
  const arm=(x=0,z=0,y=0)=>({x,z,y})
  const pose=(left,right,bodyX=0,bodyZ=0,lift=0,headX=0,headZ=0,leg=0)=>({left,right,bodyX,bodyZ,lift:sit?0:lift,headX,headZ,leg:sit?0:leg})
  switch(kind){
    case 'clap': {const a=.48+.39*sin(t*11);return pose(arm(-1.45,a,-.46),arm(-1.45,-a,.46))}
    case 'cheer':return pose(arm(-.4,-2.65),arm(-.4,2.65),-.08,0,.13*Math.abs(sin(t*6)))
    case 'heart':return pose(arm(-2.35,.52,-.55),arm(-2.35,-.52,.55),0,.06*sin(t*3),0,-.08)
    case 'salute':return pose(arm(),arm(-2.48,1.08,.65),-.05,0,0,-.06)
    case 'shrug':return pose(arm(-.85,-1.22-.15*sin(t*4)),arm(-.85,1.22+.15*sin(t*4)),0,.07*sin(t*3),0,0,.12)
    case 'facepalm':return pose(arm(),arm(-2.18,.34,.45),.16,0,0,.28)
    case 'cry':return pose(arm(-1.95,.28,-.24),arm(-1.95,-.28,.24),.24+.06*sin(t*12),.04*sin(t*10),0,.21)
    case 'angry':return pose(arm(-.8-.4*sin(t*8),-.48),arm(-.8+.4*sin(t*8),.48),.2,0,0,-.15,0,.3*Math.abs(sin(t*8)))
    case 'shiver':return pose(arm(-1.2,.3,-.45),arm(-1.2,-.3,.45),.12,.06*sin(t*22),.018*Math.abs(sin(t*22)),0,.035*sin(t*22))
    case 'think':return pose(arm(-.65,.25),arm(-1.9,.12,.35),0,0,0,.12,-.19)
    case 'dab':return pose(arm(-.25,-2.1),arm(-1.8,1.3,.7),.17,-.22,0,.15,-.23)
    case 'party':return pose(arm(-.65+.7*sin(t*7),-1.8-.65*sin(t*7)),arm(-.65-.7*sin(t*7),1.8-.65*sin(t*7)),0,.2*sin(t*5),.22*Math.abs(sin(t*7)),0,.12*sin(t*5),.45*sin(t*7))
    default:return null
  }
}


// Small server-validated indices keep the original appearance for old accounts.
export const AVATAR_OPTIONS=Object.freeze({
  coat:['#226779','#a23447','#385896','#278369','#854a82','#d18c48','#343743','#c89ba5'],
  scarf:['#ef4658','#f3953a','#d9c09a','#3e9b9d','#7854a0','#d3d8e1','#33475a','#e9a1b9'],
  skin:['#edac80','#f4c8a4','#d29a6e','#aa704d','#75462f','#ac6347','#ffd1ae'],
  hair:['#3b2030','#2b2626','#825135','#c69854','#a4523b'],
  hat:['بافتنی','کلاه لبه‌دار','گوش‌گیر','بدون کلاه','گوش گربه‌ای']
})
// Restore the 45 wardrobe IDs from the original Vercel-only deployment.
export function classicAvatar(look,actor=101){
  if(!Number.isInteger(look)||look<0||look>=45)return normalizeAvatar(null,actor)
  return {coat:look%5,scarf:Math.abs(actor)%2,skin:[0,5,6][Math.floor(look/5)%3],hair:0,hat:[0,4,2][Math.floor(look/15)]}
}
export function accountAvatar(player){return player.avatar==null?classicAvatar(player.look,player.actor):normalizeAvatar(player.avatar,player.actor)}
export function normalizeAvatar(value,actor=101){
  const defaults={coat:Math.abs(actor)%5,scarf:Math.abs(actor)%2,skin:0,hair:0,hat:0}
  return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,Number.isInteger(value?.[k])&&value[k]>=0&&value[k]<AVATAR_OPTIONS[k].length?value[k]:v]))
}
export function validAvatar(value){
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===5&&Object.keys(AVATAR_OPTIONS).every(k=>Object.hasOwn(value,k)&&Number.isInteger(value[k])&&value[k]>=0&&value[k]<AVATAR_OPTIONS[k].length)
}
