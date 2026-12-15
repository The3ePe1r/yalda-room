// Public, deterministic city geometry. Only records marked districtVersion=1
// are assigned these addresses; every pre-existing account retains its old lot.
export const LEGACY_THROUGH=122
export const BLOCK_CAPACITY=32
export const DISTRICTS=Object.freeze([
  {id:'anarestan',name:'انارستان',style:'original-alley',x:-16,row:0},
  {id:'sarvestan',name:'سروستان',style:'original-alley',x:-16,row:1},
  {id:'fanoos',name:'فانوس',style:'original-alley',x:96,row:0},
  {id:'mahtab',name:'مهتاب',style:'original-alley',x:96,row:1}
].map(Object.freeze))
export const GATE_X=40
export const SPINE_Z=42
export const FIRST_ROW_Z=74
export const ROW_STEP=68
export const BLOCK_HALF_X=52
export const BLOCK_HALF_Z=30
export function tierCount(maxPlate=LEGACY_THROUGH){
  return Math.max(1,Math.floor(Math.max(0,maxPlate-LEGACY_THROUGH-1)/(4*BLOCK_CAPACITY))+1)
}
export function cityBlock(index,tier=0){
  const area=DISTRICTS[index]
  if(!area||!Number.isSafeInteger(tier)||tier<0)throw new RangeError('city block')
  const z=FIRST_ROW_Z+(tier*2+area.row)*ROW_STEP
  return {...area,index,tier,key:area.id+':'+tier,z,capacity:BLOCK_CAPACITY,
    label:'محلهٔ '+area.name}
}

export function districtLot(index,tier,slot){
  if(!Number.isSafeInteger(slot)||slot<0||slot>=BLOCK_CAPACITY)throw new RangeError('city lot')
  const b=cityBlock(index,tier),lane=slot%4,ordinal=Math.floor(slot/4)
  const dx=(8+Math.floor(ordinal/2)*12)*(ordinal%2?-1:1)
  const roadZ=b.z+(lane<2?-17:17),south=lane%2===1
  return {district:b.id,index,tier,slot,x:b.x+dx,z:roadZ+(south?5:-5),yaw:south?Math.PI:0,side:south?'south':'north',roadZ}
}
export function districtAddress(plate){
  if(!Number.isSafeInteger(plate)||plate<=LEGACY_THROUGH)return null
  const n=plate-LEGACY_THROUGH-1,tier=Math.floor(n/(4*BLOCK_CAPACITY)),i=n%(4*BLOCK_CAPACITY)
  return {plate,...districtLot(i%4,tier,Math.floor(i/4))}
}
export function cityBlocks(maxPlate=LEGACY_THROUGH,nearZ=null){
  const tiers=tierCount(maxPlate),current=nearZ==null?0:Math.max(0,Math.floor((nearZ-FIRST_ROW_Z)/(ROW_STEP*2)))
  const lo=nearZ==null?0:Math.max(0,current-1),hi=nearZ==null?tiers-1:Math.min(tiers-1,current+1)
  const out=[]
  for(let tier=lo;tier<=hi;tier++)for(let i=0;i<4;i++)out.push(cityBlock(i,tier))
  return out
}
export function cityZone(x,z,maxPlate=LEGACY_THROUGH){
  if(!Number.isFinite(x)||!Number.isFinite(z)||z<8||Math.abs(x)>1e7)return false
  if(Math.abs(x-GATE_X)<=3.9&&z<=SPINE_Z+4)return true
  const last=FIRST_ROW_Z+(tierCount(maxPlate)*2-1)*ROW_STEP+34
  if(z>last+4||z<SPINE_Z-4)return false
  const columns=[-16,96]
  if(columns.some(cx=>Math.abs(x-cx)<=3.9))return true
  if(x>=-20&&x<=100&&(Math.abs(z-SPINE_Z)<=4||Math.abs(z-(FIRST_ROW_Z+34+Math.round((z-FIRST_ROW_Z-34)/ROW_STEP)*ROW_STEP))<=4))return true
  const row=Math.round((z-FIRST_ROW_Z)/ROW_STEP)
  return row>=0&&row<tierCount(maxPlate)*2&&Math.abs(z-FIRST_ROW_Z-row*ROW_STEP)<=BLOCK_HALF_Z&&columns.some(cx=>Math.abs(x-cx)<=BLOCK_HALF_X)
}
export function cityWalkable(x,z,maxPlate=LEGACY_THROUGH){
  return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=1e7&&
    ((z>=3.35&&z<=(Math.abs(x-20)<9.36?19.39:12.24))||cityZone(x,z,maxPlate))
}
// Orthogonal world / room conversion. Interior assets keep their original
// local coordinates; both door orientations preserve position at the threshold.
export function toRoom(address,x,z,yaw=0){
  const s=address.side==='south'?-1:1
  return {x:(x-address.x)*s,z:3+(z-address.z)*s,yaw:yaw-address.yaw}
}
export function fromRoom(address,x,z,yaw=0){
  const s=address.side==='south'?-1:1
  return {x:address.x+x*s,z:address.z+(z-3)*s,yaw:yaw+address.yaw}
}
export function districtDoorNear(address,x,z){
  const p=toRoom(address,x,z)
  return Math.abs(p.x)<.72&&p.z>=3.25&&p.z<=4.4
}
export function districtRoads(maxPlate=LEGACY_THROUGH,gatewayZ=8,nearZ=null){
  const out=[],seg=(x1,z1,x2,z2)=>out.push({a:{x:x1,z:z1},b:{x:x2,z:z2}})
  // Gateway and cross street connecting the old square with the two columns.
  if(nearZ==null||nearZ<180){
    seg(GATE_X,gatewayZ,GATE_X,SPINE_Z)
    seg(-16,SPINE_Z,GATE_X,SPINE_Z);seg(GATE_X,SPINE_Z,96,SPINE_Z)
  }
  const rows=tierCount(maxPlate)*2
  const current=nearZ==null?0:Math.max(0,Math.floor((nearZ-FIRST_ROW_Z)/ROW_STEP))
  const lo=nearZ==null?0:Math.max(0,current-2),hi=nearZ==null?rows-1:Math.min(rows-1,current+2)
  for(let row=lo;row<=hi;row++){
    const z=FIRST_ROW_Z+row*ROW_STEP,start=row===0?SPINE_Z:z-34,end=z+34
    for(const x of [-16,96]){
      const points=[start,z-17,z,z+17,end]
      for(let j=1;j<points.length;j++)seg(x,points[j-1],x,points[j])
      for(const roadZ of [z-17,z+17]){
        seg(x-50,roadZ,x,roadZ);seg(x,roadZ,x+50,roadZ)
      }
    }
    seg(-16,end,96,end)
  }
  return out
}
export function projectRoad(point,segment){
  const {a,b}=segment,dx=b.x-a.x,dz=b.z-a.z
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(dx*dx+dz*dz)))
  return {x:a.x+dx*t,z:a.z+dz*t}
}
export function cityCamp(index,tier=0){
  const b=cityBlock(index,tier),id='district-'+index+'-'+tier,x=b.x+9,z=b.z
  return {id,name:'کمپ '+b.name+(tier?' '+(tier+1):''),kind:index===1?'logs':'rug',x,z,
    seats:[-1,1].map((s,i)=>({id:id+'-'+i,x,z:z+s*1.17,yaw:s<0?Math.PI:0}))}
}

export function districtAt(x,z,maxPlate=LEGACY_THROUGH){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null
  const row=Math.round((z-FIRST_ROW_Z)/ROW_STEP)
  if(row<0||row>=tierCount(maxPlate)*2||Math.abs(z-FIRST_ROW_Z-row*ROW_STEP)>BLOCK_HALF_Z)return null
  const col=Math.abs(x+16)<=BLOCK_HALF_X?0:Math.abs(x-96)<=BLOCK_HALF_X?1:-1
  if(col<0)return null
  return cityBlock(col*2+row%2,Math.floor(row/2))
}
export function lotKey(a){return a.index+':'+a.tier+':'+a.slot}
export function districtLotAt(x,z,maxPlate=LEGACY_THROUGH){
  const block=districtAt(x,z,maxPlate)
  if(!block)return null
  for(let i=0;i<BLOCK_CAPACITY;i++){
    const a=districtLot(block.index,block.tier,i),p=toRoom(a,x,z)
    if(Math.abs(p.x)<4.88&&p.z>=-3.55&&p.z<3.35)return a
  }
  return null
}
export function districtLandmarkSolid(x,z,maxPlate=LEGACY_THROUGH){
  const b=districtAt(x,z,maxPlate)
  if(!b)return false
  const camp=cityCamp(b.index,b.tier)
  if(Math.abs(x-camp.x)<.61&&Math.abs(z-camp.z)<.61)return true
  if(camp.seats.some(s=>Math.abs(x-s.x)<.6&&Math.abs(z-s.z)<.48))return true
  // Match the exact divider/pine/lamp locations in the original alley kit.
  for(let i=0;i<BLOCK_CAPACITY;i++){
    const a=districtLot(b.index,b.tier,i),p=toRoom(a,x,z)
    if(Math.abs(p.x-4.92)<.48&&p.z>=-3.1&&p.z<=3.5)return true
    if(Math.abs(p.x-4.92)<.65&&Math.abs(p.z-4.1)<.65)return true
    if(Math.abs(p.x-3.92)<.24&&Math.abs(p.z-4.1)<.24)return true
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const xx=b.x+side*(12+j*10),zz=b.z+(j%2?.9:-.9)
    if(Math.abs(xx-(b.x+9))<4)continue
    if(Math.hypot(x-xx,z-zz)<.65||j>0&&Math.hypot(x-xx-side*1.1,z-zz-1.6)<.4)return true
  }
  const edge=b.x+(b.index<2?-1:1)*50
  for(let i=0;i<5;i++)if(Math.hypot(x-edge,z-(b.z-24+i*12))<.65)return true
  return false
}


// Keep the connectors as enclosed lanes, not bare snowfields. These are
// scenery houses, like the old opposite frontage: no fake account or plate.
// Their positions are stable across releases, with clearance for junctions,
// existing homes and camp access. The original 128 residential lots never move.
function connectorRect(x,z,yaw,kind='house'){
  if(kind==='tree')return {left:x-.78,right:x+.78,top:z-.78,bottom:z+.78}
  const sx=Math.sin(yaw),sz=Math.cos(yaw),cx=x-3.05*sx,cz=z-3.05*sz
  const w=Math.abs(sz)*4.85+Math.abs(sx)*3.6,d=Math.abs(sx)*4.85+Math.abs(sz)*3.6
  return {left:cx-w,right:cx+w,top:cz-d,bottom:cz+d}
}
const rectOverlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
const roadRect=({a,b},pad)=>({left:Math.min(a.x,b.x)-pad,right:Math.max(a.x,b.x)+pad,top:Math.min(a.z,b.z)-pad,bottom:Math.max(a.z,b.z)+pad})
const connectorCache=new Map()
export function connectorScenery(maxPlate=LEGACY_THROUGH){
  const count=tierCount(maxPlate)
  if(connectorCache.has(count))return connectorCache.get(count)
  const roads=districtRoads(maxPlate,8),clear=roads.map(s=>roadRect(s,3.2))
  const reserved=cityBlocks(maxPlate).flatMap(b=>[
    ...Array.from({length:BLOCK_CAPACITY},(_,i)=>{const a=districtLot(b.index,b.tier,i);return connectorRect(a.x,a.z,a.yaw)}),
    {left:b.x+6,right:b.x+12,top:b.z-3,bottom:b.z+3}
  ])
  // Preserve the existing square, its market, and every original street home.
  reserved.push({left:-1e7,right:1e7,top:-1e7,bottom:19.65},{left:7,right:34.8,top:12,bottom:25.5})
  const placed=[]
  function add(x,z,yaw,kind,seed){
    const rect=connectorRect(x,z,yaw,kind)
    if(clear.some(r=>rectOverlap(r,rect))||reserved.some(r=>rectOverlap(r,rect))||placed.some(p=>rectOverlap(p.rect,rect)))return false
    placed.push({x,z,yaw,kind,seed,rect});return true
  }
  for(const {a,b} of roads){
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
    if(len<12)continue
    // Residential horizontal streets already have their complete real lots.
    if(dz===0&&Math.abs((a.z-FIRST_ROW_Z+ROW_STEP*100000)%ROW_STEP-17)<1e-6)continue
    if(dz===0&&Math.abs((a.z-FIRST_ROW_Z+ROW_STEP*100000)%ROW_STEP-(ROW_STEP-17))<1e-6)continue
    const tx=dx/len,tz=dz/len,nx=-tz,nz=tx
    const gateway=dx===0&&a.x===GATE_X&&a.z===8
    const steps=gateway?2:Math.max(1,Math.floor((len-4)/10))
    for(let i=0;i<steps;i++){
      const u=gateway?16.5+10*i:len/2+(i-(steps-1)/2)*10
      const cx=a.x+tx*u,cz=a.z+tz*u
      for(const side of [-1,1]){
        const yaw=Math.atan2(-nx*side,-nz*side)
        const seed=20000+Math.abs(Math.round(cx*31+cz*43+side*7))
        const x=cx+nx*side*5,z=cz+nz*side*5
        if(!add(x,z,yaw,'house',seed)){
          // Original pines and street lanterns close small gaps where a
          // complete house would overlap a real lot or a junction.
          for(const d of [-2.7,2.7]){
            add(cx+tx*d+nx*side*4.85,cz+tz*d+nz*side*4.85,yaw,'tree',seed+Math.round(d*10))
          }
        }
      }
    }
  }
  if(connectorCache.size>=8)connectorCache.delete(connectorCache.keys().next().value)
  connectorCache.set(count,placed)
  return placed
}
export function connectorSolid(x,z,maxPlate=LEGACY_THROUGH){
  return connectorScenery(maxPlate).some(({rect})=>x>rect.left&&x<rect.right&&z>rect.top&&z<rect.bottom)
}
export function connectorOverlaps(x,z,padding=2,maxPlate=LEGACY_THROUGH){
  const r={left:x-padding,right:x+padding,top:z-padding,bottom:z+padding}
  return connectorScenery(maxPlate).some(p=>rectOverlap(p.rect,r))||districtRoads(maxPlate,8).some(s=>rectOverlap(roadRect(s,3.2),r))
}
