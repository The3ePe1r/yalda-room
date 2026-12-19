// Shared city primitives. The future district allocator is intentionally opt-in:
// existing accounts and their world coordinates remain unchanged until migration approval.
import {lot,roadCenter,ROAD_STEP,CAMP_AREA} from './street.js'
import {COMMUNITY_SEATS} from './community.js'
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
// Public seating uses the same server-authoritative seat leases as the camp.
export const SQUARE_BENCH_SEATS=Object.freeze([-1,1].flatMap((side,i)=>[-1,1].map((k,j)=>seat('square-bench',i*2+j,20+side*6+k*.52,14,20+side*6+k*.52,13,'bench'))))
export const CAMP_SEATS=Object.freeze([...SQUARE_FIRES.flatMap(c=>c.seats),...COMPLEX.seats,...SQUARE_BENCH_SEATS])
// Home seat coordinates are local to the currently visited house.
export function homeSofaSeats(home){
  if(!Number.isSafeInteger(home)||home<=0)return []
  return [-1,1].flatMap(side=>[-1,1].map((half,i)=>({
    id:'home-sofa-'+home+'-'+(side<0?'left':'right')+'-'+i,
    home,zone:'home',x:side*3.4,z:.1+half*.55,yaw:side*Math.PI/2,kind:'sofa'
  })))
}
export function homeSofaSeat(id,home){
  return homeSofaSeats(home).find(s=>s.id===id)
}
export function claimHomeSofaSeat(id,home,x,z,others,old){
  const s=homeSofaSeat(id,home)
  if(!s||![x,z].every(Number.isFinite)||Math.hypot(x-s.x,z-s.z)>(old?.campSeat===id&&old.home===home?2.6:2.2))return null
  return others.some(p=>p.home===home&&p.campSeat===id)?null:s
}
export function campSeat(id){return CAMP_SEATS.find(s=>s.id===id)||COMMUNITY_SEATS.find(s=>s.id===id)}
// Called inside the existing compare-and-swap presence write. A lease is
// inherited from the active presence row and disappears on leave/expiry.
export function claimCampSeat(id,x,z,others,old,floor){
  const seat=campSeat(id)
  if(!seat||!Number.isFinite(x)||!Number.isFinite(z)||seat.floor!==floor)return null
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
  const approach=taxiRoute(spawn,pickup),journey=taxiRoute(pickup,destination)
  // Keep the normal city speed for short rides; longer rides scale up so
  // even extremely distant destinations take no more than 35 seconds.
  const journeySpeed=Math.max(10,journey.length/35)
  return {phase:'approaching',approach,journey,journeySpeed,distance:0,elapsed:0}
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
    distance=Math.min(route.length,distance+dt*(phase==='approaching'?8:(trip.journeySpeed??Math.max(10,route.length/35))))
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


// Shared public taxi snapshots. The owner drives the existing controller;
// the server validates and timestamps the compact snapshot, not an arbitrary mesh.
export const TAXI_PHASES=Object.freeze(['approaching','waiting','boarding','riding','arrived','exiting','departing'])
export function taxiSpeed(phase,speed=10){return phase==='approaching'?8:phase==='riding'?Math.max(10,Number.isFinite(speed)?speed:10):phase==='departing'?7:0}
export function validateTaxi(raw,owner,old,now){
  if(!raw||owner.home!=null||typeof raw.id!=='string'||!/^[a-f0-9-]{36}$/.test(raw.id)||!TAXI_PHASES.includes(raw.phase))return null
  const {x,z,yaw,side,direction,endX}=raw
  if(![x,z,yaw,endX].every(Number.isFinite)||Math.abs(x)>1e7||Math.abs(endX)>1e7||
     Math.abs(z-roadCenter(x))>.35||![1,-1].includes(side)||![1,-1].includes(direction))return null
  const riding=['boarding','riding','arrived','exiting'].includes(raw.phase)
  if(riding&&Math.hypot(x-owner.x,z-owner.z)>4.5)return null
  const previous=old?.taxi
  if(previous?.id===raw.id){
    const age=Math.max(0,now-(previous.at??now))/1000
    const announcedLength=Number.isFinite(raw.journeyLength)?raw.journeyLength:0
    const announcedSpeed=raw.phase==='riding'?Math.max(10,announcedLength/35):taxiSpeed(raw.phase)
    if(Math.abs(x-previous.x)>Math.max(12,previous.speed??0,announcedSpeed)*age+5)return null
    if(previous.phase==='departing'&&raw.phase!=='departing')return null
  }else if(Math.hypot(x-owner.x,z-owner.z)>34)return null
  if(taxiSpeed(raw.phase)&&((endX-x)*direction<-.5))return null
  const remainingRoute=taxiRoute(x,endX).length
  const journeyLength=Number.isFinite(raw.journeyLength)?raw.journeyLength:remainingRoute
  if(journeyLength+1<remainingRoute||journeyLength>1e7)return null
  const speed=raw.phase==='riding'?Math.max(10,journeyLength/35):taxiSpeed(raw.phase)
  const elapsed=Number.isFinite(raw.elapsed)?Math.max(0,Math.min(45,raw.elapsed)):0
  return {id:raw.id,x,z:roadCenter(x),yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),phase:raw.phase,side,direction,endX,elapsed,speed,journeyLength,at:now}
}
export function remoteTaxiPose(t,age=0){
  const seconds=Math.max(0,Math.min(2.4,Number(age)||0))
  const speed=taxiSpeed(t.phase,t.speed)
  const remaining=Math.max(0,(t.endX-t.x)*t.direction)
  const x=t.x+t.direction*Math.min(remaining,speed*seconds)
  const moving=speed>0&&remaining>.01
  const z=roadCenter(x)
  const dx=t.direction*.05,dz=roadCenter(x+dx)-z
  const yaw=moving?Math.atan2(-dx,-dz):t.yaw
  return {x,z,yaw,phase:t.phase,side:t.side,elapsed:t.elapsed+seconds}
}
// Render coordinates for an avatar relative to the very same moving car.
export function taxiPassengerPose(t,car){
  const phase=car?.phase??t?.phase
  if(!t||!car||!['boarding','riding','arrived','exiting'].includes(phase))return null
  const a=car.yaw,side=car.side??t.side
  const u=Math.max(0,Math.min(1,(car.elapsed??t.elapsed)/.9))
  const s=u*u*(3-2*u)
  const inside=phase==='boarding'?s:phase==='exiting'?1-s:1
  const lx=side*(1.85*(1-inside)+.32*inside),lz=.09*inside
  return {x:car.x+lx*Math.cos(a)+lz*Math.sin(a),z:car.z-lx*Math.sin(a)+lz*Math.cos(a),
    yaw:a+Math.PI,inside,seat:inside>.5}
}

export function missedTaxiTransition(previous,next){
  if(!previous||previous.id!==next.id)return null
  if(['approaching','waiting'].includes(previous.phase)&&['riding','arrived'].includes(next.phase)){
    const x=previous.phase==='waiting'?previous.x:previous.endX
    return {...next,x,z:roadCenter(x),phase:'boarding',elapsed:0}
  }
  if(['riding','arrived'].includes(previous.phase)&&next.phase==='departing'){
    const x=previous.endX
    return {...previous,x,z:roadCenter(x),phase:'exiting',elapsed:0}
  }
  return null
}

// Door panels extend from their hinge along local +Z, so a positive
// Y rotation moves their trailing edge toward local +X (right/outside).
export function taxiDoorAngle(side,phase,passengerSide){
  const open=['waiting','boarding','arrived','exiting'].includes(phase)
  return open&&(phase==='waiting'||side===passengerSide)?side*1.15:0
}


// Preview the exact same clamped road journey the controller will drive.
export function taxiPreview(from,to,min,max){
  if(![from,to,min,max].every(Number.isFinite)||min+.65>max-.65)return null
  const clamp=x=>Math.max(min+.65,Math.min(max-.65,x))
  from=clamp(from);to=clamp(to)
  const route=taxiRoute(from,to)
  return {from,to,distance:route.length,seconds:Math.ceil(route.length/10),points:route.points}
}
