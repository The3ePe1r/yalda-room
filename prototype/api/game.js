import {get,put} from '@vercel/blob'
import {createHash,randomUUID} from 'node:crypto'

const key='village-v1.json'
const release=Date.parse('2026-12-21T18:00:00+03:30')
const names=['ترمه','آرش','ماهک','بهار','سرو','سپهر','سهراب','نگار','آوا','دارا','باران','کیان','نیلوفر','غزل','پریا']
export function change(world,hash,action,input,ready){
  let player=world.find(p=>p.hash===hash),fresh=false
  if(!player){
    if(action!=='join'||world.length>=2000)return
    const actor=101+world.length
    player={hash,actor,name:names[world.length%names.length],theme:0,sent:[],inbox:[]}
    world.push(player)
    fresh=true
  }
  const {actor,inbox,sent,mine}=player
  const result=(data={ok:true},save=true)=>({data,save})
  if(action==='join'||action==='state'){
    const homes={},themes={}
    for(const p of world){homes[p.actor]=p.name;themes[p.actor]=p.theme}
    const visible=inbox.map(({body,...item})=>item)
    return result({live:true,actor,homes,themes,ready,sent,mine:mine&&{id:mine.id,posted:0,gift:mine.gift,design:mine.design},inbox:visible},fresh)
  }
  const {id,gift,body,design,to,slot,theme}=input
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

export default async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store')
  const token=req.headers.authorization
  if(req.method!=='POST'||!token||!/^Bearer [a-f0-9-]{36}$/.test(token))return res.status(403).end()
  const hash=createHash('sha256').update(token).digest('hex')
  const input=req.body
  if(!input||typeof input!=='object')return res.status(400).end()
  for(let n=0;n<4;n++){
    const file=await get(key,{access:'private',useCache:false})
    const world=file?await new Response(file.stream).json():[]
    const result=change(world,hash,input.action,input,Date.now()>=release)
    if(!result)return res.status(409).json({})
    if(result.save){
      try{
        await put(key,JSON.stringify(world),{access:'private',addRandomSuffix:false,
          ...(file?{allowOverwrite:true,ifMatch:file.blob.etag}:{allowOverwrite:false})})
      }catch(error){
        if(n===3)throw error
        await new Promise(resolve=>setTimeout(resolve,130+Math.random()*240))
        continue
      }
    }
    return res.json(result.data)
  }
}
