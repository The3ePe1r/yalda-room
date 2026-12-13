const unlock=Date.parse('2026-12-21T18:00:00+03:30')
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
// A separate owner credential lets existing rooms keep their original keys.
const accessKey=room=>hash('room-access:'+room.secret+':'+room.salt)
async function roomCode(q,id){
 for(let attempt=0;attempt<12;attempt++){
 const draw=crypto.getRandomValues(new Uint32Array(1))[0]
 if(draw>=4294000000)continue
 const code=String(draw%1000000).padStart(6,'0')
 await q('INSERT OR IGNORE INTO access_codes(room,code,salt) VALUES(?,?,?)',id,code,crypto.randomUUID()).run()
 const saved=await q('SELECT code FROM access_codes WHERE room=?',id).first()
 if(saved)return saved.code
 }
 throw Error('Code allocation failed')
}
async function allowAttempt(q,scope,limit,seconds){
 const now=Math.floor(Date.now()/1000)
 const row=await q(`INSERT INTO login_limits(scope,expires,tries) VALUES(?,?,1)
 ON CONFLICT(scope) DO UPDATE SET
 tries=CASE WHEN expires<=? THEN 1 ELSE tries+1 END,
 expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
 RETURNING tries`,scope,now+seconds,now,now).first()
 return row.tries<=limit
}
export default {async fetch(req,{DB}){
 const path=new URL(req.url).pathname
 if(!path.startsWith('/api/')){
 if(path==='/guide.html')return Response.redirect(new URL('/guide'+new URL(req.url).search,req.url),308)
 const [mime,body]=assets[path==='/guide'?'/guide.html':path]||assets['/']
 return new Response(Uint8Array.from(atob(body),c=>c.charCodeAt(0)),{headers:{'content-type':mime,'referrer-policy':'no-referrer'}})
 }
 try{
 const q=(sql,...args)=>DB.prepare(sql).bind(...args)
 await DB.batch([DB.prepare('CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,name TEXT,secret TEXT)'),DB.prepare('CREATE TABLE IF NOT EXISTS gifts(room TEXT,slot INTEGER,kind INTEGER,sender TEXT,letter TEXT,PRIMARY KEY(room,slot))'),
 DB.prepare('CREATE TABLE IF NOT EXISTS room_colors(room TEXT PRIMARY KEY,theme INTEGER NOT NULL)'),
 DB.prepare('CREATE TABLE IF NOT EXISTS access_codes(room TEXT PRIMARY KEY,code TEXT UNIQUE NOT NULL,salt TEXT NOT NULL)'),
 DB.prepare('CREATE TABLE IF NOT EXISTS login_limits(scope TEXT PRIMARY KEY,expires INTEGER,tries INTEGER)')])
 let {id,key,name,slot,kind,sender,letter,code,theme}=await req.json()
 if(path==='/api/login'){
 const denied=()=>json({error:'کد ورود درست نیست'},401)
 if(typeof code!=='string'||!/^\d{6}$/.test(code))return denied()
 const scope=await hash(req.headers.get('CF-Connecting-IP')||'shared')
 const limited=()=>json({error:'تعداد تلاش‌ها زیاده. ۱۵ دقیقه دیگه امتحان کن.'},429)
 if(!await allowAttempt(q,scope,5,900))return limited()
 if(!await allowAttempt(q,'all',60,900))return limited()
 const match=await q('SELECT id,secret,salt FROM access_codes JOIN rooms ON rooms.id=access_codes.room WHERE code=?',code).first()
 if(!match)return denied()
 await q('DELETE FROM login_limits WHERE scope=? OR expires<=?',scope,Math.floor(Date.now()/1000)).run()
 await q("UPDATE login_limits SET tries=max(0,tries-1) WHERE scope='all'").run()
 return json({id:match.id,key:await accessKey(match)})
 }
 const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
 if(path==='/api/create'&&valid(name,30)){
 id=crypto.randomUUID();key=crypto.randomUUID()
 await q('INSERT INTO rooms VALUES(?,?,?)',id,name.trim(),await hash(key)).run()
 return json({id,key,code:await roomCode(q,id)})
 }
 const room=await q('SELECT rooms.*,COALESCE(room_colors.theme,0) AS theme,access_codes.code,access_codes.salt FROM rooms LEFT JOIN room_colors ON rooms.id=room_colors.room LEFT JOIN access_codes ON rooms.id=access_codes.room WHERE rooms.id=?',id).first()
 if(!room)return json({error:'اتاق پیدا نشد'},404)
 const owner=typeof key==='string'&&(room.secret===await hash(key)||!!room.salt&&key===await accessKey(room)),open=Date.now()>=unlock
 if(path==='/api/theme'){
 if(!owner)return json({error:'فقط صاحب اتاق می‌تونه رنگ رو تغییر بده'},403)
 if(!Number.isInteger(theme)||theme<0||theme>3)return json({error:'رنگ نامعتبره'},400)
 await q('INSERT INTO room_colors(room,theme) VALUES(?,?) ON CONFLICT(room) DO UPDATE SET theme=excluded.theme',id,theme).run()
 return json({theme})
 }
 const {results:gifts}=await q('SELECT slot,kind FROM gifts WHERE room=? ORDER BY rowid',id).all()
 if(path==='/api/room')return json({name:room.name,gifts,owner,open,theme:room.theme,unlock,now:Date.now(),...(owner?{code:room.code??await roomCode(q,id)}:{})})
 if(path==='/api/read'&&owner&&open)return json(await q('SELECT sender,letter FROM gifts WHERE room=? AND slot=?',id,slot).first())
 if(path==='/api/gift'&&Number.isInteger(slot)&&slot>=0&&slot<28+12*Math.floor(Math.max(0,gifts.length-16)/12)&&Number.isInteger(kind)&&kind>=0&&kind<20&&valid(letter,1000)&&typeof sender==='string'&&sender.length<=30){
 let result=await q('INSERT OR IGNORE INTO gifts VALUES(?,?,?,?,?)',id,slot,kind,sender.trim(),letter.trim()).run()
 return result.meta.changes?json({ok:true}):json({error:'این جا پر شده، یه جای دیگه انتخاب کن'},409)
 }
 return json({error:'امکان انجام این کار نیست'},403)
 }catch{return json({error:'ارتباط با اتاق برقرار نشد. دوباره امتحان کن.'},500)}
}}
