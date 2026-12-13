import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

export const release = Date.parse('2026-12-21T18:00:00+03:30')

const assets = {
  '/':'index.html', '/room.js':'room.js', '/ui.js':'ui.js',
  '/magic.js':'magic.js', '/style.css':'style.css', '/models.js':'models.js', '/village.js':'village.js', '/house.js':'house.js',
  '/three.module.js':'node_modules/three/build/three.module.js',
  '/three.core.js':'node_modules/three/build/three.core.js',
  '/items.webp':'../public/items.webp', '/font.woff2':'../public/body.woff2',
  '/title.woff2':'../public/title.woff2'
}

export function instance(file, now) {
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS packages (
    id TEXT PRIMARY KEY, sender INTEGER UNIQUE, recipient INTEGER, design INTEGER,
    gift INTEGER, body TEXT, posted INTEGER DEFAULT 0, opened INTEGER DEFAULT 0,
    slot INTEGER, seen INTEGER DEFAULT 0)`)
  db.exec('CREATE TABLE IF NOT EXISTS residents(number INTEGER PRIMARY KEY, name TEXT NOT NULL)')
  const homes={17:'ترمه',42:'آرش'}
  for(const row of db.prepare('SELECT * FROM residents ORDER BY number').all())homes[row.number]=row.name
  const keys = new Map(Object.keys(homes).map(n=>[randomUUID(), Number(n)]))
  function request(actor, action, input) {
    const ready = now() >= release
    const mine = db.prepare('SELECT id,recipient,design,gift,posted FROM packages WHERE sender=?').get(actor)
    const inbox = db.prepare('SELECT id,sender,design,gift,opened,slot,seen FROM packages WHERE recipient=? AND posted=1 ORDER BY rowid').all(actor)
    if(action==='state') return {actor, homes, ready, mine, inbox, received:inbox[0]}
    const received=inbox.find(item=>item.id===input.id)
    if(action==='create'){
      const name=input.name?.trim()
      if(!name || name.length>18 || Object.keys(homes).length>=9)return
      const number=50+Object.keys(homes).length
      db.prepare('INSERT INTO residents VALUES(?,?)').run(number,name)
      homes[number]=name
      const key=randomUUID()
      keys.set(key,number)
      return {key,number}
    }
    if(action==='prepare'){
      const {id,design,gift,body} = input
      if(mine?.id===id && mine) return {id}
      if(ready || mine || typeof id!=='string' || !/^[a-f0-9-]{36}$/.test(id)
        || ![0,1].includes(design) || !Number.isInteger(gift) || gift<0 || gift>=20
        || typeof body!=='string' || !body.trim() || body.length>1000) return
      const result=db.prepare('INSERT OR IGNORE INTO packages(id,sender,design,gift,body) VALUES(?,?,?,?,?)')
        .run(id,actor,design,gift,body)
      return result.changes ? {id} : undefined
    }
    if(action==='post' && mine && input.id===mine.id){
      const to=input.to
      if(!Number.isInteger(to) || !homes[to] || to===actor) return
      if(mine.posted) return mine.recipient===to ? {ok:true} : undefined
      if(ready) return
      db.prepare('UPDATE packages SET recipient=?,posted=1 WHERE id=?').run(to,mine.id)
      return {ok:true}
    }
    if(!received || input.id!==received.id) return
    const id=received.id
    if(action==='read' && ready){
      db.prepare('UPDATE packages SET seen=1 WHERE id=?').run(id)
      return db.prepare('SELECT body FROM packages WHERE id=?').get(id)
    }
    if(action==='open') db.prepare('UPDATE packages SET opened=1 WHERE id=?').run(id)
    else if(action==='place' && Number.isInteger(input.slot) && input.slot>=0 && input.slot<12)
      {if(!db.prepare('UPDATE packages SET slot=? WHERE id=? AND NOT EXISTS (SELECT 1 FROM packages WHERE recipient=? AND slot=? AND id<>?)').run(input.slot,id,actor,input.slot,id).changes)return}
    else return
    return {ok:true}
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    if(req.method==='GET' && Object.hasOwn(assets,req.url)){
      const path=assets[req.url]
      res.setHeader('Content-Type',({css:'text/css',js:'text/javascript',html:'text/html; charset=utf-8',woff2:'font/woff2',webp:'image/webp'})[path.split('.').pop()])
      return res.end(readFileSync(new URL(path,import.meta.url)))
    }
    try {
      const actor=keys.get(req.headers.authorization)
      if(actor && req.method==='POST'){
        let raw=''
        req.setEncoding('utf8')
        for await(const part of req){raw+=part;if(raw.length>8192)throw Error()}
        const result=request(actor,req.url.slice(1),JSON.parse(raw))
        if(result) return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
      }
    } catch {}
    res.writeHead(403).end('{}')
  })
  server.on('close',()=>db.close())
  return {keys,server,homes}
}

if(import.meta.main){
  const file=process.env.YALDA_DEMO_MEMORY ? ':memory:' : new URL('./walk.db',import.meta.url)
  const clock=new DatabaseSync(file)
  clock.exec('CREATE TABLE IF NOT EXISTS event(time INTEGER)')
  let time=clock.prepare('SELECT time FROM event').get()?.time ?? release-60000
  const {keys,server,homes}=instance(file,()=>time)
  const host='127.0.0.1'
  function retry(error){
    if(error.code!=='EADDRINUSE')throw error
    console.warn('Port 5188 is busy. Using a free local port.')
    server.listen(0,host)
  }
  server.once('error',retry)
  server.once('listening',()=>{
    server.off('error',retry)
    const port=server.address().port
    for(const [key,n] of keys) console.log(n,homes[n], 'http://'+host+':'+port+'/#'+key)
    console.log(time>=release?'Yalda':'Press Enter here to advance to Yalda')
    createInterface({input:process.stdin}).on('line',()=>{
      time=release
      clock.prepare('INSERT INTO event SELECT ? WHERE NOT EXISTS(SELECT 1 FROM event)').run(time)
      console.log('Yalda')
    })
  })
  server.listen(5188,host)
}
