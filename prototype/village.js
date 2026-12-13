import {courtyard,boutique} from './winter.js'
import * as T from './three.module.js'
import {group,build,wood,dark,blue,gold,cream,red,snow,jewel,lamp,arch,vase,present,parcel,envelope} from './models.js'
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const plaster=['#bf7660','#ae695c','#d49a71','#905169','#d28a59']
function pine(b,x,z,h){
  b(x,h*.22,z,.23,h*.44,.23,dark)
  for(let i=0;i<8;i++){
    const w=h*(.32-.036*i),y=h*(.29+i*.096)
    for(const a of [0,.785]){
      b(x,y,z,w,h*.12,w,i%2?'#164755':'#103243',0,a)
      b(x,y+h*.062,z,w*.99,.11,w*.99,snow,0,a)
    }
  }
}
function lattice(b,x,y,z,w){
  b(x,y,z,w,1.14,.11,dark)
  b(x,y,z+.065,w-.14,.99,.04,'!#ffc368')
  for(let i=-1;i<=1;i++)b(x+i*w*.25,y,z+.11,.043,1.06,.08,wood)
  for(const a of [-.26,.15,.37])b(x,y+a,z+.11,w,.053,.08,wood)
  b(x,y-.59,z+.11,w+.23,.11,.29,wood)
  b(x,y-.52,z+.17,w+.17,.062,.21,snow)
}
export function frontage(p,index,own){
  const c=plaster[index%5],accent=[blue,'#24478a',red,'#207967'][index%4]
  const rnd=random(index+19)
  build(p,b=>{
    if(!own)b(0,1.77,-3.12,9,3.54,5.96,c)
    for(const s of [-1,1]){
      b(s*2.72,1.79,0,3.56,3.58,.22,c)
      b(s*2.72,.24,.14,3.56,.48,.13,wood)
      for(let j=0;j<68;j++)b(s*(1.22+rnd()*3.1),.55+Math.floor(rnd()*15)*.179,.116,.22+rnd()*.16,.12,.02,rnd()>.5?'#bc775c':'#a96452')
      lattice(b,s*2.85,1.72,.19,1.38)
      const wx=s*2.85
      for(const side of [-1,1]){
        b(wx+.77*side,1.78,.24,.095,1.67,.24,accent)
        for(let j=0;j<4;j++)jewel(b,wx+.77*side,1.24+j*.34,.38,.068,gold)
        for(let j=0;j<8;j++){
          const h=.09+j*j*.007
          b(wx+side*(.045+j*.092),2.79-h/2,.27,.093,h,.26,accent)
          b(wx+side*(.045+j*.092),2.79-h,.31,.095,.044,.27,gold)
        }
      }
      b(wx,2.83,.24,1.88,.12,.58,wood)
      b(wx,2.91,.24,1.91,.075,.62,snow)
      b(wx,.93,.29,1.76,.25,.5,wood)
      for(let j=-4;j<=4;j++){
        jewel(b,wx+j*.19,.93,.55,.106,accent)
        b(wx+j*.17,1.08,.46,.17,.13,.14,j%2?'#29504b':'#567143')
        b(wx+j*.17,1.17,.46,.107,.079,.13,j%3?red:snow)
      }
      lamp(b,s*1.48,2.38,.38,.55)
      b(s*1.48,3.14,.21,.08,.09,.55,dark)
      for(let j=0;j<10;j++)b(s*1.085,.15+j*.285,.21,.28,.266,.39,j%3?accent:gold)
    }
    if(!own){
      for(let j=-5;j<=5;j++)b(j*.163,1.24,.12,.156,2.48,.2,j%2?wood:dark)
      for(const s of [-1,1])b(s*.17,1.2,.25,.11,.14,.08,gold,.78)
    }
    b(0,3.04,0,1.89,1.12,.22,c)
    arch(b,0,3.34,.24,1.86,.8,accent)
    b(0,3.39,.14,9.12,.23,.24,accent)
    for(let i=-15;i<=15;i++)jewel(b,i*.29,3.39,.26,.115,i%2?gold:cream)
    b(0,3.65,-3,9.36,.21,6.77,wood)
    b(0,3.81,-3,9.42,.18,6.86,snow)
    for(let i=0;i<29;i++)b(i*.32-4.45,3.73,.42,.31,.05+rnd()*.19,.14,snow)
    if(index%3!==0){
      const x=index%2?1.38:-1.38,h=index%3===1?2.54:1.9
      b(x,3.89+h/2,-3,5.64,h,4.36,c)
      for(let i=-1;i<=1;i++)lattice(b,x+i*1.55,3.85+h*.53,-.79,1.08)
      b(x,3.9+h,-3,5.96,.21,4.69,accent)
      b(x,4.07+h,-3,6,.16,4.76,snow)
      if(index%2)for(let i=0;i<6;i++)b(x,4.2+h+i*.23,-3,5.9-i*.93,.25,4.65-i*.75,i%2?snow:'#adbede')
    }else{
      for(let i=-4;i<=4;i++)b(i,4,.02,.56,.45,.43,c)
      for(let i=-4;i<=4;i++)b(i,4.26,.02,.65,.1,.51,snow)
    }
    b(-3,4.15,-3,.74,1.52,.8,c)
    b(-3,4.96,-3,.96,.16,1,snow)
  })
}
export function stall(p,s){
  p.userData.action=s<0?'shop':'post'
  const color=s<0?red:blue
  build(p,b=>{
    b(0,1.6,-.93,4.52,3.21,.19,wood)
    for(const x of [-2,2]){
      b(x,1.6,.86,.19,3.2,.19,dark)
      lamp(b,x*.82,2.18,.92,.59)
      for(const y of [.27,1.12,2.73])b(x,y,.86,.27,.12,.27,gold)
    }
    for(let i=-7;i<=7;i++){
      b(i*.32,3.16,0,.32,.18,2.67,i%2?color:cream,0,0,.16)
      b(i*.32,2.88,1.27,.32,i%2?.28:.41,.09,i%2?color:cream)
    }
    b(0,3.32,0,4.84,.14,2.7,snow,0,0,.16)
    b(0,.52,.67,4.15,1.04,.63,dark)
    b(0,1.05,.67,4.35,.13,.81,wood)
    for(let i=-7;i<=7;i++)jewel(b,i*.265,.62,1,.173,i%2?gold:color)
    for(let i=0;i<3;i++){
      const y=1.28+i*.54
      b(0,y,-.61,4,.085,.47,dark)
      for(const x of [-1.52,-.96,.96,1.52]){
        if(s<0)present(b,[2,14,15][i],x,y+.05,-.56)
        else parcel(b,x,y+.205,-.56)
      }
    }
    if(s<0)[2,14,15].forEach((n,i)=>present(b,n,i-1,1.13,.77))
    else {parcel(b,-1,1.27,.67);parcel(b,1,1.27,.71)}
    b(0,1.12,0,.58,.87,.41,color)
    b(0,1.76,0,.49,.5,.46,'#ffb380')
    b(0,2.03,0,.58,.13,.57,color)
    b(0,2.13,0,.47,.12,.43,dark)
    b(0,1.94,.04,.57,.07,.53,gold)
    b(0,1.51,.06,.6,.11,.46,s<0?blue:red)
    for(const a of [-1,1]){
      b(a*.11,1.77,.24,.058,.067,.04,dark)
      b(a*.13,1.69,.24,.067,.04,.023,'#df7453')
      b(a*.26,1.74,0,.063,.39,.45,dark)
      b(a*.34,1.32,.08,.16,.36,.33,color)
      b(a*.34,1.2,.32,.15,.13,.21,'#f3a074')
    }
    b(0,1.62,.24,s>0?.29:.09,s>0?.09:.024,.047,s>0?dark:red)
  })
  if(s>0)build(group(p,0,1.34,.78),b=>envelope(b,red))
}
export function landscape(scene,offset,solid){
  const rnd=random(451)
  scene.background=new T.Color('#14204e')
  scene.fog=new T.FogExp2('#586799',.022)
  const land=group(scene,-offset)
  build(land,b=>{
    b(0,-.43,3,200,.80,185,'#a8b9dc')
    // Winter garden walls divide the lots without sealing the view beyond them.
    for(let i=-7;i<=6;i++){
      const x=i*10+5
      b(x,.46,-2,.54,1.02,10,wood)
      b(x,1,-2,.63,.16,10.13,snow)
      for(const z of [-6.6,2.68]){
        b(x,.69,z,.84,1.45,.84,dark)
        b(x,1.44,z,.97,.16,.97,snow)
        vase(b,x,1.53,z,.184)
        for(let j=0;j<12;j++){
          const a=j*2.4,h=.3+rnd()*.41
          b(x+.2*Math.cos(a),1.81+h*.5,z+.19*Math.sin(a),.12,h,.13,j%2?'#37605b':'#285549',.14*Math.sin(a))
          b(x+.2*Math.cos(a),1.82+h,z+.19*Math.sin(a),.14,.104,.14,j%3?snow:red)
        }
      }
    }
    for(let j=0;j<32;j++){
      const x=rnd()*148-74,z=(j%2?1:-1)*(37+rnd()*25),h=z<0?4+rnd()*5:8+rnd()*11
      for(let i=0;i<12;i++){
        const w=(13-i)*1.61
        b(x+i*.18,h*(i+.5)/12,z,w,h/12+.05,w,i>8?snow:'#475587',0,.78)
      }
    }
    for(let j=0;j<90;j++){
      const x=rnd()*123-61,z=j%2?-13-rnd()*23:24+rnd()*14,h=z<0?1.3+rnd()*.85+Math.abs(z)*.04:2+rnd()*4+Math.abs(z)*.08
      b(x,h/2,z,4,h,4,plaster[j%5])
      b(x,h,z,4.19,.25,4.27,snow)
      for(const a of [-1,1])b(x+a,h-1.3,z+(j%2?2:-2),.48,.76,.14,'!#ffba61')
    }
    for(let i=-84;i<=84;i++){
      const distance=Math.abs(i*.87-20)
      const curve=8+.94*Math.sin(i*.18)*Math.max(0,Math.min(1,(distance-10)/6))
      for(let j=-4;j<=4;j++){
        const z=curve+j*.55
        b(i*.87,.018,z,.84,.05,.53,['#797fa1','#8990ae','#919abb'][Math.floor(rnd()*3)])
        if(rnd()<.42)b(i*.87,.051,z,.83*rnd(),.025,.47,snow)
      }
      for(const s of [-1,1]){
        if(s===1 && distance<9.9)continue
        b(i*.87,.01,curve+s*2.8,.85,.155,.31,snow)
        b(i*.87,.005,curve+s*3.08,.87,.014,.29,'#8e9dc0')
        if(i%11!==0)b(i*.87,.03,8+s*4.44,.95,rnd()*.38,.76,snow)
      }
    }
    for(let i=-7;i<=7;i++){
      const x=i*10+5
      for(const s of [-1,1]){
        if(s===1 && x>10 && x<30)continue
        const z=s===1?11.8:4.26
        for(let j=0;j<4;j++)b(x+j*.15,.005+j*.002,z,1.69-j*.3,.01,1.5-j*.25,['#97a7c7','#8395ba','#7482a6','#6a739c'][j],0,.43)
        pine(b,x,z,3+rnd()*3.4);solid(x-offset,z,1,1)
        if(i%2===0){
          b(x-1,1.65,z,.16,3.3,.16,wood)
          b(x-1,3.29,z-s*.4,.16,.15,1.1,dark)
          b(x-1,3.4,z-s*.4,.2,.08,1.14,snow)
          lamp(b,x-1,2.71,z-s*.79,.35)
          solid(x-1-offset,z,.23,.23)
        }
      }
      pine(b,x,-9,5+rnd()*4)
    }
    for(let i=0;i<48;i++){
      const x=rnd()*99-49
      if(Math.abs(x%10)>3 && Math.abs(x%10)<7)pine(b,x,-11-rnd()*16,3+rnd()*3)
    }
    for(let i=-6;i<=6;i++){
      const x=i*10+2,z=-18-Math.abs(i%3)*3
      b(x,1.14,z,3.8,2.32,3.2,'#765068')
      b(x,2.34,z,4,.18,3.45,snow)
      for(let j=-1;j<=1;j++)b(x+j,1.57,z+1.62,.37,.73,.11,'!#ffc775')
      if(i%2===0)for(let k=0;k<6;k++)b(x,2.54+k*.16,z,2.6-.32*k,.19,2.6-.32*k,blue,0,.785)
    }
    for(const s of [-1,1])for(let i=0;i<10;i++)pine(b,s*(73+rnd()*4),i*1.7,5+rnd()*5)
  })
  for(let i=-7;i<=7;i++){
    if(i>=1&&i<=3)continue
    frontage(group(land,i*10,0,13,Math.PI),i+13,false)
  }
  for(const s of [-1,1])stall(group(land,17.5+s*2.52,0,21,Math.PI),s)
  courtyard(group(land,20,0,14))
  boutique(group(land,25,0,21,Math.PI))
  solid(20-offset,14,3.54,3.54)
  for(const s of [-1,1]){
    solid(20+s*6-offset,14,2,.95)
    solid(20+s*5.2-offset,16,.85,.85)
    for(const z of [10,18])solid(20+s*7-offset,z,.23,.23)
  }
  const sky=group(scene)
  build(sky,b=>{
    for(let i=0;i<2950;i++){
      const a=rnd()*6.28,y=rnd()**1.65,r=70*Math.sqrt(1-y*y),w=.035+rnd()*.123
      b(Math.sin(a)*r,y*70,Math.cos(a)*r,w,w,w,'!#dbedff')
    }
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      if(i*i+j*j<=100 && (i-4)**2+(j-3)**2>77)b(4+i*.24,8+j*.24,-53,.25,.25,.57,'!#ffe5a0')
    }
  })
  sky.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.fog=false}})
  const flakes=new T.InstancedMesh(new T.BoxGeometry(.023,.023,.023),new T.MeshBasicMaterial({color:0xffffff}),matchMedia("(pointer:coarse)").matches?620:1150)
  flakes.frustumCulled=false;flakes.raycast=()=>{}
  scene.add(flakes)
  const m=new T.Matrix4()
  return (pos,t)=>{
    sky.position.copy(pos)
    for(let i=0;i<flakes.count;i++){
      const x=pos.x+((i*5.37+Math.sin(t+i)-pos.x+120)%24)-12
      const z=pos.z+((i*7.83-pos.z+120)%24)-12
      const y=(i*3.153-t*(.51+i%7*.09)+1e6)%10
      const inside=z>-3.28&&z<3.28&&Math.abs(x)<4.8
      flakes.setMatrixAt(i,m.makeTranslation(x,inside?-2:y,z))
    }
    flakes.instanceMatrix.needsUpdate=true
  }
}
