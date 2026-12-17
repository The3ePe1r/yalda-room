import {snowballPath,outdoorWalkable,EMOTES} from './street.js'
import {communityInterior,communityFloorAllowed} from './community.js'
import {claimCampSeat,claimHomeSofaSeat,validateTaxi} from './city.js'
import {updatePair,pairNearby} from './pair-actions.js'
// A short-lived snapshot, completely separate from letters and house records.
export function updatePresence(rows,player,input,now){
  const {actor,name}=player
  const {x,z,yaw,seated,leave,home}=input
  const indoors=home!=null
  const validInside=Number.isSafeInteger(home)&&home>0&&Math.abs(x)<=4.5&&z>=-2.3&&z<3.35
  const inHall=!indoors&&communityInterior(x,z),floor=input.communityFloor??0
  const validOutside=outdoorWalkable(x,z)&&(!inHall||communityFloorAllowed(x,z,floor,player.mayor===true))&&(inHall||input.communityFloor==null)
  if(!leave&&(![x,z,yaw].every(Number.isFinite)||(indoors?!validInside:!validOutside)))return
  const active=rows.filter(p=>now-p.at<12000)
  const others=active.filter(p=>p.actor!==actor).map(p=>({...p}))
  if(leave)return {rows:others,save:others.length!==rows.length,players:[],taxis:[]}
  const powers=player.mayor===true?player.powers:null
  const hidden=!indoors&&powers?.invisible===true
  const visibleOthers=others.filter(p=>!p.invisible)
  const round=v=>Math.round(v*20)/20
  const self={actor,name,x:round(x),z:round(z),yaw:round(yaw%(2*Math.PI)),seated:!!seated,at:now}
  if(indoors)self.home=home
  if(inHall)self.communityFloor=floor
  if(hidden)self.invisible=true
  if(!indoors&&!inHall&&powers?.fly&&!seated)self.elevation=Math.max(0,Math.min(5.41,powers.altitude-1.59))
  const old=active.find(p=>p.actor===actor)
  const taxi=!inHall&&validateTaxi(input.taxi,self,old,now)
  if(taxi){self.taxi=taxi;if(powers?.taxi)self.taxi.mayor=true;delete self.elevation}
  if(player.anar&&input.anar===true&&!hidden&&!taxi)
    self.anarAt=old?.anarAt||now
  const reserved=!hidden&&!taxi&&(indoors?claimHomeSofaSeat(input.campSeat,home,x,z,others,old):claimCampSeat(input.campSeat,x,z,others,old,inHall?floor:undefined))
  if(reserved){self.campSeat=reserved.id;self.x=round(reserved.x);self.z=round(reserved.z);self.seated=true;if(indoors)self.yaw=round(reserved.yaw);delete self.elevation}
  else if(input.campSeat!=null)self.seated=false
  // Events survive a missed poll. Sender identity and timestamps are server-owned.
  // Messages must not follow a player between the street and private homes.
  const sameRoom=p=>p?.home===self.home&&p?.communityFloor===self.communityFloor
  const pair=updatePair(self,old,others,input,now,player.pairAllowed)
  self.messages=(old&&sameRoom(old)&&!hidden&&!old.invisible?old.messages||[]:[]).filter(m=>now-m.at<15000)
  const text=typeof input.chat==='string'?input.chat.trim().slice(0,140):''
  // New clients send an id so a retry can acknowledge the original event.
  const chatId=typeof input.chatId==='string'&&/^[a-f0-9-]{36}$/.test(input.chatId)?input.chatId:null
  let chatAck
  if(text&&hidden){if(chatId)chatAck={id:chatId,accepted:false,reason:'invisible'}}
  else if(text){
    const previous=chatId&&self.messages.find(m=>m.id===chatId)
    if(previous)chatAck={id:chatId,accepted:true,at:previous.at}
    else if(now-(self.messages.at(-1)?.at??-Infinity)>=1000){
      self.messages=[...self.messages.slice(-5),{text,at:now,...(chatId?{id:chatId}:{})}]
      if(chatId)chatAck={id:chatId,accepted:true,at:now}
    }else if(chatId)chatAck={id:chatId,accepted:false,reason:'rate'}
  }
  self.jump=input.jump&&!self.seated&&now-(old?.jump??-Infinity)>650?now:old?.jump
  // Emotes are short, server-timed events scoped to the current location.
  const previous=!hidden&&sameRoom(old)&&!old?.invisible?old?.emote:null
  if(previous&&now-previous.at<6500)self.emote=previous
  if(!hidden&&typeof input.emote==='string'&&Object.hasOwn(EMOTES,input.emote)&&now-(previous?.at??-Infinity)>=1000)
    self.emote={kind:input.emote,at:now}
  self.snowballs=indoors||inHall?[]:(old?.home==null&&old?.communityFloor==null?old?.snowballs||[]:[]).filter(s=>now-s.at<7000)
  const shot=input.snowball
  if(!hidden&&!indoors&&!inHall&&!self.seated&&shot&&typeof shot.id==='string'&&/^[a-f0-9-]{36}$/.test(shot.id)&&Number.isFinite(shot.pitch)&&
    !self.snowballs.some(s=>s.id===shot.id)&&now-(self.snowballs.at(-1)?.at??-Infinity)>=1000){
    const path=snowballPath(x,z,Number.isFinite(shot.yaw)?shot.yaw%(2*Math.PI):yaw,shot.pitch,visibleOthers.filter(p=>p.home==null&&p.communityFloor==null))
    self.snowballs=[...self.snowballs.slice(-4),{...path,id:shot.id,at:now}]
  }
  self.voice=!hidden&&/^[a-f0-9-]{36}$/.test(String(input.voice))&&typeof input.voice==='string'?input.voice:null
  // Older clients advertise voice only when their mic is on. New clients advertise a receive session independently.
  self.voiceMic=!!self.voice&&input.voiceMic!==false
  const canTalk=p=>!!(self.voice&&p.voice&&(self.voiceMic||p.voiceMic!==false))
  const distance=p=>Math.hypot(p.x-self.x,p.z-self.z)
  self.signals=[]
  if(self.voice&&Array.isArray(input.signals)){
    for(const s of input.signals.slice(0,4)){
      if(!s||!visibleOthers.some(p=>p.actor===s.to&&sameRoom(p)&&canTalk(p)&&p.voice===s.session&&distance(p)<18))continue
      if(['offer','answer'].includes(s.type)&&typeof s.sdp==='string'&&s.sdp.startsWith('v=0')&&s.sdp.length<12000)
        self.signals.push({to:s.to,session:s.session,type:s.type,sdp:s.sdp,...(typeof s.exchange==='string'&&/^[a-f0-9-]{36}$/.test(s.exchange)?{exchange:s.exchange}:{})})
    }
  }
  const changed=old&&(old.anarAt!==self.anarAt||old.invisible!==self.invisible||old.elevation!==self.elevation||JSON.stringify(old.taxi)!==JSON.stringify(self.taxi)||old.campSeat!==self.campSeat||old.jump!==self.jump||old.voice!==self.voice||old.voiceMic!==self.voiceMic||old.home!==self.home||old.communityFloor!==self.communityFloor||
    JSON.stringify(old.emote)!==JSON.stringify(self.emote)||
    JSON.stringify(old.snowballs||[])!==JSON.stringify(self.snowballs)||
    JSON.stringify(old.messages)!==JSON.stringify(self.messages)||JSON.stringify(old.signals)!==JSON.stringify(self.signals))
  const save=pair.changed||changed||!old||now-old.at>=6000||['x','z','yaw','seated'].some(k=>self[k]!==old[k])
  const players=visibleOthers.filter(p=>indoors?p.home===home:p.home==null&&p.communityFloor===self.communityFloor&&distance(p)<48)
    .sort((a,b)=>distance(a)-distance(b)).slice(0,20).map(({anarAt,signals,voice,voiceMic,pairInvite,pair:gesture,...p})=>{
      const audible=canTalk({voice,voiceMic})&&distance(p)<18&&voice
      return {...p,...(pairInvite?.to===actor&&now-pairInvite.at<10000&&pairNearby(self,p)?{pairInvite}:{}),...(gesture&&now-gesture.at<2800?{pair:{...gesture,remaining:2800-(now-gesture.at)}}:{}),snowballs:indoors?[]:(p.snowballs||[]).filter(s=>now-s.at<7000),emote:p.emote&&now-p.emote.at<6500?{...p.emote,remaining:6500-(now-p.emote.at)}:null,messages:p.messages?.filter(m=>now-m.at<15000),voice:audible||null,voiceMic:!!audible&&voiceMic!==false,
        signal:audible?signals?.find(s=>s.to===actor&&s.session===self.voice):undefined}
    })
  const taxis=indoors||inHall?[]:visibleOthers.filter(p=>p.home==null&&p.taxi&&now-p.taxi.at<12000&&Math.hypot(p.taxi.x-self.x,p.taxi.z-self.z)<62)
    .sort((a,b)=>Math.hypot(a.taxi.x-self.x,a.taxi.z-self.z)-Math.hypot(b.taxi.x-self.x,b.taxi.z-self.z)).slice(0,24).map(p=>({...p.taxi,actor:p.actor}))
  return {rows:[...others,self],save,players,taxis,campSeat:self.campSeat??null,...(chatAck?{chatAck}:{}),...(pair.ack?{pairAck:pair.ack}:{}),...(self.pair?{selfPair:{...self.pair,remaining:2800-(now-self.pair.at)}}:{})}
}
