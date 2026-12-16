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


// Slow frames reduce only rendering cost, not controls or network cadence.
// A sustained recovery is required before raising quality again.
export function adaptiveRenderQuality(current,ceiling,fps,stableWindows=0){
  const max=Math.min(1,Math.max(.45,ceiling))
  current=Math.max(.45,Math.min(max,current))
  if(fps<29)return Math.max(.45,Math.min(max,current-.08))
  if(fps>48&&stableWindows>=4)return Math.min(max,current+.04)
  return current
}
