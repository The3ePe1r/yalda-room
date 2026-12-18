import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {instance,release} from './server.js'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'

test('two isolated houses, retry, release and offline restart',async t=>{
  let time=release-1
  const path=mkdtempSync(tmpdir()+'/yalda-')+'/fixture.db'
  async function start(){
    const {keys,server}=instance(path,()=>time)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    t.after(()=>{if(server.listening)server.close()})
    const [a,b]=keys.keys()
    return {serverKeys:keys.keys(),a,b,server,call:async(key,action,data={},status=200)=>{
      const r=await fetch('http://127.0.0.1:'+server.address().port+'/'+action,{
        method:'POST',headers:{authorization:key},body:JSON.stringify(data)})
      assert.equal(r.status,status)
      const json=await r.json()
      if(action!=='read'||status!==200)assert(!JSON.stringify(json).includes('secret'))
      return json
    }}
  }
  let {serverKeys,a,b,server,call}=await start()
  const resident={key:[...serverKeys][2]}
  await call(a,'create',{name:'مینا'},403)
  await call('42','state',{},403)
  await call(a,'theme',{theme:2,owner:42})
  assert.deepEqual((await call(b,'state')).themes,{17:2})
  const item={id:randomUUID()}, draft={...item,design:1,gift:2,body:'secret یلدا'}
  for(let i=0;i<2;i++)await call(a,'prepare',draft)
  await call(a,'post',{...item,to:404},403)
  assert.equal((await call(a,'state')).mine.posted,0)
  for(let i=0;i<2;i++)await call(a,'post',{...item,to:42})
  assert.equal((await call(b,'state')).ready,false)
  await call(b,'read',{...item,ready:true},403)
  await call(b,'open',item,403)
  await call(b,'collect',item)
  await call(a,'place',{...item,slot:1},403)
  await call(b,'place',{...item,slot:24},403)
  await call(b,'place',{...item,slot:0})
  assert.equal((await call(b,'state')).received.opened,0)
  for(let i=0;i<2;i++)await call(b,'open',item)
  await call(b,'place',{...item,slot:11})
  const second={id:randomUUID()}
  for(const gift of [-1,20,1.3])await call(a,'prepare',{...draft,...second,gift},403)
  await call(a,'prepare',{...draft,...second,gift:19})
  await call(a,'post',{...second,to:42},403)
  await call(a,'post',{...second,to:17},403)
  assert.equal((await call(b,'state')).inbox.length,1)
  const third=(await call(resident.key,'state')).actor
  await call(a,'post',{...second,to:third})
  assert.deepEqual((await call(a,'state')).sent,[42,third])
  assert.deepEqual((await call(b,'state')).sent,[])
  const incoming={id:randomUUID()}
  await call(resident.key,'prepare',{...draft,...incoming})
  await call(resident.key,'post',{...incoming,to:42})
  assert.equal((await call(b,'state')).inbox.length,2)
  await call(b,'collect',incoming)
  await call(b,'place',{...incoming,slot:11},403)
  await call(b,'place',{...incoming,slot:22})
  await call(b,'read',incoming,403)
  await call(b,'read',item,403)
  server.close()
  await once(server,'close')
  const next=await start()
  assert.deepEqual((await next.call(next.a,'state')).sent,[42,third])
  const retry={...draft,id:randomUUID()}
  await next.call(next.a,'prepare',retry)
  await next.call(next.a,'post',{id:retry.id,to:42},403)
  time=release
  call=next.call
  assert.equal((await call(next.b,'state')).themes[17],2)
  await call(resident.key,'state',{},403)
  for(const key of [b,next.a,'42','visitor'])await call(key,'read',item,403)
  for(let i=0;i<2;i++)assert.equal((await call(next.b,'read',item)).body,draft.body)
  assert.equal((await call(next.b,'state')).inbox[1].slot,22)
  await call(next.a,'read',second,403)
  time++
  assert.deepEqual((await call(next.b,'state')).received,{
    ...item,design:1,gift:2,slot:11,opened:1,collected:1,seen:1,sender:17})
})

test('local homes admit guests directly through an open door',async t=>{
  const path=mkdtempSync(tmpdir()+'/yalda-visits-')+'/fixture.db'
  const {keys,server}=instance(path,()=>Date.now())
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{if(server.listening)server.close()})
  const ownerKey=[...keys].find(([,actor])=>actor===17)[0]
  const guestKey=[...keys].find(([,actor])=>actor===42)[0]
  async function call(key,action,data={}){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/'+action,{
      method:'POST',headers:{authorization:key},body:JSON.stringify(data)})
    return {status:response.status,data:await response.json()}
  }
  const owner=(await call(ownerKey,'state')).data
  const guest=(await call(guestKey,'state')).data
  assert.equal((await call(guestKey,'state',{home:owner.actor})).status,403)
  assert.equal((await call(guestKey,'state',{home:owner.actor,enter:true})).data.error,'در خانه بسته است.')
  await call(ownerKey,'doorState',{open:true})
  assert.equal((await call(guestKey,'state')).data.doors[owner.actor],true)
  assert.equal((await call(guestKey,'state',{home:owner.actor,enter:true})).data.home,owner.actor)
  await call(ownerKey,'doorState',{open:false})
  assert.equal((await call(guestKey,'state',{home:owner.actor})).data.home,owner.actor)
  await call(guestKey,'visitLeave')
  assert.equal((await call(guestKey,'state',{home:owner.actor})).status,403)
})

test('smoking inventory survives SQLite restart and concurrent take requests',async t=>{
  const path=mkdtempSync(tmpdir()+'/yalda-smoking-')+'/fixture.db'
  async function start(){
    const {keys,server}=instance(path,()=>release)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    t.after(()=>server.listening&&server.close())
    const owner=[...keys].find(([,id])=>id===111)[0],guest=keys.keys().next().value
    async function call(data,key=owner){
      const response=await fetch('http://127.0.0.1:'+server.address().port+(data?'/smoke':'/state'),{
        method:'POST',headers:{authorization:key},body:JSON.stringify(data||{})})
      return (await response.json()).smoking
    }
    return {server,call,guest}
  }
  const {server,call,guest}=await start()
  const {count}=await call()
  await call({move:'pack',rev:0})
  await new Promise(resolve=>setTimeout(resolve,560))
  await call({move:'open',rev:1})
  await new Promise(resolve=>setTimeout(resolve,520))
  const attempts=await Promise.all([0,1].map(()=>call({move:'take',rev:2})))
  assert.equal(attempts.filter(Boolean).length,1)
  assert.equal(await call(null,guest),undefined)
  assert.equal(await call({move:"pack",actor:111,rev:0},guest),undefined)
  await new Promise(resolve=>server.close(resolve))
  const second=await start()
  const saved=await second.call()
  assert.equal(saved.count,count-1)
  assert.equal(saved.action,'take')
  assert.equal(saved.rev,3)
})
