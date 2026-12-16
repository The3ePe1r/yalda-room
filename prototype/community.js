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
const seats=[]
for(const [j,x] of [45.5,64.5].entries())for(const [i,z] of [18.25,19.7,21.15].entries())for(const side of [-1,1])seats.push(Object.freeze({id:'community-'+j+'-'+i+'-'+(side<0?0:1),zone:'community',x:x+side*1.62,z,yaw:side<0?-Math.PI/2:Math.PI/2,kind:'chair',floor:0}))
export const COMMUNITY_SEATS=Object.freeze(seats)
const item=(floor,kind,x,z,w,d,extra={})=>Object.freeze({floor,kind,x,z,w,d,...extra})
export const COMMUNITY_SOLIDS=Object.freeze([
  item(0,'salonTable',45.5,19.7,1.55,4.0),item(0,'teaTable',64.5,19.7,1.55,4.0),
  ...seats.map(s=>item(0,'chair',s.x,s.z,.76,.78)),
  item(0,'fireplace',39.25,19.5,1.22,2.4),item(0,'teabar',70.9,19.45,.95,4.5),
  item(0,'display',40.1,25.6,1.6,2.0),item(0,'display',45.8,27.9,3.0,.72),item(0,'display',48.2,25.8,1.5,1.4),
  item(0,'stage',66.8,27.3,7.2,2.4),item(0,'bench',63.8,24.0,2.5,.77),item(0,'bench',68,24.0,2.5,.77),
  item(0,'reception',53.1,17.65,1.45,1.4),
  item(1,'bookshelf',39.1,19.3,.72,4.7),item(1,'bookshelf',45.0,21.75,5.2,.62),item(1,'bookshelf',46.0,16.95,4.7,.65),
  item(1,'reading',45.5,19.5,2.1,1.1),item(1,'reading',41.7,24.6,2.4,1.15),item(1,'reading',47.8,27.4,2.4,1.15),
  item(1,'bench',40.8,27.7,3.1,.77),item(1,'council',65.5,19.5,4.7,2.1),item(1,'bench',69.9,21.65,2.2,.72),
  item(1,'mayorDesk',67.1,26.5,3.7,1.3),item(1,'cabinet',70.9,25.4,.85,3.5),item(1,'bench',63.1,27.6,2.55,.8),
  item(2,'bench',44,23.7,3.4,1.25),item(2,'bench',66,23.7,3.4,1.25),
  ...[40,70].flatMap(x=>[18,27].map(z=>item(2,'planter',x,z,.95,.95))),
  item(2,'telescope',55,18.4,.95,1.05),item(2,'planter',55,28.3,1.2,.8)
])
export function communityWalkable(x,z,floor=0,mayor=false){
  if(!communityArea(x,z)||!Number.isInteger(floor)||floor<0||floor>2)return false
  if(floor===0&&z<16.12)return z<15.68||Math.abs(x-55)<1.65
  if(!communityFloorAllowed(x,z,floor,mayor))return false
  if(Math.abs(x-55)<1.42&&z>27.48&&z<27.99)return false
  if(floor===2&&Math.abs(x-55)>13.3&&z>16.45&&z<19.75)return false
  for(const w of COMMUNITY_WALLS)if(w.floor===floor){const perpendicular=w.axis==='x'?x:z,parallel=w.axis==='x'?z:x;if(Math.abs(perpendicular-w.at)<.29&&parallel>w.from-.18&&parallel<w.to+.18)return false}
  return !COMMUNITY_SOLIDS.some(s=>s.floor===floor&&Math.abs(x-s.x)<s.w/2+.18&&Math.abs(z-s.z)<s.d/2+.18)
}
