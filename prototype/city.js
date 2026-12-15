// Shared city primitives. The future district allocator is intentionally opt-in:
// existing accounts and their world coordinates remain unchanged until migration approval.
import {lot,roadCenter,ROAD_STEP} from './street.js'
import {cityBlocks,cityCamp,districtRoads,projectRoad,GATE_X,LEGACY_THROUGH} from './alley-district-map.js'
export const DISTRICT_CAPACITY=32
export const SQUARE={id:'square',name:'میدان انار',x:20,z:8}
const names=['سرو','انارستان','چنار','ماهتاب','برف‌دانه','نارون','ترنج','فانوس']
const styles=['courtyard','woodland','terraced','bazaar']
function integer(value,label,min=0){
  if(!Number.isSafeInteger(value)||value<min)throw new RangeError(label)
}
export function legacyAddress(plate){
  integer(plate,'plate',101)
  return {plate,x:lot(plate-101)*10,z:3,yaw:0,side:'north',district:'legacy'}
}
// Enumerate a half-plane of blocks along diagonals. Reserve the existing
// street and its horizon. No global mutable random source or fixed district cap.
export function district(index,capacity=DISTRICT_CAPACITY){
  integer(index,'district')
  integer(capacity,'capacity',4)
  if(capacity>40||capacity%4!==0)throw new RangeError('capacity must be divisible by 4 and <= 40')
  const diagonal=Math.floor((Math.sqrt(8*index+1)-1)/2)
  const n=index-diagonal*(diagonal+1)/2
  const col=n===0?0:Math.ceil(n/2)*(n%2?-1:1)
  const row=diagonal-n
  const x=20+col*160,z=100+row*130
  const lots=[]
  for(let i=0;i<capacity;i++){
    const lane=i%4,ordinal=Math.floor(i/4)
    const dx=(Math.floor(ordinal/2)+1)*12*(ordinal%2?-1:1)
    const roadZ=z+(lane<2?-24:24),south=lane%2===1
    lots.push({slot:i,x:x+dx,z:roadZ+(south?5:-5),yaw:south?Math.PI:0,
      side:south?'south':'north',roadZ})
  }
  return {id:'district-'+index,index,name:'محلهٔ '+names[index%names.length]+(index>=names.length?' '+(Math.floor(index/names.length)+1):''),
    style:styles[index%styles.length],capacity,x,z,plaza:{x,z},
    roads:[{a:{x:x-72,z:z-24},b:{x:x+72,z:z-24}},
      {a:{x:x-72,z:z+24},b:{x:x+72,z:z+24}},
      {a:{x,z:z-65},b:{x,z:z+65}}],
    lots}
}
export function plannedAddress(plate,legacyThrough,capacity=DISTRICT_CAPACITY){
  integer(plate,'plate',101);integer(legacyThrough,'legacyThrough',100)
  if(plate<=legacyThrough)return legacyAddress(plate)
  const i=plate-legacyThrough-1,d=district(Math.floor(i/capacity),capacity)
  return {plate,district:d.id,...d.lots[i%capacity]}
}
export function nearbyDistricts(blocks,x,z,radius=100){
  return blocks.filter(d=>Math.hypot(d.x-x,d.z-z)<=radius)
}
// The first camps fit inside the current square, away from its fountain and shops.
export const CAMPS=Object.freeze([
  {id:'tradition',name:'کمپ ترنج',kind:'rug',x:16.45,z:16.65},
  {id:'woodland',name:'کمپ سرو',kind:'logs',x:23.55,z:16.65}
].map(c=>Object.freeze({...c,seats:Object.freeze([-1,1].map((s,i)=>Object.freeze({
  id:c.id+'-'+i,x:c.x,z:c.z+s*1.17,yaw:s<0?Math.PI:0
})))})))
export const CAMP_SEATS=Object.freeze(CAMPS.flatMap(c=>c.seats))
export function allCamps(maxPlate=LEGACY_THROUGH){return [...CAMPS,...cityBlocks(maxPlate).map(b=>cityCamp(b.index,b.tier))]}
export function campSeat(id){
  const old=CAMP_SEATS.find(s=>s.id===id)
  if(old)return old
  const match=typeof id==='string'&&/^district-([0-3])-(\d+)-([01])$/.exec(id)
  if(!match||!Number.isSafeInteger(Number(match[2]))||Number(match[2])>100000)return null
  return cityCamp(Number(match[1]),Number(match[2])).seats[Number(match[3])]
}
// Called inside the existing compare-and-swap presence write. A lease is
// inherited from the active presence row and disappears on leave/expiry.
export function claimCampSeat(id,x,z,others,old){
  const seat=campSeat(id)
  if(!seat||!Number.isFinite(x)||!Number.isFinite(z))return null
  const distance=Math.hypot(x-seat.x,z-seat.z)
  if(distance>(old?.campSeat===id?2.6:2.2)||others.some(p=>p.campSeat===id))return null
  return seat
}
// A distance-parameterized route on the CURRENT curved street, not a teleport.
// Future district graph edges can supply the same sequence of waypoints.
function legacyRoute(fromX,toX){
  if(![fromX,toX].every(Number.isFinite)||Math.abs(fromX)>1e7||Math.abs(toX)>1e7)throw new RangeError('route endpoints')
  const delta=toX-fromX
  // Bound allocation even for very remote accounts. Interpolation evaluates the
  // shared road equation rather than generating an unbounded array of samples.
  const steps=Math.max(1,Math.min(4096,Math.ceil(Math.abs(delta)/ROAD_STEP)))
  const points=[{x:fromX,z:roadCenter(fromX),distance:0}]
  for(let i=1;i<=steps;i++){
    const x=fromX+delta*i/steps,z=roadCenter(x),last=points.at(-1)
    points.push({x,z,distance:last.distance+Math.hypot(x-last.x,z-last.z)})
  }
  return {points,length:points.at(-1).distance}
}

// Resolve the nearest public road and route across the connected city graph.
// Legacy taxi calls still use the original continuously curved street.
function routePoint(value){
  if(typeof value==='number')return {x:value,z:roadCenter(value),legacy:true}
  if(!value||![value.x,value.z].every(Number.isFinite))throw new RangeError('route endpoints')
  return value
}
export function nearestCityRoad(value,maxPlate=LEGACY_THROUGH){
  const p=routePoint(value),legacy={x:p.x,z:roadCenter(p.x),legacy:true}
  let best=legacy,dist=Math.hypot(p.x-legacy.x,p.z-legacy.z)
  const roads=districtRoads(maxPlate,roadCenter(GATE_X))
  for(let i=0;i<roads.length;i++){
    const q=projectRoad(p,roads[i]),d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<dist){dist=d;best={...q,segment:i}}
  }
  return best
}
export function taxiRoute(from,to){
  if(typeof from==='number'&&typeof to==='number')return legacyRoute(from,to)
  const maxPlate=Math.max(LEGACY_THROUGH,from?.maxPlate||0,to?.maxPlate||0)
  const a=nearestCityRoad(from,maxPlate),b=nearestCityRoad(to,maxPlate)
  if(a.legacy&&b.legacy)return legacyRoute(a.x,b.x)
  const roads=districtRoads(maxPlate,roadCenter(GATE_X)),nodes=new Map(),links=new Map()
  const key=p=>p.x.toFixed(7)+','+p.z.toFixed(7)
  const add=p=>{const k=key(p);nodes.set(k,p);if(!links.has(k))links.set(k,[]);return k}
  function connect(p,q,legacy=false){
    const u=add(p),v=add(q)
    if(u===v)return
    const weight=legacy?legacyRoute(p.x,q.x).length:Math.hypot(p.x-q.x,p.z-q.z)
    links.get(u).push({v,weight,legacy});links.get(v).push({v:u,weight,legacy})
  }
  for(const s of roads)connect(s.a,s.b)
  const gate={x:GATE_X,z:roadCenter(GATE_X)}
  for(const p of [a,b]){
    add(p)
    if(p.legacy)connect(p,gate,true)
    else {connect(p,roads[p.segment].a);connect(p,roads[p.segment].b)}
  }
  if(a.segment!=null&&a.segment===b.segment)connect(a,b)
  const source=key(a),dest=key(b),dist=new Map([[source,0]]),previous=new Map(),queue=new Set(nodes.keys())
  while(queue.size){
    let u=null,min=Infinity
    for(const k of queue){const d=dist.get(k)??Infinity;if(d<min){u=k;min=d}}
    if(u===null||u===dest)break
    queue.delete(u)
    for(const edge of links.get(u)){
      const d=min+edge.weight
      if(d<(dist.get(edge.v)??Infinity)){dist.set(edge.v,d);previous.set(edge.v,{u,legacy:edge.legacy})}
    }
  }
  const chain=[]
  let cursor=dest
  while(cursor!==source){
    const edge=previous.get(cursor)
    if(!edge)throw new Error('disconnected city road')
    chain.unshift({from:nodes.get(edge.u),to:nodes.get(cursor),legacy:edge.legacy});cursor=edge.u
  }
  const points=[{x:a.x,z:a.z,distance:0}]
  function append(p){
    const last=points.at(-1),delta=Math.hypot(p.x-last.x,p.z-last.z)
    if(delta>1e-8)points.push({x:p.x,z:p.z,distance:last.distance+delta})
  }
  for(const edge of chain){
    if(edge.legacy)for(const p of legacyRoute(edge.from.x,edge.to.x).points)append(p)
    else append(edge.to)
  }
  if(points.length===1)points.push({...points[0]})
  return {points,length:points.at(-1).distance,city:true}
}

export function taxiPosition(route,distance){
  if(!Number.isFinite(distance))throw new RangeError('distance')
  const d=Math.min(route.length,Math.max(0,distance)),points=route.points
  let lo=1,hi=points.length-1
  while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].distance<d)lo=mid+1;else hi=mid}
  const a=points[lo-1],b=points[lo],t=b.distance===a.distance?0:(d-a.distance)/(b.distance-a.distance)
  const x=a.x+(b.x-a.x)*t,z=route.city?a.z+(b.z-a.z)*t:roadCenter(x)
  if(route.city)return {x,z,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),arrived:d>=route.length}
  const direction=Math.sign(b.x-a.x)||1,lookX=x+direction*.05
  return {x,z,yaw:Math.atan2(-(lookX-x),-(roadCenter(lookX)-z)),arrived:d>=route.length}
}

// Local MVP state machine: the car travels to pickup, waits, drives and drops off.
// A later server-owned trip can use the same path and transitions.
export function makeTaxiTrip(spawn,pickup,destination){
  return {phase:'approaching',approach:taxiRoute(spawn,pickup),journey:taxiRoute(pickup,destination),distance:0,elapsed:0}
}
export function taxiTripPose(trip){
  return taxiPosition(trip.phase==='approaching'?trip.approach:trip.journey,
    trip.phase==='approaching'||trip.phase==='riding'?trip.distance:
    ['arrived','exiting','complete'].includes(trip.phase)?trip.journey.length:0)
}
export function taxiTripAction(trip,action){
  if(action==='cancel'&&['approaching','waiting'].includes(trip.phase))return {...trip,phase:'cancelled'}
  if(action==='board'&&trip.phase==='waiting')return {...trip,phase:'boarding',elapsed:0,distance:0}
  if(action==='exit'&&trip.phase==='arrived')return {...trip,phase:'exiting',elapsed:0}
  return trip
}
export function advanceTaxiTrip(trip,dt){
  if(!Number.isFinite(dt)||dt<0)throw new RangeError('time')
  dt=Math.min(.25,dt)
  let {phase,elapsed,distance}=trip
  if(phase==='approaching'||phase==='riding'){
    const route=phase==='approaching'?trip.approach:trip.journey
    distance=Math.min(route.length,distance+dt*(phase==='approaching'?8:10))
    if(distance>=route.length){phase=phase==='approaching'?'waiting':'arrived';elapsed=0}
  }else if(phase==='waiting'){
    elapsed+=dt;if(elapsed>=45)phase='cancelled'
  }else if(phase==='boarding'){
    elapsed+=dt;if(elapsed>=.9){phase='riding';distance=0;elapsed=0}
  }else if(phase==='arrived'){
    elapsed+=dt;if(elapsed>=8){phase='exiting';elapsed=0}
  }else if(phase==='exiting'){
    elapsed+=dt;if(elapsed>=.9)phase='complete'
  }
  return {...trip,phase,elapsed,distance}
}
