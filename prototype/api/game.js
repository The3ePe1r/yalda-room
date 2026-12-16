import {updatePresence} from '../presence.js'
import {readLayout,saveLayout} from '../home-layout.js'
import {validLook} from '../appearance.js'
import {get,put} from '@vercel/blob'
import {createHash,randomUUID,randomInt,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {isMayor,normalizePowers,publicTown,playerBlock,mayorPrivate,mayorCommand,mayorPublicMap} from '../mayor.js'

const key='village-v1.json'
const release=Date.parse('2026-12-21T18:00:00+03:30')

// Username moderation is server-side and independent of chat.
const nameRules=/^[\p{L}\p{M}\p{N} ‌_-]{1,20}$/u
const latinWords='fuck fucking fucker motherfucker shit bullshit bitch asshole dickhead dick cock cunt pussy whore slut bastard idiot moron retard nigger nigga porn porno blowjob handjob rape rapist pedophile pedo incest hentai'.split(' ')
const persianWords='کیر کیری کیرم کیرت کیرخور کیرکش کیرکلفت کونی کونده کصکش کسکش کسخل کصخل کسشر کصشر کسخول جنده جاکش دیوث دیوس قرمساق قحبه گوه گهخور گوهخور پدرسگ مادرجنده مادرخر تخمی تخمحرام حرومزاده حرامزاده بی ناموس بیناموس بیغیرت احمق ابله کثافت گاو گوساله لاشی عوضی سگصفت سکسی پورن تجاوز'.split(' ').filter(x=>x!=='بی')
const finglishWords='kir keer kire kirm kiram kiret kos koss koos koon kun koun kuni kooni koskesh koskes kosskesh koskhol kossher kosher koshol jende jendeh jande jakesh jakash jakessh dayoos dayus dayous dioos dyus dius divoos divus ghoh goh gooh gohkhor goskesh tokhmi tokhmharam haroomzade haramzade haroomzadeh binamoos binamus ahmagh ahmaq ahmak ahmag ahmogh laashi lashi lashii aghabmande pedarsag madarjende madarjendeh'.split(' ')
// Explicit sexual slang, including local spellings and transliterations.
const adultNames='جق جقی جقزنی جقزن جقزدن جقکش جقیان جقله جقکده جکزن جکزدن جقیباز خودارضایی استمنا استمناء سکس سکسو سکسی سکسچت سکسکده سکسباز سکسکار سکسکردن پورنو پورنوگرافی پورنستار کسلیس کونلیس کیرلیس کیرمک کیرخور کیرمال کیرلاپایی کیرتوش کیرگنده کوندهباز کونکش کونخور کوندهگی کسده کسخور کصخور کسمال کصمال کسگشاد کصگشاد کونیباز گاییدن گاییدم گاییدنت گاییده گاینده گاییدنی گاییدنتون گاییدنیه میگامت میگایمت بگام بگایم بگایمت بکنت بکنمت کصلیس ساکزن ساکزدن ساکزنی ساکس زناکار شهوتی شهوتپرست آلتتناسلی آلتجنسی واژن کلیتوریس اورگاسم ارگاسم انزال ماستربیشن مستربیشن جندهباز فاحشه فاحشگی هرزه هرزگی jaq jagh jagh jaqi jaghi jaghy jagi jaqy jighi jeghi jeqi jeqy jegi jgh jghi jqi jaqzan jaghzan jaghzadan jaqzadan jaghbaz khodarzayi khoderzayi khoderezaei estemna estemnaa seks sekssi seksi sexchat sexkar sexbaz pornstar pornography p0rn masturbate masturbate masturbation fap fapping jerkoff jerkingoff cumshot creampie anal oral orgasm orgazm penis vagina clitoris dildo sexting gangbang hentai xxx gayidan gaeidan gaidan gayidam gayidani gayidane gayide migamet migayamat migayamet begamet begayam begonam bokonamet sakzan sakzadan sakzani sakzadan kirles kirlis kirmak kirmaal kirkhor koonlis koonkesh koonkhor koslis kosles koskhor kosmaal kosgoshad faheshe fahesheh harze harzeh shahvati'.split(' ').filter(Boolean)
const adultExact=new Set(['جق','جقی','سکس','jaq','jaqi','jagh','jaghi','jaghy','jagi','jaqy','jeqi','jeqy','jeghi','jighi','jgh','jghi','jqi','jegi','fap','anal','oral','sex','xxx','زنا','انزال','واژن','کلیتوریس','penis','vagina','clitoris','orgasm','orgazm','dildo','هرزه','harze','harzeh','sakzan','saks','ساکس'])
const shortWords=new Set(['ass','sex','cum','fag','tit','کس','کص','کون','گه','گای','خر','کیر','kir','ker','kos','kun','koon','koun','goh','koos','koss'])
const exactOnly=new Set([...adultExact,'goh','kir','ker','kos','koss','koos','kun','koon','koun','kosher','kire','kuni','kooni','گوه','گاو','گوساله','ابله','خر','کیر','کون','کس','کص','گه','گای','ass','sex','cum','fag','tit','cock','dick','rape','pedo','lashi'])
// Common legitimate names/words that contain an accidental substring.
const legitimate=new Set(['dickens','scunthorpe','classic','classical','assistant','passion','cassie','cassidy','shakira','shakir','kiran','kirei','kosher','کیران','شاکیر','شاکیرا','کسری','کسرا','کسراء','کسریا','کسر','کسایی','گوهری','گوهر','گوهرشاد'])
const confusable={'а':'a','е':'e','о':'o','р':'p','с':'c','х':'x','у':'y','і':'i','ј':'j','ѕ':'s','ԁ':'d','һ':'h','к':'k','м':'m','т':'t','в':'b','н':'h','ӏ':'l','α':'a','β':'b','ε':'e','ι':'i','κ':'k','ο':'o','ρ':'p','τ':'t','υ':'u','χ':'x','ν':'v','σ':'s','ς':'s','η':'n','ζ':'z','ı':'i'}
const digits={'0':'o','1':'i','2':'z','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g','۰':'o','۱':'i','۲':'z','۳':'e','۴':'a','۵':'s','۶':'g','۷':'t','۸':'b','۹':'g','٠':'o','١':'i','٢':'z','٣':'e','٤':'a','٥':'s','٦':'g','٧':'t','٨':'b','٩':'g'}
const latinToFa={'a':'ا','b':'ب','c':'ک','d':'د','e':'ی','f':'ف','g':'گ','h':'ه','i':'ی','j':'ج','k':'ک','l':'ل','m':'م','n':'ن','o':'و','p':'پ','q':'ق','r':'ر','s':'س','t':'ت','u':'و','v':'و','w':'و','x':'خ','y':'ی','z':'ز'}
const faToLatin={'ا':'a','ب':'b','پ':'p','ت':'t','ث':'s','ج':'j','چ':'ch','ح':'h','خ':'kh','د':'d','ذ':'z','ر':'r','ز':'z','ژ':'zh','س':'s','ش':'sh','ص':'s','ض':'z','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ک':'k','گ':'g','ل':'l','م':'m','ن':'n','و':'o','ه':'h','ی':'i'}
const collapse=s=>s.replace(/(.)\1+/gu,'$1')
function normalizeName(value){
  return value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}ـ]/gu,'')
    .replace(/[يىئ]/g,'ی').replace(/ك/g,'ک').replace(/[أإآٱ]/g,'ا').replace(/[ؤ]/g,'و').replace(/[ةۀ]/g,'ه')
    .replace(/./gu,c=>confusable[c]??digits[c]??c)
}
const blocked=[...new Set([...latinWords,...persianWords,...finglishWords,...adultNames,...shortWords].map(normalizeName))]
const compact=s=>s.replace(/[^\p{L}\p{N}]/gu,'')
function nearWord(a,b){
  if(a===b||Math.abs(a.length-b.length)>1)return false
  if(a.length===b.length){
    const different=[]
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])different.push(i)
    return different.length===1||(different.length===2&&different[1]===different[0]+1&&a[different[0]]===b[different[1]]&&a[different[1]]===b[different[0]])
  }
  if(a.length>b.length)[a,b]=[b,a]
  let i=0;while(i<a.length&&a[i]===b[i])i++
  return a.slice(i)===b.slice(i+1)
}
const fuzzyWords=new Set(['fuck','fucking','motherfucker','bullshit','bitch','asshole','dickhead','cunt','pussy','whore','bastard','idiot','retard','nigger','nigga','porn','blowjob','koskesh','koskhol','jendeh','dayoos','ahmagh','haroomzade','madarjende','مادرجنده','حرامزاده','حرومزاده','قرمساق','بی ناموس'].map(normalizeName).map(compact).filter(w=>w.length>=5))
export function prohibitedName(value){
  if(typeof value!=='string')return false
  const normalized=normalizeName(value)
  const raw=compact(normalized)
  const parts=normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const candidates=new Set([raw,...parts])
  // Strip only outer numeric decorations before leetspeak conversion.
  const unnumbered=value.normalize('NFKC').replace(/^[\p{N}\p{P}\p{S}\s]+|[\p{N}\p{P}\p{S}\s]+$/gu,'')
  candidates.add(compact(normalizeName(unnumbered)))
  // Recognize an explicit adult marker, without blocking ordinary years.
  if(/^(?:18|۱۸|١٨)\s*\+$|^\+\s*(?:18|۱۸|١٨)$/u.test(value.trim()))return true
  if(/[a-z]/.test(raw)&&/[\u0600-\u06ff]/u.test(raw)){
    candidates.add([...raw].map(c=>latinToFa[c]??c).join(''))
    candidates.add([...raw].map(c=>faToLatin[c]??c).join(''))
  }
  for(const s of [...candidates])candidates.add(collapse(s))
  for(const s of candidates){
    if(!s||legitimate.has(s))continue
    for(const word of blocked){
      const simple=compact(word),fold=collapse(simple)
      if(s===simple||s===fold)return true
      if(!exactOnly.has(word)&&!exactOnly.has(simple)&&simple.length>=4&&s.includes(simple))return true
      if(!exactOnly.has(word)&&simple.length>=5&&fold.length>=4&&collapse(s).includes(fold))return true
      // Catch short profanity split by separators or adorned with digits.
      if(shortWords.has(simple)&&parts.length>1&&raw===simple)return true
    }
    for(const word of fuzzyWords)if(nearWord(s,word))return true
  }
  return false
}
const publicName=p=>prohibitedName(p.name)?'همسایه '+p.actor:p.name
const doorLeaseMs=15000
function expireDoors(world,now){
  let changed=false
  for(const p of world)if(p.doorOpen&&(!Number.isFinite(p.doorUntil)||p.doorUntil<=now)){
    p.doorOpen=false;delete p.doorUntil;changed=true
  }
  return changed
}

// Recovery PINs are separate from high-entropy device credentials. Never use a PIN as a bearer token.
const RECOVERY_LIMIT=5,RECOVERY_WINDOW=86400000
const accountHash=token=>createHash('sha256').update('Bearer '+token).digest('hex')
const matchesAccount=(p,hash)=>p.hash===hash||(Array.isArray(p.deviceHashes)&&p.deviceHashes.includes(hash))
const pinDigest=(pin,salt)=>scryptSync(pin,salt,32)
const badRecovery=()=>({save:false,data:{error:'پلاک یا کد بازیابی نادرست است، یا مهلت تلاش‌ها تمام شده است.',code:'RECOVERY_DENIED'}})
function recoverAccount(world,input,now){
  if(!Number.isSafeInteger(input.plate)||input.plate<101||typeof input.pin!=='string'||!/^\d{6}$/.test(input.pin))return badRecovery()
  const p=world.find(p=>p.actor===input.plate&&p.personal),r=p?.recovery
  if(!r||playerBlock(p,now)||typeof r.salt!=='string'||!(/^[a-f0-9]{32}$/).test(r.salt)||typeof r.digest!=='string'||!(/^[a-f0-9]{64}$/).test(r.digest))return badRecovery()
  // Persist the attempt budget with the same CAS as account data: cold starts, different IPs
  // and concurrent requests cannot reset it. Only authenticated PIN replacement can reset it.
  const current=Number.isFinite(r.window)&&now>=r.window&&now-r.window<RECOVERY_WINDOW
  const attempts=current?(Number.isSafeInteger(r.failures)?r.failures:0):0
  if(attempts>=RECOVERY_LIMIT)return badRecovery()
  if(!timingSafeEqual(pinDigest(input.pin,r.salt),Buffer.from(r.digest,'hex'))){
    r.window=current?r.window:now;r.failures=attempts+1
    return {...badRecovery(),save:true}
  }
  const token=randomUUID()
  p.deviceHashes=[...(Array.isArray(p.deviceHashes)?p.deviceHashes:[]),accountHash(token)].slice(-20)
  r.failures=0;delete r.window
  return {save:true,data:{token,actor:p.actor}}
}
export function change(world,hash,action,input,ready,now=Date.now(),context={}){
  if(action==='recoverHome')return recoverAccount(world,input,now)
  let player=world.find(p=>matchesAccount(p,hash)),fresh=false
  const blocked=playerBlock(player,now)
  if(blocked)return {save:false,data:blocked}
  if(action==='createRecoveryPin'){
    if(!player?.personal)return
    const pin=String(randomInt(100000,1000000)),salt=randomBytes(16).toString('hex')
    player.recovery={salt,digest:pinDigest(pin,salt).toString('hex'),failures:0}
    return {save:true,data:{pin,actor:player.actor}}
  }
  if(action==='mayorStatus')return isMayor(player)?{save:false,data:mayorPrivate(world,player,now)}:undefined
  if(action==='mayorCommand'){
    const result=mayorCommand(world,player,input,now,randomUUID)
    if(!result)return undefined
    // Return the committed municipal state with the acknowledgement, without a second request.
    return {...result,data:{...result.data,municipal:mayorPrivate(world,player,now)}}
  }
  const expired=expireDoors(world,now)
  const rename=!!player&&prohibitedName(player.name)
  const setup=()=>({save:expired,data:{setup:true,previous:rename?'':player?.name||'',renameRequired:rename}})
  if(rename&&action!=='join')return action==='state'?setup():undefined
  if(action==='join'&&(!player?.personal||rename)){
    if(input.name==null)return setup()
    const name=typeof input.name==='string'?input.name.trim().normalize('NFC'):''
    if(prohibitedName(name))return {save:expired,data:{error:'نام کاربری نامناسب است؛ نام دیگری انتخاب کن.',code:'BAD_NAME'}}
    if(!nameRules.test(name)||!/[\p{L}\p{N}]/u.test(name))return
    if(!player){
      const actor=world.reduce((max,p)=>Math.max(max,p.actor),100)+1
      player={hash,actor,theme:0,sent:[],inbox:[],doorOpen:false}
      world.push(player)
    }
    player.name=name
    if(rename){player.doorOpen=false;delete player.doorUntil;delete player.visitingHome}
    player.personal=true
    fresh=true
  }
  if(!player)return
  const {actor,inbox,sent,mine}=player
  const result=(data={ok:true},save=true)=>({data,save:save||expired})
  if(action==='saveHomeLayout'){
    const saved=saveLayout(player,input,context.insideOwn)
    if(!saved)return undefined
    return result(saved,!saved.error)
  }
  if(action==='doorHeartbeat'){
    const renewed=player.doorOpen&&input.visible===true
    if(renewed)player.doorUntil=now+doorLeaseMs
    return result({doorOpen:!!player.doorOpen},!!renewed)
  }
  if(action==='join'||action==='state'){
    const renewed=player.doorOpen&&input.visible===true
    if(renewed)player.doorUntil=now+doorLeaseMs
    const requestedHome=input.home==null?actor:input.home
    if(!Number.isSafeInteger(requestedHome))return
    const host=world.find(p=>p.actor===requestedHome)
    if(!host)return
    let entered=false
    if(requestedHome===actor&&action==='join'&&player.visitingHome!=null){
      delete player.visitingHome
      entered=true
    }
    if(requestedHome!==actor){
      if(input.enter===true){
        if(!host.doorOpen||prohibitedName(host.name))return result({error:'در خانه بسته است.'},false)
        entered=player.visitingHome!==requestedHome
        player.visitingHome=requestedHome
      }else if(player.visitingHome!==requestedHome)return
    }
    const homes={},themes={},doors={},decor={},homeLayouts={}
    for(const p of world){
      homes[p.actor]=publicName(p);themes[p.actor]=p.theme;doors[p.actor]=!!p.doorOpen&&!prohibitedName(p.name)
      if(doors[p.actor]){const l=readLayout(p.homeLayout);if(l.items.length)homeLayouts[p.actor]=l.items}
      // Only publicly visible, placed decoration models. Never share letters,
      // gift IDs, senders, or unplaced/ unopened packages.
      if(doors[p.actor]||p.actor===requestedHome)decor[p.actor]=(p.inbox||[])
        .filter(i=>i.opened&&i.collected&&Number.isInteger(i.slot)&&i.slot>=0&&i.slot<24&&Number.isInteger(i.gift)&&i.gift>=0&&i.gift<20)
        .map(({slot,gift})=>({slot,gift}))
    }
    const visible=inbox.map(({body,...item})=>item)
    return result({
      live:true,actor,home:requestedHome,homeName:publicName(host),homes,themes,ready,sent,look:validLook(player.look)?player.look:actor%5,
      ...(publicTown(world,now)?{town:publicTown(world,now)}:{}),
      ...(isMayor(player)?{mayor:true,mayorPowers:normalizePowers(player.townSettings?.powers),mayorRevision:mayorPrivate(world,player,now).revision}:{}),
      mine:mine&&{id:mine.id,posted:0,gift:mine.gift,design:mine.design},
      inbox:visible,doors,decor,homeLayouts,homeLayout:readLayout(host.homeLayout),doorOpen:!!host.doorOpen
    },fresh||entered||!!renewed)
  }
  const {id,gift,body,design,to,slot,theme}=input
  if(action==='doorState'&&typeof input.open==='boolean'){
    player.doorOpen=input.open
    if(input.open)player.doorUntil=now+doorLeaseMs
    else delete player.doorUntil
    return result({doorOpen:player.doorOpen})
  }
  if(action==='visitLeave'){
    const left=player.visitingHome!=null
    delete player.visitingHome
    return result({left},left)
  }
  if(action==='look'&&player.personal&&validLook(input.look)){
    player.look=input.look
    delete player.avatar
    return result({look:player.look})
  }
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

// The private GET can return W/"..." in SDK 2.9.0. Blob's write precondition
// expects the same opaque version without the weak prefix (vercel/storage#1121).
export const strongETag=etag=>etag.replace(/^W\//,'')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const isConflict=error=>['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(error?.name)||
  /already exists|precondition failed|etag mismatch/i.test(error?.message||'')
export function createHandler({read=get,write=put,wait=delay}={}){
  return async function handle(req,res){
    res.setHeader('Cache-Control','private, no-store')
    const token=req.headers.authorization
    if(req.method!=='POST'||!token||!/^Bearer [a-f0-9-]{36}$/.test(token))return res.status(403).end()
    const hash=createHash('sha256').update(token).digest('hex')
    const input=req.body
    if(!input||typeof input!=='object')return res.status(400).end()
    if(input.action==='playerDirectory'){
      // Read-only, authenticated directory. No keys, positions or private messages.
      const accounts=await read(key,{access:'private',useCache:false})
      const world=accounts?await new Response(accounts.stream).json():[]
      const player=world.find(p=>matchesAccount(p,hash)&&p.personal)
      if(!player||prohibitedName(player.name))return res.status(403).end()
      const blocked=playerBlock(player,Date.now())
      if(blocked)return res.status(403).json(blocked)
      const file=await read('street-presence-v1.json',{access:'private',useCache:false})
      const rows=file?await new Response(file.stream).json():[]
      const now=Date.now(),online=new Set(rows.filter(p=>!p.invisible&&Number.isFinite(p.at)&&p.at<=now&&now-p.at<12000).map(p=>p.actor))
      const players=world.filter(p=>p.personal&&!prohibitedName(p.name)).map(p=>({actor:p.actor,name:p.name,online:online.has(p.actor)}))
        .sort((a,b)=>Number(b.online)-Number(a.online)||a.actor-b.actor)
      return res.json({players,onlineCount:players.filter(p=>p.online).length,total:players.length})
    }
    if(input.action==='voiceConfig'){
      const accounts=await read(key,{access:'private',useCache:false})
      const world=accounts?await new Response(accounts.stream).json():[]
      const player=world.find(p=>matchesAccount(p,hash)&&p.personal)
      if(!player||prohibitedName(player.name))return res.status(403).end()
      const blocked=playerBlock(player,Date.now())
      if(blocked)return res.status(403).json(blocked)
      const keyId=process.env.ALLEY_TURN_KEY_ID,secret=process.env.ALLEY_TURN_API_TOKEN
      if(!keyId||!secret)return res.json({iceServers:[],relay:false})
      try{
        const response=await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+encodeURIComponent(keyId)+'/credentials/generate-ice-servers',{
          method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({ttl:900}),signal:AbortSignal.timeout(6000)
        })
        if(!response.ok)return res.json({iceServers:[],relay:false})
        const data=await response.json()
        return res.json({iceServers:Array.isArray(data.iceServers)?data.iceServers:[],relay:true})
      }catch{return res.json({iceServers:[],relay:false})}
    }
    let player,accountsWorld
    if(input.action==='presence'){
      const accounts=await read(key,{access:'private',useCache:false})
      accountsWorld=accounts?await new Response(accounts.stream).json():[]
      player=accountsWorld.find(p=>matchesAccount(p,hash))
      if(!player||prohibitedName(player.name))return res.status(403).end()
      const blocked=playerBlock(player,Date.now())
      if(blocked)return res.status(403).json(blocked)
      // Derived exclusively from authenticated account and persisted settings.
      player={actor:player.actor,name:player.name, ...(isMayor(player)?{mayor:true,powers:normalizePowers(player.townSettings?.powers)}:{})}
      const account=accountsWorld.find(p=>matchesAccount(p,hash))
      player.pairAllowed=new Set(accountsWorld.filter(p=>p.personal&&!prohibitedName(p.name)&&!playerBlock(p,Date.now())&&(input.home==null||p.actor===input.home||p.visitingHome===input.home)).map(p=>p.actor))
      if(input.home!=null){
        const host=Number.isSafeInteger(input.home)&&accountsWorld.find(p=>p.actor===input.home)
        const allowed=host&&(input.home===player.actor||account.visitingHome===input.home)
        if(!allowed)return res.status(403).end()
      }
    }
    // Require a recent authenticated indoor presence, not a client edit flag.
    let indoorActor=null
    if(input.action==='saveHomeLayout'){
      const accounts=await read(key,{access:'private',useCache:false})
      const world=accounts?await new Response(accounts.stream).json():[]
      const account=world.find(p=>matchesAccount(p,hash)&&p.personal)
      if(!account||account.actor!==input.home||account.visitingHome!=null)return res.status(403).json({code:'LAYOUT_FORBIDDEN'})
      const f=await read('street-presence-v1.json',{access:'private',useCache:false})
      const rows=f?await new Response(f.stream).json():[]
      const now=Date.now()
      if(!rows.some(p=>p.actor===account.actor&&p.home===account.actor&&p.at<=now&&now-p.at<12000&&Math.abs(p.x)<4.1&&p.z>=-2.26&&p.z<2.72))return res.status(403).json({code:'LAYOUT_FORBIDDEN'})
      indoorActor=account.actor
    }
    const path=player?'street-presence-v1.json':key
    for(let n=0;n<8;n++){
      const file=await read(path,{access:'private',useCache:false})
      const world=file?await new Response(file.stream).json():[]
      const now=Date.now()
      const nearby=player&&updatePresence(world,player,input,now)
      const result=player?(nearby&&{save:nearby.save,data:{players:nearby.players,taxis:nearby.taxis,...(nearby.chatAck?{chatAck:nearby.chatAck}:{}),...(nearby.pairAck?{pairAck:nearby.pairAck}:{}),...(nearby.selfPair?{selfPair:nearby.selfPair}:{}),...(input.campSeat!=null?{campSeat:nearby.campSeat}: {})}}):
        change(world,hash,input.action,input,now>=release,now,{insideOwn:indoorActor!==null&&indoorActor===input.home})
      if(!result)return res.status(input.action==='mayorStatus'||input.action==='mayorCommand'?403:409).json({})
      if(result.data.code==='TOWN_BLOCKED')return res.status(403).json(result.data)
      if(input.action==='mayorStatus'&&input.map!==false){
        // A missing/unavailable presence feed must not disable municipal commands.
        try{
          const file=await read('street-presence-v1.json',{access:'private',useCache:false})
          const rows=file?await new Response(file.stream).json():[]
          result.data.map=mayorPublicMap(world,rows,now)
        }catch(error){
          console.warn('Municipal map unavailable:',error?.name||'Error')
          result.data.map=[];result.data.mapUnavailable=true
        }
      }
      if(player&&input.home!=null){
        const host=accountsWorld.find(p=>p.actor===input.home)
        const allowed=new Set([host.actor,...accountsWorld.filter(p=>p.visitingHome===host.actor).map(p=>p.actor)])
        result.data.players=result.data.players.filter(p=>allowed.has(p.actor))
      }
      if(player){
        const allowedNames=new Map(accountsWorld.filter(p=>!prohibitedName(p.name)&&!playerBlock(p,now)).map(p=>[p.actor,p]))
        result.data.players=result.data.players.filter(p=>allowedNames.has(p.actor)&&!p.invisible).map(p=>({...p,name:allowedNames.get(p.actor).name,look:validLook(allowedNames.get(p.actor).look)?allowedNames.get(p.actor).look:p.actor%5,mayor:isMayor(allowedNames.get(p.actor))}))
        result.data.taxis=result.data.taxis.filter(t=>allowedNames.has(t.actor)).map(t=>({...t,mayor:isMayor(allowedNames.get(t.actor))&&t.mayor===true}))
      }
      if(result.save){
        try{
          await write(path,JSON.stringify(nearby?.rows||world),{access:'private',addRandomSuffix:false,
            ...(file?{allowOverwrite:true,ifMatch:strongETag(file.blob.etag)}:{allowOverwrite:false})})
        }catch(error){
          if(!isConflict(error)){
            console.error('Game storage write failed:',error?.name||'Error')
            res.setHeader('Retry-After','2')
            return res.status(503).json({code:'STORAGE_UNAVAILABLE',retryable:true})
          }
          if(n===7){res.setHeader('Retry-After','2');return res.status(503).json({code:'RETRY_JOIN'})}
          await wait(Math.min(800,80*2**n)+Math.random()*200)
          continue
        }
      }
      // A mayor acknowledgement is emitted only after the authoritative write
      // succeeded, or after an idempotent retry found the same request in audit.
      if(input.action==='mayorCommand')result.data.committed=true
      if(input.action==='join'||input.action==='state')result.data.serverTime=Date.now()
      return res.json(result.data)
    }
  }
}

export default createHandler()
