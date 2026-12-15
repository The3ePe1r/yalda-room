import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

export const release = Date.parse('2026-12-21T18:00:00+03:30')

const assets = {
  '/':'index.html', '/room.js':'room.js', '/ui.js':'ui.js',
  '/app.webmanifest':'app.webmanifest',
  '/logo.svg':'logo.svg',
  '/tehran.js':'tehran.js',
  '/people.js':'people.js',
  '/street.js':'street.js',
  '/sounds.js':'sounds.js',
  '/effects.js':'effects.js','/lighting.js':'lighting.js','/feast.js':'feast.js','/winter.js':'winter.js','/controls.js':'controls.js','/magic.js':'magic.js', '/style.css':'style.css', '/models.js':'models.js', '/village.js':'village.js', '/house.js':'house.js',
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
  // Preserve the original single-send fixture table for rollback.
  db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS deliveries (
      id TEXT PRIMARY KEY, sender INTEGER, recipient INTEGER, design INTEGER,
      gift INTEGER, body TEXT, posted INTEGER DEFAULT 0, opened INTEGER DEFAULT 0,
      slot INTEGER, seen INTEGER DEFAULT 0, collected INTEGER DEFAULT 0);
    INSERT OR IGNORE INTO deliveries SELECT *,1 FROM packages;
    CREATE UNIQUE INDEX IF NOT EXISTS pending ON deliveries(sender) WHERE posted=0;
    CREATE UNIQUE INDEX IF NOT EXISTS occupied ON deliveries(recipient,slot) WHERE slot IS NOT NULL;
    CREATE TABLE IF NOT EXISTS themes(owner INTEGER PRIMARY KEY, theme INTEGER);
    CREATE TABLE IF NOT EXISTS visit_requests(
      id TEXT PRIMARY KEY, host INTEGER NOT NULL, visitor INTEGER NOT NULL,
      visitor_name TEXT NOT NULL, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS visit_grants(
      host INTEGER NOT NULL, visitor INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      PRIMARY KEY(host,visitor));
    CREATE TABLE IF NOT EXISTS door_state(owner INTEGER PRIMARY KEY, is_open INTEGER NOT NULL DEFAULT 0);
    COMMIT`)
  const homes={17:'ترمه',42:'آرش'}
  for(const row of db.prepare('SELECT * FROM residents ORDER BY number').all())homes[row.number]=row.name
  for(const name of ['مینا','مهتاب','سهراب','آوا','سرو','باران','نوشین','دارا','نیلوفر','پارسا','شیرین','آذر','بهرام']){
    if(Object.keys(homes).length>=15)break
    homes[100+Object.keys(homes).length]=name
  }
  const keys = new Map(Object.keys(homes).map(n=>[randomUUID(), Number(n)]))
  function request(actor, action, input) {
    const ready = now() >= release
    const mine = db.prepare('SELECT id,recipient,design,gift,posted FROM deliveries WHERE sender=? ORDER BY rowid DESC LIMIT 1').get(actor)
    const inbox = db.prepare('SELECT id,sender,design,gift,opened,slot,seen,collected FROM deliveries WHERE recipient=? AND posted=1 ORDER BY rowid').all(actor)
    if(action==='state'){
      const home=input.home==null?actor:input.home
      if(!Number.isSafeInteger(home)||!homes[home])return
      const grant=db.prepare('SELECT expires_at FROM visit_grants WHERE host=? AND visitor=? AND expires_at>?').get(home,actor,now())
      const doorOpen=!!db.prepare('SELECT is_open FROM door_state WHERE owner=?').get(home)?.is_open
      if(home!==actor&&!grant){if(input.enter===true)return {error:'صاحب خانه هنوز اجازهٔ ورود نداده.'};return}
      if(home!==actor&&input.enter===true&&!doorOpen)return {error:'در خانه بسته است. از صاحب خانه بخواه در را باز کند.'}
      const themes=Object.fromEntries(db.prepare('SELECT * FROM themes').all().map(row=>[row.owner,row.theme]))
      const sent=db.prepare('SELECT DISTINCT recipient FROM deliveries WHERE sender=? AND posted=1 ORDER BY recipient').all(actor).map(row=>row.recipient)
      const visitRequests=db.prepare('SELECT id,visitor AS actor,visitor_name AS name,expires_at AS expiresAt FROM visit_requests WHERE host=? AND expires_at>? ORDER BY expires_at').all(actor,now())
      const visitors=db.prepare('SELECT visitor AS actor,expires_at AS expiresAt FROM visit_grants WHERE host=? AND expires_at>? ORDER BY expires_at').all(actor,now()).map(v=>({...v,name:homes[v.actor]||'مهمان'}))
      const visitAccess=db.prepare('SELECT host AS actor,expires_at AS expiresAt FROM visit_grants WHERE visitor=? AND expires_at>? ORDER BY expires_at').all(actor,now()).map(v=>({...v,name:homes[v.actor]||'خانهٔ دوست',doorOpen:!!db.prepare('SELECT is_open FROM door_state WHERE owner=?').get(v.actor)?.is_open}))
      const visitPending=db.prepare('SELECT host,expires_at AS expiresAt FROM visit_requests WHERE visitor=? AND expires_at>? ORDER BY expires_at').all(actor,now()).map(v=>({...v,name:homes[v.host]||'خانهٔ دوست'}))
      return {actor,home,homeName:homes[home],homes,themes,ready,sent,mine,inbox,received:inbox[0],visitRequests,visitors,visitAccess,visitPending,doorOpen}
    }
    if(action==='doorState'&&typeof input.open==='boolean'){
      db.prepare('INSERT INTO door_state(owner,is_open) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET is_open=excluded.is_open').run(actor,Number(input.open))
      return {doorOpen:input.open}
    }
    if(action==='visitRequest'){
      const to=input.to
      if(!Number.isSafeInteger(to)||to===actor||!homes[to])return
      const grant=db.prepare('SELECT expires_at FROM visit_grants WHERE host=? AND visitor=? AND expires_at>?').get(to,actor,now())
      if(grant)return {accepted:true,host:to,expiresAt:grant.expires_at}
      const pending=db.prepare('SELECT expires_at FROM visit_requests WHERE host=? AND visitor=? AND expires_at>?').get(to,actor,now())
      if(pending)return {pending:true,host:to,expiresAt:pending.expires_at}
      if(db.prepare('SELECT count(*) AS n FROM visit_requests WHERE visitor=? AND expires_at>?').get(actor,now()).n>=3)
        return {error:'هم‌زمان فقط می‌تونی برای سه خانه درخواست بفرستی.'}
      if(db.prepare('SELECT count(*) AS n FROM visit_grants WHERE host=? AND expires_at>?').get(to,now()).n>=8)
        return {error:'ظرفیت مهمان‌های این خانه فعلاً پره.'}
      db.prepare('INSERT INTO visit_requests VALUES(?,?,?,?,?)').run(randomUUID(),to,actor,homes[actor],now()+120000)
      return {pending:true,host:to}
    }
    if(action==='visitRespond'){
      if(typeof input.id!=='string'||typeof input.accept!=='boolean')return
      const request=db.prepare('SELECT visitor FROM visit_requests WHERE id=? AND host=? AND expires_at>?').get(input.id,actor,now())
      if(!request)return
      if(input.accept){
        const count=db.prepare('SELECT count(*) AS n FROM visit_grants WHERE host=? AND expires_at>? AND visitor<>?').get(actor,now(),request.visitor).n
        if(count>=8)return {error:'ظرفیت مهمان‌های خانه پر شده.'}
        db.prepare('INSERT INTO visit_grants VALUES(?,?,?) ON CONFLICT(host,visitor) DO UPDATE SET expires_at=excluded.expires_at')
          .run(actor,request.visitor,now()+30*60*1000)
      }
      db.prepare('DELETE FROM visit_requests WHERE id=?').run(input.id)
      return {accepted:input.accept,visitor:request.visitor}
    }
    if(action==='visitRevoke'){
      const visitor=input.visitor
      if(!Number.isSafeInteger(visitor)||visitor===actor)return
      const revoked=db.prepare('DELETE FROM visit_grants WHERE host=? AND visitor=?').run(actor,visitor).changes>0
      return {revoked,visitor}
    }
    if(action==='visitLeave'){
      const host=input.host
      if(!Number.isSafeInteger(host)||host===actor||!homes[host])return
      const left=db.prepare('DELETE FROM visit_grants WHERE host=? AND visitor=?').run(host,actor).changes>0
      return {left}
    }
    const received=inbox.find(item=>item.id===input.id)
    if(action==='theme' && [0,1,2,3].includes(input.theme)){
      db.prepare('INSERT INTO themes VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET theme=excluded.theme').run(actor,input.theme)
      return {ok:true}
    }
    if(action==='prepare'){
      const {id,design,gift,body} = input
      if(mine?.id===id && mine) return {id}
      if(ready || (mine && !mine.posted) || typeof id!=='string' || !/^[a-f0-9-]{36}$/.test(id)
        || ![0,1].includes(design) || !Number.isInteger(gift) || gift<0 || gift>=20
        || typeof body!=='string' || !body.trim() || body.length>1000) return
      const result=db.prepare('INSERT OR IGNORE INTO deliveries(id,sender,design,gift,body) VALUES(?,?,?,?,?)')
        .run(id,actor,design,gift,body)
      return result.changes ? {id} : undefined
    }
    if(action==='post' && mine && input.id===mine.id){
      const to=input.to
      if(!Number.isInteger(to) || !homes[to] || to===actor) return
      if(mine.posted) return mine.recipient===to ? {ok:true} : undefined
      if(ready || db.prepare('SELECT count(*) AS n FROM deliveries WHERE recipient=?').get(to).n>=24)return
      // Preserve historical duplicates. Only allow the first new delivery per pair.
      const result=db.prepare(`UPDATE deliveries SET recipient=?,posted=1
        WHERE id=? AND sender=? AND posted=0 AND NOT EXISTS (
          SELECT 1 FROM deliveries WHERE sender=? AND recipient=? AND posted=1
        )`).run(to,mine.id,actor,actor,to)
      return result.changes ? {ok:true} : undefined
    }
    if(!received || input.id!==received.id) return
    const id=received.id
    if(action==='read' && ready){
      db.prepare('UPDATE deliveries SET seen=1 WHERE id=?').run(id)
      return db.prepare('SELECT body FROM deliveries WHERE id=?').get(id)
    }
    if(action==='collect'){
      db.prepare('UPDATE deliveries SET collected=1 WHERE id=?').run(id)
      return {ok:true}
    }
    if(!received.collected)return
    if(action==='open') db.prepare('UPDATE deliveries SET opened=1 WHERE id=?').run(id)
    else if(action==='place' && Number.isInteger(input.slot) && input.slot>=0 && input.slot<24)
      {if(!db.prepare('UPDATE deliveries SET slot=? WHERE id=? AND NOT EXISTS (SELECT 1 FROM deliveries WHERE recipient=? AND slot=? AND id<>?)').run(input.slot,id,actor,input.slot,id).changes)return}
    else return
    return {ok:true}
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    if(req.method==='GET' && Object.hasOwn(assets,req.url)){
      const path=assets[req.url]
      res.setHeader('Content-Type',({webmanifest:'application/manifest+json',svg:'image/svg+xml',css:'text/css',js:'text/javascript',html:'text/html; charset=utf-8',woff2:'font/woff2',webp:'image/webp'})[path.split('.').pop()])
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
