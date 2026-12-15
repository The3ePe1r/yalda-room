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
