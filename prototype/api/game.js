import {updatePresence} from '../presence.js'
import {get,put} from '@vercel/blob'
import {createHash,randomUUID} from 'node:crypto'

const key='village-v1.json'
const release=Date.parse('2026-12-21T18:00:00+03:30')
const visitRequestTtl=2*60*1000
const visitGrantTtl=30*60*1000
const maxVisitors=8

export function change(world,hash,action,input,ready,now=Date.now()){
  let player=world.find(p=>p.hash===hash),fresh=false
  if(action==='join'&&!player?.personal){
    if(input.name==null)return {save:false,data:{setup:true,previous:player?.name||''}}
    const name=typeof input.name==='string'?input.name.trim().normalize('NFC'):''
    if(!/^[\p{L}\p{M}\p{N} ‌_-]{1,20}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))return
    if(!player){
      const actor=world.reduce((max,p)=>Math.max(max,p.actor),100)+1
      player={hash,actor,theme:0,sent:[],inbox:[],visitRequests:[],visitors:[],doorOpen:false}
      world.push(player)
    }
    player.name=name
    player.personal=true
    fresh=true
  }
  if(!player)return
  const {actor,inbox,sent,mine}=player
  const result=(data={ok:true},save=true)=>({data,save})
  if(action==='join'||action==='state'){
    const requestedHome=input.home==null?actor:input.home
    if(!Number.isSafeInteger(requestedHome))return
    const host=world.find(p=>p.actor===requestedHome)
    if(!host)return
    const allowed=requestedHome===actor||(host.visitors||[]).some(v=>v.actor===actor&&v.expiresAt>now)
    if(!allowed){
      if(input.enter===true)return result({error:'صاحب خانه هنوز اجازهٔ ورود نداده.'},false)
      return
    }
    if(requestedHome!==actor&&input.enter===true&&!host.doorOpen)
      return result({error:'در خانه بسته است. از صاحب خانه بخواه در را باز کند.'},false)
    const homes={},themes={}
    for(const p of world){homes[p.actor]=p.name;themes[p.actor]=p.theme}
    const visible=inbox.map(({body,...item})=>item)
    const visitRequests=(player.visitRequests||[]).filter(r=>r.expiresAt>now).map(r=>({
      id:r.id,actor:r.actor,name:r.name||world.find(p=>p.actor===r.actor)?.name||'مهمان',expiresAt:r.expiresAt
    }))
    const visitors=(player.visitors||[]).filter(v=>v.expiresAt>now).map(v=>({
      actor:v.actor,name:world.find(p=>p.actor===v.actor)?.name||'مهمان',expiresAt:v.expiresAt
    }))
    const visitAccess=world.flatMap(home=>(home.visitors||[])
      .filter(v=>v.actor===actor&&v.expiresAt>now)
      .map(v=>({actor:home.actor,name:home.name,expiresAt:v.expiresAt,doorOpen:!!home.doorOpen})))
    const visitPending=world.flatMap(home=>(home.visitRequests||[])
      .filter(r=>r.actor===actor&&r.expiresAt>now)
      .map(r=>({host:home.actor,name:home.name,expiresAt:r.expiresAt})))
    return result({
      live:true,actor,home:requestedHome,homeName:host.name,homes,themes,ready,sent,
      mine:mine&&{id:mine.id,posted:0,gift:mine.gift,design:mine.design},
      inbox:visible,visitRequests,visitors,visitAccess,visitPending,doorOpen:!!host.doorOpen
    },fresh)
  }
  const {id,gift,body,design,to,slot,theme}=input
  if(action==='doorState'&&typeof input.open==='boolean'){
    player.doorOpen=input.open
    return result({doorOpen:player.doorOpen})
  }
  if(action==='visitRequest'){
    if(!Number.isSafeInteger(to)||to===actor)return
    const host=world.find(p=>p.actor===to)
    if(!host)return
    const activeVisitors=(host.visitors||[]).filter(v=>v.expiresAt>now)
    const grant=activeVisitors.find(v=>v.actor===actor)
    if(grant)return result({accepted:true,host:to,expiresAt:grant.expiresAt},false)
    const pending=(host.visitRequests||[]).filter(r=>r.expiresAt>now)
    const existing=pending.find(r=>r.actor===actor)
    if(existing)return result({pending:true,host:to,expiresAt:existing.expiresAt},false)
    const myPending=world.reduce((count,p)=>count+(p.visitRequests||[]).filter(r=>r.actor===actor&&r.expiresAt>now).length,0)
    if(myPending>=3)return result({error:'هم‌زمان فقط می‌تونی برای سه خانه درخواست بفرستی.'},false)
    if(activeVisitors.length>=maxVisitors)return result({error:'ظرفیت مهمان‌های این خانه فعلاً پره.'},false)
    host.visitRequests=[...pending,{id:randomUUID(),actor,name:player.name,createdAt:now,expiresAt:now+visitRequestTtl}]
    return result({pending:true,host:to,expiresAt:now+visitRequestTtl})
  }
  if(action==='visitRespond'){
    if(typeof id!=='string'||typeof input.accept!=='boolean')return
    const requests=player.visitRequests||[]
    const request=requests.find(r=>r.id===id&&r.expiresAt>now)
    if(!request||!world.some(p=>p.actor===request.actor))return
    const activeVisitors=(player.visitors||[]).filter(v=>v.expiresAt>now)
    if(input.accept&&activeVisitors.length>=maxVisitors&&!activeVisitors.some(v=>v.actor===request.actor))
      return result({error:'ظرفیت مهمان‌های خانه پر شده.'},false)
    player.visitRequests=requests.filter(r=>r.id!==id&&r.expiresAt>now)
    if(input.accept){
      player.visitors=[...activeVisitors.filter(v=>v.actor!==request.actor),
        {actor:request.actor,expiresAt:now+visitGrantTtl}]
    }
    return result({accepted:input.accept,visitor:request.actor})
  }
  if(action==='visitRevoke'){
    const visitor=input.visitor
    if(!Number.isSafeInteger(visitor)||visitor===actor)return
    const before=player.visitors||[]
    player.visitors=before.filter(v=>v.actor!==visitor)
    return result({revoked:player.visitors.length!==before.length,visitor},player.visitors.length!==before.length)
  }
  if(action==='visitLeave'){
    const host=world.find(p=>p.actor===input.host)
    if(!host||host.actor===actor)return
    const before=host.visitors||[]
    host.visitors=before.filter(v=>v.actor!==actor)
    return result({left:host.visitors.length!==before.length},host.visitors.length!==before.length)
  }
  if(action==='theme'&&[0,1,2,3].includes(theme)){
    player.theme=theme
    return result()
  }
  if(action==='prepare'&&!ready&&!mine&&Number.isInteger(gift)&&gift>=0&&gift<20&&
    [0,1].includes(design)&&typeof body==='string'&&body.trim()&&body.length<=1000&&
    typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)){
    player.mine={id,gift,design,body}
    return result({id})
  }
  if(action==='post'&&!ready&&mine&&id===mine.id&&to!==actor&&!sent.includes(to)){
    const recipient=world.find(p=>p.actor===to)
    if(!recipient||recipient.inbox.length>=24)return
    recipient.inbox.push({...mine,id:randomUUID(),sender:actor,slot:null,seen:0,collected:0,opened:0})
    sent.push(to)
    delete player.mine
    return result()
  }
  const item=inbox.find(i=>i.id===id)
  if(!item)return
  if(action==='read'&&ready){const save=!item.seen;item.seen=1;return result({body:item.body},save)}
  if(action==='collect'){item.collected=1;return result()}
  if(!item.collected)return
  if(action==='open'){item.opened=1;return result()}
  if(action==='place'&&item.opened&&Number.isInteger(slot)&&slot>=0&&slot<24&&!inbox.some(i=>i!==item&&i.slot===slot)){
    item.slot=slot
    return result()
  }
}

// The private GET can return W/"..." in SDK 2.9.0. Blob's write precondition
// expects the same opaque version without the weak prefix (vercel/storage#1121).
export const strongETag=etag=>etag.replace(/^W\//,'')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const isConflict=error=>['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(error?.name)||
  /already exists|precondition failed|etag mismatch/i.test(error?.message||'')
export function createHandler({read=get,write=put,wait=delay}={}){
  return async function handle(req,res){
    res.setHeader('Cache-Control','private, no-store')
    const token=req.headers.authorization
    if(req.method!=='POST'||!token||!/^Bearer [a-f0-9-]{36}$/.test(token))return res.status(403).end()
    const hash=createHash('sha256').update(token).digest('hex')
    const input=req.body
    if(!input||typeof input!=='object')return res.status(400).end()
    let player,accountsWorld
    if(input.action==='presence'){
      const accounts=await read(key,{access:'private',useCache:false})
      accountsWorld=accounts?await new Response(accounts.stream).json():[]
      player=accountsWorld.find(p=>p.hash===hash)
      if(!player)return res.status(403).end()
      if(input.home!=null){
        const host=Number.isSafeInteger(input.home)&&accountsWorld.find(p=>p.actor===input.home)
        const allowed=host&&(input.home===player.actor||(host.visitors||[]).some(v=>v.actor===player.actor&&v.expiresAt>Date.now()))
        if(!allowed)return res.status(403).end()
      }
    }
    const path=player?'street-presence-v1.json':key
    for(let n=0;n<8;n++){
      const file=await read(path,{access:'private',useCache:false})
      const world=file?await new Response(file.stream).json():[]
      const now=Date.now()
      const nearby=player&&updatePresence(world,player,input,now)
      const result=player?(nearby&&{save:nearby.save,data:{players:nearby.players}}):
        change(world,hash,input.action,input,now>=release,now)
      if(!result)return res.status(409).json({})
      if(player&&input.home!=null){
        const host=accountsWorld.find(p=>p.actor===input.home)
        const allowed=new Set([host.actor,...(host.visitors||[]).filter(v=>v.expiresAt>now).map(v=>v.actor)])
        result.data.players=result.data.players.filter(p=>allowed.has(p.actor))
      }
      if(result.save){
        try{
          await write(path,JSON.stringify(nearby?.rows||world),{access:'private',addRandomSuffix:false,
            ...(file?{allowOverwrite:true,ifMatch:strongETag(file.blob.etag)}:{allowOverwrite:false})})
        }catch(error){
          if(!isConflict(error))throw error
          if(n===7){res.setHeader('Retry-After','2');return res.status(503).json({code:'RETRY_JOIN'})}
          await wait(Math.min(800,80*2**n)+Math.random()*200)
          continue
        }
      }
      if(input.action==='join'||input.action==='state')result.data.serverTime=Date.now()
      return res.json(result.data)
    }
  }
}

export default createHandler()
