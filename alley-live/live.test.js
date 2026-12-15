import test from 'node:test'
import assert from 'node:assert/strict'
import {change,createHandler,strongETag} from './api/game.js'
test('private homes, locked letter, immediate gift and unique delivery',()=>{
  const world=[]
  const run=(actor,action,input={},ready=false)=>change(world,actor,action,input,ready)?.data
  const a=run('a','join',{name:'آوا'}),b=run('b','join',{name:'علی'})
  assert.equal(run('a','join').actor,a.actor)
  assert.equal(run('other','state'),undefined)
  const id=crypto.randomUUID(),draft={id,body:'hidden',gift:3,design:0}
  run('a','prepare',draft)
  assert.ok(run('a','post',{id,to:b.actor}))
  const state=run('b','state')
  assert.ok(!JSON.stringify(state).includes('hidden'))
  const item=state.inbox[0]
  assert.ok(run('b','collect',item)&&run('b','open',item)&&run('b','place',{...item,slot:0}))
  assert.equal(run('b','read',item),undefined)
  assert.equal(run('a','read',item,true),undefined)
  assert.equal(run('b','read',item,true).body,'hidden')
  run('a','prepare',draft)
  assert.equal(run('a','post',{id,to:b.actor}),undefined)
})

test('personal accounts beyond first street and legacy migration',()=>{
  const world=[]
  const join=hash=>change(world,hash,'join',{name:'سارا'},false)?.data
  const a=join('device-a')
  const b=join('device-b')
  assert.notEqual(a.actor,b.actor)
  assert.equal(join('device-a').actor,a.actor)
  for(let i=2;i<15;i++)assert.ok(join('device-'+i))
  assert.equal(new Set(world.map(p=>p.actor)).size,15)
  assert.equal(join('overflow').actor,116)
  assert.equal(join('device-b').actor,b.actor)
  assert.equal(world.length,16)
  assert.equal(change(world,'new','join',{},false).data.setup,true)
  assert.equal(change(world,'new','join',{name:'<bad>'},false),undefined)
  delete world[0].personal
  world[0].theme=3
  assert.equal(change(world,'device-a','join',{name:'بهرام'},false).data.actor,a.actor)
  assert.equal(world[0].theme,3)
  assert.equal(world[0].name,'بهرام')
})
test('conditional writes normalize weak ETags and retry a concurrent claim',async()=>{
  assert.equal(strongETag('W/"v1"'),'"v1"')
  assert.equal(strongETag('"v1"'),'"v1"')
  let world=[],version=1,attempts=0
  const read=async()=>({blob:{etag:'W/"v'+version+'"'},stream:JSON.stringify(world)})
  const write=async(_key,body,options)=>{
    attempts++
    assert.equal(options.allowOverwrite,true)
    if(attempts===1){
      change(world,'other-device','join',{name:'مهسا'},false)
      version++
    }
    if(options.ifMatch!=='"v'+version+'"'){
      const err=new Error('ETag mismatch')
      err.name='BlobPreconditionFailedError'
      throw err
    }
    world=JSON.parse(body)
    version++
  }
  const handle=createHandler({read,write,wait:async()=>{}})
  const req={method:'POST',headers:{authorization:'Bearer 00000000-0000-4000-8000-000000000001'},body:{action:'join',name:'آوا'}}
  const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
  await handle(req,res)
  assert.equal(attempts,2)
  assert.equal(world.length,2)
  assert.equal(res.body.actor,102)
  await handle(req,res)
  assert.equal(attempts,2)
  assert.equal(res.body.actor,102)
})

import {lot,street,nearby} from './street.js'
test('new accounts extend both ends of a shared street, with bounded rendering',()=>{
  const homes=Object.fromEntries(Array.from({length:10001},(_,i)=>[101+i,'Home']))
  const first=street({live:true,actor:101,homes,themes:{}})
  const last=street({live:true,actor:10101,homes,themes:{}})
  assert.equal(first.homes.size,10001)
  assert.equal(first.plates.get('116'),-8)
  assert.equal(first.plates.get('117'),8)
  assert.equal(last.origin,lot(10000))
  assert.equal(first.right,last.origin)
  assert.equal(last.homes.get(0).id,'101')
  assert.equal(nearby(last,100).length,17)
  assert.ok(nearby(first,last.origin).includes(last.origin))
})

test('two browsers meet outdoors, leave, reconnect and expire independently of mail',async()=>{
  const files=new Map()
  const read=async key=>files.has(key)?{stream:files.get(key),blob:{etag:'v1'}}:null
  const write=async(key,data)=>files.set(key,data)
  const handle=createHandler({read,write})
  async function call(key,body){
    const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body},end(){}}
    await handle({headers:{authorization:'Bearer '+key},method:'POST',body},res)
    return res.code||res.body
  }
  const a=crypto.randomUUID(),b=crypto.randomUUID()
  const alice=await call(a,{action:'join',name:'آوا'})
  const bob=await call(b,{action:'join',name:'کیان'})
  const pos={action:'presence',x:20,z:8,yaw:0,actor:888}
  assert.equal(await call(crypto.randomUUID(),pos),403)
  assert.equal(await call(a,{...pos,z:2}),409)
  assert.deepEqual((await call(a,pos)).players,[])
  const [other]=(await call(b,pos)).players
  assert.equal(other.actor,alice.actor)
  assert.equal(other.hash,undefined)
  assert.equal((await call(a,pos)).players[0].actor,bob.actor)
  await call(b,{action:'presence',leave:true})
  assert.deepEqual((await call(a,pos)).players,[])
  assert.equal((await call(b,pos)).players.length,1)
  assert.deepEqual((await call(a,{...pos,x:80})).players,[])
  const {updatePresence}=await import('./presence.js')
  assert.deepEqual(updatePresence([other],bob,pos,other.at+13000).players,[])
})

test('tree lines move independently, preserve the square and never shift a home',()=>{
  const homes={101:'ترمه'}
  const read=()=>street({homes,actor:101,live:true,themes:{}})
  assert.equal(read().left,0)
  assert.equal(read().right,3)
  for(let id=102;id<155;id++){
    const before=read()
    homes[id]='آوا'
    const after=read()
    for(const [plate,at] of before.plates)assert.equal(after.plates.get(plate),at)
    const at=after.plates.get(String(id))
    assert.equal(after.left,Math.min(before.left,at))
    assert.equal(after.right,Math.max(before.right,at))
  }
})

test('street messages expire, jumps persist across polls and voice offers are scoped',async()=>{
  const {updatePresence}=await import('./presence.js')
  let rows=[],now=50000
  function enter(actor,input={}){
    const res=updatePresence(rows,{actor,name:String(actor)},{x:0,z:6,yaw:0,...input},now)
    if(res.save)rows=res.rows
    return res.players.find(p=>p.actor===1)
  }
  const voice='a'.repeat(36),session='b'.repeat(36)
  enter(2,{voice:session})
  enter(1,{voice,chat:'سلام',jump:true,signals:[{to:2,session,type:'offer',sdp:'v=0'}]})
  assert.equal(enter(2,{voice:session}).signal.type,'offer')
  assert.equal(enter(3,{voice}).signal,undefined)
  assert.equal(enter(2,{voice:session,x:23}).signal,undefined)
  assert.equal(enter(2,{x:50}),undefined)
  assert.equal(enter(2).voice,null)
  now+=200
  enter(1,{chat:'spam'})
  const other=enter(2)
  assert.equal(other.jump,50000)
  assert.deepEqual(other.messages.map(m=>m.text),['سلام'])
  for(let i=0;i<3;i++){now+=6000;enter(1)}
  assert.deepEqual(enter(2).messages,[])
})

test('outfits belong to the authenticated resident and refresh idle neighbors',async()=>{
  const {updatePresence}=await import('./presence.js')
  const world=[]
  const run=(key,action,input={})=>change(world,key,action,input,false)?.data
  const a=run('a','join',{name:'آوا'}),b=run('b','join',{name:'مینا'})
  const pos={x:1,z:5,yaw:0,look:11}
  const before=updatePresence([],world[0],pos,100)
  assert.equal(before.rows[0].look,a.look)
  for(const look of [-1,45,2.1,'2'])assert.equal(run('a','look',{look}),undefined)
  run('a','look',{actor:b.actor,look:44})
  assert.equal(run('a','state').look,44)
  assert.equal(run('b','state').look,b.look)
  const after=updatePresence(before.rows,world[0],pos,200)
  assert.ok(after.save)
  assert.equal(updatePresence(after.rows,world[1],pos,300).players[0].look,44)
})

test('private toggle excludes old pickups and duplicate registrations',async()=>{
  const world=['KAT','سپهر','sepehr','KAT','سپهر'].map((name,i)=>({
    name,hash:String(i),actor:101+i,personal:true,inbox:[],sent:[],pack:true
  }))
  const run=(key,action,input={})=>change(world,key,action,input,false)
  assert.deepEqual(world.map(p=>run(p.hash,'state').data.pack),[true,true,false,false,false])
  assert.equal(run('2','pack',{actor:101}),undefined)
  assert.equal(run('new','join',{name:'sepehr'}).data.pack,false)
  const {updatePresence}=await import('./presence.js')
  const rows=updatePresence([],world[0],{x:0,z:5,yaw:0,pack:true},100).rows
  assert.equal('pack' in rows[0],false)
})

test('open doors admit authenticated guests; close blocks new guests but allows exit',async()=>{
 const {updatePresence}=await import('./presence.js')
 const host={actor:101,name:'Host'},guest={actor:102,name:'Guest'},other={actor:103,name:'Other'}
 let rows=[],now=100000
 const run=(player,input)=>{const r=updatePresence(rows,player,input,now++);if(r?.save)rows=r.rows;return r}
 const streetPos={x:0,z:4.25,yaw:0},inside={x:0,z:2.17,yaw:0,room:101}
 assert.deepEqual(run(host,inside).doors,[])
 run(guest,streetPos);run(other,streetPos)
 assert.equal(run(guest,{...inside,enter:true}),undefined)
 assert.equal(run(guest,{...inside,door:true}),undefined)
 assert.deepEqual(run(host,{...inside,door:true}).doors,[101])
 const entered=run(guest,{...inside,enter:true})
 assert.equal(entered.room,101)
 assert.deepEqual(entered.players.map(p=>p.actor),[101])
 assert.equal(entered.players[0].hash,undefined)
 assert.deepEqual(run(host,inside).players.map(p=>p.actor),[102])
 assert.deepEqual(run(other,streetPos).players,[])
 assert.equal(run(guest,{...inside,door:false}),undefined)
 assert.deepEqual(run(host,{...inside,door:false}).doors,[])
 assert.equal(run(other,{...inside,enter:true}),undefined)
 assert.equal(run(guest,inside).room,101)
 assert.equal(run(guest,streetPos).room,null)
 assert.equal(run(guest,{...inside,enter:true}),undefined)
 run(host,{...inside,door:true})
 assert.equal(run(guest,{...inside,x:7,enter:true}),undefined)
 assert.equal(run(guest,{...inside,enter:true}).room,101)
 now+=13000
 assert.deepEqual(run(other,streetPos).doors,[])
 assert.equal(run(other,{...inside,enter:true}),undefined)
})
test('indoor messages and voice signaling stay inside the same authorized room',async()=>{
 const {updatePresence}=await import('./presence.js')
 let rows=[],now=200000
 const host={actor:101,name:'H'},guest={actor:102,name:'G'},streetPlayer={actor:103,name:'S'}
 const run=(p,input)=>{const r=updatePresence(rows,p,input,now++);if(r?.save)rows=r.rows;return r}
 const inside={x:0,z:2,yaw:0,room:101},streetPos={x:0,z:4.25,yaw:0}
 run(host,{...inside,door:true})
 run(guest,streetPos);run(guest,{...inside,enter:true})
 run(streetPlayer,streetPos)
 const hVoice='a'.repeat(36),gVoice='b'.repeat(36),sVoice='c'.repeat(36)
 run(guest,{...inside,voice:gVoice})
 run(streetPlayer,{...streetPos,voice:sVoice})
 run(host,{...inside,voice:hVoice,chat:'inside only',signals:[{to:102,session:gVoice,type:'offer',sdp:'v=0'},{to:103,session:sVoice,type:'offer',sdp:'v=0'}]})
 const visible=run(guest,{...inside,voice:gVoice}).players[0]
 assert.equal(visible.messages[0].text,'inside only')
 assert.equal(visible.signal.type,'offer')
 assert.deepEqual(run(streetPlayer,{...streetPos,voice:sVoice}).players,[])
 run(host,streetPos)
 assert.ok(!run(streetPlayer,streetPos).players.some(p=>p.messages?.some(m=>m.text==='inside only')))
})
