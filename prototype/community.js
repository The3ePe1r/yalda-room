// Dedicated municipal land replaces four decorative south-side houses, never player lots.
export const COMMUNITY=Object.freeze({name:'خانهٔ انار',x:55,z:22,firstLot:4,lastLot:7,minX:35.5,maxX:74.5,minZ:11.9,maxZ:29.8,front:16,back:29,left:38,right:72,floorHeight:3.4,liftX:55,liftZ:25.9})
export const COMMUNITY_FLOORS=Object.freeze(['سالن همگانی','کتابخانه و دفتر شهردار','تراس آسمان'])
export const communityPlot=lot=>Number.isInteger(lot)&&lot>=4&&lot<=7
export const communityArea=(x,z)=>x>=COMMUNITY.minX&&x<=COMMUNITY.maxX&&z>=COMMUNITY.minZ&&z<=COMMUNITY.maxZ
export const communityInterior=(x,z)=>x>38.19&&x<71.81&&z>=16.12&&z<28.81
export const communityOffice=(x,z)=>x>63.9&&z>22
export const communityFloorHeight=floor=>Number.isInteger(floor)&&floor>=0&&floor<=2?floor*COMMUNITY.floorHeight:0
export const nearCommunityLift=(x,z)=>Math.hypot(x-COMMUNITY.liftX,z-COMMUNITY.liftZ)<2.7
export const communityFloorAllowed=(x,z,floor,mayor=false)=>Number.isInteger(floor)&&floor>=0&&floor<=2&&communityInterior(x,z)&&(floor!==1||mayor||!communityOffice(x,z))
const seats=[]
for(const [j,x] of [45.5,64.5].entries())for(const [i,z] of [19.4,21.1,22.8].entries())for(const side of [-1,1])seats.push(Object.freeze({id:'community-'+j+'-'+i+'-'+(side<0?0:1),zone:'community',x:x+side*1.62,z,yaw:side<0?-Math.PI/2:Math.PI/2,kind:'chair'}))
export const COMMUNITY_SEATS=Object.freeze(seats)
// All collision rectangles are the same data used by the building furniture.
export const COMMUNITY_SOLIDS=Object.freeze([
  ...[45.5,64.5].map(x=>({floor:0,x,z:21.1,w:1.55,d:4.5})),
  ...seats.map(s=>({floor:0,x:s.x,z:s.z,w:.76,d:.78})),
  {floor:0,x:42,z:26.8,w:5.6,d:1.25},
  {floor:0,x:67,z:27,w:5.4,d:1.2},
  {floor:0,x:55,z:28.2,w:4.8,d:.8},
  ...[42,48].map(x=>({floor:1,x,z:27.9,w:4.8,d:.65})),
  {floor:1,x:44.5,z:21.3,w:3.2,d:1.25},
  {floor:1,x:50.5,z:23.5,w:2.1,d:1.15},
  {floor:1,x:68,z:26.6,w:3.5,d:1.2},
  {floor:2,x:44,z:23.7,w:3.4,d:1.25},
  {floor:2,x:66,z:23.7,w:3.4,d:1.25},
  ...[40,70].flatMap(x=>[18,27].map(z=>({floor:2,x,z,w:.95,d:.95})))
])
export function communityWalkable(x,z,floor=0,mayor=false){
  if(!communityArea(x,z)||!Number.isInteger(floor)||floor<0||floor>2)return false
  if(floor===0&&z<16.12){
    // Front colonnade is open; only the central entrance crosses the facade.
    return z<15.68||Math.abs(x-55)<1.65
  }
  if(!communityFloorAllowed(x,z,floor,mayor))return false
  if(Math.abs(x-55)<1.42&&z>27.48&&z<27.99)return false
  if(floor===2&&Math.abs(x-55)>13.3&&z>16.45&&z<19.75)return false
  if(floor===1){
    if(Math.abs(x-63.9)<.28&&z>21.8)return false
    if(Math.abs(z-22)<.28&&x>63.7&&Math.abs(x-67)>1.15)return false
  }
  return !COMMUNITY_SOLIDS.some(s=>s.floor===floor&&Math.abs(x-s.x)<s.w/2+.18&&Math.abs(z-s.z)<s.d/2+.18)
}
