import {validLook} from '../appearance.js'
import {updatePresence} from '../presence.js'
import {get,put} from '../alley-storage.mjs'
import {createHash,randomUUID} from 'node:crypto'

const key='village-v1.json'
const release=Date.parse('2026-12-21T18:00:00+03:30')
export function change(world,hash,action,input,ready){
  let player=world.find(p=>p.hash===hash),fresh=false
  if(action==='join'&&!player?.personal){
    if(input.name==null)return {save:false,data:{setup:true,previous:player?.name||''}}
    const name=typeof input.name==='string'?input.name.trim().normalize('NFC'):''
    if(!/^[\p{L}\p{M}\p{N} ‌_-]{1,20}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))return
    if(!player){
      const actor=world.reduce((max,p)=>Math.max(max,p.actor),100)+1
      player={hash,actor,afterPackCutoff:true,theme:0,sent:[],inbox:[]}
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
    const homes={},themes={}
    for(const p of world){homes[p.actor]=p.name;themes[p.actor]=p.theme}
    // Only pre-existing accounts. A new copy of a nickname cannot claim access.
    const existing=p=>!p.afterPackCutoff&&p.personal
    const kat=world.find(p=>existing(p)&&p.name==='KAT')||
      world.find(p=>existing(p)&&p.name?.toLowerCase()==='kat')
    const pack=player===kat||(actor===102&&existing(player))
    const visible=inbox.map(({body,...item})=>item)
    return result({live:true,actor,pack,look:player.look??actor%5,homes,themes,ready,sent,mine:mine&&{id:mine.id,posted:0,gift:mine.gift,design:mine.design},inbox:visible},fresh)
  }
  const {id,gift,body,design,to,slot,theme}=input
  if(action==='look'&&validLook(input.look)){
    player.look=input.look
    return result()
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
  let player
  if(input.action==='presence'){
    const accounts=await read(key,{access:'private',useCache:false})
    if(accounts)player=(await new Response(accounts.stream).json()).find(p=>p.hash===hash)
    if(!player)return res.status(403).end()
  }
  const path=player?'street-presence-v1.json':key
  for(let n=0;n<8;n++){
    const file=await read(path,{access:'private',useCache:false})
    const world=file?await new Response(file.stream).json():[]
    const nearby=player&&updatePresence(world,player,input,Date.now())
    const result=player?(nearby&&{save:nearby.save,data:{players:nearby.players,doors:nearby.doors,room:nearby.room}}):
      change(world,hash,input.action,input,Date.now()>=release)
    if(!result){
      return res.status(409).json({})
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
