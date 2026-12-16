// Permanent public land; coordinates and player addresses are unchanged.
export const COMMUNITY=Object.freeze({name:'خانهٔ انار',x:55,z:22,firstLot:4,lastLot:7,minX:35.5,maxX:74.5,minZ:11.9,maxZ:29.8,front:16,back:29,left:38,right:72,floorHeight:3.4,liftX:55,liftZ:25.9})
export const COMMUNITY_FLOORS=Object.freeze(['سالن‌ها و پذیرش','کتابخانه و دفتر شهردار','تراس آسمان'])
export const communityPlot=lot=>Number.isInteger(lot)&&lot>=4&&lot<=7
export const communityArea=(x,z)=>x>=COMMUNITY.minX&&x<=COMMUNITY.maxX&&z>=COMMUNITY.minZ&&z<=COMMUNITY.maxZ
export const communityInterior=(x,z)=>x>38.19&&x<71.81&&z>=16.12&&z<28.81
export const communityOffice=(x,z)=>x>58.2&&z>22.5
export const communityFloorHeight=floor=>Number.isInteger(floor)&&floor>=0&&floor<=2?floor*COMMUNITY.floorHeight:0
export const nearCommunityLift=(x,z)=>Math.hypot(x-COMMUNITY.liftX,z-COMMUNITY.liftZ)<2.7
export const communityFloorAllowed=(x,z,floor,mayor=false)=>Number.isInteger(floor)&&floor>=0&&floor<=2&&communityInterior(x,z)&&(floor!==1||mayor||!communityOffice(x,z))
// Door openings and room finish palette are the authoritative plan, shared by rendering and collision.
const room=(floor,id,name,side,back,colors)=>Object.freeze({floor,id,name,side,back,colors:Object.freeze(colors),x:side<0?45.1:64.9,z:back?25.65:19.25,minX:side<0?38.2:58.2,maxX:side<0?51.8:71.8,minZ:back?22.5:16.12,maxZ:back?28.8:22.5,doorX:side<0?51.8:58.2,doorZ:back?25.6:19.4})
export const COMMUNITY_ROOMS=Object.freeze([
  room(0,'salon','سالن دورهمی',-1,false,['#9b4052','#663a4b','#e8b977','#d9b696']),
  room(0,'tea','چایخانه',1,false,['#307b78','#335e61','#e8bb73','#bdc4a6']),
  room(0,'gallery','گالری یلدا',-1,true,['#78659b','#48435d','#e5bf7b','#d6c6de']),
  room(0,'event','اتاق رویداد',1,true,['#bd8754','#704b43','#f0ca8c','#d7bd94']),
  room(1,'library','کتابخانه',-1,false,['#59775c','#3a5145','#d5b674','#c7c7a0']),
  room(1,'study','اتاق مطالعه',-1,true,['#526d9c','#3b496b','#d9b882','#b4c3db']),
  room(1,'council','اتاق شورا',1,false,['#814e70','#583b58','#e5bf83','#d5b5cb']),
  room(1,'mayor','دفتر شهردار',1,true,['#38665d','#293f3d','#efc17b','#c5bda0'])
])
export const communityRoomAt=(x,z,floor)=>COMMUNITY_ROOMS.find(r=>r.floor===floor&&x>r.minX&&x<r.maxX&&z>r.minZ&&z<r.maxZ)
const walls=[]
function wall(floor,axis,at,from,to,doors=[]){
  let start=from
  for(const [a,b] of doors){if(a>start)walls.push({floor,axis,at,from:start,to:a});start=b}
  if(to>start)walls.push({floor,axis,at,from:start,to})
}
for(let floor=0;floor<2;floor++){
  for(const at of [51.8,58.2])wall(floor,'x',at,16.12,28.8,[[18.28,20.52],[24.48,26.72]])
  wall(floor,'z',22.5,38.2,51.8)
  wall(floor,'z',22.5,58.2,71.8)
}
export const COMMUNITY_WALLS=Object.freeze(walls.map(Object.freeze))
// Each pavilion has its own table, chairs and collision footprints.
export const COMMUNITY_ROOF_TABLES=Object.freeze([
  {id:'ruby',x:44.7,z:20.2,w:2.55,d:1.15,capacity:6,color:'#a74759'},
  {id:'jade',x:65.3,z:20.2,w:2.55,d:1.15,capacity:6,color:'#317b72'},
  {id:'amber',x:44.7,z:25.65,w:1.72,d:1.18,capacity:4,color:'#a47a46'},
  {id:'violet',x:65.3,z:25.65,w:1.72,d:1.18,capacity:4,color:'#78618e'}
].map(Object.freeze))
export const COMMUNITY_ROOF_POSTS=Object.freeze(COMMUNITY_ROOF_TABLES.flatMap(t=>[-1,1].flatMap(a=>[-1,1].map(b=>Object.freeze({x:t.x+a*2.7,z:t.z+b*2.12})))))
const seats=[]
const chair=(id,floor,x,z,yaw,style='chair')=>seats.push(Object.freeze({id:'community-'+id,zone:'community',floor,x,z,yaw,style,kind:'chair'}))
// Camera forward is -Z rotated by yaw. Chair backs always face the opposite way.
for(const [j,x] of [45.5,64.5].entries())for(const [i,z] of [18.25,19.7,21.15].entries())for(const side of [-1,1])chair(j+'-'+i+'-'+(side<0?0:1),0,x+side*1.62,z,side<0?-Math.PI/2:Math.PI/2,j?'tea':'salon')
for(const [r,x] of [61.1,62.8,64.5,66.2].entries())for(const [c,z] of [23.45,24.5,26.7,27.75].entries())chair('event-'+r+'-'+c,0,x,z,-Math.PI/2,'event')
chair('library',1,45.5,18.2,Math.PI,'reading')
chair('study-a',1,41.7,25.85,0,'reading');chair('study-b',1,47.8,26.15,Math.PI,'reading')
for(const [i,x] of [63.1,64.7,66.3,67.9].entries())for(const side of [-1,1])chair('council-'+i+'-'+side,1,x,19.5+side*1.35,side<0?Math.PI:0,'council')
chair('council-head',1,69.2,19.5,Math.PI/2,'council')
chair('mayor',1,69,26.25,Math.PI/2,'mayor')
for(const [i,z] of [25.25,27.25].entries())chair('visitor-'+i,1,64.55,z,-Math.PI/2,'visitor')
for(const t of COMMUNITY_ROOF_TABLES){
 const xs=t.capacity===6?[-.88,0,.88]:[-.48,.48]
 for(const side of [-1,1])for(const [i,dx] of xs.entries())chair('roof-'+t.id+'-'+side+'-'+i,2,t.x+dx,t.z+side*1.35,Math.atan2(dx,side*1.35),'roof')
}
export const COMMUNITY_SEATS=Object.freeze(seats)
// The stage backdrop is flush to the inside of the structural wall, not a
// freestanding curtain that can be walked through. Keep the lectern aisle open.
export const COMMUNITY_STAGE=Object.freeze({minX:68.45,maxX:71.7,minZ:23.05,maxZ:28.25,stepX:67.15,height:.6,curtainX:71.54})
export const COMMUNITY_SIDE_SCREENS=Object.freeze([
  Object.freeze({x:36.65,z:15.12,w:3.10,d:.48}),
  Object.freeze({x:73.4,z:15.12,w:3.00,d:.48})
])
export const COMMUNITY_SHELL=Object.freeze({left:38.55,right:71.45,front:16.53,back:28.46,entryHalf:2.34})
export function communityShellClear(x,z,floor){
  const s=COMMUNITY_SHELL
  if(floor===0&&z<15.64)return true
  if(x<s.left||x>s.right||z>s.back)return false
  if(z<s.front)return floor===0&&Math.abs(x-COMMUNITY.x)<=s.entryHalf
  return true
}
export function communityScreenBlocked(x,z){
  return COMMUNITY_SIDE_SCREENS.some(s=>Math.abs(x-s.x)<s.w/2+.24&&Math.abs(z-s.z)<s.d/2+.24)
}
export function communityGround(x,z,floor){
  const base=communityFloorHeight(floor),s=COMMUNITY_STAGE
  if(floor!==0||z<s.minZ||z>s.maxZ||x<s.stepX||x>s.maxX)return base
  return base+s.height*Math.min(1,Math.max(0,(x-s.stepX)/(s.minX-s.stepX)))
}
export const COMMUNITY_TEA=Object.freeze([18.25,19.7,21.15].flatMap(z=>[-1,1].map(side=>Object.freeze({x:64.5+side*.48,y:1.035,z,side}))))
const item=(floor,kind,x,z,w,d,extra={})=>Object.freeze({floor,kind,x,z,w,d,...extra})
export const COMMUNITY_SOLIDS=Object.freeze([
  item(0,'salonTable',45.5,19.7,1.55,4.0),item(0,'teaTable',64.5,19.7,1.55,4.0),
  ...seats.map(s=>item(s.floor,'chair',s.x,s.z,.74,.74)),
  item(0,'fireplace',39.25,19.5,1.22,2.4),item(0,'teabar',70.9,19.45,.95,4.5),
  item(0,'display',40.1,25.6,1.6,2.0),item(0,'display',45.8,27.9,3.0,.72),item(0,'display',48.2,25.8,1.5,1.4),
  item(0,'lectern',69.08,25.65,.86,.76),item(0,'reception',53.1,17.65,1.45,1.4),
  item(0,'stagePost',68.73,23.31,.50,.46),item(0,'stagePost',68.73,27.99,.50,.46),item(0,'stageCurtain',71.54,25.65,.30,5.42),
  item(1,'bookshelf',39.1,19.3,.72,4.7),item(1,'bookshelf',45.0,21.75,5.2,.62),item(1,'bookshelf',46.0,16.95,4.7,.65),
  item(1,'reading',45.5,19.5,2.1,1.1),item(1,'reading',41.7,24.6,2.4,1.15),item(1,'reading',47.8,27.4,2.4,1.15),
  item(1,'council',65.5,19.5,4.9,1.55),item(1,'councilCabinet',60.0,17.0,2.2,.72),
  item(1,'mayorDesk',67.05,26.25,1.45,3.35),item(1,'cabinet',70.9,24.25,.85,2.1),item(1,'mayorCredenza',60.15,27.9,2.6,.70),
  ...COMMUNITY_ROOF_TABLES.map(t=>item(2,'roofTable',t.x,t.z,t.w,t.d,{color:t.color})),
  ...COMMUNITY_ROOF_POSTS.map(p=>item(2,'roofPost',p.x,p.z,.30,.30)),
  ...[[40.3,23],[69.7,23],[50.3,27.5],[59.7,27.5],[50.3,17.4],[59.7,17.4]].map(([x,z])=>item(2,'largePlant',x,z,.94,.94)),
  item(2,'telescope',55,18.4,.95,1.05),item(2,'planter',55,28.3,1.2,.8),
  ...[0,1].flatMap(floor=>[[39.5,17.1],[50.3,27.65],[60,17.15],[70.65,28.0],[53.0,23.0],[57.0,23.0]].map(([x,z])=>item(floor,'largePlant',x,z,.94,.94))).filter(s=>!(s.floor===1&&s.x===60&&s.z===17.15)&&!(s.floor===0&&s.x===70.65&&s.z===28.0)),
  item(0,'largePlant',59.15,23.25,.94,.94)
])
export function communityWalkable(x,z,floor=0,mayor=false){
  if(!communityArea(x,z)||!Number.isInteger(floor)||floor<0||floor>2)return false
  if(communityScreenBlocked(x,z)||!communityShellClear(x,z,floor))return false
  if(floor===0&&z<16.12)return true
  if(!communityFloorAllowed(x,z,floor,mayor))return false
  if(Math.abs(x-55)<1.42&&z>27.48&&z<27.99)return false
  if(floor===2&&Math.abs(x-55)>13.3&&z>16.45&&z<19.75)return false
  for(const w of COMMUNITY_WALLS)if(w.floor===floor){const perpendicular=w.axis==='x'?x:z,parallel=w.axis==='x'?z:x;if(Math.abs(perpendicular-w.at)<.40&&parallel>w.from-.18&&parallel<w.to+.18)return false}
  return !COMMUNITY_SOLIDS.some(s=>s.floor===floor&&Math.abs(x-s.x)<s.w/2+.18&&Math.abs(z-s.z)<s.d/2+.18)
}
