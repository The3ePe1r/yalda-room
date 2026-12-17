import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import WebSocket from 'ws'
import * as T from 'three'
import {createAnar} from './anar.js'
import {createLiveServer} from './api/live.js'
import {createHandler,hasAnar} from './api/game.js'

const digest=s=>createHash('sha256').update(s).digest('hex')
const keys=[randomUUID(),randomUUID(),randomUUID()]
const accounts=keys.map((key,i)=>({personal:true,hash:digest('Bearer '+key),actor:[101,111,112][i],name:['سپهر','KAT','KAT'][i],inbox:[],sent:[]}))
const pins=accounts.slice(0,2).map(p=>digest('anar-v1:'+p.actor+':'+p.hash)).join(',')
const pos={action:'presence',x:20,z:8,yaw:0}
function fixture(){
  const files=new Map([['village-v1.json',JSON.stringify(accounts)]])
  const handler=createHandler({pins,read:async key=>files.has(key)?{stream:files.get(key),blob:{etag:'v1'}}:null,
    write:async(key,data)=>files.set(key,data)})
  async function call(i,body={}){
    const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body},end(){}}
    await handler({headers:{authorization:'Bearer '+keys[i]},method:'POST',body:{...pos,...body}},res)
    return res.code||JSON.parse(JSON.stringify(res.body))
  }
  return {handler,call,files}
}
test('Anar requires the original authenticated account, even for an identical preview plate and name',()=>{
  assert.ok(hasAnar(accounts[0],pins)&&hasAnar(accounts[1],pins))
  for(const p of [{...accounts[0],hash:accounts[2].hash},{...accounts[1],personal:false},accounts[2]])
    assert.equal(hasAnar(p,pins),false)
  assert.equal(hasAnar(accounts[0],''),false)
})
test('private snapshots converge across polling, room changes, duplicate packets and leave',async()=>{
  const {call,files}=fixture()
  await call(0,{anar:true})
  const second=await call(1,{anar:true})
  assert.deepEqual(second.anar.map(p=>p.actor),[101])
  assert.deepEqual((await call(0,{anar:true})).anar.map(p=>p.actor),[111])
  const outsider=await call(2,{actor:101,name:'سپهر',anar:true,anarAt:42})
  assert.equal(outsider.players.length,2)
  assert.doesNotMatch(JSON.stringify(outsider),/anar/i)
  assert.doesNotMatch(JSON.stringify(await call(2,{action:'state'})),/anar/i)
  assert.equal(JSON.parse(files.get('street-presence-v1.json')).find(p=>p.actor===112).anarAt,undefined)
  await call(0,{leave:true})
  assert.deepEqual((await call(1,{anar:true})).anar,[])
  assert.deepEqual((await call(0,{home:101,x:0,z:0,anar:true})).anar,[])
  assert.deepEqual((await call(0,{anar:true})).anar.map(p=>p.actor),[111])
  await call(1)
  assert.deepEqual((await call(0)).anar,[])
})
test('WebSocket and fallback share authorization and delivery filtering',async t=>{
  const {handler,call}=fixture()
  const server=createLiveServer(handler)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  await call(1,{anar:true})
  for(const i of [2,0]){
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port,{origin:'https://yaldane.ir'})
    await once(ws,'open')
    ws.send(JSON.stringify({id:1,key:keys[i],packet:{...pos,anar:true}}))
    const [raw]=await once(ws,'message')
    ws.close()
    const {status,body}=JSON.parse(raw)
    assert.equal(status,200)
    if(i===2)assert.doesNotMatch(String(raw),/anar/i)
    else assert.deepEqual(body.anar.map(p=>p.actor),[111])
  }
})
test('camera modes, disposal and reconnect with actual Three meshes',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),view=createAnar(T,scene)
  const avatar=()=>({root:new T.Group(),body:new T.Group(),limbs:[{arm:true,s:1,limb:new T.Group()}]})
  const other=avatar(),self=avatar()
  const frame={camera,palm(){},peer:()=>other,self:true,dt:.1,time:1,peers:new Map([[111,0]])}
  for(let n=0;n<12;n++)view.draw(frame)
  assert.equal(scene.children.length,2)
  frame.photo={}
  other.limbs[0].limb.rotation.x=0
  view.draw(frame)
  assert.ok(scene.children.every(o=>!o.visible))
  assert.equal(other.limbs[0].limb.rotation.x,0)
  frame.photo={privateAnar:true,avatar:self}
  view.draw(frame)
  assert.ok(scene.children.every(o=>o.visible))
  let disposed=0
  scene.children[0].children[0].geometry.addEventListener('dispose',()=>disposed++)
  frame.self=false
  frame.peers.clear()
  for(let n=0;n<8;n++)view.draw(frame)
  assert.equal(scene.children.length,0)
  assert.equal(disposed,1)
  frame.self=true
  view.draw(frame)
  view.clear()
  assert.equal(scene.children.length,0)
})
