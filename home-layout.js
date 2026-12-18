// Shared, deterministic placement rules; no browser or storage dependencies.
export const FURNITURE=Object.freeze({
  rug:{label:'قالی ترنج',category:'فرش',zone:'rug',w:1.25,d:.65,color:'#b92c46'},
  table:{label:'میز چوبی',category:'میز',zone:'floor',w:.68,d:.60,color:'#aa7447'},
  chair:{label:'صندلی مخمل',category:'صندلی',zone:'floor',w:.58,d:.58,color:'#137b79'},
  lamp:{label:'چراغ ایستاده',category:'چراغ',zone:'floor',w:.44,d:.44,color:'#ffc46e'},
  pomegranate:{label:'انار یلدایی',category:'تزئینات یلدایی',zone:'surface',w:.26,d:.26,color:'#d63c47'},
  plant:{label:'گلدان سبز',category:'گلدان',zone:'floor',w:.44,d:.44,color:'#69a77b'},
  frame:{label:'قاب ماه و کوه',category:'تزئین دیواری',zone:'wall',w:.62,d:.38,color:'#ad8ed8'},
  lantern:{label:'فانوس رومیزی',category:'دکوری کوچک',zone:'surface',w:.24,d:.24,color:'#eab45f'},
  'rug-teal':{label:'گلیم فیروزه‌ای',category:'فرش',zone:'rug',w:1.25,d:.65,color:'#2a8b8b'},
  'chair-rose':{label:'صندلی اناری',category:'صندلی',zone:'floor',w:.58,d:.58,color:'#b44863'},
  'lamp-blue':{label:'آباژور آبی',category:'چراغ',zone:'floor',w:.44,d:.44,color:'#8aaec9'},
  'plant-flower':{label:'گلدان گل یلدا',category:'گلدان',zone:'floor',w:.44,d:.44,color:'#d97691'},
  basket:{label:'سبد بافتنی',category:'تزئینات یلدایی',zone:'floor',w:.49,d:.49,color:'#c58b4f'},
  books:{label:'کتاب‌های رنگی',category:'دکوری کوچک',zone:'surface',w:.32,d:.28,color:'#a68cce'},
  candle:{label:'شمع یلدایی',category:'چراغ',zone:'surface',w:.23,d:.23,color:'#ffca77'},
  'frame-flower':{label:'قاب گل انار',category:'تزئین دیواری',zone:'wall',w:.62,d:.38,color:'#d86f81'},
  clock:{label:'ساعت چوبی',category:'تزئین دیواری',zone:'wall',w:.50,d:.38,color:'#cf9b66'},
  cushion:{label:'پاف مخملی',category:'صندلی',zone:'floor',w:.54,d:.54,color:'#c087bd'}
})
// Protected original korsi, sofas, stove, cat, gift shelves and central doorway.
// Coordinates are in the active room's local frame, never world coordinates.
export const SLOTS=Object.freeze([
  {id:'back-left',zone:'floor',x:-2,z:-1.85,y:0,label:'عقب چپ'},
  {id:'back-right',zone:'floor',x:2,z:-1.85,y:0,label:'عقب راست'},
  {id:'front-left',zone:'floor',x:-1.9,z:1.45,y:0,label:'جلو چپ'},
  {id:'front-right',zone:'floor',x:2,z:1.9,y:0,label:'جلو راست'},
  {id:'rug-front',zone:'rug',x:0,z:1.62,y:.048,label:'فرش جلو'},
  {id:'rug-back',zone:'rug',x:0,z:-1.62,y:.048,label:'فرش عقب'},
  {id:'wall-left',zone:'wall',x:-2.7,z:2.58,y:2.94,label:'دیوار چپ'},
  {id:'wall-right',zone:'wall',x:2.7,z:2.58,y:2.94,label:'دیوار راست'},
  ...['back-left','back-right','front-left','front-right'].map((id,i)=>({id:'top-'+id,zone:'surface',base:id,x:[-2,2,-1.9,2][i],z:[-1.85,-1.85,1.45,1.9][i],y:.66,label:'روی میز '+['عقب چپ','عقب راست','جلو چپ','جلو راست'][i]}))
])
export const slotById=id=>SLOTS.find(s=>s.id===id)
export const emptyLayout=()=>({version:1,revision:0,items:[]})
export function validateItems(items){
  if(!Array.isArray(items)||items.length>SLOTS.length)return null
  const used=new Set(),ids=new Set(),clean=[]
  for(const item of items){
    if(!item||typeof item!=='object'||typeof item.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(item.id)||ids.has(item.id)||!Object.hasOwn(FURNITURE,item.kind))return null
    const slot=slotById(item.slot),spec=FURNITURE[item.kind]
    if(!slot||slot.zone!==spec.zone||used.has(slot.id)||!Number.isInteger(item.rotation)||item.rotation<0||item.rotation>3)return null
    // Runners and wall frames fit their reserved rectangular slots at 0 or 180 degrees.
    if((spec.zone==='rug'||spec.zone==='wall')&&item.rotation%2)return null
    used.add(slot.id);ids.add(item.id)
    clean.push({id:item.id,kind:item.kind,slot:slot.id,rotation:item.rotation})
  }
  for(const item of clean){
    const slot=slotById(item.slot)
    if(slot.zone==='surface'&&!clean.some(p=>p.slot===slot.base&&p.kind==='table'))return null
  }
  return clean
}
export function readLayout(raw){
  const items=raw?.version===1&&Number.isSafeInteger(raw.revision)&&raw.revision>=0?validateItems(raw.items):null
  return items?{version:1,revision:raw.revision,items}:emptyLayout()
}
export function saveLayout(player,input,insideOwn){
  if(!player?.personal||player.visitingHome!=null||insideOwn!==true||input.home!==player.actor)return null
  const current=readLayout(player.homeLayout)
  if(input.revision!==current.revision||current.revision>=Number.MAX_SAFE_INTEGER)return {error:'چیدمان تغییر کرده؛ آخرین نسخه را دوباره باز کن.',code:'LAYOUT_CONFLICT',layout:current}
  const items=validateItems(input.items)
  if(!items)return {error:'محل یا ترکیب وسایل مجاز نیست.',code:'LAYOUT_INVALID'}
  const layout={version:1,revision:current.revision+1,items}
  player.homeLayout=layout
  return {layout}
}
export function floorBounds(items){
  return (items||[]).filter(p=>FURNITURE[p.kind]?.zone==='floor').map(p=>{
    const s=slotById(p.slot),f=FURNITURE[p.kind],swap=p.rotation%2
    return [s.x,s.z,(swap?f.d:f.w)/2+.19,(swap?f.w:f.d)/2+.19]
  })
}
export function removeItem(items,id){
  const target=items.find(p=>p.id===id),slot=target&&slotById(target.slot)
  return items.filter(p=>p.id!==id&&!(target?.kind==='table'&&slotById(p.slot)?.base===slot.id))
}
export function moveItem(items,id,destination){
  const target=items.find(p=>p.id===id)
  if(!target)return null
  const changed=items.map(p=>p.id===id?{...p,slot:destination}:target.kind==='table'&&slotById(p.slot)?.base===target.slot?{...p,slot:'top-'+destination}:p)
  return validateItems(changed)
}
