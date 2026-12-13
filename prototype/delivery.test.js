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
    return {a,b,server,call:async(key,action,data={},status=200)=>{
      const r=await fetch('http://127.0.0.1:'+server.address().port+'/'+action,{
        method:'POST',headers:{authorization:key},body:JSON.stringify(data)})
      assert.equal(r.status,status)
      const json=await r.json()
      if(action!=='read'||status!==200)assert(!JSON.stringify(json).includes('secret'))
      return json
    }}
  }
  let {a,b,server,call}=await start()
  const resident=await call(a,'create',{name:'مینا'})
  const created=await call(resident.key,'state')
  assert.equal(created.actor,52)
  assert.equal((await call(b,'state')).homes[52],'مینا')
  await call('52','state',{},403)
  await call(a,'create',{name:'  '},403)
  const item={id:randomUUID()}, draft={...item,design:1,gift:2,body:'secret یلدا'}
  for(let i=0;i<2;i++)await call(a,'prepare',draft)
  await call(a,'post',{...item,to:404},403)
  assert.equal((await call(a,'state')).mine.posted,0)
  for(let i=0;i<2;i++)await call(a,'post',{...item,to:42})
  assert.equal((await call(b,'state')).ready,false)
  await call(b,'read',{...item,ready:true},403)
  await call(a,'place',{...item,slot:1},403)
  await call(b,'place',{...item,slot:12},403)
  await call(b,'place',{...item,slot:0})
  assert.equal((await call(b,'state')).received.opened,0)
  for(let i=0;i<2;i++)await call(b,'open',item)
  await call(b,'place',{...item,slot:11})
  const second={id:randomUUID()}
  for(const gift of [-1,20,1.3])await call(resident.key,'prepare',{...draft,...second,gift},403)
  await call(resident.key,'prepare',{...draft,...second,gift:19})
  await call(resident.key,'post',{...second,to:42})
  assert.equal((await call(b,'state')).inbox.length,2)
  await call(b,'place',{...second,slot:11},403)
  await call(b,'place',{...second,slot:2})
  await call(b,'read',second,403)
  await call(b,'read',item,403)
  server.close()
  await once(server,'close')
  time=release
  const next=await start()
  call=next.call
  assert.equal((await call(next.b,'state')).homes[52],'مینا')
  await call(resident.key,'state',{},403)
  for(const key of [b,next.a,'42','visitor'])await call(key,'read',item,403)
  for(let i=0;i<2;i++)assert.equal((await call(next.b,'read',item)).body,draft.body)
  assert.equal((await call(next.b,'state')).inbox[1].slot,2)
  await call(next.a,'read',second,403)
  time++
  assert.deepEqual((await call(next.b,'state')).received,{
    ...item,design:1,gift:2,slot:11,opened:1,seen:1,sender:17})
})
