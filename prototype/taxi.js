import * as T from './three.module.js'
import {build,group,wood,dark,gold} from './models.js'
import {makeTaxiTrip,taxiTripPose,taxiTripAction,advanceTaxiTrip,taxiRoute,taxiPosition,remoteTaxiPose,missedTaxiTransition,taxiDoorAngle} from './city.js'
import {roadCenter} from './street.js'

// Low-poly pixel sedan, open sightlines from the passenger seat.
export function taxiModel(scene){
  const root=group(scene),body='#d49b44',trim='#e7c779',glass='#24445d'
  build(root,b=>{
    b(0,.47,0,1.44,.55,2.52,body)
    b(0,.34,0,1.48,.13,2.57,dark)
    b(0,.79,-.79,1.39,.11,.88,body)
    b(0,.82,.9,1.39,.12,.63,body)
    b(0,1.69,.06,1.35,.13,1.42,body)
    b(0,1.78,.06,1.4,.07,1.45,'#e1ebff')
    for(const s of [-1,1]){
      for(const z of [-.61,.68])b(s*.62,1.23,z,.13,.8,.15,trim)
      b(s*.65,.94,0,.1,.13,1.3,trim)
      b(s*.52,.69,-1.27,.36,.19,.075,'!#ffe7a7')
      b(s*.52,.67,1.27,.33,.15,.07,'!#b52f38')
      b(s*.66,.86,-.61,.19,.1,.23,glass)
      b(s*.38,.87,.27,.54,.12,.48,dark)
      b(s*.38,1.08,.46,.54,.36,.13,dark)
    }
    b(0,.89,-.42,1.18,.13,.38,glass)
    b(0,.53,-1.29,.62,.18,.06,dark)
    b(0,.4,1.29,.42,.13,.06,trim)
    b(0,1.91,.02,.56,.18,.28,'!#ffe0a2')
    b(0,1.99,.02,.37,.045,.23,dark)
  })
  const doors=[-1,1].map(side=>{
    const door=group(root,side*.72,.57,-.44)
    build(door,b=>{
      b(0,.1,.36,.1,.4,.73,body)
      b(0,.33,.36,.1,.09,.75,trim)
      b(side*.065,.23,.55,.09,.07,.15,dark)
      b(0,.72,.69,.08,.54,.08,trim)
      b(0,.98,.36,.08,.08,.74,trim)
    })
    return door
  })
  const wheels=[]
  for(const s of [-1,1])for(const z of [-.81,.81]){
    const wheel=group(root,s*.73,.27,z)
    build(wheel,b=>{
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4
        b(0,Math.sin(a)*.23,Math.cos(a)*.23,.27,.22,.21,'#221d2a',a,0,0)
      }
      b(s*.145,0,0,.07,.31,.31,'#948996')
      b(s*.185,0,0,.04,.14,.14,gold)
    })
    wheels.push(wheel)
  }
  const civic=group(root)
  build(civic,b=>{
    for(const s of [-1,1]){
      b(s*.73,.50,0,.033,.20,1.65,'#1c6565')
      b(s*.75,.59,0,.036,.035,1.62,gold)
      b(s*.76,.49,0,.043,.19,.25,gold)
    }
    b(0,2.09,.02,.66,.18,.38,'#1c6565')
    b(0,2.21,.02,.59,.07,.34,gold)
    for(const x of [-.21,0,.21])b(x,2.29,.02,.10,.10,.12,'!#ffdf95')
  })
  civic.visible=false
  root.visible=false
  return {root,doors,wheels,setMayor:v=>{civic.visible=!!v}}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
export function taxiController(scene,camera,offset,free,notify,sound){
  const car=taxiModel(scene),{root,doors,wheels}=car
  let trip=null,label='',origin=null,exitTarget=null,angle=0,engine=0,side=1,id=null,departure=null,bounds=null
  const changed=()=>document.dispatchEvent(new Event('taxiChanged'))
  const passenger=new T.Vector3(),step=new T.Vector3()
  function worldPoint(x,y,z,out){return out.set(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y).add(root.position)}
  function atCurb(){
    const x=root.position.x,z=root.position.z
    // Pick a walkable curb on the opening side; the second choice is the other side.
    const preferred=Math.sign(Math.sin(root.rotation.y))*-side||1
    for(const sign of [preferred,-preferred])for(const d of [1.8,2.05,1.45]){
      const zz=z+sign*d
      if(free(x,zz))return new T.Vector3(x,1.59,zz)
    }
    return new T.Vector3(x,1.59,z+preferred*1.35)
  }
  function finish(message,emergency=false){
    if(emergency&&camera.userData.taxiRide)camera.position.copy(atCurb())
    delete camera.userData.taxiRide
    root.visible=false
    trip=null;departure=null;id=null;origin=null;exitTarget=null;engine=0
    changed()
    if(message)notify(message)
  }
  function request(pickup,destination,min,max,name){
    if(trip||departure||![pickup,destination,min,max].every(Number.isFinite)||min>=max)return false
    pickup=clamp(pickup,min+.65,max-.65)
    destination=clamp(destination,min+.65,max-.65)
    const direction=Math.sign(destination-pickup)||1
    let spawn=clamp(pickup-direction*15,min+.65,max-.65)
    if(Math.abs(spawn-pickup)<4)spawn=clamp(pickup+direction*15,min+.65,max-.65)
    trip=makeTaxiTrip(spawn,pickup,destination)
    id=crypto.randomUUID();bounds={min,max};side=1
    label=name
    const pose=taxiTripPose(trip)
    root.position.set(pose.x-offset(),0,pose.z)
    angle=root.rotation.y=pose.yaw
    for(const door of doors)door.rotation.y=0
    root.visible=true
    changed()
    return true
  }
  function action(kind){
    if(!trip)return false
    if(kind==='board'){
      if(trip.phase!=='waiting'||camera.userData.seat||camera.position.y>1.72||camera.position.z<3.35||
         Math.hypot(camera.position.x-root.position.x,camera.position.z-root.position.z)>2.8)return false
      origin=camera.position.clone()
      // Select the passenger door closest to the player before entering.
      root.updateMatrixWorld(true)
      const local=root.worldToLocal(camera.position.clone())
      side=local.x<0?-1:1
      camera.userData.taxiRide=true
      camera.rotation.y=root.rotation.y
      camera.rotation.x=0
      sound('doorOpen')
    }
    const next=taxiTripAction(trip,kind)
    if(next===trip)return false
    trip=next
    if(trip.phase==='cancelled')finish('درخواست تاکسی لغو شد.')
    if(trip?.phase==='exiting'){origin=camera.position.clone();exitTarget=atCurb();sound('doorOpen')}
    changed()
    return true
  }
  function tick(dt,still){
    if(departure){
      const previousX=root.position.x,previousZ=root.position.z
      departure.elapsed+=dt;departure.distance=Math.min(departure.route.length,departure.distance+dt*7)
      const p=taxiPosition(departure.route,departure.distance)
      root.position.set(p.x-offset(),0,p.z)
      const d=Math.atan2(Math.sin(p.yaw-angle),Math.cos(p.yaw-angle))
      angle+=still?d:d*(1-Math.exp(-7*dt));root.rotation.y=angle
      for(const wheel of wheels)wheel.rotation.x-=Math.hypot(root.position.x-previousX,root.position.z-previousZ)/.27
      for(const door of doors)door.rotation.y=still?0:T.MathUtils.damp(door.rotation.y,0,10,dt)
      if(departure.elapsed>=Math.max(3,departure.route.length/7+.3))finish(null)
      return
    }
    if(!trip)return
    const prev=trip.phase,previousX=root.position.x,previousZ=root.position.z
    trip=advanceTaxiTrip(trip,dt)
    if(trip.phase==='cancelled'){finish('تاکسی منتظر ماند و درخواست پایان یافت.');return}
    const pose=taxiTripPose(trip)
    root.position.set(pose.x-offset(),0,pose.z)
    const target=pose.yaw
    const delta=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
    const turn=still?delta:delta*(1-Math.exp(-7*dt))
    angle+=turn;root.rotation.y=angle
    if(camera.userData.taxiRide)camera.rotation.y+=turn
    const movement=Math.hypot(root.position.x-previousX,root.position.z-previousZ)
    for(const wheel of wheels)wheel.rotation.x-=movement/.27
    if(['approaching','riding'].includes(trip.phase)){
      engine-=dt
      if(engine<=0&&Math.hypot(camera.position.x-root.position.x,camera.position.z-root.position.z)<14){
        sound('taxiEngine');engine=.94
      }
    }
    for(const [i,door] of doors.entries()){
      const s=i===0?-1:1,desired=taxiDoorAngle(s,trip.phase,side)
      door.rotation.y=still?desired:T.MathUtils.damp(door.rotation.y,desired,10,dt)
    }
    if(prev!==trip.phase&&trip.phase!=='complete')changed()
    if(prev==='approaching'&&trip.phase==='waiting')notify('تاکسی رسید؛ به خودرو نزدیک شو و سوار شو.')
    if(prev==='boarding'&&trip.phase==='riding')sound('doorClose')
    if(prev==='riding'&&trip.phase==='arrived'){notify('به مقصد رسیدی. برای پیاده شدن بزن.');sound('doorOpen')}
    if(prev==='arrived'&&trip.phase==='exiting'){origin=camera.position.clone();exitTarget=atCurb()}
    if(camera.userData.taxiRide){
      worldPoint(side*.32,1.39,.09,passenger)
      if(trip.phase==='boarding')camera.position.copy(origin).lerp(passenger,smooth(trip.elapsed/.9))
      else if(trip.phase==='exiting')camera.position.copy(origin).lerp(exitTarget,smooth(trip.elapsed/.9))
      else if(trip.phase==='complete'){
        camera.position.copy(exitTarget);delete camera.userData.taxiRide;sound('doorClose')
        const x=pose.x,direction=Math.sign(trip.journey.points.at(-1).x-trip.journey.points[0].x)||1
        let end=clamp(x+direction*28,bounds.min+.65,bounds.max-.65)
        if(Math.abs(end-x)<6)end=clamp(x-direction*28,bounds.min+.65,bounds.max-.65)
        departure={route:taxiRoute(x,end),distance:0,elapsed:0}
        trip=null;origin=null;exitTarget=null;notify('به مقصد رسیدی؛ سفر خوش!');changed()
      }
      else camera.position.copy(passenger)
    }
  }
  function info(){
    if(!trip)return null
    const pose=taxiTripPose(trip)
    const total=trip.phase==='approaching'?trip.approach.length:trip.journey.length
    const progress=['waiting','boarding'].includes(trip.phase)?0:['arrived','exiting','complete'].includes(trip.phase)?1:total?clamp(trip.distance/total,0,1):1
    return {phase:trip.phase,label,progress,remaining:Math.max(0,total-trip.distance),x:pose.x,z:pose.z}
  }
  function snapshot(){
    if(!id||(!trip&&!departure))return null
    const route=departure?.route??(trip.phase==='approaching'?trip.approach:trip.journey)
    const p=departure?taxiPosition(route,departure.distance):taxiTripPose(trip)
    const endX=route.points.at(-1).x
    const direction=Math.sign(endX-route.points[0].x)||1
    return {id,x:p.x,z:p.z,yaw:angle,phase:departure?'departing':trip.phase,side,direction,endX,elapsed:departure?.elapsed??trip.elapsed}
  }
  return {request,action,tick,info,snapshot,setMayor:car.setMayor,abort:()=>finish(null,true),active:()=>!!(trip||departure)}
}

// Remote cars share the exact same model. Keep their predicted position in
// global coordinates so a local room rebase never shifts another taxi.
export function remoteTaxis(scene,camera,offset,discard){
  const cars=new Map()
  function update(items){
    const now=performance.now()
    const active=new Set()
    for(const t of items||[]){
      if(!t||typeof t.id!=='string'||!Number.isFinite(t.x)||!Number.isFinite(t.z))continue
      const key=t.actor+':'+t.id
      active.add(key)
      let c=cars.get(key)
      if(!c){
        c={...taxiModel(scene),data:t,received:now,x:t.x,z:t.z,yaw:t.yaw,elapsed:t.elapsed}
        // Remote models never intercept interaction with a local taxi or object.
        c.root.traverse(o=>o.raycast=()=>{})
        cars.set(key,c)
      }else if(c.data.at!==t.at){
        const transition=missedTaxiTransition(c.data,t)
        if(transition)c.transition={data:transition,start:now}
        else if(['boarding','exiting'].includes(t.phase))c.transition=null
        c.data=t;c.received=now
      }
      c.setMayor(t.mayor===true)
      c.seen=now
    }
    for(const [key,c] of cars)if(!active.has(key)){discard(c.root);cars.delete(key)}
  }
  function tick(dt,still){
    const now=performance.now()
    for(const [key,c] of cars){
      if(now-c.seen>12000){discard(c.root);cars.delete(key);continue}
      if(c.transition&&now-c.transition.start>=900)c.transition=null
      const p=c.transition?remoteTaxiPose(c.transition.data,(now-c.transition.start)/1000):remoteTaxiPose(c.data,(now-c.received)/1000)
      const prevX=c.x,prevZ=c.z
      const f=still||Math.hypot(p.x-c.x,p.z-c.z)>24?1:1-Math.exp(-dt*5.5)
      c.x+=(p.x-c.x)*f;c.z+=(p.z-c.z)*f
      const delta=Math.atan2(Math.sin(p.yaw-c.yaw),Math.cos(p.yaw-c.yaw))
      c.yaw+=delta*(still?1:1-Math.exp(-dt*8))
      c.elapsed=p.elapsed;c.phase=p.phase;c.side=p.side
      c.root.position.set(c.x-offset(),0,c.z);c.root.rotation.y=c.yaw
      c.root.visible=camera.position.z>=3.35&&Math.hypot(c.x-offset()-camera.position.x,c.z-camera.position.z)<65
      for(const wheel of c.wheels)wheel.rotation.x-=Math.hypot(c.x-prevX,c.z-prevZ)/.27
      for(const [i,door] of c.doors.entries()){
        const side=i===0?-1:1
        const target=taxiDoorAngle(side,p.phase,p.side)
        door.rotation.y=still?target:T.MathUtils.damp(door.rotation.y,target,10,dt)
      }
    }
  }
  function pose(actor,id){
    const c=cars.get(actor+':'+id)
    return c?{x:c.x,z:c.z,yaw:c.yaw,elapsed:c.elapsed,phase:c.phase??c.data.phase,side:c.side??c.data.side}:null
  }
  return {update,tick,pose}
}
