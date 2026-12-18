import test from 'node:test'
import assert from 'node:assert/strict'
import {change,createHandler,strongETag} from './api/game.js'
test('door lease closes after fifteen seconds, renews while active and never reopens automatically',()=>{
  let now=50000
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,now)?.data
  const owner=run('owner','join',{name:'آوا'}),guest=run('guest','join',{name:'کیان'})
  run('owner','doorState',{open:true})
  now+=14000
  assert.equal(run('guest','state').doors[owner.actor],true)
  run('owner','state',{visible:true})
  now+=14000
  assert.equal(run('guest','state',{home:owner.actor,enter:true}).home,owner.actor)
  now+=1000
  assert.equal(run('guest','state',{home:owner.actor}).doorOpen,false)
  assert.equal(run('owner','state',{visible:true}).doorOpen,false)
  assert.equal(run('guest','visitLeave').left,true)
  assert.equal(run('guest','state',{home:owner.actor,enter:true}).error,'در خانه بسته است.')
  run('owner','doorState',{open:true})
  now+=1000
  run('owner','doorHeartbeat',{visible:true})
  now+=14999
  assert.equal(run('guest','state').doors[owner.actor],true)
  now++
  assert.equal(run('guest','state').doors[owner.actor],false)
})
test('sexual slang names are rejected in Persian, Finglish and obfuscated forms',async()=>{
  const {prohibitedName}=await import('./api/game.js')
  for(const name of ['جقی','ج.ق.ی','ج ق ی','ج‌ق‌ی','جــقــی','ججققیی','جقی123','جقی۱۲۳','جقزن','جقزنی','جقیباز','jaghi','j.a.g.h.i','j4gh1','jaqi','jaghzadan','خودارضایی','س.ک.س','سکسی','pornstar','p0rn','masturbation','fapping','۱۸+','+18'])assert.ok(prohibitedName(name),name)
  for(const name of ['سپهر','نیکان','جواد','جلال','جغد','محمد','ساکت','Anali','Jacqueline','Javad','Jahan','Sakina','Ali18','Sara2008','Analyst'])assert.equal(prohibitedName(name),false,name)
  const world=[]
  const result=change(world,'new','join',{name:'جقی'},false)
  assert.equal(result.data.code,'BAD_NAME')
  assert.equal(world.length,0)
})
test('name moderation catches obfuscation and preserves legacy account data',async()=>{
  const {prohibitedName}=await import('./api/game.js')
  for(const bad of ['idiot','i.d.i.o.t','i d i o t','1d10t','iiidiooot','іdіоt','احمـق','ا.ح.م.ق','a h m a g h','کiر','ک‌س‌ک‌ش','k0sk3sh','f_u_c_k','fukcing','fυck','مادرجنده'])assert.ok(prohibitedName(bad),bad)
  for(const good of ['سپهر','Sepehr','آوا','سارا','بهرام','کیان','کسری','گوهر','assistant','Kiran','Shakira','Nikan','محمدرضا','علی_۱۲۳'])assert.equal(prohibitedName(good),false,good)
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,50000)?.data
  const owner=run('owner','join',{name:'آوا'})
  run('guest','join',{name:'کیان'})
  world[0].name='i.d.i.o.t';world[0].theme=3
  world[0].inbox.push({id:'preserved',gift:2,body:'private'})
  assert.equal(run('guest','state').homes[owner.actor],'همسایه '+owner.actor)
  assert.equal(run('owner','state').renameRequired,true)
  assert.equal(run('owner','doorState',{open:true}),undefined)
  assert.equal(run('owner','join',{name:'f_u_c_k'}).code,'BAD_NAME')
  const fixed=run('owner','join',{name:'سپهر'})
  assert.equal(fixed.actor,owner.actor)
  assert.equal(fixed.themes[owner.actor],3)
  assert.equal(fixed.inbox[0].id,'preserved')
  assert.equal(run('guest','state').homes[owner.actor],'سپهر')
})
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

test('snowballs use server position, hit nearby players, expire and stay outdoors',async()=>{
  const {updatePresence}=await import('./presence.js')
  let rows=[],now=50000
  function send(actor,input={}){
    const result=updatePresence(rows,{actor,name:String(actor)},{x:0,z:10,yaw:0,...input},now)
    if(result.save)rows=result.rows
    return result.players
  }
  const id='a'.repeat(36),next='b'.repeat(36)
  send(2,{z:6})
  send(3,{home:3,z:2})
  send(1,{snowball:{id,pitch:0,x:900,target:3}})
  let shot=send(2,{z:6})[0].snowballs[0]
  assert.equal(shot.x,0)
  assert.equal(shot.z,10)
  assert.equal(shot.target,2)
  assert.ok(shot.duration>0&&shot.duration<=1.2)
  now+=200
  send(1,{snowball:{id:next,pitch:0}})
  assert.equal(send(2,{z:6})[0].snowballs.length,1)
  now+=1200
  send(1,{snowball:{id,pitch:0}})
  assert.equal(send(2,{z:6})[0].snowballs.length,1)
  send(1,{home:1,z:2,snowball:{id:next,pitch:0}})
  assert.deepEqual(send(4,{home:1,z:2})[0].snowballs,[])
  send(1,{snowball:{id:next,pitch:0}})
  now+=7100
  send(1)
  assert.deepEqual(send(2,{z:6})[0].snowballs,[])
})
test('emotes are validated, scoped, rate limited and expire',async()=>{
  const {updatePresence}=await import('./presence.js')
  let rows=[],now=50000
  function send(actor,input={}){
    const result=updatePresence(rows,{actor,name:String(actor)},{x:0,z:6,yaw:0,...input},now)
    if(result.save)rows=result.rows
    return result.players
  }
  send(1,{emote:'wave'})
  assert.equal(send(2)[0].emote.kind,'wave')
  now+=200
  send(1,{emote:'dance'})
  assert.equal(send(2)[0].emote.kind,'wave')
  now+=1100
  send(1,{emote:'invalid'})
  assert.equal(send(2)[0].emote.kind,'wave')
  send(1,{emote:'dance'})
  assert.equal(send(2)[0].emote.kind,'dance')
  now+=6600
  send(1)
  assert.equal(send(2)[0].emote,null)
  send(1,{home:1,z:2,emote:'sit'})
  assert.deepEqual(send(2),[])
  assert.equal(send(2,{home:1,z:2})[0].emote.kind,'sit')
  send(1)
  assert.equal(send(2)[0].emote,null)
})

test('voice signaling carries exchange ID only to the intended current session',async()=>{
  const {updatePresence}=await import('./presence.js')
  const a={actor:1,name:'آوا'},b={actor:2,name:'کیان'},c={actor:3,name:'سارا'}
  const va='a'.repeat(36),vb='b'.repeat(36),vc='c'.repeat(36),exchange='d'.repeat(36)
  const pos={x:0,z:8,yaw:0}
  let rows=updatePresence([],b,{...pos,voice:vb},10000).rows
  rows=updatePresence(rows,a,{...pos,voice:va,signals:[{to:2,session:vb,type:'offer',sdp:'v=0',exchange}]},10001).rows
  const received=updatePresence(rows,b,{...pos,voice:vb},10002).players[0]
  assert.equal(received.signal.exchange,exchange)
  assert.equal(updatePresence(rows,c,{...pos,voice:vc},10003).players.find(p=>p.actor===1).signal,undefined)
  assert.equal(updatePresence(rows,b,{...pos,voice:vc},10004).players[0].signal,undefined)
})
test('microphone starts after permission and rejects a stale request',async()=>{
  const {voiceRoom}=await import('./voice.js')
  const names=['window','document','navigator']
  const before=Object.fromEntries(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  const doc=new EventTarget()
  doc.documentElement={dataset:{}}
  const win=new EventTarget()
  win.isSecureContext=true
  win.RTCPeerConnection=function(){}
  let grant,scope='street',submit,stops=0,refreshes=0
  const mic={getTracks:()=>[{stop:()=>stops++}],getAudioTracks:()=>[{readyState:'live'}]}
  const nav={mediaDevices:{getUserMedia:()=>new Promise(resolve=>{grant=resolve})}}
  const button={dataset:{},setAttribute(){}}
  try{
    for(const [k,v] of Object.entries({document:doc,window:win,navigator:nav}))Object.defineProperty(globalThis,k,{value:v,configurable:true})
    const voice=voiceRoom(button,()=>{},()=>refreshes++,()=>scope,(_a,_b,_c,fn)=>{submit=fn})
    button.onclick()
    let request=submit()
    assert.equal(doc.documentElement.dataset.micPermission,'pending')
    grant(mic)
    await request
    assert.ok(voice.data().voice)
    assert.equal(button.dataset.state,'waiting')
    assert.equal(refreshes,1)
    assert.equal(doc.documentElement.dataset.micPermission,undefined)
    voice.stop()
    assert.equal(voice.data().voice,null)
    button.onclick()
    request=submit()
    scope=12
    voice.stop()
    grant(mic)
    await request
    assert.equal(voice.data().voice,null)
    assert.equal(stops,2)
  }finally{
    for(const k of names)if(before[k])Object.defineProperty(globalThis,k,before[k]);else delete globalThis[k]
  }
})

test('home chat and voice stay within the same home or street',async()=>{
  const {updatePresence}=await import('./presence.js')
  let rows=[],now=50000
  const voice='a'.repeat(36),session='b'.repeat(36)
  function send(actor,input={}){
    const result=updatePresence(rows,{actor,name:String(actor)},{x:0,z:6,yaw:0,...input},now)
    if(result.save)rows=result.rows
    return result.players
  }
  send(2,{home:1,z:2,voice:session})
  send(3,{home:3,z:2,voice:session})
  send(1,{home:1,z:2,chat:'داخل خانه',voice,signals:[{to:2,session,type:'offer',sdp:'v=0'},{to:3,session,type:'offer',sdp:'v=0'}]})
  const peer=send(2,{home:1,z:2,voice:session})[0]
  assert.equal(peer.messages[0].text,'داخل خانه')
  assert.equal(peer.signal.type,'offer')
  assert.equal(rows.find(p=>p.actor===1).signals.length,1)
  assert.deepEqual(send(3,{home:3,z:2,voice:session}),[])
  send(1)
  assert.deepEqual(send(4)[0].messages,[])
  now+=1500
  send(1,{chat:'کوچه'})
  send(1,{home:1,z:2})
  assert.deepEqual(send(2,{home:1,z:2})[0].messages,[])
})

test('doorway rebasing preserves exact world position and keeps entry local',async()=>{
  const {rebaseX,nearDoor}=await import('./street.js')
  const x=-19.81,z=3.36,oldOffset=10,newOffset=-10
  assert.ok(nearDoor(x,z,oldOffset,-1))
  assert.ok(Math.abs(rebaseX(x,oldOffset,newOffset)+newOffset-(x+oldOffset))<1e-10)
  assert.ok(Math.abs(rebaseX(rebaseX(x,oldOffset,newOffset),newOffset,oldOffset)-x)<1e-10)
  assert.equal(nearDoor(x,7,oldOffset,-1),false)
  assert.equal(nearDoor(x+2,z,oldOffset,-1),false)
})
test('open-house shelf decor exposes only placed model and slot',()=>{
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,100000)?.data
  const owner=run('owner','join',{name:'آوا'}),guest=run('guest','join',{name:'کیان'})
  world[0].inbox.push({id:'secret',sender:guest.actor,body:'private',opened:1,collected:1,slot:3,gift:16},{id:'other',body:'hidden',opened:0,collected:0,slot:null,gift:4})
  assert.equal(run('guest','state').decor[owner.actor],undefined)
  run('owner','doorState',{open:true})
  assert.deepEqual(run('guest','state').decor[owner.actor],[{slot:3,gift:16}])
  assert.deepEqual(run('guest','state',{home:owner.actor,enter:true}).decor[owner.actor],[{slot:3,gift:16}])
})
test('open doors admit guests without requests; closed doors reject new entry',()=>{
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,100000)?.data
  const owner=run('owner','join',{name:'آوا'})
  const guest=run('guest','join',{name:'کیان'})
  assert.equal(run('owner','state',{home:owner.actor}).home,owner.actor)
  assert.equal(run('owner','state',{home:owner.actor,enter:true}).doorOpen,false)
  assert.equal(run('owner','doorState',{open:true}).doorOpen,true)
  assert.equal(run('owner','doorState',{open:false}).doorOpen,false)
  assert.equal(run('guest','state',{home:owner.actor}),undefined)
  assert.equal(run('guest','state',{home:owner.actor,enter:true}).error,'در خانه بسته است.')
  assert.equal(run('guest','visitRequest',{to:owner.actor}),undefined)
  run('guest','doorState',{open:true,owner:owner.actor})
  assert.equal(run('owner','state').doorOpen,false)
  run('owner','doorState',{open:true})
  assert.equal(run('guest','state').doors[owner.actor],true)
  assert.equal(run('guest','state',{home:owner.actor,enter:true}).home,owner.actor)
  run('owner','doorState',{open:false})
  assert.equal(run('guest','state',{home:owner.actor}).home,owner.actor)
  assert.equal(run('guest','visitLeave').left,true)
  assert.equal(run('guest','state',{home:owner.actor}),undefined)
  assert.equal(run('guest','state',{home:owner.actor,enter:true}).error,'در خانه بسته است.')
})

test('presence API admits only entered guests and isolates homes',async()=>{
  const {createHash}=await import('node:crypto')
  const ownerToken=crypto.randomUUID(),guestToken=crypto.randomUUID()
  const ownerHash=createHash('sha256').update('Bearer '+ownerToken).digest('hex')
  const guestHash=createHash('sha256').update('Bearer '+guestToken).digest('hex')
  const world=[]
  const owner=change(world,ownerHash,'join',{name:'آوا'},false).data
  const guest=change(world,guestHash,'join',{name:'کیان'},false).data
  const files=new Map([['village-v1.json',JSON.stringify(world)]])
  const read=async key=>files.has(key)?{stream:files.get(key),blob:{etag:'v1'}}:null
  const write=async(key,body)=>files.set(key,body)
  const handle=createHandler({read,write,wait:async()=>{}})
  async function call(token,body){
    const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    await handle({headers:{authorization:'Bearer '+token},method:'POST',body},res)
    return res.code||res.body
  }
  const position={action:'presence',home:owner.actor,x:0,z:2,yaw:0}
  assert.equal(await call(guestToken,position),403)
  change(world,ownerHash,'doorState',{open:true},false)
  change(world,guestHash,'state',{home:owner.actor,enter:true},false)
  files.set('village-v1.json',JSON.stringify(world))
  assert.deepEqual((await call(ownerToken,position)).players,[])
  const guestView=await call(guestToken,{...position,x:1})
  assert.equal(guestView.players[0].actor,owner.actor)
  const ownerView=await call(ownerToken,position)
  assert.equal(ownerView.players[0].actor,guest.actor)
  change(world,guestHash,'visitLeave',{},false)
  files.set('village-v1.json',JSON.stringify(world))
  assert.equal(await call(guestToken,{...position,x:1}),403)
  assert.deepEqual((await call(ownerToken,position)).players,[])
})

test('PWA installs with standard icons and uses network-only game assets',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const manifest=JSON.parse(read('./app.webmanifest'))
  assert.equal(manifest.display,'standalone')
  assert.ok(manifest.display_override.includes('fullscreen'))
  assert.equal(manifest.orientation,'landscape')
  const icons=JSON.parse(read('./pwa-icons.json'))
  for(const size of [192,512]){
    assert.ok(manifest.icons.some(i=>i.sizes===size+'x'+size&&i.src==='/icon-'+size+'.png'))
    const png=Buffer.from(icons[size],'base64')
    assert.equal(png.readUInt32BE(16),size)
    assert.equal(png.readUInt32BE(20),size)
    const {inflateSync}=await import('node:zlib')
    let at=8,parts=[]
    while(at+12<=png.length){const n=png.readUInt32BE(at);if(png.toString('ascii',at+4,at+8)==='IDAT')parts.push(png.subarray(at+8,at+8+n));at+=n+12}
    const bitDepth=png[24]
    assert.equal(png[25],3)
    assert.equal(inflateSync(Buffer.concat(parts)).length,(Math.ceil(size*bitDepth/8)+1)*size)
  }
  const handlers={},deleted=[]
  let online=true,requestOptions
  runInNewContext(read('./sw.js'),{
    self:{location:{origin:'https://test.invalid'},addEventListener:(type,fn)=>handlers[type]=fn,clients:{claim:async()=>{}},skipWaiting:async()=>{}},
    caches:{keys:async()=>['yalda-alley-old','unrelated'],delete:async key=>deleted.push(key)},
    URL,Response,fetch:async(req,options)=>{requestOptions=options;if(!online)throw Error('offline');return new Response('fresh')}
  })
  let pending
  handlers.activate({waitUntil:p=>pending=p});await pending
  assert.deepEqual(deleted,['yalda-alley-old'])
  function fetchEvent(path,method='GET',mode='cors'){
    pending=undefined
    handlers.fetch({request:{url:'https://test.invalid'+path,method,mode},respondWith:p=>pending=p})
    return pending
  }
  assert.equal(await (await fetchEvent('/ui.js')).text(),'fresh')
  assert.equal(await (await fetchEvent('/release.json?check=1')).text(),'fresh')
  handlers.install({waitUntil:p=>pending=p});await pending
  assert.equal(requestOptions.cache,'no-store')
  assert.equal(fetchEvent('/api/game','POST'),undefined)
  assert.equal(fetchEvent('/api/game'),undefined)
  online=false
  const offline=await fetchEvent('/','GET','navigate')
  assert.equal(offline.status,503)
  assert.match(await offline.text(),/اتصال اینترنت/)
  assert.match(read('./index.html'),/src="\/pwa.js"/)
})

test('PWA install prompt never blocks recovery or normal game bootstrap',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const source=read('./pwa.js')
  function setup(initial=false){
    const events={},elements={},modes=[],classes=new Set()
    const doc={currentScript:{dataset:{hosted:'true'}},documentElement:{classList:{add(c){classes.add(c)},remove(c){classes.delete(c)}}},querySelector(id){return elements[id]??={hidden:false,textContent:'',addEventListener(type,fn){this[type]=fn}}},addEventListener(type,fn){events[type]=fn}}
    const context={document:doc,navigator:{},window:{addEventListener(type,fn){events[type]=fn}},localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null,setItem(){}},matchMedia(query){const m={matches:initial&&query.includes('standalone'),addEventListener(type,fn){this.change=fn}};modes.push(m);return m}}
    runInNewContext(source,context)
    return {events,elements,modes,classes}
  }
  const browser=setup()
  assert.equal(browser.elements['#installGate'].hidden,false)
  browser.elements['#gateContinue'].click()
  assert.equal(browser.elements['#installGate'].hidden,true)
  assert.equal(browser.classes.has('pwa-required'),false)
  assert.equal(setup(true).elements['#installGate'].hidden,true)
  assert.match(read('./index.html'),/type="module" src="\/ui.js"/)
  assert.ok(!read('./build-live.js').includes(".replace('<script type=\"module\" src=\"/ui.js\"></script>','')"))
})

test('native install entrypoint is lightweight and preserves existing app identity',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const install=read('./install.html'),manifest=JSON.parse(read('./app.webmanifest'))
  assert.match(install,/rel="manifest" href="\/app.webmanifest"/)
  assert.match(install,/data-install-page="true"/)
  assert.ok(!install.includes('/ui.js'))
  assert.ok(read('./build-live.js').includes("'install.html'"))
  assert.equal(manifest.id,'/')
  assert.equal(manifest.start_url,'/')
  assert.equal(manifest.prefer_related_applications,false)
  assert.ok(!read('./pwa.js').includes('event.preventDefault()'))
})

test('voice signaling allows a muted listener and isolates rooms and distance',async()=>{
  const {updatePresence}=await import('./presence.js')
  const a={actor:1,name:'A'},b={actor:2,name:'B'},c={actor:3,name:'C'}
  const va='a'.repeat(36),vb='b'.repeat(36),vc='c'.repeat(36),exchange='d'.repeat(36)
  const pos={x:0,z:8,yaw:0}
  let rows=updatePresence([],b,{...pos,voice:vb,voiceMic:true},10000).rows
  const offer={to:2,session:vb,type:'offer',sdp:'v=0',exchange}
  rows=updatePresence(rows,a,{...pos,voice:va,voiceMic:false,signals:[offer]},10001).rows
  let response=updatePresence(rows,b,{...pos,voice:vb,voiceMic:true,signals:[{to:1,session:va,type:'answer',sdp:'v=0',exchange}]},10002)
  assert.equal(response.players[0].voiceMic,false)
  assert.equal(response.players[0].signal.type,'offer')
  rows=response.rows
  response=updatePresence(rows,a,{...pos,voice:va,voiceMic:false},10003)
  assert.equal(response.players[0].voiceMic,true)
  assert.equal(response.players[0].signal.type,'answer')
  assert.equal(updatePresence(rows,c,{...pos,voice:vc,voiceMic:false},10004).players.find(p=>p.actor===1).voice,null)
  assert.equal(updatePresence(rows,a,{...pos,x:25,voice:va,voiceMic:false},10005).players[0].signal,undefined)
  assert.equal(updatePresence(rows,a,{...pos,home:1,z:2,voice:va,voiceMic:false},10005).players.length,0)
  assert.equal(updatePresence(rows,b,{...pos,voice:vb,voiceMic:false},10005).players[0].voice,null)
})

test('receive-only WebRTC never requests microphone and answers a speaking peer',async()=>{
  const {voiceRoom}=await import('./voice.js')
  const names=['window','document','navigator','RTCPeerConnection','Audio']
  const before=Object.fromEntries(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  const doc=new EventTarget(),win=new EventTarget(),pcs=[]
  doc.documentElement={dataset:{}}
  win.isSecureContext=true
  let requests=0,stops=0,submit
  const track={readyState:'live',stop(){stops++}},mic={getTracks:()=>[track],getAudioTracks:()=>[track]}
  class PC{
    constructor(){this.iceGatheringState='complete';this.connectionState='new';this.tracks=[];this.transceivers=[];pcs.push(this)}
    addTrack(track){this.tracks.push(track)}
    addTransceiver(kind,opts){this.transceivers.push({kind,...opts})}
    async createOffer(){return {type:'offer',sdp:'v=0\\r\\na=candidate:1'}}
    async createAnswer(){return {type:'answer',sdp:'v=0\\r\\na=candidate:1'}}
    async setLocalDescription(d){this.localDescription=d;this.signalingState=d.type==='offer'?'have-local-offer':'stable'}
    async setRemoteDescription(d){this.remoteDescription=d;this.signalingState=d.type==='offer'?'have-remote-offer':'stable'}
    close(){this.connectionState='closed'}
  }
  win.RTCPeerConnection=PC
  const button={dataset:{},setAttribute(key,value){this[key]=value}}
  try{
    for(const [k,v] of Object.entries({document:doc,window:win,navigator:{mediaDevices:{async getUserMedia(){requests++;return mic}}},RTCPeerConnection:PC,Audio:class{pause(){}}}))Object.defineProperty(globalThis,k,{value:v,configurable:true})
    const voice=voiceRoom(button,()=>{},()=>{},()=> 'street',(_a,_b,_c,fn)=>{submit=fn})
    voice.listen()
    assert.ok(voice.data().voice)
    assert.equal(voice.data().voiceMic,false)
    const speaker={actor:2,voice:'b'.repeat(36),voiceMic:true}
    voice.update(1,[speaker])
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(pcs[0].transceivers,[{kind:'audio',direction:'recvonly'}])
    assert.equal(pcs[0].tracks.length,0)
    assert.equal(voice.data().signals[0].type,'offer')
    assert.equal(requests,0)
    voice.stop();voice.listen()
    voice.update(3,[{...speaker,signal:{type:'offer',sdp:'v=0',exchange:'d'.repeat(36)}}])
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(pcs[1].tracks.length,0)
    assert.equal(voice.data().signals[0].type,'answer')
    assert.equal(requests,0)
    button.onclick();await submit()
    assert.equal(voice.data().voiceMic,true)
    voice.update(1,[{...speaker,voiceMic:false}])
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(pcs[2].tracks.length,1)
    assert.equal(requests,1)
    button.onclick()
    assert.equal(stops,1)
    assert.equal(voice.data().voiceMic,false)
    assert.ok(voice.data().voice)
    assert.equal(button['aria-pressed'],'false')
    voice.stop()
  }finally{
    for(const k of names)if(before[k])Object.defineProperty(globalThis,k,before[k]);else delete globalThis[k]
  }
})

test('extended roads meet the original village without gaps on either side',async()=>{
  const {roadCenter,roadSamples,ROAD_STEP,scenerySlots}=await import('./street.js')
  const core=roadSamples(-75,75)
  const left=roadSamples(-85,-75),right=roadSamples(75,85)
  assert.equal(core.length,240)
  assert.equal(left.length,16)
  assert.equal(right.length,16)
  for(const [a,b] of [[left.at(-1),core[0]],[core.at(-1),right[0]]]){
    assert.equal(b.x-a.x,ROAD_STEP)
    assert.ok(Math.abs(a.z-b.z)<.13)
  }
  assert.equal(roadCenter(20),8)
  for(const slot of [-1000,-100,-9,9,100,1000]){
    const samples=roadSamples(slot*10-5,slot*10+5)
    assert.ok(Math.max(...samples.map(s=>s.z))-Math.min(...samples.map(s=>s.z))>.2)
    assert.ok(samples.every(s=>Number.isFinite(s.z)&&s.z>7&&s.z<9))
    const horizon=scenerySlots(slot)
    assert.deepEqual(horizon,Array.from({length:19},(_,i)=>slot+i-9).filter(at=>Math.abs(at)>7))
    assert.ok(horizon.includes(slot))
  }
  assert.deepEqual(scenerySlots(0),[-9,-8,8,9])
  const homes=Object.fromEntries(Array.from({length:61},(_,i)=>[101+i,'Home']))
  const layout=street({live:true,actor:101,homes,themes:{}})
  assert.equal(layout.left,-30)
  assert.equal(layout.right,30)
  for(let i=8;i<=30;i++){
    assert.ok(layout.homes.has(-i))
    assert.ok(layout.homes.has(i))
  }
})

test('streamed village produces detailed deterministic geometry on both sides',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const {roadSamples,ROAD_STEP}=await import('./street.js')
  const source=readFileSync(new URL('./village.js',import.meta.url),'utf8')
  const draws=[]
  const group=(_parent,x=0,y=0,z=0)=>({position:{x,y,z},userData:{}})
  const build=(root,draw)=>draw((...args)=>draws.push(args))
  const noop=()=>{}
  const colors=Object.fromEntries(['wood','dark','blue','gold','cream','red','snow'].map(k=>[k,k]))
  const context={...colors,roadSamples,ROAD_STEP,group,build,jewel:noop,lamp:noop,arch:noop,vase:noop,present:noop,parcel:noop,envelope:noop}
  runInNewContext(source.replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.generate={extension,scenery}',context)
  function generate(kind,slot){
    draws.length=0
    context.generate[kind]({},slot)
    for(const args of draws){
      assert.ok(args.slice(0,6).every(Number.isFinite))
      assert.ok(args.slice(3,6).every(v=>v>0))
      assert.equal(typeof args[6],'string')
    }
    return JSON.stringify(draws)
  }
  for(const at of [-100,-9,9,100]){
    const streetGeometry=generate('extension',at)
    assert.ok(draws.length>350)
    assert.ok(draws.filter(a=>a[2]<-12&&a[1]>1).length>20)
    assert.equal(generate('extension',at),streetGeometry)
    const sceneryGeometry=generate('scenery',at)
    assert.ok(draws.filter(a=>Math.abs(a[2])>38&&a[1]>5).length>10)
    assert.ok(draws.some(a=>a[2]<-38))
    assert.ok(draws.some(a=>a[2]>38))
    assert.equal(generate('scenery',at),sceneryGeometry)
    assert.notEqual(generate('scenery',at+1),sceneryGeometry)
  }
})

test('city plan preserves all legacy addresses and allocates 32 unique two-sided plots per district',async()=>{
  const {legacyAddress,plannedAddress,district}=await import('./city.js')
  for(let plate=101;plate<=120;plate++)assert.deepEqual(plannedAddress(plate,120),legacyAddress(plate))
  const positions=new Set()
  for(let i=0;i<64;i++){
    const d=district(i)
    assert.equal(d.lots.length,32)
    assert.equal(d.lots.filter(p=>p.side==='north').length,16)
    assert.equal(d.lots.filter(p=>p.side==='south').length,16)
    assert.deepEqual(d,district(i))
    for(const p of d.lots){
      assert.ok(Math.abs(p.x-d.x)>=12)
      assert.ok(Math.abs(p.z-p.roadZ)===5)
      const k=p.x+','+p.z
      assert.ok(!positions.has(k));positions.add(k)
    }
  }
  assert.equal(positions.size,2048)
  assert.equal(plannedAddress(121,120).district,'district-0')
  assert.equal(plannedAddress(153,120).district,'district-1')
  assert.equal(district(3,40).lots.length,40)
})
test('one camp destination, old square fires and all seats have stable valid positions',async()=>{
  const {CAMPS,CAMP_SEATS,SQUARE_FIRES,COMPLEX}=await import('./city.js')
  const {outdoorWalkable,campWalkable}=await import('./street.js')
  assert.equal(CAMPS.length,1)
  assert.equal(SQUARE_FIRES.length,2)
  assert.equal(COMPLEX.seats.length,26)
  assert.equal(CAMP_SEATS.length,34)
  assert.equal(new Set(CAMP_SEATS.map(s=>s.id)).size,34)
  assert.ok(Math.abs(COMPLEX.x-20)>=40)
  assert.deepEqual([...new Set(COMPLEX.seats.map(s=>s.zone))],['fire','tea','gazebo','music','snow'])
  for(const s of CAMP_SEATS)assert.ok(outdoorWalkable(s.x,s.z))
  for(let z=8;z<=26;z+=.2)assert.ok(outdoorWalkable(COMPLEX.x,z))
  assert.equal(campWalkable(0,28),false)
  assert.equal(campWalkable(COMPLEX.x+15,28),false)
})
test('camp seating is exclusive, rejects remote or indoor claims, and expires',async()=>{
  const {CAMP_SEATS}=await import('./city.js')
  const {updatePresence}=await import('./presence.js')
  const s=CAMP_SEATS[0],a={actor:101,name:'A'},b={actor:102,name:'B'}
  const p={x:s.x,z:s.z,yaw:0,campSeat:s.id}
  const first=updatePresence([],a,p,1000)
  assert.equal(first.campSeat,s.id)
  assert.equal(first.rows[0].seated,true)
  const second=updatePresence(first.rows,b,p,1100)
  assert.equal(second.campSeat,null)
  assert.equal(second.rows.find(r=>r.actor===102).seated,false)
  const released=updatePresence(second.rows,a,{...p,campSeat:null},1200)
  assert.equal(updatePresence(released.rows,b,p,1300).campSeat,s.id)
  assert.equal(updatePresence(first.rows,b,p,14000).campSeat,s.id)
  assert.equal(updatePresence([],a,{...p,x:0,z:8},15000).campSeat,null)
  assert.equal(updatePresence([],a,{x:0,z:1,yaw:0,home:101,campSeat:s.id},15000).campSeat,null)
})
test('taxi route advances continuously along the shared road in both directions',async()=>{
  const {taxiRoute,taxiPosition}=await import('./city.js')
  const {roadCenter}=await import('./street.js')
  for(const [a,b] of [[-120,130],[130,-120],[20,20]]){
    const route=taxiRoute(a,b)
    assert.ok(route.length>=Math.abs(b-a))
    assert.equal(taxiPosition(route,0).x,a)
    assert.equal(taxiPosition(route,route.length).x,b)
    assert.ok(taxiPosition(route,route.length).arrived)
    for(let i=0;i<=100;i++){
      const p=taxiPosition(route,route.length*i/100)
      assert.equal(p.z,roadCenter(p.x))
      assert.ok(Number.isFinite(p.yaw))
    }
  }
  assert.ok(taxiRoute(-1e7,1e7).points.length<=4097)
})
test('stable live architecture index is based on the plate and not missing earlier accounts',()=>{
  const layout=street({live:true,actor:120,homes:{120:'A',118:'B'},themes:{}})
  assert.equal(layout.homes.get(lot(19)).index,19)
  assert.equal(layout.homes.get(lot(17)).index,17)
})

test('taxi state machine waits for boarding, drives to destination, and exits without teleport',async()=>{
  const {makeTaxiTrip,taxiTripPose,taxiTripAction,advanceTaxiTrip}=await import('./city.js')
  let trip=makeTaxiTrip(-15,0,40)
  assert.equal(taxiTripPose(trip).x,-15)
  assert.equal(taxiTripAction(trip,'board'),trip)
  let prev=-15
  for(let i=0;i<100&&trip.phase==='approaching';i++){
    trip=advanceTaxiTrip(trip,.1)
    const x=taxiTripPose(trip).x
    assert.ok(x>=prev&&x-prev<=1);prev=x
  }
  assert.equal(trip.phase,'waiting')
  assert.equal(taxiTripPose(trip).x,0)
  assert.equal(taxiTripAction(trip,'cancel').phase,'cancelled')
  trip=taxiTripAction(trip,'board')
  assert.equal(trip.phase,'boarding')
  assert.equal(taxiTripAction(trip,'cancel'),trip)
  for(let i=0;i<10;i++)trip=advanceTaxiTrip(trip,.1)
  assert.equal(trip.phase,'riding')
  prev=taxiTripPose(trip).x
  for(let i=0;i<100&&trip.phase==='riding';i++){
    trip=advanceTaxiTrip(trip,.1)
    const x=taxiTripPose(trip).x
    assert.ok(x>=prev&&x-prev<=1.01);prev=x
  }
  assert.equal(trip.phase,'arrived')
  assert.equal(taxiTripPose(trip).x,40)
  trip=taxiTripAction(trip,'exit')
  for(let i=0;i<10;i++)trip=advanceTaxiTrip(trip,.1)
  assert.equal(trip.phase,'complete')
})
test('unclaimed taxis time out and arrived passengers automatically exit',async()=>{
  const {makeTaxiTrip,advanceTaxiTrip,taxiTripAction}=await import('./city.js')
  let trip=makeTaxiTrip(0,0,0)
  trip=advanceTaxiTrip(trip,.1)
  assert.equal(trip.phase,'waiting')
  for(let i=0;i<181;i++)trip=advanceTaxiTrip(trip,.25)
  assert.equal(trip.phase,'cancelled')
  trip=taxiTripAction(advanceTaxiTrip(makeTaxiTrip(0,0,0),.1),'board')
  for(let i=0;i<50;i++)trip=advanceTaxiTrip(trip,.25)
  assert.equal(trip.phase,'complete')
})

test('release monitor checks on entry and every 30 seconds; preserves login URL and avoids reload loops',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const source=readFileSync(new URL('./release-update.js',import.meta.url),'utf8')
  const previous='11111111111111111111',next='22222222222222222222'
  function setup(remote=next,href='https://game.invalid/?keep=1#existing',hidden=false){
    const events={},scheduled=[],intervals=[],navigations=[],requests=[],banners=[]
    const document={hidden,querySelector:()=>({content:previous}),createElement:()=>({setAttribute(){}}),body:{append:node=>banners.push(node)},addEventListener:(n,f)=>events[n]=f}
    const context={document,navigator:{onLine:true,serviceWorker:{addEventListener:(n,f)=>events[n]=f}},window:{addEventListener:(n,f)=>events[n]=f},location:{href,replace:url=>navigations.push(url)},URL,Date,fetch:async(url,options)=>{requests.push([url,options]);return {ok:true,json:async()=>({revision:remote})}},setTimeout:(fn,delay)=>scheduled.push([fn,delay]),setInterval:(fn,delay)=>intervals.push([fn,delay])}
    runInNewContext(source,context)
    return {events,scheduled,intervals,navigations,requests,banners,document,context}
  }
  const settle=()=>new Promise(resolve=>setImmediate(resolve))
  const fresh=setup();await settle()
  assert.equal(fresh.intervals[0][1],30000)
  assert.equal(fresh.requests[0][1].cache,'no-store')
  assert.equal(fresh.banners.length,1)
  assert.equal(fresh.scheduled[0][1],5000)
  await fresh.events.focus()
  assert.equal(fresh.scheduled.length,1)
  fresh.scheduled[0][0]()
  const target=new URL(fresh.navigations[0])
  assert.equal(target.searchParams.get('v'),next)
  assert.equal(target.searchParams.get('keep'),'1')
  assert.equal(target.hash,'#existing')
  const current=setup(previous);await settle();assert.equal(current.scheduled.length,0)
  const repeated=setup(next,target.href);await settle();assert.equal(repeated.scheduled.length,0)
  const background=setup(next,undefined,true);await settle();assert.equal(background.requests.length,0)
  background.document.hidden=false;await background.events.visibilitychange();assert.equal(background.scheduled.length,1)
  assert.ok(!source.includes('localStorage')&&!source.includes('sessionStorage'))
})

test('shared game dialogs write their title and content only inside the actual dialog',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const html=read('./index.html'),source=read('./ui.js')
  assert.ok(html.indexOf('id="installGate"')<html.indexOf('id="gameDialogContent"'))
  assert.match(source,/dialogContent=form\.querySelector\('#gameDialogContent'\)/)
  assert.ok(!source.includes("$('section')")&&!source.includes("$('section p')"))
  const title={},content={},installGate={innerHTML:'install preserved'},submit={},close={},alert={},form={},dialog={dataset:{},open:false,querySelector:()=>alert,showModal(){this.open=true},close(){this.open=false}}
  let unlocked=0,saved=false
  const fn=source.slice(source.indexOf('let dialogRevision=0'),source.indexOf("$('#close').onclick"))
  const ctx={dialog,dialogTitle:title,dialogContent:content,form,busy:false,doorRevision:0,$:id=>id==='#submit'?submit:id==='#close'?close:installGate,unlockForUI:()=>unlocked++,FormData:class{},sync:async()=>{}}
  runInNewContext(fn,ctx)
  for(const [name,markup] of [['chat','<textarea name="text"></textarea>'],['gift','<input name="gift">'],['letter','<textarea name="body"></textarea>'],['inventory','<div id="inventory"></div>']]){
    ctx.show(name,markup,'send',async()=>{saved=true})
    assert.equal(title.textContent,name)
    assert.equal(content.innerHTML,markup)
    assert.equal(installGate.innerHTML,'install preserved')
    assert.equal(dialog.open,true)
    await form.onsubmit({preventDefault(){}})
    assert.equal(dialog.open,false)
  }
  assert.equal(unlocked,4);assert.equal(saved,true)
})
test('desktop shortcuts cover each panel, taxi actions and contextual interactions, without a mouse toggle',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const source=read('./controls.js'),html=read('./index.html'),room=read('./room.js')
  assert.ok(!html.includes('id="mouseMode"')&&!source.includes('toggleMouse'))
  const buttons={},calls=[],hits=[]
  for(const id of ['#jump','#chat','#voice','#emote','#snowball','#bag','#taxiPhoneButton','#taxiBoard','#taxiExit','#taxiCancel'])buttons[id]={click:()=>calls.push(id)}
  const canvas={requestPointerLock(){doc.pointerLockElement=canvas}},doc={pointerLockElement:canvas,querySelector:id=>buttons[id]??(id==='canvas'?canvas:null),exitPointerLock(){this.pointerLockElement=null}}
  const code=source.slice(source.indexOf('let releasing=false'),source.indexOf('export function controls(')).replaceAll('export function','function').replaceAll('export const','const')
  const keyHandler=source.slice(source.indexOf('  window.onkeydown='),source.indexOf('  function emit(detail)'))
  const ctx={document:doc,touch:false,paused:()=>false,modal:()=>null,delivery:{placing:false},window:{},keys:new Set(),innerWidth:100,innerHeight:100,hit:(x,y,expected)=>hits.push(expected)}
  runInNewContext(code+keyHandler,ctx)
  for(const key of ['Space','KeyT','KeyV','KeyB','KeyF','KeyI','KeyM','KeyK','KeyJ','KeyX'])ctx.window.onkeydown({code:key,preventDefault(){}})
  assert.equal(calls.length,10)
  buttons['#taxiBoard'].hidden=true;ctx.window.onkeydown({code:'KeyK',preventDefault(){}});assert.equal(calls.length,10)
  for(const key of ['KeyG','KeyL','KeyR','KeyQ','KeyO','KeyU'])ctx.window.onkeydown({code:key,preventDefault(){}})
  assert.deepEqual(hits,['shop','post','box','shelf','door','window'])
  ctx.unlockForUI();assert.equal(doc.pointerLockElement,null)
  runInNewContext('releasing=false',ctx);ctx.lock();assert.equal(doc.pointerLockElement,canvas)
  assert.ok(html.includes('id="keyboardGuide"')&&html.includes('<kbd>M</kbd>')&&html.includes('<kbd>J</kbd>'))
  assert.match(room,/if\(expected&&action\.split/)
})

test('camp supports multiplayer seating and snowballs well beyond the old street edge',async()=>{
  const {COMPLEX}=await import('./city.js')
  const {updatePresence}=await import('./presence.js')
  const {snowballPath}=await import('./street.js')
  for(const s of COMPLEX.seats){
    const packet={x:s.x,z:s.z,yaw:s.yaw,campSeat:s.id}
    const a=updatePresence([],{actor:101,name:'A'},packet,1000)
    assert.equal(a.campSeat,s.id)
    assert.equal(updatePresence(a.rows,{actor:102,name:'B'},packet,1100).campSeat,null)
  }
  const p={x:-32,z:34,yaw:0}
  const a=updatePresence([],{actor:101,name:'A'},p,1000)
  assert.ok(a)
  assert.equal(updatePresence([], {actor:101,name:'A'},{x:-20,z:34,yaw:0},1000),undefined)
  const path=snowballPath(-32,34,0,0)
  assert.ok(path.endZ<31&&path.endZ>=20)
})
test('new camp browser modules parse and preserve existing home layout',async()=>{
  const {readFileSync}=await import('node:fs')
  const {spawnSync}=await import('node:child_process')
  const {fileURLToPath}=await import('node:url')
  for(const name of ['room.js','ui.js','village.js','city.js','street.js','presence.js','sounds.js','camp-music.js','feast.js','winter.js']){
    const result=spawnSync(process.execPath,['--check',fileURLToPath(new URL(name,import.meta.url))],{encoding:'utf8'})
    assert.equal(result.status,0,name+': '+result.stderr)
  }
  const r=readFileSync(new URL('./room.js',import.meta.url),'utf8')
  const v=readFileSync(new URL('./village.js',import.meta.url),'utf8')
  assert.match(r,/campWalkable\(worldX,z\)/)
  assert.match(v,/SQUARE_FIRES\.map/)
  assert.match(v,/complexCamp\(land,offset,solid\)/)
  assert.equal(street({live:true,actor:122,homes:{122:'A'},themes:{}}).origin,lot(21))
})

test('camp uses original household food and tea controllers, tall gate and radio rather than instruments',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const v=read('./village.js'),r=read('./room.js'),f=read('./feast.js'),w=read('./winter.js'),u=read('./ui.js')
  assert.match(v,/arch\(b,0,5\.05,-7\.2,6\.1,1\.2,wood\)/)
  assert.ok(!v.includes("'strings',b=>")&&!v.includes("'drum',b=>"))
  assert.match(v,/radio=action\([^)]*'music'/)
  assert.match(r,/table\.addCampFood/)
  assert.match(r,/tea\.addCampCup/)
  assert.match(f,/orange:\(b,j\)=>fruit\(b,j,true\)/)
  assert.match(w,/const cup=teaGlass\(scene,side,\{x,y,z\}\)/)
  assert.match(u,/const play=\(\)=>\{\}/)
  assert.match(u,/createPlayer\(\(\)=>prefs\.sound&&!document\.hidden\)/)
  assert.match(u,/addEventListener\('itemSound',e=>audio\.play\(e\.detail\)\)/)
  assert.match(u,/createCampMusic\(\)/)
  assert.match(u,/music\.stop\(\)/)
})
test('three original night music compositions have distinct audible bounded waveforms',async()=>{
  const {TRACKS,renderTrack}=await import('./camp-music.js')
  assert.equal(TRACKS.length,3)
  const hashes=new Set()
  for(const t of TRACKS){
    const pcm=renderTrack(t.id,4000)
    assert.ok(pcm.length/4000>=40&&pcm.length/4000<=60)
    let peak=0,sum=0
    for(const v of pcm){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v}
    assert.ok(peak>.05&&peak<1)
    assert.ok(sum/pcm.length>.0001)
    assert.equal(pcm[0],0);assert.equal(pcm.at(-1),0)
    hashes.add(sum.toFixed(5))
  }
  assert.equal(hashes.size,3)
  assert.throws(()=>renderTrack('unknown'),RangeError)
})

test('camp player can select, stop and change volume without affecting voice or foley',async()=>{
  const {createCampMusic,TRACKS}=await import('./camp-music.js')
  const sources=[],gains=[]
  class MockAudio{
    destination={}
    async resume(){}
    createGain(){const g={gain:{value:0},connect(){},disconnect(){}};gains.push(g);return g}
    createBuffer(ch,length,rate){return {ch,length,rate,copyToChannel(pcm){assert.equal(pcm.length,length)}}}
    createBufferSource(){const s={connect(){},disconnect(){},start(){this.started=true},stop(){this.stopped=true}};sources.push(s);return s}
  }
  const previous=globalThis.window
  globalThis.window={AudioContext:MockAudio}
  try{
    const p=createCampMusic()
    assert.equal(await p.play('unknown'),false)
    assert.equal(await p.play(TRACKS[0].id),true)
    assert.equal(p.current,TRACKS[0].id)
    assert.equal(sources[0].loop,true)
    p.setVolume(.25)
    assert.equal(gains[0].gain.value,.15)
    assert.equal(await p.play(TRACKS[1].id),true)
    assert.ok(sources[0].stopped)
    assert.equal(p.current,TRACKS[1].id)
    p.stop()
    assert.equal(p.current,null)
    assert.ok(sources[1].stopped)
  }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous}
})

test('taxi public snapshots are validated, scoped and expire independently of passenger distance',async()=>{
  const {updatePresence}=await import('./presence.js')
  const {roadCenter}=await import('./street.js')
  const id='12345678-1234-1234-1234-123456789012'
  const a={actor:101,name:'A'},b={actor:102,name:'B'}
  const car=(x,phase='approaching',endX=25)=>({id,x,z:roadCenter(x),yaw:-Math.PI/2,phase,side:1,direction:1,endX,elapsed:0})
  const owner={x:25,z:8,yaw:0,taxi:car(10)}
  let world=updatePresence([],a,owner,1000)
  assert.equal(world.rows[0].taxi.id,id)
  assert.equal(world.taxis.length,0)
  let other=updatePresence(world.rows,b,{x:-25,z:8,yaw:0},1200)
  assert.equal(other.players.length,0)
  assert.equal(other.taxis.length,1)
  assert.equal(other.taxis[0].actor,101)
  assert.equal(updatePresence(world.rows,b,{x:10,z:2,yaw:0,home:102},1200),undefined)
  assert.equal(updatePresence(world.rows,b,{x:0,z:2,yaw:0,home:102},1200).taxis.length,0)
  assert.equal(updatePresence([],a,{...owner,taxi:{...car(10),z:35}},1000).rows[0].taxi,undefined)
  assert.equal(updatePresence([],a,{...owner,taxi:car(-500)},1000).rows[0].taxi,undefined)
  assert.equal(updatePresence(world.rows,a,{...owner,taxi:car(25,'boarding',40)},1200).rows[0].taxi,undefined)
  world=updatePresence(world.rows,a,{...owner,taxi:car(25,'boarding',40)},2900)
  assert.equal(world.rows[0].taxi.phase,'boarding')
  world=updatePresence(world.rows,a,{...owner,taxi:car(25,'riding',40)},3900)
  assert.equal(world.rows[0].taxi.phase,'riding')
  world=updatePresence(world.rows,a,{...owner,taxi:car(25,'departing',50)},4900)
  assert.equal(world.rows[0].taxi.phase,'departing')
  assert.equal(updatePresence(world.rows,b,{x:25,z:8,yaw:0},17001).taxis.length,0)
  assert.equal(updatePresence(world.rows,a,{...owner,taxi:null},5100).rows[0].taxi,undefined)
  assert.equal(updatePresence(world.rows,a,{leave:true},5100).rows.length,0)
})
test('remote taxi prediction follows road, stops at endpoints and carries passenger through boarding and exit',async()=>{
  const {remoteTaxiPose,taxiPassengerPose}=await import('./city.js')
  const {roadCenter}=await import('./street.js')
  const base={x:20,z:8,yaw:-Math.PI/2,side:1,direction:1,endX:40,elapsed:0}
  const move=remoteTaxiPose({...base,phase:'riding'},1.2)
  assert.equal(move.x,32)
  assert.equal(move.z,roadCenter(32))
  assert.equal(remoteTaxiPose({...base,phase:'riding'},99).x,40)
  assert.equal(remoteTaxiPose({...base,phase:'waiting'},2).x,20)
  const board={...base,phase:'boarding'}
  const outside=taxiPassengerPose(board,remoteTaxiPose(board,0))
  const inside=taxiPassengerPose(board,remoteTaxiPose(board,.9))
  assert.equal(outside.inside,0);assert.equal(inside.inside,1)
  assert.ok(Math.hypot(outside.x-20,outside.z-8)>1.7)
  assert.ok(Math.hypot(inside.x-20,inside.z-8)<.4)
  const exit={...base,phase:'exiting'}
  assert.equal(taxiPassengerPose(exit,remoteTaxiPose(exit,0)).inside,1)
  assert.equal(taxiPassengerPose(exit,remoteTaxiPose(exit,.9)).inside,0)
  assert.equal(taxiPassengerPose({...base,phase:'departing'},remoteTaxiPose({...base,phase:'departing'},1)),null)
  assert.equal(remoteTaxiPose({...base,phase:'departing',direction:-1,endX:0},1).x,13)
})
test('taxi replication connects server snapshots to remote car and avatar animation without new storage',async()=>{
  const {readFileSync}=await import('node:fs')
  const {spawnSync}=await import('node:child_process')
  const {fileURLToPath}=await import('node:url')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  for(const name of ['taxi.js','city.js','people.js','presence.js','room.js','ui.js','api/game.js']){
    const check=spawnSync(process.execPath,['--check',fileURLToPath(new URL(name,import.meta.url))],{encoding:'utf8'})
    assert.equal(check.status,0,name+': '+check.stderr)
  }
  assert.match(read('./room.js'),/taxi:taxi\.snapshot\(\)/)
  assert.match(read('./ui.js'),/showNeighbors\(data\.players,data\.taxis\|\|\[\]\)/)
  assert.match(read('./ui.js'),/addEventListener\('taxiChanged',publishTaxi\)/)
  assert.match(read('./taxi.js'),/export function remoteTaxis/)
  assert.match(read('./people.js'),/taxiPassengerPose\(p\.taxi,taxiPose/)
  assert.match(read('./api/game.js'),/taxis:nearby\.taxis/)
})

test('observers still see boarding and exiting when a short taxi phase was missed',async()=>{
  const {missedTaxiTransition,remoteTaxiPose,taxiPassengerPose}=await import('./city.js')
  const id='12345678-1234-1234-1234-123456789012'
  const wait={id,phase:'waiting',x:10,z:8,yaw:-Math.PI/2,side:1,direction:1,endX:40,elapsed:0}
  const ride={...wait,phase:'riding',x:15,endX:40}
  const board=missedTaxiTransition(wait,ride)
  assert.equal(board.phase,'boarding')
  assert.equal(board.x,10)
  const pose=remoteTaxiPose(board,.45)
  assert.equal(taxiPassengerPose(ride,pose).inside,.5)
  const departing={...ride,phase:'departing',x:42,endX:60}
  const exit=missedTaxiTransition(ride,departing)
  assert.equal(exit.phase,'exiting')
  assert.equal(exit.x,40)
  assert.equal(taxiPassengerPose(departing,remoteTaxiPose(exit,.45)).inside,.5)
  assert.equal(missedTaxiTransition(ride,{...ride,x:20}),null)
})

test('both taxi doors swing outward in local and remote cars',async()=>{
  const {taxiDoorAngle}=await import('./city.js')
  const {readFileSync}=await import('node:fs')
  for(const side of [-1,1]){
    for(const phase of ['waiting','boarding','arrived','exiting']){
      const angle=taxiDoorAngle(side,phase,side)
      // The trailing edge is 0.73 units along +Z from its hinge.
      const hinge=side*.72,edge=hinge+.73*Math.sin(angle)
      assert.ok(Math.abs(edge)>Math.abs(hinge)+.6)
      assert.equal(Math.sign(edge-hinge),side)
    }
    for(const phase of ['approaching','riding','departing'])assert.equal(taxiDoorAngle(side,phase,side),0)
    assert.equal(taxiDoorAngle(side,'boarding',-side),0)
  }
  const s=readFileSync(new URL('./taxi.js',import.meta.url),'utf8')
  assert.match(s,/taxiDoorAngle\(s,trip.phase,side\)/)
  assert.match(s,/taxiDoorAngle\(side,p.phase,p.side\)/)
})
test('restored original Persian fonts and polished original UI preserve all controls',async()=>{
  const {readFileSync}=await import('node:fs')
  const {createHash}=await import('node:crypto')
  const read=p=>readFileSync(new URL(p,import.meta.url))
  const html=read('./index.html').toString(),css=read('./style.css').toString(),build=read('./build-live.js').toString(),room=read('./room.js').toString()
  for(const name of ['body','title']){
    const bytes=read('./fonts/'+name+'.woff2')
    assert.equal(bytes.subarray(0,4).toString(),'wOF2')
    const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
    assert.equal(hash,name==='body'?'2acc6c5d32d363d275ecfd1c3377d514196dcf41':'050cc91e6fe32455db45f627917cfc5f0fef5161')
  }
  assert.doesNotMatch(html,/class="game-hud"/)
  for(const id of ['name','plate','time','bag','taxiPhoneButton','pause','chat','voice','jump','emote','snowball','gameDialog','gameDialogContent','gameDialogTitle','taxiPhone','taxiBoard','taxiExit','taxiCancel'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1)
  assert.match(build,/woff2/)
  assert.doesNotMatch(css,/Yaldane UI 2/)
  assert.match(room,/c\.fillText\(String\(label\),120,number\?23:33,210\)/)
  assert.match(room,/c\.fillText\('پلاک '\+Number\(number\)\.toLocaleString\('fa'\),120,47,210\)/)
})

test('finishing shader never copies bright scene text from neighboring pixels',async()=>{
  const {readFileSync}=await import('node:fs')
  const s=readFileSync(new URL('./lighting.js',import.meta.url),'utf8')
  const finish=s.slice(s.indexOf('export function finish('))
  const samples=[...finish.matchAll(/texture2D\s*\(\s*frame\s*,\s*([^)]*)\)/g)].map(m=>m[1].trim())
  assert.deepEqual(samples,['v'])
  assert.match(finish,/distanceAt\(v-offset\)/)
  assert.match(finish,/distanceAt\(v\+offset\)/)
  assert.doesNotMatch(finish,/glow\s*\+=|c\s*\+=\s*glow/)
  assert.match(finish,/shadeStrength\.value=outside\?\.78:1/)
  const room=readFileSync(new URL('./room.js',import.meta.url),'utf8')
  assert.match(room,/new T.MeshBasicMaterial\(\{map,transparent:false,depthTest:true,depthWrite:true\}\)/)
  assert.match(room,/map\.generateMipmaps=false/)
})


test('original style, responsive modal layout and touch targets remain intact',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const html=read('./index.html'),css=read('./style.css'),ui=read('./ui.js')
  assert.match(html,/@font-face\{font-family:title;src:url\(\/title\.woff2\)\}/)
  assert.match(css,/#411e32fa/)
  assert.match(css,/#c43451,#8f1638/)
  assert.match(html,/class="dialog-heading"/)
  assert.match(html,/class="dialog-actions"/)
  assert.match(css,/#gameDialogContent\{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto/)
  assert.match(css,/\.dialog-actions\{flex:none;display:flex/)
  assert.match(css,/\[hidden\]\{display:none!important\}/)
  assert.match(css,/--panel-height:calc\(var\(--ui-height\)/)
  assert.match(ui,/window\.visualViewport\?\.addEventListener\('resize',fitVisibleViewport\)/)
  assert.match(ui,/dialogContent\.scrollTop=0/)
  assert.match(ui,/if\(dialogSaving\)e\.preventDefault\(\)/)
  assert.doesNotMatch(html,/CITY TEST/)
})
test('dialog save disables duplicate submission and restores controls after failure',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const s=readFileSync(new URL('./ui.js',import.meta.url),'utf8')
  const src=s.slice(s.indexOf('let dialogRevision=0'),s.indexOf("$('#close').onclick"))
  const title={},content={},submit={},close={},alert={},form={},dialog={dataset:{},open:false,querySelector:()=>alert,showModal(){this.open=true},close(){this.open=false}}
  const ctx={dialog,dialogTitle:title,dialogContent:content,form,busy:false,doorRevision:0,$:id=>id==='#submit'?submit:close,unlockForUI(){},FormData:class{},sync:async()=>{},note(){}}
  runInNewContext(src,ctx)
  let calls=0,reject
  ctx.show('test','body','save',()=>{calls++;return new Promise((resolve,r)=>{reject=r})})
  const e={preventDefault(){}}
  const pending=form.onsubmit(e)
  assert.equal(submit.disabled,true);assert.equal(close.disabled,true)
  await form.onsubmit(e);assert.equal(calls,1)
  reject(Error('retry'));await pending
  assert.equal(dialog.open,true);assert.equal(submit.disabled,false);assert.equal(close.disabled,false);assert.equal(alert.textContent,'retry')
})

test('personal home light is local to the viewer and tracks world rebasing',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const m=read('./models.js'),r=read('./room.js'),streetSource=read('./street.js')
  assert.match(m,/shader\.uniforms\.ownHomeX=ownHomeX/)
  assert.match(m,/abs\(p\.x-ownHomeX\)/)
  assert.match(r,/layout\.origin\*10-offset:-1e8/)
  assert.match(r,/sign\(0,2\.78,\.53,name,house,id,own\)/)
  assert.match(r,/if\(own\)\{/)
  assert.match(streetSource,/own:Number\(id\)===data\.actor/)
  assert.doesNotMatch(read('./presence.js'),/ownHomeX/)
})
test('taxi preview uses exactly the controller route and bounded endpoints',async()=>{
  const {taxiPreview,taxiRoute}=await import('./city.js')
  for(const [a,b] of [[-40,20],[20,-40],[0,0],[-1000,1000]]){
    const p=taxiPreview(a,b,-54,104)
    assert.equal(p.distance,taxiRoute(p.from,p.to).length)
    assert.equal(p.seconds,Math.ceil(p.distance/10))
    assert.ok(p.from>=-53.35&&p.to<=103.35)
    assert.equal(p.points[0].x,p.from)
    assert.equal(p.points.at(-1).x,p.to)
  }
  assert.equal(taxiPreview(NaN,0,-10,10),null)
})
test('taxi phone has a separate selection and confirmation step, live route and responsive layout',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const h=read('./index.html'),u=read('./ui.js'),c=read('./style.css')
  for(const id of ['taxiQuick','taxiSearch','taxiRouteMap','taxiSelected','taxiConfirm','taxiDestinations'])assert.equal((h.match(new RegExp('id="'+id+'"','g'))||[]).length,1)
  assert.match(u,/button\.onclick=\(\)=>\{taxiSelection=c;refreshTaxiSelection\(\)\}/)
  assert.match(u,/if\(!taxiRequest\(taxiSelection\.id,taxiSelection\.name\)\)/)
  assert.match(u,/name\.textContent=c\.name/)
  assert.match(u,/drawTaxiPreview\(preview\)/)
  assert.match(c,/\.taxi-body\{display:grid/)
  assert.match(c,/\.taxi-shell\{display:flex;flex-direction:column;max-height:var\(--panel-height\)/)
})

test('authenticated player directory returns global current presence only, and never writes',async()=>{
  const {createHash}=await import('node:crypto')
  const token=crypto.randomUUID(),hash=createHash('sha256').update('Bearer '+token).digest('hex')
  const world=[],self=change(world,hash,'join',{name:'آوا'},false).data
  const other=change(world,'other-hash','join',{name:'کیان'},false).data
  const offline=change(world,'third-hash','join',{name:'باران'},false).data
  const now=Date.now(),rows=[{actor:other.actor,at:now-1000,x:9000,z:2,home:other.actor,voice:'private',messages:[{text:'secret'}]},{actor:offline.actor,at:now-13000}]
  const files=new Map([['village-v1.json',JSON.stringify(world)],['street-presence-v1.json',JSON.stringify(rows)]])
  let writes=0
  const handle=createHandler({read:async key=>files.has(key)?{stream:files.get(key),blob:{etag:'v1'}}:null,write:async()=>{writes++},wait:async()=>{}})
  async function call(key){
    const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    await handle({method:'POST',headers:{authorization:'Bearer '+key},body:{action:'playerDirectory'}},res)
    return res.code||res.body
  }
  assert.equal(await call(crypto.randomUUID()),403)
  const result=await call(token)
  assert.equal(result.total,3);assert.equal(result.onlineCount,1)
  assert.deepEqual(result.players[0],{actor:other.actor,name:'کیان',online:true})
  assert.equal(result.players.find(p=>p.actor===self.actor).online,false)
  assert.equal(result.players.find(p=>p.actor===offline.actor).online,false)
  for(const p of result.players)assert.deepEqual(Object.keys(p).sort(),['actor','name','online'])
  assert.equal(writes,0)
})
test('player menu refreshes only while visible, and taxi icons are local Lucide SVGs',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const u=read('./ui.js'),h=read('./index.html'),c=read('./style.css')
  assert.match(u,/api\('playerDirectory'\)/)
  assert.match(u,/!directoryVisible\(\)\|\|directoryLoading/)
  assert.match(u,/setInterval\(refreshDirectory,5000\)/)
  assert.match(u,/icon\.innerHTML=lucideIcons\[c\.icon\]/)
  assert.match(u,/ISC License/)
  assert.doesNotMatch(u,/icon:'[⌂◆✦]'/)
  assert.match(h,/id="playersMenu"/)
  assert.match(h,/id="playersOnlyOnline"/)
  assert.match(h,/id="playersRefresh"/)
  assert.match(c,/#menu\{padding-inline:max\(6\.5vw,var\(--ui-right\)\)/)
})

test('campfire flames, embers and smoke have stable finite bounded motion with growing fading puffs',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const source=readFileSync(new URL('./village.js',import.meta.url),'utf8')
  const ctx={}
  runInNewContext(source.replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.motion={campfireParticle,campfireFlicker}',ctx)
  const {campfireParticle:particle,campfireFlicker:flicker}=ctx.motion
  for(const seed of [-40,16.45,23.55]){
    for(const t of [0,.001,1,100,10000]){
      assert.ok(flicker(t,seed)>.75&&flicker(t,seed)<1.25)
      for(const [kind,count] of [['flame',44],['ember',32],['smoke',34]])for(let i=0;i<count;i++){
        const p=particle(kind,i,count,t,seed)
        assert.ok(Object.values(p).every(Number.isFinite))
        assert.ok(p.w>0&&p.h>0&&p.d>0&&p.y>0&&p.y<3.5)
        if(kind==='smoke')assert.ok(p.alpha>=0&&p.alpha<=1)
      }
    }
  }
  const young=particle('smoke',0,34,.5),old=particle('smoke',0,34,4)
  assert.ok(old.y>young.y&&old.w>young.w&&old.alpha<young.alpha)
  assert.notDeepEqual(particle('flame',1,32,1),particle('flame',1,32,2))
  assert.equal(particle('ember',0,32,0).w<.001,true)
})
test('both square fires and the camp use the same batched detailed fire and actual custom lighting',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const v=read('./village.js'),m=read('./models.js'),f=v.slice(v.indexOf('function campScene('),v.indexOf('export function landscape'))
  assert.match(v,/SQUARE_FIRES\.map\(camp=>campScene/)
  assert.match(v,/const fire=campScene\(land,\{x:c.x,z:c.z-2,kind:'rug',seats:\[\],large:true\}/)
  assert.match(f,/new T\.InstancedMesh\(hearthShape,hearthFire,flameCount\)/)
  assert.match(f,/new T\.InstancedMesh\(geometry,material,sparkCount\)/)
  assert.match(f,/mist\(root,smokeCount/)
  assert.match(f,/smoke\.count=t\?smokeCount:0/)
  assert.match(f,/large\?\(mobile\?22:34\):\(mobile\?14:22\)/)
  assert.match(f,/if\(!root\.visible\)return/)
  assert.match(m,/shader\.uniforms\.campLights=campLights/)
  assert.match(m,/campLights\[i\]\.w\*falloff/)
})

test('asphalt is batched, world-locked and continuous through streamed road tiles',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const {roadSamples,ROAD_STEP}=await import('./street.js')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const context={roadSamples,ROAD_STEP,snow:'#dce7ff'}
  runInNewContext(read('./village.js').replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.road=road',context)
  function draw(origin,left,right){
    const rows=[]
    context.road((...a)=>rows.push([Math.round((a[0]+origin)*1e9)/1e9,...a.slice(1)]),origin,left,right)
    return rows
  }
  for(const start of [-85,-5,75]){
    const a=draw(0,start,start+20)
    const b=[...draw(start+5,start,start+10),...draw(start+15,start+10,start+20)]
    assert.deepEqual(a,b)
    const asphalt=a.filter(x=>x[10]===true)
    assert.equal(asphalt.length,32)
    assert.ok(asphalt.every(x=>x[3]>=ROAD_STEP&&x[5]===4.95))
    for(let i=1;i<asphalt.length;i++)assert.equal(asphalt[i][0]-asphalt[i-1][0],ROAD_STEP)
    assert.ok(a.length<32*16)
  }
  const m=read('./models.js'),s=read('./lighting.js')
  assert.match(m,/batches\[glow\?1:isAsphalt\?2:0\]/)
  assert.match(m,/asphalt\.onBeforeCompile=shader=>compileSurface\(shader,true\)/)
  assert.match(s,/world\.xz\+vec2\(20\.-plaza,0\.\)/)
  assert.match(s,/#ifdef YALDA_ASPHALT/)
  assert.match(s,/fwidth\(p\)/)
})


test('winter snowfall remains bounded, varied and stable across world rebases',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const s=readFileSync(new URL('./village.js',import.meta.url),'utf8')
  const {COMMUNITY}=await import('./community.js')
  const ctx={COMMUNITY}
  runInNewContext(s.replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.pose=snowflakePose',ctx)
  const sizes=new Set()
  for(const px of [-10000000,-1000,0,1000,10000000])for(const time of [0,1.3,1e7]){
    for(let i=0;i<150;i++){
      const a=ctx.pose(i,time,px,8,px,{}),b=ctx.pose(i,time,px,8,px+10,{})
      assert.ok(Object.values(a).every(Number.isFinite))
      assert.ok(Math.abs(a.x)<=12.000001&&Math.abs(a.z-8)<=12.000001)
      assert.ok(a.y===-2||(a.y>=0&&a.y<10))
      assert.ok(a.size>=.014&&a.size<=.039)
      assert.ok(Math.abs(a.x-b.x-10)<1e-8)
      assert.equal(a.y,b.y);assert.equal(a.z,b.z)
      sizes.add(a.size)
    }
  }
  assert.ok(sizes.size>100)
  assert.match(s,/\?760:1480/)
  assert.match(s,/flakes\.instanceMatrix\.setUsage\(T\.DynamicDrawUsage\)/)
})
test('snow coverage is visibly increased without changing road width or hiding all asphalt',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const {roadSamples,ROAD_STEP}=await import('./street.js')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const s=read('./village.js'),ctx={roadSamples,ROAD_STEP,snow:'#dce7ff'}
  runInNewContext(s.replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.road=road',ctx)
  const rows=[]
  ctx.road((...a)=>rows.push(a),0,-75,75)
  const area=rows.filter(a=>a[1]>.044&&a[1]<.10&&['#dce7ff','#b9c9e5'].includes(a[6])).reduce((sum,a)=>sum+a[3]*a[5],0)
  assert.ok(area>60)
  assert.ok(area<150*4.95*.65)
  assert.equal(rows.filter(a=>a[10]===true).length,240)
  assert.ok(rows.length<240*16)
  const shader=read('./lighting.js')
  assert.match(shader,/float cover=smoothstep\(\.44,\.62,drift\+\.31\*edge-\.13\*track\)/)
  assert.match(shader,/return mix\(c,powder,packed\*\.95\)/)
  assert.match(shader,/snowGrit/)
})

test('chat messages are acknowledged once and rejected if rate limited',async()=>{
  const {updatePresence}=await import('./presence.js')
  const player={actor:101,name:'آوا'},pos={x:0,z:8,yaw:0}
  const id=crypto.randomUUID(),next=crypto.randomUUID()
  const a=updatePresence([],player,{...pos,chat:'سلام',chatId:id},50000)
  assert.deepEqual(a.chatAck,{id,accepted:true,at:50000})
  const b=updatePresence(a.rows,player,{...pos,chat:'سلام',chatId:id},50100)
  assert.deepEqual(b.chatAck,a.chatAck)
  assert.equal(b.rows[0].messages.length,1)
  const c=updatePresence(b.rows,player,{...pos,chat:'پیام دوم',chatId:next},50200)
  assert.equal(c.chatAck.accepted,false)
  const d=updatePresence(c.rows,player,{...pos,chat:'پیام دوم',chatId:next},51300)
  assert.equal(d.chatAck.accepted,true)
  assert.equal(d.rows[0].messages.length,2)
  assert.equal(updatePresence(d.rows,player,{...pos,home:101,z:2},52000).rows[0].messages.length,0)
})
test('browser history survives reads, deduplicates messages and is bounded per account',async()=>{
  const {mergeChatHistory,readChatHistory,saveChatHistory,CHAT_LIMIT}=await import('./chat-history.js')
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  const m={actor:101,scope:'street',at:1000,id:crypto.randomUUID(),name:'آوا',text:'سلام'}
  assert.equal(saveChatHistory(storage,'a',[m,m]).saved,true)
  assert.deepEqual(readChatHistory(storage,'a'),[m])
  assert.deepEqual(readChatHistory(storage,'b'),[])
  assert.equal(mergeChatHistory([m],[{...m,scope:101}]).length,2)
  assert.equal(mergeChatHistory([],Array.from({length:400},(_,i)=>({...m,id:undefined,at:i+1}))).length,CHAT_LIMIT)
  assert.equal(saveChatHistory({getItem:()=>null,setItem(){throw Error('quota')}},'a',[m]).saved,false)
})
test('chat uses a dedicated persistent modal and safe text rendering',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./index.html'),/id="chatPanel"/)
  assert.match(read('./index.html'),/id="chatInput"[^>]+maxlength="140"/)
  assert.match(read('./ui.js'),/body\.textContent=m\.text/)
  assert.match(read('./ui.js'),/data\.chatAck/)
  assert.match(read('./style.css'),/#chatPanel\[open\]\{visibility:visible\}/)
  assert.match(read('./build-live.js'),/'chat-history'/)
})

test('new camp chairs sit optimistically but keep server exclusivity and leave safely',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const r=readFileSync(new URL('./room.js',import.meta.url),'utf8')
  const u=readFileSync(new URL('./ui.js',import.meta.url),'utf8')
  const {COMPLEX,SQUARE_FIRES}=await import('./city.js')
  class Vector3{constructor(x,y,z){Object.assign(this,{x,y,z})}clone(){return new Vector3(this.x,this.y,this.z)}copy(v){Object.assign(this,v);return this}}
  const newSeat=COMPLEX.seats[0],oldSeat=SQUARE_FIRES[0].seats[0]
  const camera={position:new Vector3(newSeat.x+1,1.59,newSeat.z),userData:{},rotation:{set(){}}}
  const events=[],ctx={camera,offset:0,T:{Vector3},campSeat:id=>[newSeat,oldSeat].find(s=>s.id===id),outsidePosition:()=>({x:camera.position.x,z:camera.position.z}),seated:()=>!!camera.userData.seat,table:{},tea:{},delivery:{},snowPeers:[],document:{dispatchEvent:e=>events.push(e.type)},Event}
  runInNewContext(r.slice(r.indexOf('let pendingCampSeat=null'),r.indexOf('export function presencePosition')).replace(/export function /g,'function '),ctx)
  assert.equal(ctx.requestCampSeat(newSeat.id),true)
  assert.equal(camera.userData.seat.campSeat,newSeat.id)
  assert.equal(camera.position.x,newSeat.x)
  assert.deepEqual(events,['campSeatChanged'])
  assert.equal(ctx.confirmCampSeat(newSeat.id,newSeat.id),true)
  assert.equal(camera.userData.seat.optimistic,false)
  assert.equal(ctx.confirmCampSeat(newSeat.id,null),false)
  assert.equal(camera.userData.seat.leaving,true)
  delete camera.userData.seat
  camera.position=new Vector3(oldSeat.x+1,1.59,oldSeat.z)
  assert.equal(ctx.requestCampSeat(oldSeat.id),true)
  assert.equal(camera.userData.seat,undefined)
  assert.equal(ctx.confirmCampSeat(oldSeat.id,oldSeat.id),true)
  assert.match(u,/campSeatChanged',publishTaxi/)
  assert.match(u,/if\(isNew\)return note\('برای بلند شدن حرکت کن\.'\)/)
})
test('camp furniture is zone-specific and cables are sagging, continuous and anchored',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const {COMPLEX}=await import('./city.js')
  const v=readFileSync(new URL('./village.js',import.meta.url),'utf8')
  const r=readFileSync(new URL('./room.js',import.meta.url),'utf8')
  const context={wood:'#874035',dark:'#3b2030',gold:'#e49548',red:'#aa2138',snow:'#dce7ff',jewel:()=>{}}
  runInNewContext(v.slice(v.indexOf('export function campGarlandPoints'),v.indexOf('function complexCamp')).replace(/export function /g,'function '),context)
  const points=context.campGarlandPoints(-12.95,12.95,4.14,.70,24)
  assert.equal(points.length,25)
  assert.equal(points[0].x,-12.95);assert.equal(points.at(-1).x,12.95)
  assert.equal(points[0].y,4.14);assert.equal(points.at(-1).y,4.14)
  assert.ok(Math.abs(points[12].y-3.44)<1e-8)
  const shapes=new Map()
  for(const zone of new Set(COMPLEX.seats.map(s=>s.zone))){
    const parts=[]
    context.campChair((...args)=>parts.push(args),COMPLEX.seats.find(s=>s.zone===zone))
    assert.ok(parts.length>25)
    assert.ok(parts.every(p=>p.slice(0,6).every(Number.isFinite)))
    shapes.set(zone,JSON.stringify(parts))
  }
  assert.equal(new Set(shapes.values()).size,5)
  assert.match(v,/drawCampGarland\(b,-12\.95,12\.95,4\.14,1\.5/)
  assert.match(v,/for\(const x of \[-12\.95,12\.95\]\)block\(x,1\.5/)
  assert.match(v,/build\(target,b=>campChair\(b,s\)\)/)
  assert.match(r,/campEntranceSign\(campSign\)/)
  assert.match(r,/solid\(CAMP_AREA\.x\+x-offset,13\.1/)
})

test('mayor privilege is authenticated and never determined by request actor or name',async()=>{
  const {isMayor,mayorCommand,publicTown,mayorPublicMap,playerBlock}=await import('./mayor.js')
  const world=[{actor:101,hash:'owner',name:'سپهر',personal:true,inbox:[],sent:[]},{actor:102,hash:'other',name:'سپهر',personal:true,inbox:[],sent:[]},{actor:103,hash:'third',name:'آوا',personal:true,inbox:[],sent:[]}]
  const [a,b,c]=world,now=50000
  assert.ok(isMayor(a));assert.equal(isMayor(b),false);assert.equal(isMayor({...a,personal:false}),false)
  const run=(p,command,input={})=>mayorCommand(world,p,{command,requestId:crypto.randomUUID(),...input},now,()=>crypto.randomUUID())
  assert.equal(run(b,'weather',{value:'heavy',actor:101}),null)
  assert.equal(change(world,'other','mayorCommand',{command:'ban',target:101,actor:101},false,now),undefined)
  assert.ok(run(a,'powers',{powers:{speed:99,jump:-3,fly:true,altitude:100,invisible:true}}).save)
  assert.equal(a.townSettings.powers.speed,3);assert.equal(a.townSettings.powers.jump,1);assert.equal(a.townSettings.powers.altitude,7)
  assert.ok(run(a,'weather',{value:'heavy'}).save)
  assert.equal(publicTown(world,now).weather,'heavy')
  assert.equal(publicTown(world,now).powers,undefined)
  assert.ok(run(a,'clock',{value:120}).save)
  assert.equal(change(world,'other','state',{},false,now).data.ready,false)
  assert.ok(run(a,'gift',{target:102,gift:1}).save);assert.equal(b.inbox.length,1)
  assert.ok(run(a,'ban',{target:102,hours:2,reason:'تخلف'}).save)
  assert.equal(playerBlock(b,now).kind,'ban')
  assert.equal(change(world,'other','state',{},false,now).data.code,'TOWN_BLOCKED')
  assert.equal(run(a,'kick',{target:101,reason:'خود'}),null)
  assert.ok(run(a,'unban',{target:102}).save);assert.equal(playerBlock(b,now),null)
  const rows=[{actor:102,at:now,x:1,z:8,messages:['private'],voice:'private'},{actor:103,home:103,at:now,x:0,z:1},{actor:101,at:now,x:2,z:8,invisible:true}]
  assert.deepEqual(mayorPublicMap(world,rows,now),[{actor:102,name:'سپهر',x:1,z:8}])
  const id=crypto.randomUUID(),cmd={command:'gift',requestId:id,target:103,gift:0}
  assert.ok(mayorCommand(world,a,cmd,now,()=>crypto.randomUUID()).save)
  assert.equal(mayorCommand(world,a,cmd,now,()=>crypto.randomUUID()).save,false);assert.equal(c.inbox.length,1)
})
test('mayor map and moderation endpoints use authenticated stored accounts',async()=>{
  const {createHash}=await import('node:crypto')
  const a=crypto.randomUUID(),b=crypto.randomUUID(),hash=k=>createHash('sha256').update('Bearer '+k).digest('hex')
  const world=[{actor:101,name:'سپهر',personal:true,hash:hash(a),inbox:[],sent:[]},{actor:102,name:'آوا',personal:true,hash:hash(b),inbox:[],sent:[]}]
  const files=new Map([['village-v1.json',JSON.stringify(world)],['street-presence-v1.json','[]']])
  const handler=createHandler({read:async k=>files.has(k)?{stream:files.get(k),blob:{etag:'v1'}}:null,write:async(k,v)=>files.set(k,v)})
  async function call(token,body){
    const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    await handler({method:'POST',headers:{authorization:'Bearer '+token},body},res);return res
  }
  assert.equal((await call(b,{action:'mayorStatus',actor:101})).code,403)
  const status=await call(a,{action:'mayorStatus'})
  assert.equal(status.body.players.length,2);assert.ok(!JSON.stringify(status.body).includes(hash(a)))
  assert.equal((await call(a,{action:'mayorCommand',command:'kick',target:102,reason:'تست',requestId:crypto.randomUUID()})).body.ok,true)
  assert.equal((await call(b,{action:'presence',x:0,z:8,yaw:0})).code,403)
  assert.equal((await call(b,{action:'state'})).body.code,'TOWN_BLOCKED')
})
test('invisible mayor is omitted from peers and cannot transmit chat, voice or snowballs',async()=>{
  const {updatePresence}=await import('./presence.js')
  const pos={x:0,z:8,yaw:0},a={actor:101,name:'A',mayor:true,powers:{invisible:true,fly:true,altitude:4}},b={actor:102,name:'B'}
  const x=updatePresence([],a,{...pos,chat:'hidden',chatId:crypto.randomUUID(),voice:crypto.randomUUID()},1000)
  assert.equal(x.rows[0].invisible,true);assert.equal(x.rows[0].voice,null);assert.deepEqual(x.rows[0].messages,[])
  assert.equal(x.chatAck.accepted,false)
  assert.deepEqual(updatePresence(x.rows,b,pos,1100).players,[])
  const fake=updatePresence([],b,{...pos,invisible:true,mayor:true},1200)
  assert.equal(fake.rows[0].invisible,undefined)
})


test('municipal command acknowledgement contains immediately usable authoritative settings',()=>{
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,100000)?.data
  run('owner','join',{name:'سپهر'});run('guest','join',{name:'آوا'})
  const id=crypto.randomUUID(),powers={fly:true,speed:3,jump:2,altitude:5}
  const result=run('owner','mayorCommand',{command:'powers',requestId:id,powers})
  assert.equal(result.ok,true);assert.equal(result.municipal.powers.fly,true);assert.equal(result.municipal.powers.speed,3)
  assert.deepEqual(run('owner','state').mayorPowers,result.municipal.powers)
  assert.equal(run('guest','mayorCommand',{command:'powers',requestId:crypto.randomUUID(),powers}),undefined)
  const weather=run('owner','mayorCommand',{command:'weather',requestId:crypto.randomUUID(),value:'heavy'})
  assert.equal(weather.municipal.town.weather,'heavy');assert.equal(run('guest','state').town.weather,'heavy')
  assert.equal(run('owner','mayorCommand',{command:'powers',requestId:id,powers}).duplicate,true)
})


test('mayor motion powers are authoritative only in public space',async()=>{
  const {mayorMotion,normalizePowers}=await import('./mayor.js')
  const stored={fly:true,noclip:true,invisible:true,speed:3,jump:2.5,altitude:6,taxi:false}
  assert.deepEqual(mayorMotion({z:8},stored),normalizePowers(stored))
  assert.equal(mayorMotion({z:3.34},stored),null)
  assert.equal(mayorMotion({z:8},null),null)
  const normal={fly:false,speed:1,jump:1}
  assert.equal(mayorMotion({z:8},normal),normal)
})

test('mayor command API persists before acknowledgement and rehydrates from storage',async()=>{
  const {createHash}=await import('node:crypto')
  const token=crypto.randomUUID(),hash=createHash('sha256').update('Bearer '+token).digest('hex')
  let world=[{actor:101,name:'سپهر',personal:true,hash,inbox:[],sent:[]}],version=1,writes=0
  const read=async key=>key==='village-v1.json'?{blob:{etag:'W/"v'+version+'"'},stream:JSON.stringify(world)}:null
  const write=async(key,data,options)=>{
    assert.equal(key,'village-v1.json')
    assert.equal(options.ifMatch,'"v'+version+'"')
    world=JSON.parse(data);version++;writes++
  }
  const handler=createHandler({read,write,wait:async()=>{}})
  async function call(body){
    const res={code:200,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    await handler({method:'POST',headers:{authorization:'Bearer '+token},body},res)
    return res
  }
  const powers={fly:true,noclip:true,invisible:true,speed:3,jump:2,altitude:6,taxi:false}
  const command=await call({action:'mayorCommand',command:'powers',requestId:crypto.randomUUID(),powers})
  assert.equal(command.code,200);assert.equal(command.body.committed,true);assert.equal(writes,1)
  assert.deepEqual(world[0].townSettings.powers,powers)
  assert.equal(world[0].townSettings.revision,1)
  const status=await call({action:'mayorStatus'})
  assert.equal(status.body.revision,1);assert.deepEqual(status.body.powers,powers)
  assert.equal(status.body.audit.length,1)
  const state=await call({action:'state'})
  assert.deepEqual(state.body.mayorPowers,powers)
})

test('concurrent mayor commands preserve both settings and both audit entries',async()=>{
  const {createHash}=await import('node:crypto')
  const token=crypto.randomUUID(),hash=createHash('sha256').update('Bearer '+token).digest('hex')
  let world=[{actor:101,name:'سپهر',personal:true,hash,inbox:[],sent:[]}],version=1,initialReads=0,writes=0,conflicts=0,release
  const barrier=new Promise(resolve=>{release=resolve})
  const read=async key=>{
    if(key!=='village-v1.json')return null
    const snapshot={blob:{etag:'W/"v'+version+'"'},stream:JSON.stringify(world)}
    if(initialReads<2){initialReads++;if(initialReads===2)release();await barrier}
    return snapshot
  }
  const write=async(key,data,options)=>{
    if(options.ifMatch!=='"v'+version+'"'){conflicts++;const e=Error('ETag mismatch');e.name='BlobPreconditionFailedError';throw e}
    world=JSON.parse(data);version++;writes++
  }
  const handler=createHandler({read,write,wait:async()=>{}})
  async function call(body){
    const res={code:200,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    await handler({method:'POST',headers:{authorization:'Bearer '+token},body},res);return res
  }
  const [a,b]=await Promise.all([
    call({action:'mayorCommand',command:'powers',requestId:crypto.randomUUID(),powers:{speed:3,fly:true}}),
    call({action:'mayorCommand',command:'weather',requestId:crypto.randomUUID(),value:'heavy'})
  ])
  assert.equal(a.code,200);assert.equal(b.code,200)
  assert.equal(world[0].townSettings.powers.speed,3)
  assert.equal(world[0].townSettings.powers.fly,true)
  assert.equal(world[0].townSettings.weather,'heavy')
  assert.equal(world[0].townSettings.revision,2)
  assert.equal(world[0].townSettings.audit.length,2)
  assert.equal(writes,2);assert.equal(conflicts,1)
})

test('mayor API never acknowledges a command when persistent storage fails',async()=>{
  const {createHash}=await import('node:crypto')
  const token=crypto.randomUUID(),hash=createHash('sha256').update('Bearer '+token).digest('hex')
  const original=[{actor:101,name:'سپهر',personal:true,hash,inbox:[],sent:[]}]
  const handler=createHandler({read:async key=>key==='village-v1.json'?{blob:{etag:'"v1"'},stream:JSON.stringify(original)}:null,write:async()=>{throw Error('offline')}})
  const res={code:200,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
  await handler({method:'POST',headers:{authorization:'Bearer '+token},body:{action:'mayorCommand',command:'powers',requestId:crypto.randomUUID(),powers:{fly:true}}},res)
  assert.equal(res.code,503);assert.equal(res.body.code,'STORAGE_UNAVAILABLE')
  assert.equal(original[0].townSettings,undefined)
})


test('real mayor panel controls save automatically, refresh saves drafts, closing waits and reopening restores persisted powers',async()=>{
  const {mayorPanel}=await import('./mayor-panel.js')
  const {normalizePowers}=await import('./mayor.js')
  const {createHash}=await import('node:crypto')
  const token=crypto.randomUUID(),hash=createHash('sha256').update('Bearer '+token).digest('hex')
  let world=[{actor:101,name:'سپهر',personal:true,hash,inbox:[],sent:[]}],version=1,commands=0,fail=false,holdStatus=true,releaseStatus
  const handler=createHandler({
    read:async key=>key==='village-v1.json'?{stream:JSON.stringify(world),blob:{etag:'"v'+version+'"'}}:null,
    write:async(key,body)=>{if(fail)throw Error('offline');world=JSON.parse(body);version++},
    wait:async()=>{}
  })
  async function api(action,data={}){
    const res={code:200,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},end(){return this}}
    if(action==='mayorCommand')commands++
    await handler({method:'POST',headers:{authorization:'Bearer '+token},body:{...data,action}},res)
    if(action==='mayorStatus'&&holdStatus){holdStatus=false;await new Promise(r=>{releaseStatus=r})}
    if(res.code>=400)throw Error('storage error')
    return res.body
  }
  const nodes=new Map(),events={},oldDocument=globalThis.document,oldInterval=globalThis.setInterval
  function element(){return {value:'',checked:false,hidden:false,append(){},replaceChildren(){},setAttribute(){}}}
  const panel={...element(),open:false,querySelector(s){if(!nodes.has(s))nodes.set(s,element());return nodes.get(s)},querySelectorAll(){return []},
    showModal(){this.open=true},close(){this.open=false;events.close?.()},addEventListener(n,f){events[n]=f}}
  let current=await api('state'),applied
  globalThis.document={querySelector:s=>s==='#mayorPanel'?panel:null,createElement:element,createElementNS:element}
  globalThis.setInterval=()=>0
  try{
    const civic=mayorPanel({api,eligible:()=>true,teleport:()=>true,refreshState:async()=>{},applyState:m=>{applied=m;current={...current,mayorPowers:m.powers,town:m.town}},unlock(){},lock(){},titles:[],notify(){},callTaxi(){},currentState:()=>current})
    const q=s=>panel.querySelector(s)
    civic.open()
    q('#mpFly').checked=true;q('#mpFly').oninput();await q('#mpFly').onchange()
    assert.equal(world[0].townSettings.powers.fly,true)
    assert.equal(commands,1)
    // The delayed status was read before the write; it may not restore old powers.
    releaseStatus?.();await Promise.resolve();await Promise.resolve()
    q('#mpSpeed').value='3';q('#mpSpeed').oninput()
    await q('#mpRefresh').onclick()
    assert.equal(world[0].townSettings.powers.speed,3)
    q('#mpJump').value='2.5';q('#mpJump').oninput()
    await q('#mayorClose').onclick()
    assert.equal(panel.open,false)
    assert.equal(world[0].townSettings.powers.jump,2.5)
    assert.equal(applied.powers.jump,2.5)
    current=await api('state');civic.open()
    assert.equal(Number(q('#mpSpeed').value),3);assert.equal(q('#mpFly').checked,true)
    q('#mpAltitude').value='7';q('#mpAltitude').oninput()
    fail=true;await q('#mayorClose').onclick()
    assert.equal(panel.open,true);assert.equal(Number(q('#mpAltitude').value),7)
    assert.notEqual(world[0].townSettings.powers.altitude,7)
    fail=false;await q('#mayorClose').onclick()
    assert.equal(panel.open,false);assert.equal(world[0].townSettings.powers.altitude,7)
    current=await api('state');civic.open();await q('#mpReset').onclick()
    assert.deepEqual(world[0].townSettings.powers,normalizePowers())
    assert.deepEqual((await api('state')).mayorPowers,normalizePowers())
    assert.equal(world[0].townSettings.audit.length,5)
  }finally{globalThis.document=oldDocument;globalThis.setInterval=oldInterval}
})

test('municipal UI rejects stale responses after a newer server revision',async()=>{
  const {acceptsMunicipalRevision}=await import('./mayor-panel.js')
  assert.equal(acceptsMunicipalRevision(4,4),true)
  assert.equal(acceptsMunicipalRevision(4,5),true)
  assert.equal(acceptsMunicipalRevision(4,3),false)
  assert.equal(acceptsMunicipalRevision(4,undefined),false)
  assert.equal(acceptsMunicipalRevision(4,4.5),false)
})

test('owner doorway access works for new and distant plates without admitting other houses',async()=>{
  const {street,ownDoorNearby,doorwayPassage}=await import('./street.js')
  const homes=Object.fromEntries(Array.from({length:160},(_,i)=>[101+i,'خانه '+(101+i)]))
  for(const actor of [101,102,115,116,117,130,159,260]){
    const data={live:true,actor,home:actor,homes,themes:{},doors:{}}
    const layout=street(data),offset=layout.origin*10
    assert.equal(ownDoorNearby(layout,0,3.8,offset),true)
    assert.equal(ownDoorNearby(layout,0,2.2,offset),true)
    assert.equal(ownDoorNearby(layout,10,3.8,offset),false)
    assert.equal(ownDoorNearby(layout,0,8,offset),false)
    assert.equal(ownDoorNearby(street({...data,home:actor===101?102:101}),0,3.8,offset),false)
    assert.equal(doorwayPassage(0,3,true),true)
    assert.equal(doorwayPassage(0,3,false),false)
    assert.equal(doorwayPassage(.8,3,true),false)
  }
})


test('safe interior recovery is owner-only and avoids doorway clipping',async()=>{
  const {street,ownInteriorSpawn,retreatFromClosedDoor}=await import('./street.js')
  const homes={101:'سپهر',117:'آوا',160:'کیان'}
  for(const actor of [101,117,160]){
    const layout=street({live:true,actor,home:actor,homes,themes:{}})
    assert.deepEqual(ownInteriorSpawn(layout,layout.homeAt*10),{x:0,y:1.59,z:2.1})
    const guest=street({live:true,actor,home:actor===101?117:101,homes,themes:{}})
    assert.equal(ownInteriorSpawn(guest,guest.homeAt*10),null)
  }
  assert.deepEqual(retreatFromClosedDoor(.4,2.9),{x:0,z:2.48})
  assert.deepEqual(retreatFromClosedDoor(-.4,3.2),{x:0,z:3.72})
  assert.equal(retreatFromClosedDoor(2,3),null)
  assert.equal(retreatFromClosedDoor(0,2.1),null)
})


test('interaction UI applies confirmed gifts locally and queues door changes without blocking input',async()=>{
  const {readFileSync}=await import('node:fs')
  const source=readFileSync(new URL('./ui.js',import.meta.url),'utf8')
  assert.ok(source.includes('patchInbox(id,{opened:1})'))
  assert.ok(source.includes('patchInbox(id,{opened:old})'))
  assert.ok(source.includes('while(desiredDoor!==null'))
  assert.ok(source.includes('desiredDoor=open'))
  assert.ok(source.includes('delivery.update(state);inventory()'))
})


test('expanded emote catalog is validated and replicated with distinct avatar poses',async()=>{
  const {EMOTES,extraEmotePose}=await import('./street.js')
  const {updatePresence}=await import('./presence.js')
  assert.equal(Object.keys(EMOTES).length,17)
  const distinct=new Set()
  for(const kind of Object.keys(EMOTES)){
    const a=updatePresence([],{actor:1,name:'A'},{x:0,z:6,yaw:0,emote:kind},10000)
    assert.equal(a.rows[0].emote.kind,kind)
    const b=updatePresence(a.rows,{actor:2,name:'B'},{x:0,z:6,yaw:0},11000)
    assert.equal(b.players[0].emote.kind,kind)
    const poses=[.3,1.1,2.7].map(t=>extraEmotePose(kind,t))
    if(poses[0]){distinct.add(JSON.stringify(poses));assert.equal(extraEmotePose(kind,1,true).lift,0);assert.equal(extraEmotePose(kind,1,true).leg,0)}
  }
  assert.equal(distinct.size,12)
  const hidden=updatePresence([],{actor:1,name:'A',mayor:true,powers:{invisible:true}},{x:0,z:6,yaw:0,emote:'heart'},10000)
  assert.equal(hidden.rows[0].emote,undefined)
  for(const kind of ['__proto__','constructor','invalid'])assert.equal(updatePresence([],{actor:1,name:'A'},{x:0,z:6,yaw:0,emote:kind},10000).rows[0].emote,undefined)
})


test('all emotes use unique vector icons and plain text labels',async()=>{
  const {EMOTES}=await import('./street.js')
  const {readFileSync}=await import('node:fs')
  const source=readFileSync(new URL('./ui.js',import.meta.url),'utf8')
  const match=source.match(/const emoteIcons=Object\.freeze\(([^\n]+)\)/)
  assert.ok(match)
  const icons=JSON.parse(match[1])
  assert.deepEqual(Object.keys(icons).sort(),Object.keys(EMOTES).sort())
  assert.equal(new Set(Object.values(icons)).size,17)
  for(const [id,label] of Object.entries(EMOTES)){assert.match(icons[id],/<(?:path|circle) /);assert.doesNotMatch(label,/\p{Extended_Pictographic}/u)}
  assert.ok(source.includes('emoteIcon(id)'))
})


test('original wardrobe restores all 45 looks and persists only authenticated selections',async()=>{
  const {appearance,validLook}=await import('./appearance.js')
  const world=[]
  const run=(hash,action,input={})=>change(world,hash,action,input,false,100000)?.data
  const a=run('a','join',{name:'آوا'}),b=run('b','join',{name:'کیان'})
  assert.equal(a.look,a.actor%5)
  assert.equal(new Set(Array.from({length:45},(_,look)=>JSON.stringify(appearance({actor:101,look})))).size,45)
  assert.equal(appearance({actor:101,look:22}).hat,1)
  assert.equal(run('a','look',{look:22,actor:b.actor}).look,22)
  assert.equal(run('a','state').look,22)
  assert.equal(run('b','state').look,b.look)
  for(const look of [-1,45,2.1,'22',null]){assert.equal(validLook(look),false);assert.equal(run('a','look',{look}),undefined)}
  assert.equal(run('a','avatar',{avatar:{coat:1}}),undefined)
  const legacy=world[0];legacy.avatar={coat:7};assert.equal(run('a','state').look,22)
  run('a','look',{look:30});assert.equal(legacy.avatar,undefined)
  assert.equal(run('a','state').look,30)
})
test('restored closet uses original 3D geometry and three original hat choices',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const people=read('./people.js'),ui=read('./ui.js')
  assert.ok(people.includes("['منگوله','گربه‌ای','گوش‌دار']"))
  assert.ok(people.includes('b(s*.175,.43,0,.075,.05,.12,coat)'))
  assert.ok(people.includes('b(s*.30,.055,0,.025,.104,.104,gold,0,0,.785)'))
  assert.ok(people.includes('new T.WebGLRenderer({alpha:true,antialias:true})'))
  assert.ok(ui.includes("api('look',{look})"))
  assert.ok(!ui.includes('avatar-editor'))
  assert.ok(read('./build-live.js').includes("'appearance'"))
})

test('remote player snapshots interpolate continuously at irregular arrival intervals',async()=>{
  const {remotePosition,remoteSnapshot,remoteYaw}=await import('./remote-motion.js')
  let track=remoteSnapshot(null,{x:0,z:8,at:1000},0)
  track=remoteSnapshot(track,{x:5,z:8,at:2000},1000)
  assert.deepEqual(remotePosition(track,1000),{x:0,z:8})
  assert.ok(remotePosition(track,1450).x>2&&remotePosition(track,1450).x<3)
  const before=remotePosition(track,1500)
  track=remoteSnapshot(track,{x:12,z:8,at:2600},1500)
  assert.deepEqual(remotePosition(track,1500),before)
  assert.equal(remotePosition(track,9000).x,12)
  assert.equal(remoteSnapshot(track,{x:4,z:8,at:2100},9500),track)
  const fast=remoteSnapshot(track,{x:27,z:8,at:3600},2500)
  assert.equal(fast.duration,850)
  const teleport=remoteSnapshot(fast,{x:100,z:8,at:4500},3400)
  assert.equal(teleport.duration,0)
  assert.equal(remotePosition(teleport,3400).x,100)
  assert.equal(remoteSnapshot(teleport,{x:0,z:2,at:4600,home:101},3500).duration,0)
  assert.ok(remoteYaw(Math.PI-.1,-Math.PI+.1,.1)>Math.PI-.1)
})
test('remote presence keeps network smoothing independent of rebase and failed polls',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./build-live.js'),/remote-motion/)
  assert.match(read('./room.js'),/people\.rebase\(delta\)/)
  assert.match(read('./people.js'),/remotePosition\(p\.track,now\)/)
  assert.match(read('./ui.js'),/transport\?\.ready\(\)\?700:900/)
  assert.doesNotMatch(read('./ui.js'),/cancelUnconfirmedCampSeat\(\);clearStreet\(\)/)
  const {updatePresence}=await import('./presence.js')
  const a={actor:1,name:'A'},b={actor:2,name:'B'}
  const world=updatePresence([],a,{x:0,z:8,yaw:0},1000).rows
  assert.equal(updatePresence(world,b,{x:45,z:8,yaw:0},1100).players.length,1)
  assert.equal(updatePresence(world,b,{x:49,z:8,yaw:0},1100).players.length,0)
})

test('presence websocket transport falls back while opening, reports roundtrip, reconnects without duplicating requests',async()=>{
  const {presenceTransport,connectionQuality}=await import('./live-connection.js')
  let clock=0,events=[],sockets=[]
  class MockSocket{
    constructor(){this.readyState=0;sockets.push(this)}
    send(value){this.frame=JSON.parse(value)}
    close(){this.readyState=3}
  }
  const link=presenceTransport({url:'wss://game.invalid/api/live',Socket:MockSocket,now:()=>clock,onStatus:s=>events.push(s)})
  assert.equal(link.request({x:1},'key'),null)
  const ws=sockets[0];ws.readyState=1;ws.onopen()
  const pending=link.request({x:2},'key')
  assert.equal(ws.frame.packet.x,2)
  assert.equal(link.request({x:3},'key'),null)
  clock=120;ws.onmessage({data:JSON.stringify({id:ws.frame.id,status:200,body:{players:[]}})})
  assert.deepEqual((await pending).body.players,[])
  assert.deepEqual(events.at(-1),{kind:'socket',ms:120,quality:'good'})
  ws.onclose();assert.equal(link.request({},'key'),null)
  clock=1500;assert.equal(link.request({},'key'),null);assert.equal(sockets.length,2)
  sockets[1].onclose();link.close()
  assert.equal(connectionQuality(1000),'poor')
})

test('remote breath, footsteps and wind keep the previous visual and audio budgets',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./people.js'),/breath\.count=puffCount/)
  assert.match(read('./people.js'),/puffCount<80/)
  assert.match(read('./ui.js'),/remoteAudio\.play/)
  assert.match(read('./sounds.js'),/createStereoPanner/)
  assert.match(read('./village.js'),/windStrength/)
  assert.match(read('./api/live.js'),/action:'presence'/)
  assert.match(read('./api/live.js'),/maxPayload:96\*1024/)
})

test('two-player gestures require an actual nearby visible invitation and recipient consent',async()=>{
  const {updatePresence}=await import('./presence.js')
  const a={actor:101,name:'A'},b={actor:102,name:'B'},c={actor:103,name:'C'}
  const pos={x:20,z:8,yaw:0},id=crypto.randomUUID()
  let rows=updatePresence([],b,{...pos,x:21},1000).rows
  rows=updatePresence(rows,c,{...pos,x:21.5},1100).rows
  let response=updatePresence(rows,a,{...pos,pairInvite:{id,to:102,kind:'hug'}},1200)
  assert.equal(response.pairAck.ok,true);rows=response.rows
  assert.equal(updatePresence(rows,c,pos,1300).players.find(p=>p.actor===101).pairInvite,undefined)
  const forged=updatePresence(rows,c,{...pos,pairReply:{id,from:101,accept:true}},1400)
  assert.equal(forged.pairAck.ok,false)
  const view=updatePresence(rows,b,{...pos,x:21},1500)
  assert.equal(view.players.find(p=>p.actor===101).pairInvite.id,id)
  assert.equal(view.selfPair,undefined)
  const accepted=updatePresence(view.rows,b,{...pos,x:21,pairReply:{id,from:101,accept:true}},1600)
  assert.equal(accepted.pairAck.accepted,true)
  assert.equal(accepted.rows.find(p=>p.actor===101).pair.with,102)
  assert.equal(accepted.selfPair.with,101)
  assert.equal(accepted.players.find(p=>p.actor===101).pair.kind,'hug')
  assert.equal(updatePresence(accepted.rows,b,{...pos,x:35},1700).selfPair,undefined)
  const far=updatePresence(rows,b,{...pos,x:35,pairReply:{id,from:101,accept:true}},1700)
  assert.equal(far.pairAck.ok,false)
})

test('live WebSocket server accepts only presence frames and returns authoritative status',async()=>{
  const {createLiveServer}=await import('./api/live.js')
  const {WebSocket}=await import('ws')
  const {once}=await import('node:events')
  const seen=[]
  const server=createLiveServer(async(req,res)=>{seen.push(req.body);res.status(403).json({code:'TOWN_BLOCKED'})})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/api/live',{origin:'https://yaldane.ir'})
  try{
    await once(ws,'open')
    const result=once(ws,'message'),closed=once(ws,'close')
    ws.send(JSON.stringify({id:1,key:crypto.randomUUID(),packet:{action:'mayorCommand',x:20,z:8,yaw:0}}))
    const [data]=await result
    assert.deepEqual(JSON.parse(data.toString()),{id:1,status:403,body:{code:'TOWN_BLOCKED'}})
    assert.equal(seen[0].action,'presence')
    await closed
  }finally{ws.terminate();await new Promise(resolve=>server.close(resolve))}
})
test('paired gesture UI and group photo capture are wired without changing player location',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./ui.js'),/pairAccept.*replyPair\(true\)/)
  assert.match(read('./ui.js'),/captureGroupPhoto\(\)/)
  assert.match(read('./room.js'),/snapshot\.toBlob/)
  assert.match(read('./room.js'),/drawWorld\(prefs\.quality,photoCamera\)/)
  assert.doesNotMatch(read('./room.js'),/const office=group|mayorOffice/)
  assert.match(read('./people.js'),/p\.pair\.kind==='hug'/)
})

test('snow footprints are bounded, world-locked and expire without a server write',async()=>{
  const {readFileSync}=await import('node:fs')
  const r=readFileSync(new URL('./room.js',import.meta.url),'utf8')
  assert.match(r,/footprintMarks\.length>160/)
  assert.match(r,/until:performance\.now\(\)\+24000/)
  assert.match(r,/m\.x-offset/)
  assert.match(r,/Math\.abs\(z-roadCenter\(x\)\)<2\.15/)
  assert.match(r,/tickFootprints\(\)/)
})

test('group photo orbit is bounded, reversible and never crosses camera-only obstacles',async()=>{
  const {photoOrbit,photoCameraPose,initialPhotoOrbit}=await import('./photo-orbit.js')
  const anchor={x:20,y:1.24,z:8}
  const before=JSON.stringify(anchor)
  const base=photoOrbit({yaw:0,pitch:.1,distance:4})
  const pose=photoCameraPose(anchor,base,()=>true)
  assert.ok(pose.z>11.8);assert.equal(pose.distance,4)
  const turned=photoOrbit(base,{yaw:Math.PI,pitch:9,distance:100})
  assert.equal(turned.distance,6.5);assert.equal(turned.pitch,.85)
  assert.ok(photoCameraPose(anchor,turned,()=>true).z<8)
  const allowed=p=>p.z<9
  assert.ok(photoCameraPose(anchor,base,allowed).z<9)
  assert.ok(photoCameraPose(anchor,initialPhotoOrbit(anchor,Math.PI,allowed),allowed).distance>=2.6)
  assert.equal(JSON.stringify(anchor),before)
})

test('camera mode has live controls and the mayor shortcut checks authenticated actor and role',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const u=read('./ui.js'),h=read('./index.html'),r=read('./room.js'),c=read('./controls.js')
  for(const id of ['photoMode','photoView','photoShutter','photoZoom','photoExit'])assert.match(h,new RegExp('id="'+id+'"'))
  assert.match(u,/photoView\.onpointermove/);assert.match(u,/photoShutter\.onclick=async/)
  assert.match(r,/const photoCamera=new T\.PerspectiveCamera/);assert.match(c,/photoActive\(\)\|\|paused\(\)\|\|modal\(\)/)
  assert.doesNotMatch(read('./mayor-panel.js'),/data-go="31\.7,9\.1"/)
  const src=u.slice(u.indexOf("// The server-authenticated mayor flag"),u.indexOf("async function updateSquareMusic"))
  let handler,opened=0,prevented=0
  const ctx={window:{addEventListener:(name,fn)=>handler=fn},touch:false,hosted:true,state:{actor:102,mayor:true},document:{querySelector:()=>null},$:()=>({hidden:true}),delivery:{placing:false},civicPanel:{open(){opened++}}}
  runInNewContext(src,ctx)
  const event={code:'KeyC',preventDefault(){prevented++}}
  handler(event);assert.equal(opened,0)
  ctx.state={actor:101,mayor:false};handler(event);assert.equal(opened,0)
  ctx.state={actor:101,mayor:true};handler(event);assert.equal(opened,1);assert.equal(prevented,1)
  handler({...event,target:{tagName:'INPUT'}});handler({...event,ctrlKey:true});assert.equal(opened,1)
})

test('photo mode refuses a view too close to the avatar and does not raycast every frame',async()=>{
 const {readFileSync}=await import('node:fs')
 const r=readFileSync(new URL('./room.js',import.meta.url),'utf8')
 assert.match(r,/if\(pose\.distance>=1\.15\)Object\.assign\(photoSession/)
 assert.match(r,/const pose=session\.pose/)
})

import {validateItems,moveItem,removeItem,readLayout,floorBounds} from './home-layout.js'
test('home customization owner only, persistent and guest readable without leaking private layout',()=>{
  const world=[],now=1000
  const call=(hash,action,input={},insideOwn=false)=>change(world,hash,action,input,false,now,{insideOwn})?.data
  const owner=call('layout-owner','join',{name:'آوا'}),guest=call('layout-guest','join',{name:'کیان'})
  const items=[{id:'t',kind:'table',slot:'back-right',rotation:0},{id:'p',kind:'pomegranate',slot:'top-back-right',rotation:0}]
  const request={home:owner.actor,revision:0,items}
  assert.equal(call('layout-guest','saveHomeLayout',request,true),undefined)
  assert.equal(call('layout-owner','saveHomeLayout',request,false),undefined)
  const before=structuredClone(world[0])
  assert.equal(call('layout-owner','saveHomeLayout',request,true).layout.revision,1)
  const {homeLayout,...rest}=world[0];assert.deepEqual(rest,before)
  assert.deepEqual(call('layout-owner','state').homeLayout.items,items)
  assert.equal(call('layout-guest','state').homeLayout.items.length,0)
  assert.equal(call('layout-guest','state',{home:owner.actor,enter:true}).error,'در خانه بسته است.')
  call('layout-owner','doorState',{open:true})
  assert.deepEqual(call('layout-guest','state',{home:owner.actor,enter:true}).homeLayout.items,items)
  assert.equal(call('layout-guest','saveHomeLayout',{...request,home:guest.actor},true),undefined)
  const restored=JSON.parse(JSON.stringify(world))
  assert.deepEqual(change(restored,'layout-owner','state',{},false,now).data.homeLayout.items,items)
  assert.equal(call('layout-owner','saveHomeLayout',request,true).code,'LAYOUT_CONFLICT')
  assert.equal(world[0].homeLayout.revision,1)
})
test('home placement rejects arbitrary coordinates, occupied or unsupported slots; move and removal preserve table dependencies',()=>{
  const table={id:'t',kind:'table',slot:'back-right',rotation:0}
  const decor={id:'d',kind:'lantern',slot:'top-back-right',rotation:0}
  assert.equal(validateItems([{...table,slot:'outside'}]),null)
  assert.equal(validateItems([{...table,rotation:9}]),null)
  assert.equal(validateItems([table,{...table,id:'t2'}]),null)
  assert.equal(validateItems([decor]),null)
  assert.equal(validateItems([{...table,kind:'__proto__'}]),null)
  assert.deepEqual(validateItems([table,decor]),[table,decor])
  const moved=moveItem([table,decor],'t','front-right')
  assert.equal(moved[1].slot,'top-front-right')
  assert.equal(removeItem(moved,'t').length,0)
  assert.deepEqual(readLayout(null),{version:1,revision:0,items:[]})
  assert.equal(floorBounds(moved).length,1)
})

test('layout HTTP save requires recent owner presence; concurrent revision cannot overwrite committed layout',async()=>{
  const {createHash}=await import('node:crypto')
  const key='00000000-0000-4000-8000-000000000023',auth='Bearer '+key
  const hash=createHash('sha256').update(auth).digest('hex')
  let world=[],version=1,writes=0,rows=[]
  const actor=change(world,hash,'join',{name:'آوا'},false).data.actor
  const item={id:'p',kind:'plant',slot:'back-right',rotation:0}
  const other={id:'l',kind:'lamp',slot:'front-right',rotation:0}
  const read=async path=>({blob:{etag:'"v'+version+'"'},stream:JSON.stringify(path==='street-presence-v1.json'?rows:world)})
  const write=async(path,body,opt)=>{
    assert.equal(path,'village-v1.json')
    writes++
    if(writes===1){
      change(world,hash,'saveHomeLayout',{home:actor,revision:0,items:[other]},false,Date.now(),{insideOwn:true})
      version++
      const err=new Error('ETag mismatch');err.name='BlobPreconditionFailedError';throw err
    }
    assert.equal(opt.ifMatch,'"v'+version+'"')
    world=JSON.parse(body);version++
  }
  const handle=createHandler({read,write,wait:async()=>{}})
  const run=async body=>{const res={code:200,setHeader(){},status(c){this.code=c;return this},json(v){this.body=v;return this},end(){return this}};await handle({method:'POST',headers:{authorization:auth},body},res);return res}
  const request={action:'saveHomeLayout',home:actor,revision:0,items:[item]}
  assert.equal((await run(request)).code,403)
  rows=[{actor,home:actor,x:0,z:1.5,at:Date.now()}]
  const result=await run(request)
  assert.equal(result.body.code,'LAYOUT_CONFLICT')
  assert.equal(writes,1)
  assert.deepEqual(world[0].homeLayout.items,[other])
  const saved=await run({...request,revision:1})
  assert.equal(saved.body.layout.revision,2)
  assert.deepEqual((await run({action:'state'})).body.homeLayout.items,[item])
})

test('home editor trigger is independent of hidden gift footer and has desktop shortcut',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const html=read('./index.html'),css=read('./style.css'),controls=read('./controls.js')
  assert.match(html,/<\/footer>\s*<button id="homeEdit"/)
  assert.doesNotMatch(html,/<footer>[^]*?id="homeEdit"[^]*?<\/footer>/)
  assert.match(css,/#homeEdit\{position:fixed/)
  assert.match(controls,/KeyZ:'#homeEdit'/)
  assert.match(html,/<dt><kbd>Z<\/kbd><\/dt><dd>شخصی‌سازی/)
  assert.doesNotMatch(controls,/KeyC:'#homeEdit'/)
})

test('expanded furniture catalog stays compatible with existing layouts and secure slot validation',async()=>{
  const {FURNITURE}=await import('./home-layout.js')
  assert.equal(Object.keys(FURNITURE).length,18)
  for(const kind of ['rug-teal','chair-rose','lamp-blue','plant-flower','basket','books','candle','frame-flower','clock','cushion']){
    const zone=FURNITURE[kind].zone,slot={floor:'front-right',rug:'rug-front',surface:'top-back-right',wall:'wall-left'}[zone]
    const item={id:'new',kind,slot,rotation:0}
    const items=zone==='surface'?[{id:'table',kind:'table',slot:'back-right',rotation:0},item]:[item]
    assert.ok(validateItems(items),kind)
    assert.equal(validateItems([{...item,slot:'outside'}]),null)
  }
})
test('home studio has a real Three.js cutaway, model previews, direct selection and responsive fallback',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  const h=read('./index.html'),p=read('./home-preview.js'),e=read('./home-editor.js'),c=read('./style.css')
  for(const id of ['homeCanvas','homeHotspots','homeCards','homeViewTop','homePlan'])assert.ok(h.includes('id="'+id+'"'))
  assert.match(p,/new T\.WebGLRenderer/);assert.match(p,/furnish\(room,\(\)=>\{\},true\)/)
  assert.match(p,/renderHomeDecor\(decor,items\)/);assert.match(p,/raycaster\.ray\.intersectBox/)
  assert.match(p,/renderer\.dispose\(\)/);assert.match(e,/if\(view\)view\.setLayout/)
  assert.match(c,/#homeCanvas\{position:absolute/);assert.match(read('./build-live.js'),/'home-preview'/)
})

test('sixteen house themes retain legacy ids and validate authenticated persistent changes',async()=>{
  const {HOME_THEMES,validHomeTheme}=await import('./home-themes.js')
  assert.equal(HOME_THEMES.length,16)
  assert.deepEqual(HOME_THEMES.slice(0,4).map(t=>t.palette),[["#ac223c","#246b72","#974839","#80392e"],["#0c898d","#d8963f","#36636b","#4a383c"],["#525097","#24a79e","#614061","#432e51"],["#b95626","#46745b","#be7041","#834330"]])
  assert.equal(new Set(HOME_THEMES.map(t=>t.name)).size,16)
  assert.equal(new Set(HOME_THEMES.map(t=>t.palette.join(','))).size,16)
  const world=[],run=(hash,action,input={})=>change(world,hash,action,input,false,1000)?.data
  const owner=run('owner-theme','join',{name:'آوا'}),guest=run('guest-theme','join',{name:'کیان'})
  for(const t of HOME_THEMES){
    assert.ok(validHomeTheme(t.id));assert.equal(t.palette.length,4)
    for(const c of t.palette)assert.match(c,/^#[a-f0-9]{6}$/)
    assert.ok(run('owner-theme','theme',{theme:t.id}))
    assert.equal(run('guest-theme','state').themes[owner.actor],t.id)
  }
  for(const theme of [-1,16,1.5,'1',null,{},'__proto__'])assert.equal(run('owner-theme','theme',{theme}),undefined)
  assert.equal(run('unknown','theme',{theme:1}),undefined)
  assert.equal(run('owner-theme','state').themes[owner.actor],15)
  assert.equal(run('owner-theme','state').themes[guest.actor],0)
  assert.equal(change(JSON.parse(JSON.stringify(world)),'owner-theme','state',{},false,1000).data.themes[owner.actor],15)
})
test('theme showroom and three dimensional studio share the same palette registry',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./ui.js'),/HOME_THEMES\.map/)
  assert.match(read('./winter.js'),/homeTheme\(theme\)\.palette/)
  assert.match(read('./home-preview.js'),/paint\(room,theme\)/)
  assert.match(read('./home-editor.js'),/theme:state\.themes/)
  assert.match(read('./build-live.js'),/'home-themes'/)
  assert.match(read('./server.js'),/validHomeTheme\(input\.theme\)/)
})

test('community hall occupies four decorative plots without changing any account addresses',async()=>{
  const {COMMUNITY,communityPlot,communityWalkable,communityFloorAllowed,communityFloorHeight,COMMUNITY_SEATS,nearCommunityLift}=await import('./community.js')
  const {lot,outdoorWalkable}=await import('./street.js')
  assert.deepEqual(Array.from({length:9},(_,i)=>i).filter(communityPlot),[4,5,6,7])
  assert.equal(lot(8),4);assert.equal(lot(14),7)
  for(let z=12;z<=25;z+=.1)assert.ok(communityWalkable(55,z,0),String(z))
  assert.equal(communityWalkable(45,16,0),false)
  assert.ok(outdoorWalkable(55,24));assert.ok(nearCommunityLift(55,25.9))
  assert.equal(communityFloorHeight(2),6.8)
  assert.ok(communityFloorAllowed(45,20,2));assert.equal(communityFloorAllowed(68,26,1),false);assert.ok(communityFloorAllowed(68,26,1,true))
  assert.equal(communityWalkable(55,15,2),false);assert.equal(communityWalkable(72,24,2),false)
  assert.ok(COMMUNITY_SEATS.length>=40)
})
test('community presence isolates floors, rejects non-mayor office and allows exclusive hall chairs',async()=>{
  const {COMMUNITY_SEATS}=await import('./community.js'),{updatePresence}=await import('./presence.js')
  const a={actor:101,name:'A',mayor:true},b={actor:102,name:'B'},c={actor:103,name:'C'}
  const pos={x:55,z:25,yaw:0},first=updatePresence([],a,{...pos,communityFloor:1},1000)
  const second=updatePresence(first.rows,b,{...pos,communityFloor:0},1100)
  assert.equal(second.players.length,0)
  assert.equal(updatePresence(second.rows,b,{x:68,z:26,yaw:0,communityFloor:1},1200),undefined)
  assert.equal(updatePresence(second.rows,b,{...pos,communityFloor:3},1200),undefined)
  assert.equal(updatePresence(second.rows,c,{...pos,communityFloor:1},1200).players[0].actor,101)
  const s=COMMUNITY_SEATS[0],packet={x:s.x,z:s.z,yaw:s.yaw,communityFloor:0,campSeat:s.id}
  const seat=updatePresence([],b,packet,1300)
  assert.equal(seat.campSeat,s.id)
  assert.equal(updatePresence(seat.rows,c,packet,1400).campSeat,null)
})

test('community chat history preserves separate floors without accepting unknown scopes',async()=>{
  const {mergeChatHistory}=await import('./chat-history.js')
  const entry={actor:101,name:'A',text:'سلام',at:1000}
  assert.deepEqual(mergeChatHistory([],['community:0','community:1','community:2','community:3','office'].map(scope=>({...entry,scope}))).map(m=>m.scope),['community:0','community:1','community:2'])
})
test('community hall is integrated into the decorative frontage, not a separate mayor building',async()=>{
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./village.js'),/communityPlot\(i\)\)continue/)
  assert.match(read('./village.js'),/communityBuilding\(land\)/)
  assert.match(read('./community-building.js'),/communityMayor/)
  assert.match(read('./room.js'),/for\(const r of COMMUNITY_ROOMS\)/)
  const {COMMUNITY_ROOMS}=await import('./community.js')
  assert.ok(COMMUNITY_ROOMS.some(r=>r.id==='mayor'&&r.name==='دفتر شهردار'))
  assert.match(read('./ui.js'),/communityGoFloor\(Number/)
})

test('community rooms have real walls, open doorways, independent furnishings and navigable routes',async()=>{
  const {COMMUNITY_ROOMS,COMMUNITY_WALLS,COMMUNITY_SOLIDS,communityRoomAt,communityWalkable}=await import('./community.js')
  assert.equal(COMMUNITY_ROOMS.length,8)
  assert.equal(new Set(COMMUNITY_ROOMS.map(r=>r.colors.join(','))).size,8)
  for(const r of COMMUNITY_ROOMS){
    assert.equal(communityRoomAt(r.x,r.z,r.floor).id,r.id)
    assert.ok(communityWalkable(r.doorX,r.doorZ,r.floor,true),r.id+' doorway')
    assert.equal(communityWalkable(r.doorX,r.doorZ-2,r.floor,true),false,r.id+' partition')
    assert.ok(COMMUNITY_SOLIDS.some(s=>s.floor===r.floor&&communityRoomAt(s.x,s.z,s.floor)?.id===r.id),r.id+' furniture')
    // Flood-fill at 0.2m granularity from elevator through the actual walkable openings.
    const origin=[275,130],q=[origin],seen=new Set([origin.join(',')])
    let reached=false
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i],wx=x/5,wz=z/5
      if(communityRoomAt(wx,wz,r.floor)?.id===r.id&&Math.abs(wx-r.doorX)>1.2){reached=true;break}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const next=[x+dx,z+dz],key=next.join(',');if(!seen.has(key)&&communityWalkable(next[0]/5,next[1]/5,r.floor,true)){seen.add(key);q.push(next)}}
    }
    assert.ok(reached,r.id+' reachable')
  }
  assert.ok(COMMUNITY_WALLS.length>=16)
  assert.equal(communityWalkable(59,25.6,1,false),false)
  assert.ok(communityWalkable(59,25.6,1,true))
})
test('community architecture shares partition data with geometry and emits finite detailed meshes',async()=>{
  const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm'),plan=await import('./community.js')
  const code=readFileSync(new URL('./community-building.js',import.meta.url),'utf8')
  let count=0
  const context={...plan,...await import('./library-books.js'),wood:'#854035',dark:'#3b2030',gold:'#e49548',cream:'#ffda91',red:'#aa2138',blue:'#116477',snow:'#dce7ff',lamp(){},jewel(){},vase(){},arch(){},group:()=>({userData:{}}),build:(p,draw)=>draw((...a)=>{assert.ok(a.slice(0,6).every(Number.isFinite));assert.ok(a.slice(3,6).every(n=>n>0));assert.match(a[6],/^!?#[0-9a-f]{6}$/i);count++})}
  runInNewContext(code.replace(/^import .*$/gm,'').replace(/export function/g,'function')+'\ncommunityBuilding({})',context)
  assert.ok(count>1400&&count<12500,'bounded detailed building geometry including exterior relief: '+count)
  assert.match(code,/for\(const w of COMMUNITY_WALLS\)/)
})

test('all community seats have a unique floor and auditorium chairs face the accessible stage',async()=>{
 const {COMMUNITY_SEATS,COMMUNITY_STAGE,communityGround,communityWalkable,COMMUNITY_TEA}=await import('./community.js')
 const {updatePresence}=await import('./presence.js')
 assert.equal(new Set(COMMUNITY_SEATS.map(s=>s.id)).size,COMMUNITY_SEATS.length)
 const event=COMMUNITY_SEATS.filter(s=>s.style==='event')
 assert.equal(event.length,16)
 for(const s of event){assert.equal(s.yaw,-Math.PI/2);assert.ok(s.x<COMMUNITY_STAGE.stepX)}
 const z=24.9
 for(let x=66.85;x<70;x+=.1)assert.ok(communityWalkable(x,z,0),String(x))
 assert.equal(communityGround(69,z,0),.6);assert.equal(communityGround(66,z,0),0)
 for(const s of COMMUNITY_SEATS){
   const p={x:s.x,z:s.z,yaw:s.yaw,campSeat:s.id,communityFloor:s.floor},owner={actor:101,name:'A',mayor:true},guest={actor:102,name:'B',mayor:true}
   const row=updatePresence([],owner,p,1000)
   assert.equal(row?.campSeat,s.id,s.id)
   assert.equal(updatePresence(row.rows,guest,p,1100)?.campSeat,null)
   assert.notEqual(updatePresence([],owner,{...p,communityFloor:(s.floor+1)%3},1200)?.campSeat,s.id)
 }
 assert.equal(COMMUNITY_TEA.length,6)
})
test('community interactions wire real tea glasses, floor-specific seating and visible lift button',async()=>{
 const {readFileSync}=await import('node:fs'),read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
 assert.match(read('./room.js'),/for\(const cup of COMMUNITY_TEA\)tea\.addCampCup/)
 assert.match(read('./room.js'),/seat\.floor!==communityLevel/)
 assert.match(read('./community-building.js'),/group\(root,x\(s\.x\),y,s\.z,s\.yaw\)/)
 assert.match(read('./index.html'),/id="communityLiftButton"/)
 assert.match(read('./ui.js'),/liftButton\.onclick=\(\)=>use\('communityLift'\)/)
})

test('Anar shell and stage curtain cannot be crossed; a presenter can reach behind the lectern',async()=>{
  const {COMMUNITY_STAGE,COMMUNITY_SOLIDS,communityWalkable,communityGround}=await import('./community.js')
  for(let f=0;f<3;f++){
    for(let z=16.7;z<28.8;z+=.1){
      assert.equal(communityWalkable(71.62,z,f,true),false)
      assert.equal(communityWalkable(38.35,z,f,true),false)
    }
    for(let x=38.6;x<71.4;x+=.1)assert.equal(communityWalkable(x,28.65,f,true),false)
  }
  const desk=COMMUNITY_SOLIDS.find(s=>s.kind==='lectern')
  assert.ok(COMMUNITY_STAGE.curtainX-(desk.x+desk.w/2)>1.8)
  assert.equal(communityWalkable(desk.x,desk.z,0),false)
  // Approach the podium from the aisle and then pass along its far side.
  const route=[[66.9,24.9],[70.25,24.9],[70.25,26.4],[69.75,26.4]]
  for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[c,d]=route[i]
    for(let t=0;t<=1;t+=.02)assert.ok(communityWalkable(a+(c-a)*t,b+(d-b)*t,0),'presenter aisle')
  }
  assert.equal(communityGround(70.25,25.65,0),.6)
  assert.equal(communityWalkable(71.33,25.65,0),false)
})
test('side screens close the two scenery gaps without blocking the forecourt entrance',async()=>{
  const {COMMUNITY_SIDE_SCREENS,communityWalkable}=await import('./community.js')
  assert.equal(COMMUNITY_SIDE_SCREENS.length,2)
  for(const screen of COMMUNITY_SIDE_SCREENS)for(let x=screen.x-screen.w/2;x<=screen.x+screen.w/2;x+=.1)assert.equal(communityWalkable(x,screen.z,0,true),false)
  for(let z=12;z<=17;z+=.1)assert.ok(communityWalkable(55,z,0))
})

test('Anar library contains twelve complete readable retellings with bounded pages and physical shelf copies',async()=>{
  const {LIBRARY_BOOKS,libraryBook,libraryPage,shelfVolumes}=await import('./library-books.js')
  const {COMMUNITY_SOLIDS,communityRoomAt}=await import('./community.js')
  assert.equal(LIBRARY_BOOKS.length,12)
  assert.equal(new Set(LIBRARY_BOOKS.map(b=>b.id)).size,12)
  for(const b of LIBRARY_BOOKS){assert.equal(libraryBook(b.id),b);assert.equal(b.pages.length,3);assert.ok(b.pages.every(p=>p.length>100));assert.equal(libraryPage(b,-10),0);assert.equal(libraryPage(b,99),2);assert.equal(libraryPage(b,NaN),0)}
  const volumes=shelfVolumes(COMMUNITY_SOLIDS.filter(s=>s.kind==='bookshelf'))
  assert.equal(volumes.length,36)
  assert.equal(new Set(volumes.map(v=>v.book.id)).size,12)
  for(const v of volumes)assert.equal(communityRoomAt(v.x,v.z,1)?.id,'library')
})
test('library book actions are local to the library and reader is included in build',async()=>{
  const {readFileSync}=await import('node:fs'),read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.match(read('./community-building.js'),/libraryBook:'/)
  assert.match(read('./room.js'),/action.startsWith\('libraryBook:'\)/)
  assert.match(read('./ui.js'),/libraryPage\(book,page\)/)
  assert.match(read('./ui.js'),/libraryText'\)\.textContent=book.pages\[page\]/)
  assert.match(read('./index.html'),/id="communityLibraryButton"/)
  assert.match(read('./build-live.js'),/'library-books'/)
})

test('roof pavilions have twenty independent seats and navigable access from the lift',async()=>{
  const {COMMUNITY_ROOF_TABLES,COMMUNITY_SEATS,communityWalkable}=await import('./community.js')
  const {claimCampSeat}=await import('./city.js')
  const seats=COMMUNITY_SEATS.filter(s=>s.floor===2)
  assert.equal(seats.length,20)
  assert.deepEqual(COMMUNITY_ROOF_TABLES.map(t=>t.capacity),[6,6,4,4])
  const queue=[[275,129]],seen=new Set(['275,129'])
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i]
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const q=[x+a,z+b],key=q.join(',')
      if(!seen.has(key)&&communityWalkable(q[0]/5,q[1]/5,2)){seen.add(key);queue.push(q)}
    }
  }
  const occupied=[]
  for(const s of seats){
    const t=COMMUNITY_ROOF_TABLES.find(t=>s.id.startsWith('community-roof-'+t.id+'-'))
    assert.ok(t)
    assert.ok(Math.cos(s.yaw)*(s.z-t.z)+Math.sin(s.yaw)*(s.x-t.x)>0)
    assert.ok(queue.some(([x,z])=>Math.hypot(x/5-s.x,z/5-s.z)<1.5),s.id+' reachable')
    assert.equal(claimCampSeat(s.id,s.x,s.z,occupied,null,2)?.id,s.id)
    occupied.push({campSeat:s.id})
    assert.equal(claimCampSeat(s.id,s.x,s.z,occupied,null,2),null)
  }
})
test('square keeps two continuous benches and removes all new public tables',async()=>{
  const {SQUARE_BENCH_SEATS,CAMP_SEATS,claimCampSeat}=await import('./city.js')
  const {outdoorWalkable}=await import('./street.js')
  const {readFileSync}=await import('node:fs')
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
  assert.equal(SQUARE_BENCH_SEATS.length,4)
  assert.ok(!CAMP_SEATS.some(s=>/square-(ruby|jade)/.test(s.id)))
  assert.ok(!/PUBLIC_TABLE|publicTables\(/.test(read('./village.js')))
  assert.ok(!/PUBLIC_TABLE/.test(read('./city.js')))
  assert.match(read('./winter.js'),/bench.userData.seatIds=slots.map/)
  for(const s of [-1,1]){
    const slots=SQUARE_BENCH_SEATS.filter(q=>Math.sign(q.x-20)===s)
    assert.equal(slots.length,2)
    assert.ok(Math.abs(slots[0].x-slots[1].x)>=1)
    const occupied=[]
    for(const slot of slots){
      assert.ok(outdoorWalkable(slot.x,slot.z))
      assert.equal(claimCampSeat(slot.id,slot.x,slot.z,occupied,null)?.id,slot.id)
      occupied.push({campSeat:slot.id})
      assert.equal(claimCampSeat(slot.id,slot.x,slot.z,occupied,null),null)
    }
  }
})
test('roof corner tower footprints are open while the parapet and twenty pavilion seats remain',async()=>{
  const {communityWalkable,COMMUNITY_SEATS}=await import('./community.js')
  const {readFileSync}=await import('node:fs')
  const b=readFileSync(new URL('./community-building.js',import.meta.url),'utf8')
  assert.doesNotMatch(b,/Two square corner towers/)
  for(const x of [39.9,70.1])assert.ok(communityWalkable(x,18.1,2))
  assert.equal(communityWalkable(38.35,18.1,2),false)
  assert.equal(COMMUNITY_SEATS.filter(s=>s.floor===2).length,20)
})
test('home sofa leases allow two guests, isolate houses, reject invalid claims and release on leave',async()=>{
  const {homeSofaSeats}=await import('./city.js')
  const {updatePresence}=await import('./presence.js')
  const a={actor:101,name:'A'},b={actor:102,name:'B'},c={actor:103,name:'C'},d={actor:104,name:'D'}
  const seats=homeSofaSeats(101),other=homeSofaSeats(102)
  assert.equal(seats.length,4)
  assert.equal(new Set([...seats,...other].map(s=>s.id)).size,8)
  const packet=s=>({home:s.home,x:s.x,z:s.z,yaw:0,seated:true,campSeat:s.id})
  const first=updatePresence([],a,packet(seats[0]),1000)
  assert.equal(first.campSeat,seats[0].id)
  const rejected=updatePresence(first.rows,b,packet(seats[0]),1100)
  assert.equal(rejected.campSeat,null)
  assert.equal(rejected.rows.find(p=>p.actor===b.actor).seated,false)
  const second=updatePresence(rejected.rows,b,packet(seats[1]),1200)
  assert.equal(second.campSeat,seats[1].id)
  assert.ok(Math.abs(second.rows.find(p=>p.actor===a.actor).z-second.rows.find(p=>p.actor===b.actor).z)>=1)
  assert.equal(second.players.find(p=>p.actor===a.actor).campSeat,seats[0].id)
  const independent=updatePresence(second.rows,c,packet(other[0]),1300)
  assert.equal(independent.campSeat,other[0].id)
  assert.equal(independent.players.length,0)
  assert.equal(updatePresence(independent.rows,d,{...packet(seats[0]),home:102},1400).campSeat,null)
  assert.equal(updatePresence(independent.rows,d,{...packet(seats[0]),x:0},1400).campSeat,null)
  const moved=updatePresence(independent.rows,a,{home:101,x:2,z:1,yaw:0,seated:false},1500)
  assert.equal(updatePresence(moved.rows,d,packet(seats[0]),1600).campSeat,seats[0].id)
  const left=updatePresence(independent.rows,a,{leave:true},1500)
  assert.equal(updatePresence(left.rows,d,packet(seats[0]),1600).campSeat,seats[0].id)
  assert.equal(updatePresence(independent.rows,d,packet(seats[0]),14000).campSeat,seats[0].id)
})


test('pomegranate facade relief leaves the original entrance, interior and roof clear',async()=>{
  const {readFileSync}=await import('node:fs')
  const {runInNewContext}=await import('node:vm')
  const {communityWalkable,COMMUNITY_SEATS}=await import('./community.js')
  const src=readFileSync(new URL('./community-building.js',import.meta.url),'utf8')
  const a=src.indexOf('export function pomegranateFacade(b){'),z=src.indexOf('export function communityBuilding(land){',a)
  assert.ok(a>=0&&z>a)
  const ctx={wood:'#874035',dark:'#3b2030'}
  runInNewContext(src.slice(a,z).replace('export function','function'),ctx)
  const parts=[];ctx.pomegranateFacade((...args)=>parts.push(args))
  assert.ok(parts.length>300&&parts.length<5800,'bounded facade-only geometry: '+parts.length)
  for(const [x,y,z,w,h,d] of parts){
    assert.ok([x,y,z,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0)
    assert.ok(y+h/2<6.85)
    assert.ok(z+d/2<16.12||z-d/2>28.81||Math.abs(x)-w/2>16.45,'outside shell')
    if(z<16.12&&y-h/2<2.52)assert.ok(Math.abs(x)-w/2>2.34,'entry not blocked')
  }
  for(let z=12;z<=25;z+=.2)assert.ok(communityWalkable(55,z,0))
  assert.equal(COMMUNITY_SEATS.filter(s=>s.floor===2).length,20)
  assert.match(src,/pomegranateFacade\(b\)/)
})


test('community facade closes both entry jamb gaps and snowfall stays above roof',async()=>{
 const {readFileSync}=await import('node:fs')
 const {runInNewContext}=await import('node:vm')
 const {COMMUNITY}=await import('./community.js')
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
 assert.match(read('./community-building.js'),/b\(sx\*9\.67,y\+1\.7,16,14\.66,3\.4,\.30,brick\)/)
 assert.ok(9.67-14.66/2<=2.34+1e-8)
 const src=read('./village.js'),a=src.indexOf('export function snowflakePose'),z=src.indexOf('export function landscape',a)
 const ctx={COMMUNITY};runInNewContext(src.slice(a,z).replace('export function','function'),ctx)
 let roof=0,hidden=0
 for(let i=0;i<4000;i++){const p=ctx.snowflakePose(i,12,55,22,0,{},.5);if(Math.abs(p.x-55)<17.55&&p.z>15.65&&p.z<29.35){assert.ok(p.y<0||p.y>=6.95);if(p.y>=6.95)roof++;else hidden++}}
 assert.ok(roof>0&&hidden>0)
})

test('snowball contacts the snow at the exact arc endpoint',async()=>{
  const {snowballPath}=await import('./street.js')
  for(const pitch of [-.5,0,.23]){
    const p=snowballPath(0,8,-Math.PI/2,pitch)
    assert.ok(Math.abs(p.endY-.08)<1e-6)
    assert.ok(Math.abs(p.y+p.vy*p.duration-7*p.duration**2-p.endY)<1e-6)
  }
})
test('shared snowman stages are idempotent and can restart after thaw',()=>{
  let now=100000
  const world=[],run=(h,a,d={})=>change(world,h,a,d,false,now)?.data
  run('a','join',{name:'آوا'})
  run('b','join',{name:'کیان'})
  for(let stage=0;stage<3;stage++){
    assert.equal(run('a','snowman',{stage}).snowman.stage,stage+1)
    assert.equal(run('b','snowman',{stage}).snowman.stage,stage+1)
  }
  now+=1800000
  assert.equal(run('b','state').snowman.stage,0)
  assert.equal(run('b','snowman',{stage:0}).snowman.stage,1)
  assert.equal(run('a','look',{look:2799}).look,2799)
  assert.equal(run('a','look',{look:2800}),undefined)
})
test('cinema validates URLs, shares one timeline and allows only the mayor to change it',async()=>{
  const {youtubeId}=await import('./mayor.js')
  const {outdoorWalkable,CINEMA_X}=await import('./street.js')
  const {taxiPreview}=await import('./city.js')
  assert.equal(taxiPreview(55,CINEMA_X,CINEMA_X-4,84).to,CINEMA_X)
  assert.ok(CINEMA_X<=-70)
  assert.equal(outdoorWalkable(-20,17),false)
  for(let z=9;z<24;z+=.1)assert.ok(outdoorWalkable(CINEMA_X,z))
  assert.equal(outdoorWalkable(-14,21),false)
  const world=[],now=123000,run=(h,a,d={},ms=0)=>change(world,h,a,d,false,now+ms)?.data
  run('a','join',{name:'سپهر'});run('b','join',{name:'بهار'})
  const id='aa_bb-12345',cmd={command:'cinema',url:'https://youtu.be/'+id,requestId:crypto.randomUUID()}
  assert.equal(youtubeId('https://www.youtube.com/watch?v='+id+'&t=45'),id)
  assert.equal(run('b','mayorCommand',{...cmd,actor:101}),undefined)
  assert.equal(run('a','mayorCommand',{...cmd,url:'https://youtube.com.invalid/watch?v='+id}),undefined)
  assert.ok(run('a','mayorCommand',cmd))
  run('a','mayorCommand',cmd,500)
  assert.deepEqual(run('b','state',{},60000).town.cinema,{id,started:now})
  assert.equal(run('b','state',{},43200000).town.cinema,undefined)
  run('a','mayorCommand',{...cmd,stop:true,requestId:crypto.randomUUID()},70000)
  assert.equal(run('b','state',{},71000).town.cinema,undefined)
})
test('Tehran daylight follows the seasons and fades continuously into night',async()=>{
  const {tehranSun,tehran}=await import('./tehran.js')
  const winter=Date.UTC(2026,11,21),summer=Date.UTC(2026,5,21)
  const at=(d,h)=>tehranSun(d+h*3600000)
  assert.equal(tehran(winter+8.5*3600000).label,'۱۲:۰۰')
  assert.equal(at(winter,8.5).day,1)
  assert.equal(at(winter,20.5).night,1)
  assert.ok(at(winter,13.4).dusk>.9)
  assert.ok(at(winter,2.5).y<0&&at(summer,2.5).y>0)
  for(const d of [winter,summer])for(let i=0;i<1440;i++){
    const s=at(d,i/60),next=at(d,(i+1)/60)
    assert.ok(Math.abs(Math.hypot(s.x,s.y,s.z)-1)<1e-6)
    assert.ok(Math.abs(s.day-next.day)<.04&&Math.abs(s.night-next.night)<.04)
  }
})

test('smoking transitions consume exactly one per extraction, ignore spoofed state and reject stale retries',async()=>{
  const {stage,choices,capacity,burnTime}=await import('./smoking.js')
  const world=[]
  let now=100000
  const run=(action,input={})=>change(world,'a',action,input,false,now)?.data.smoking
  let s=run('join',{name:'کیان'})
  const move=move=>run('smoke',{move,rev:s.rev,count:99,lit:1,lighter:true})
  const step=name=>{
    const next=move(name)
    assert.ok(next,name)
    assert.equal(move(name),undefined)
    s=next
    now+=3300
  }
  assert.equal(s.count,capacity)
  assert.equal(move('take'),undefined)
  for(let i=capacity;i>0;i--){
    step('pack');step('open');step('take')
    assert.equal(run('state').count,i-1)
    assert.equal(move('pack'),undefined)
    assert.equal(move('light'),undefined)
    assert.deepEqual(choices({...s,lighter:false},now),['discard'])
    if(i===capacity){
      step('lighter')
      s=move('light')
      assert.equal(stage(s,now),'lighting')
      now+=550
      step('cancel')
      assert.equal(stage(s,now),'lighter')
      step('light')
      assert.equal(stage(s,now),'lit')
      s=move('puff')
      assert.equal(stage(s,now),'puffing')
      now+=1800
      assert.equal(stage(s,now),'exhaling')
      now+=1800
      step('ash');step('out')
      assert.equal(stage(s,now),'extinguished')
    }else if(i===1){
      step('lighter');step('light')
      now+=burnTime
      assert.equal(stage(s,now),'finished')
      assert.equal(move('puff'),undefined)
    }
    step('discard')
  }
  step('pack');step('open')
  assert.equal(move('take'),undefined)
  assert.equal(run('state').count,0)
  step('stow')
})

test('presence carries server-owned gestures without private inventory or client overrides',async()=>{
  const {createHash}=await import('node:crypto')
  const users=[crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()]
  const world=[]
  for(const [i,key] of users.entries()){
    const hash=createHash('sha256').update('Bearer '+key).digest('hex')
    change(world,hash,'join',{name:i?'آوا':'کیان'},false)
    world[i].actor=[101,111,112][i]
    if(i<2)for(const [rev,move] of ['pack','open','take'].entries())
      change(world,hash,'smoke',{rev,move},false,Date.now()-3500+rev*1500)
  }
  const files=new Map([['village-v1.json',JSON.stringify(world)]])
  const handle=createHandler({
    read:async key=>files.has(key)?{stream:files.get(key),blob:{etag:'v1'}}:null,
    write:async(key,data)=>files.set(key,data)
  })
  for(const [i,key] of users.entries()){
    const res={setHeader(){},status(code){throw Error(String(code))},json(body){this.body=body}}
    await handle({headers:{authorization:'Bearer '+key},method:'POST',
      body:{action:'presence',actor:101,x:0,z:5,yaw:0,smoking:{action:'puff',count:99}}},res)
    if(i===2){
      assert.deepEqual(res.body.players.map(p=>p.actor).sort(),[101,111])
      assert.doesNotMatch(JSON.stringify(res.body),/"smoking"|"take"|"puff"/)
    }else if(i===1){
      const other=res.body.players[0].smoking
      assert.equal(other.action,'take')
      assert.deepEqual(other.history.map(e=>e.action),['pack','open'])
      assert.doesNotMatch(JSON.stringify(other),/"count"|"lighter":/)
    }
  }
})

test('only authenticated plates 101 and 111 have smoking items even if another user copies their name or sends a forged plate',()=>{
  const world=[]
  for(let actor=101;actor<=112;actor++){
    const hash=String(actor)
    const account=change(world,hash,'join',{name:actor===101?'سپهر':'KAT'},false).data
    assert.equal(account.actor,actor)
    const allowed=actor===101||actor===111
    assert.equal(!!account.smoking,allowed)
    const forged={actor:111,move:'pack',rev:0}
    assert.equal(!!change(world,hash,'smoke',forged,false),allowed)
    assert.equal(!!change(world,hash,'state',forged,false).data.smoking,allowed)
  }
})

test('sender can recall drafts and undelivered mail, then replace once for the same recipient',()=>{
  const world=[]
  const run=(key,action,input={})=>change(world,key,action,input,false)?.data
  run('a','join',{name:'آوا'})
  const to=run('b','join',{name:'کیان'}).actor
  const draft=()=>run('a','prepare',{id:crypto.randomUUID(),gift:3,design:0,body:'نامه'})
  const first=draft()
  assert.ok(run('a','recall',{id:first.id,recipient:null}))
  const send=()=>{
    assert.ok(run('a','post',{id:draft().id,to}))
    return {id:run('a','state').outgoing[0].id,recipient:to}
  }
  const old=send()
  assert.equal(run('b','recall',old),undefined)
  assert.ok(run('a','recall',old))
  assert.equal(run('b','state').inbox.length,0)
  const next=send()
  assert.equal(run('a','recall',old),undefined)
  assert.ok(run('b','collect',next))
  assert.equal(run('a','recall',next),undefined)
  assert.equal(run('b','state').inbox[0].id,next.id)
})

test('free groceries persist privately, reject replays and consume one portion',()=>{
  const world=[]
  const run=(key,action,input={})=>change(world,key,action,input,false)?.data
  const owner=run('a','join',{name:'آوا'})
  run('b','join',{name:'کیان'})
  const buy={revision:0,store:'greengrocer',order:['apple','grapes','pear']}
  assert.equal(run('a','groceries',{...buy,order:['apple','baklava']}),undefined)
  assert.equal(run('a','groceries',{...buy,store:'roaster'}),undefined)
  assert.equal(run('a','groceries',{...buy,store:'unknown'}),undefined)
  assert.equal(run('a','groceries',{...buy,order:['apple','bogus']}),undefined)
  assert.equal(run('a','groceries',{...buy,order:['apple','apple']}),undefined)
  assert.deepEqual(run('a','groceries',buy).fridge.stock,{apple:1,grapes:1,pear:1})
  assert.equal(run('a','groceries',buy),undefined)
  run('a','doorState',{open:true})
  assert.deepEqual(run('b','state',{home:owner.actor,enter:true}).fridge.stock,{})
  assert.equal(run('b','groceries',{actor:owner.actor,revision:0,eat:'apple'}),undefined)
  assert.equal(run('a','state').fridge.stock.apple,1)
  assert.equal(run('a','groceries',{revision:1,eat:'apple'}).fridge.stock.apple,0)
  assert.equal(run('a','groceries',{revision:2,eat:'apple'}),undefined)
  assert.equal(run('a','groceries',{revision:2,store:'bakery',order:['baklava']}).fridge.stock.baklava,1)
  assert.deepEqual(run('a','groceries',{revision:3,store:'roaster',order:['almond','pistachio']}).fridge.stock,
    {apple:0,grapes:1,pear:1,baklava:1,almond:1,pistachio:1})
  assert.equal(run('a','state').fridge.stock.grapes,1)
})

test('cinema MP4 is staged only by mayor, scoped to that movie, synchronized and revoked',async()=>{
  const {createHash}=await import('node:crypto')
  const accounts=['سپهر','بهار'].map(name=>{
    const authorization='Bearer '+crypto.randomUUID()
    return {authorization,hash:createHash('sha256').update(authorization).digest('hex'),name}
  })
  let world=[]
  for(const {name,hash} of accounts)change(world,hash,'join',{name},false,Date.now())
  const handle=createHandler({
    read:async()=>({stream:JSON.stringify(world),blob:{etag:'"v1"'}}),
    write:async(key,json)=>{assert.equal(key,'village-v1.json');world=JSON.parse(json)},
    signMovie:async(path,op)=>({presignedUrl:op+' '+path}),
    inspectMovie:async()=>({size:1234,contentType:'video/mp4'})
  })
  async function run(i,action,data={}){
    const res={code:200,setHeader(){},status(c){this.code=c;return this},end(){},json(v){this.body=v}}
    await handle({method:'POST',headers:{authorization:accounts[i].authorization},body:{action,...data}},res)
    return res
  }
  assert.equal((await run(1,'movieUpload',{actor:101})).code,403)
  const {file,presignedUrl}=(await run(0,'movieUpload',{size:1234})).body
  assert.equal(presignedUrl,'put cinema/'+file+'.mp4')
  assert.equal((await run(1,'moviePlayback',{file})).code,403)
  assert.equal((await run(0,'moviePlayback',{file:'../village-v1.json'})).code,400)
  const command=(i,data)=>run(i,'mayorCommand',{command:'cinema',requestId:crypto.randomUUID(),file,...data})
  assert.equal((await command(1,{prepare:true,size:1234})).code,403)
  assert.equal((await command(0,{prepare:true,size:21})).code,400)
  assert.equal((await command(0,{prepare:true,size:1234})).body.municipal.town.cinema.started,null)
  assert.equal((await run(1,'moviePlayback',{file})).body.presignedUrl,'get cinema/'+file+'.mp4')
  assert.equal((await command(1,{})).code,403)
  const film=(await command(0,{})).body.municipal.town.cinema
  assert.ok(film.started>0)
  assert.deepEqual(change(world,accounts[1].hash,'state',{},false,Date.now()).data.town.cinema,film)
  await command(0,{stop:true})
  assert.equal((await run(1,'moviePlayback',{file})).code,403)
})


test('saved identity restores independent slots while legacy avatars retain their companion',async()=>{
 const {appearance,identityParts,encodeIdentity,validLook,wardrobe}=await import('./appearance.js')
 const parts=Object.fromEntries(Object.entries(wardrobe).map(([k,items])=>[k,items.length-1]))
 const id=encodeIdentity(2799,parts)
 assert.ok(validLook(id))
 assert.deepEqual(identityParts(id),{classic:2799,...parts})
 assert.deepEqual(appearance({look:id,actor:101}),appearance({look:2799,actor:101}))
 assert.equal(validLook(id+1),false)
})
