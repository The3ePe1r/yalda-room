// A short-lived snapshot, completely separate from letters and house records.
import {lot} from './street.js'
const homeX=actor=>10*lot(actor-101)
const sameRoom=(a,b)=>(a.room??null)===(b.room??null)
const openDoors=rows=>rows.filter(p=>p.doorOpen===true).map(p=>p.actor).sort((a,b)=>a-b)
export function updatePresence(rows,player,input,now){
  const {actor,name}=player
  const {x,z,yaw,seated,leave}=input
  const active=rows.filter(p=>now-p.at<12000)
  const others=active.filter(p=>p.actor!==actor)
  const old=active.find(p=>p.actor===actor)
  if(leave)return {rows:others,save:others.length!==rows.length,players:[],doors:openDoors(others),room:null}
  const room=input.room??null
  if(![x,z,yaw].every(Number.isFinite)||Math.abs(x)>1e7)return
  if(room===null){
    if(z<3.32||z>(Math.abs(x-20)<9.36?19.39:12.24))return
  }else{
    if(!Number.isSafeInteger(room)||room<101||Math.abs(x-homeX(room))>4.12||z< -2.3||z>=3.35)return
    if(room!==actor&&old?.room!==room){
      // A new guest needs an active open owner door and an outdoor position at its entrance.
      const host=others.find(p=>p.actor===room&&p.doorOpen===true)
      if(!host||input.enter!==true||!old||old.room!=null||Math.abs(old.x-homeX(room))>2.5||old.z<3.28||old.z>7.5)return
    }
  }
  let doorOpen=old?.doorOpen===true
  if(Object.hasOwn(input,'door')){
    // Only the authenticated resident can change their own door from its vicinity.
    if(typeof input.door!=='boolean'||(room!==null&&room!==actor)||Math.abs(x-homeX(actor))>2.5||z<.6||z>7)return
    doorOpen=input.door
  }
  const round=v=>Math.round(v*20)/20
  const self={actor,name,look:player.look??actor%5,x:round(x),z:round(z),yaw:round(yaw%(2*Math.PI)),seated:!!seated,at:now,room,doorOpen}
  const same=old&&sameRoom(old,self)
  const peers=others.filter(p=>sameRoom(p,self))
  // Events survive a missed poll. Sender identity and timestamps are server-owned.
  self.messages=(same?old.messages||[]:[]).filter(m=>now-m.at<15000)
  const text=typeof input.chat==='string'?input.chat.trim().slice(0,140):''
  if(text&&now-(self.messages.at(-1)?.at??-Infinity)>=1000)
    self.messages=[...self.messages.slice(-5),{text,at:now}]
  self.jump=input.jump&&!seated&&now-(same?old.jump??-Infinity:-Infinity)>650?now:same?old.jump:undefined
  self.voice=/^[a-f0-9-]{36}$/.test(String(input.voice))&&typeof input.voice==='string'?input.voice:null
  const distance=p=>Math.hypot(p.x-x,p.z-z)
  self.signals=[]
  if(self.voice&&Array.isArray(input.signals)){
    for(const s of input.signals.slice(0,4)){
      if(!s||!peers.some(p=>p.actor===s.to&&p.voice&&p.voice===s.session&&distance(p)<18))continue
      if(['offer','answer'].includes(s.type)&&typeof s.sdp==='string'&&s.sdp.startsWith('v=0')&&s.sdp.length<12000)
        self.signals.push({to:s.to,session:s.session,type:s.type,sdp:s.sdp})
    }
  }
  const changed=old&&(old.jump!==self.jump||old.voice!==self.voice||
    JSON.stringify(old.messages)!==JSON.stringify(self.messages)||JSON.stringify(old.signals)!==JSON.stringify(self.signals))
  const save=changed||!old||now-old.at>=6000||['look','x','z','yaw','seated','room','doorOpen'].some(k=>self[k]!==old[k])
  const players=peers.filter(p=>distance(p)<42).sort((a,b)=>distance(a)-distance(b)).slice(0,20).map(({signals,voice,doorOpen,...p})=>{
    const audible=self.voice&&distance(p)<18&&voice
    return {...p,messages:p.messages?.filter(m=>now-m.at<15000),voice:audible||null,
      signal:audible?signals?.find(s=>s.to===actor&&s.session===self.voice):undefined}
  })
  return {rows:[...others,self],save,players,doors:openDoors([...others,self]),room}
}
