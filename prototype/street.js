import {districtAddress,cityWalkable,LEGACY_THROUGH,lotKey} from './alley-district-map.js'
// Alternate left and right from the first lot, without moving existing homes.
export function lot(index){
  return index===0?0:Math.ceil(index/2)*(index%2?-1:1)
}
export function street(data){
  const homes=new Map(),plates=new Map(),districtHomes=new Map()
  let districtMax=LEGACY_THROUGH
  // Keep the square accessible before the first homes opposite it are built.
  let left=0,right=data.live&&data.districtHomes?5:3
  const home=Number(data.home??data.actor)
  Object.entries(data.homes).forEach(([id,name],index)=>{
    const at=lot(data.live?Number(id)-101:index)
    const record={id,name,index:data.live?Number(id)-101:index,theme:data.themes[id]||0,own:Number(id)===data.actor,inside:Number(id)===home,open:!!data.doors?.[id]}
    plates.set(id,at)
    const address=data.live&&data.districtHomes?.[id]===1?districtAddress(Number(id)):null
    if(address){districtHomes.set(id,{...record,address});districtMax=Math.max(districtMax,Number(id));return}
    homes.set(at,record)
    left=Math.min(left,at)
    right=Math.max(right,at)
  })
  return {homes,plates,districtHomes,districtByLot:new Map([...districtHomes.values()].map(h=>[lotKey(h.address),h])),districtMax,left,right,origin:plates.get(String(data.actor)),home,homeAt:plates.get(String(home))}
}
// Rebase the active room without changing the player's world position.
export function rebaseX(x,oldOffset,newOffset){return x+oldOffset-newOffset}
export function nearDoor(x,z,offset,lot){return Math.abs(x+offset-lot*10)<.7&&z>=3.3&&z<=4.3}
// Shared, bounded snowball trajectory in world coordinates. The server
// supplies the origin and the eligible outdoor players, never the client.
export function snowballPath(x,z,yaw,pitch,players=[],maxPlate=LEGACY_THROUGH){
  const angle=Math.max(-.55,Math.min(.65,pitch))
  const vx=-Math.sin(yaw)*10*Math.cos(angle),vz=-Math.cos(yaw)*10*Math.cos(angle)
  const vy=2+10*Math.sin(angle),y=1.35
  let duration=.05,target=null,endX=x,endZ=z,endY=y
  for(let i=1;i<=24;i++){
    const t=i*.05,px=x+vx*t,pz=z+vz*t,py=y+vy*t-7*t*t
    if(!cityWalkable(px,pz,maxPlate))break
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
