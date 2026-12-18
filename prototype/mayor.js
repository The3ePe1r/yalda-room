// Mayor is resolved from the authenticated, existing account, never a request's actor/name.
export const MAYOR_ACTOR=101
export function isMayor(player){
  return !!player?.personal&&player.actor===MAYOR_ACTOR&&typeof player.hash==='string'&&player.name?.normalize('NFC')==='سپهر'
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
const tracks=['anar','snow','dawn']
const snowLevels=['off','light','normal','heavy']
const modes=['fireworks','festival']
const shortText=(s,max)=>typeof s==='string'?s.trim().slice(0,max):''
export function normalizePowers(value={}){
  if(!value||typeof value!=='object')value={}
  return {fly:value.fly===true,noclip:value.noclip===true,invisible:value.invisible===true,
    speed:typeof value.speed==='number'&&Number.isFinite(value.speed)?clamp(value.speed,1,3):1,
    jump:typeof value.jump==='number'&&Number.isFinite(value.jump)?clamp(value.jump,1,3):1,
    altitude:typeof value.altitude==='number'&&Number.isFinite(value.altitude)?clamp(value.altitude,2,7):4,
    taxi:value.taxi!==false}
}
export function mayorMotion(position,powers){
  if(!powers||!Number.isFinite(position?.z)||position.z<3.35)return null
  return powers
}
function mayorAccount(world){return world.find(isMayor)}
function config(world){return mayorAccount(world)?.townSettings||{}}
export function playerBlock(player,now){
  const block=player?.townBlock
  if(!block||!Number.isFinite(block.until)||block.until<=now)return null
  return {code:'TOWN_BLOCKED',until:block.until,kind:block.kind==='ban'?'ban':'kick',reason:shortText(block.reason,160)}
}
export function youtubeId(value){
  if(typeof value!=='string'||value.length>512)return null
  try{
    const u=new URL(value.trim()),host=u.hostname.replace(/^(www|m)\./,'')
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null
    const id=host==='youtu.be'?u.pathname.slice(1):host!=='youtube.com'?null:
      u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]+)\/?$/)?.[1]
    return id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?id:null
  }catch{return null}
}
export const movieLimit=500*1024*1024
export const movieId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
export function publicTown(world,now){
  const mayor=mayorAccount(world),c=config(world)
  if(!mayor)return null
  const notice=c.notice&&c.notice.until>now?{id:c.notice.id,text:c.notice.text,until:c.notice.until}:null
  const event=c.event&&c.event.until>now?{id:c.event.id,kind:c.event.kind,started:c.event.started,until:c.event.until}:null
  const film=c.cinema
  const cinema=film&&movieId(film.file)&&integer(film.size,1,movieLimit)&&
    (film.started===null||integer(film.started,0,now)&&now-film.started<43200000)
    ?{file:film.file,size:film.size,started:film.started}:film&&/^[a-zA-Z0-9_-]{11}$/.test(film.id)&&integer(film.started,0,now)&&now-film.started<43200000?{id:film.id,started:film.started}:null
  return {...(cinema?{cinema}:{}),mayorActor:MAYOR_ACTOR,weather:snowLevels.includes(c.weather)?c.weather:'normal',
    clockOffset:integer(c.clockOffset,-720,720)?c.clockOffset:0,music:tracks.includes(c.music)?c.music:null,
    musicVolume:integer(c.musicVolume,0,100)?c.musicVolume:45,
    welcome:shortText(c.welcome,140),notice,event}
}
export function mayorPrivate(world,player,now){
  if(!isMayor(player))return null
  const c=config(world)
  return {revision:integer(c.revision,0,Number.MAX_SAFE_INTEGER)?c.revision:0,powers:normalizePowers(c.powers),town:publicTown(world,now),audit:Array.isArray(c.audit)?c.audit.slice(-80).reverse():[],
    players:world.filter(p=>p.personal).map(p=>({actor:p.actor,name:p.name,block:playerBlock(p,now)})).sort((a,b)=>a.actor-b.actor)}
}
export function mayorCommand(world,player,input,now,uuid){
  if(!isMayor(player))return null
  const command=input.command,requestId=input.requestId
  if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))return null
  const c=player.townSettings||{}
  const audit=Array.isArray(c.audit)?c.audit:[]
  if(audit.some(a=>a.id===requestId))return {data:{ok:true,duplicate:true},save:false}
  let detail='',target=null
  const actor=input.target
  if(['kick','ban','unban','gift'].includes(command)){
    if(!Number.isSafeInteger(actor))return null
    target=world.find(p=>p.personal&&p.actor===actor)
    if(!target||target===player)return null
  }
  switch(command){
    case 'cinema':{
      if(input.stop===true){delete c.cinema;detail='stop';break}
      if(input.file!==undefined){
        if(!movieId(input.file))return null
        if(input.prepare===true){
          if(!integer(input.size,1,movieLimit))return null
          c.cinema={file:input.file,size:input.size,started:null}
          detail='prepare'
        }else{
          if(c.cinema?.file!==input.file)return null
          c.cinema.started=now
          detail='play'
        }
        break
      }
      const id=youtubeId(input.url)
      if(!id)return null
      c.cinema={id,started:now}
      detail=id;break
    }
    case 'powers':
      c.powers=normalizePowers(input.powers);detail='personal powers';break
    case 'announce':{
      const text=typeof input.text==='string'&&input.text.length<=1000?input.text.trim():''
      if(!text)return null
      c.notice={id:requestId,text,until:now+24*60*60*1000};detail='announcement';break
    }
    case 'clearNotice':delete c.notice;break
    case 'weather':
      if(!snowLevels.includes(input.value))return null
      c.weather=input.value;detail=input.value;break
    case 'clock':
      if(!integer(input.value,-720,720))return null
      c.clockOffset=input.value;detail=String(input.value);break
    case 'music':
      if(input.value!==null&&!tracks.includes(input.value))return null
      c.music=input.value;detail=input.value||'off';break
    case 'event':
      if(input.value===null){delete c.event;break}
      if(!modes.includes(input.value))return null
      c.event={id:requestId,kind:input.value,started:now,until:now+(input.value==='fireworks'?60000:300000)};detail=input.value;break
    case 'settings':
      if(!integer(input.musicVolume,0,100)||typeof input.welcome!=='string')return null
      c.musicVolume=input.musicVolume;c.welcome=shortText(input.welcome,140);detail='town settings';break
    case 'kick':
    case 'ban':{
      const reason=shortText(input.reason,160)
      if(!reason||command==='ban'&&!integer(input.hours,1,168))return null
      // Do not replace a longer active ban with a shorter kick.
      const until=now+(command==='kick'?60000:input.hours*3600000)
      if(command==='kick'&&playerBlock(target,now)?.kind==='ban')return null
      target.townBlock={kind:command,until,reason};detail=reason;break
    }
    case 'unban':
      delete target.townBlock;detail='lift restriction';break
    case 'gift':{
      if(!integer(input.gift,0,19)||!Array.isArray(target.inbox)||target.inbox.length>=24)return null
      target.inbox.push({id:uuid(),gift:input.gift,design:0,body:'هدیه‌ای از طرف شهردار کوچهٔ انار؛ یلدات مبارک!',sender:player.actor,slot:null,seen:0,collected:0,opened:0})
      detail='gift '+input.gift;break
    }
    default:return null
  }
  c.revision=Math.min(Number.MAX_SAFE_INTEGER,(integer(c.revision,0,Number.MAX_SAFE_INTEGER)?c.revision:0)+1)
  c.audit=[...audit.slice(-199),{id:requestId,at:now,command,...(target?{target:target.actor}:{}),detail}]
  player.townSettings=c
  return {data:{ok:true},save:true}
}
// Only fresh outdoor public locations; never return indoor coordinates, messages,
// voice identifiers, keys or other presence payloads.
export function mayorPublicMap(world,rows,now){
  const accounts=new Map(world.filter(p=>p.personal&&!playerBlock(p,now)).map(p=>[p.actor,p.name]))
  return rows.filter(p=>p.home==null&&!p.invisible&&accounts.has(p.actor)&&Number.isFinite(p.at)&&p.at<=now&&now-p.at<12000&&Number.isFinite(p.x)&&Number.isFinite(p.z))
    .slice(0,200).map(p=>({actor:p.actor,name:accounts.get(p.actor),x:p.x,z:p.z}))
}
