// Shared city primitives. The future district allocator is intentionally opt-in:
// existing accounts and their world coordinates remain unchanged until migration approval.
import {lot,roadCenter,ROAD_STEP,CAMP_AREA} from './street.js'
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
export const SQUARE_FIRES=Object.freeze([
  {id:'tradition',name:'کمپ ترنج',kind:'rug',x:16.45,z:16.65},
  {id:'woodland',name:'کمپ سرو',kind:'logs',x:23.55,z:16.65}
].map(c=>Object.freeze({...c,seats:Object.freeze([-1,1].map((s,i)=>Object.freeze({
  id:c.id+'-'+i,x:c.x,z:c.z+s*1.17,yaw:s<0?Math.PI:0
})))})))
const seat=(zone,i,x,z,fx,fz,kind='rug')=>Object.freeze({id:'yalda-'+zone+'-'+i,zone,x,z,yaw:Math.atan2(x-fx,z-fz),kind})
const ring=Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/4
  return seat('fire',i,-40+Math.sin(a)*2.65,26+Math.cos(a)*2.65,-40,26,i%2?'logs':'rug')
})
const teaSeats=[-49.65,-46.35].flatMap((x,j)=>[24.5,26.1,27.7].map((z,i)=>seat('tea',j*3+i,x,z,-48,z)))
const roofSeats=[-33.8,-30.2].flatMap((x,j)=>[24.8,26.4,28].map((z,i)=>seat('gazebo',j*3+i,x,z,-32,z,'logs')))
const musicSeats=[[-50,35],[-47.8,36],[-45.6,36],[-43.4,35]].map(([x,z],i)=>seat('music',i,x,z,-47,32.8,'rug'))
const snowSeats=[-33.7,-31.9].map((x,i)=>seat('snow',i,x,38,-32,34,'logs'))
export const COMPLEX=Object.freeze({...CAMP_AREA,seats:Object.freeze([...ring,...teaSeats,...roofSeats,...musicSeats,...snowSeats])})
// Only one destination. The old fires remain ordinary square seating.
export const CAMPS=Object.freeze([COMPLEX])
export const CAMP_SEATS=Object.freeze([...SQUARE_FIRES.flatMap(c=>c.seats),...COMPLEX.seats])
export function campSeat(id){return CAMP_SEATS.find(s=>s.id===id)}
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
export function taxiRoute(fromX,toX){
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
export function taxiPosition(route,distance){
  if(!Number.isFinite(distance))throw new RangeError('distance')
  const d=Math.min(route.length,Math.max(0,distance)),points=route.points
  let lo=1,hi=points.length-1
  while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].distance<d)lo=mid+1;else hi=mid}
  const a=points[lo-1],b=points[lo],t=b.distance===a.distance?0:(d-a.distance)/(b.distance-a.distance)
  const x=a.x+(b.x-a.x)*t,z=roadCenter(x)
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
