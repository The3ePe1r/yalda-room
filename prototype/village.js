import {mist} from './effects.js'
import {roadSamples,ROAD_STEP} from './street.js'
import {CAMPS} from './city.js'
import {districtLot,BLOCK_CAPACITY,lotKey} from './alley-district-map.js'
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
export function frontage(p,index,own,dynamicDoor=false){
  const c=plaster[index%5],accent=[blue,'#24478a',red,'#207967'][index%4]
  const rnd=random(index+19)
  build(p,b=>{
    if(!own){
      if(dynamicDoor){
        // A hollow shell leaves the open doorway unobstructed.
        for(const side of [-1,1])b(side*4.42,1.77,-3.12,.18,3.54,5.96,c)
        for(const side of [-1,1])b(side*2.8,1.77,-6.1,3.4,3.54,.18,c)
        // Match the actual rear window opening, rather than sealing it.
      }else b(0,1.77,-3.12,9,3.54,5.96,c)
    }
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
    if(!own&&!dynamicDoor){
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
    // Roof and facade variants stay inside the lot and keep every doorway unchanged.
    const variant=Math.abs(index)%6
    if(variant===0||variant===3){
      for(const s of [-1,1]){
        b(s*3.3,3.98,-2.7,1.35,.24,2.1,accent)
        for(let j=0;j<4;j++)b(s*3.3,4.14+j*.18,-2.7,1.42-j*.28,.19,2.13-j*.35,j%2?snow:wood)
      }
    }else if(variant===1||variant===4){
      const h=3.9+(index%3===1?2.54:1.9)
      for(let j=0;j<5;j++){
        b(0,3.89+j*.12,-5.7,3.3-j*.5,.13,.74,accent)
        b(0,4.02+j*.12,-5.7,3.35-j*.5,.08,.78,snow)
      }
      for(const x of [-3.65,3.65])b(x,3.91,.22,.38,.48,.38,c)
    }else{
      for(const s of [-1,1]){
        b(s*3.55,3.96,-1.7,.44,.55,.44,accent)
        b(s*3.55,4.28,-1.7,.55,.13,.55,snow)
        b(s*3.55,4.44,-1.7,.22,.22,.22,gold)
      }
    }
    // The flue centre matches the rotated stove pipe at (-2.98, 2.45).
    const x=-2.98,z=-.55
    const base=index%3 && index%2===0 ? 6.05:3.9
    for(let j=0;j<9;j++){
      const y=base+.088+.176*j
      b(x,y,z,.58,.174,.52,j%2?'#aa5541':'#944433')
      b(x+(j%2?.11:-.09),y,z+.262,.017,.17,.008,'#663638')
    }
    b(x,base+1.6,z,.74,.12,.66,dark)
    b(x,base+1.69,z,.76,.08,.68,snow)
    b(x,base+1.74,z,.36,.04,.32,'#302036')
    p.userData.vent=[p.position.x+x,base+1.76,p.position.z+z,own]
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
// The open sides face into the square, with a continuous wall behind the stalls.
function cornerShop(p,s){
  const bakery=s<0, trim=bakery?'#ad3240':'#137572'
  p.userData.action=bakery?'bakery':'roaster'
  build(p,b=>{
    b(0,2,-.92,8,4,.28,'#8e4840')
    b(0,.66,.55,7.88,1.3,1.42,wood)
    for(const y of [.15,1.26,3.04,3.87])b(0,y,.31,8.06,.14,2.4,dark)
    for(const x of [-3.88,3.88]){
      b(x,1.95,.27,.25,3.9,2.53,trim)
      b(x,1.93,1.55,.27,3.85,.25,wood)
      for(const y of [.3,1.25,2.85,3.56])b(x,y,1.55,.36,.13,.36,gold)
    }
    for(let i=-9;i<=9;i++){
      const x=i*.42
      b(x,3.65,.31,.422,.18,2.94,i%2?trim:cream,0,0,.19)
      b(x,3.77,.31,.424,.102,2.99,snow,0,0,.19)
      b(x,3.25,1.72,.42,i%2?.38:.31,.15,i%2?trim:cream)
      b(x,.68,1.273,.4,.92,.07,i%2?trim:dark)
      jewel(b,x,.68,1.32,.19,i%2?cream:gold)
    }
    for(let i=-2;i<=2;i++){
      const x=i*1.48
      arch(b,x,2.84,-.61,1.28,.44,wood)
      b(x,2.08,-.7,1.24,1.42,.09,'!#f99e46')
      for(let j=-2;j<=2;j++)b(x+j*.24,2.1,-.595,.031,1.42,.036,wood)
      for(const y of [1.73,2.16])b(x,y,-.55,1.33,.07,.07,dark)
      const c=[red,blue,cream,trim,gold][i+2]
      for(let j=-1;j<=1;j++){
        const a=x+j*.39
        b(a,1.59,-.3,.32,.49,.32,c,0,.25)
        b(a,1.86,-.3,.35,.08,.35,gold)
        jewel(b,a,1.59,-.1,.145,cream)
      }
      b(x,1.365,.93,1.38,.086,.81,gold)
      b(x,1.416,.93,1.32,.036,.75,trim)
      for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
        const u=x+j*.25,z=.93+k*.232
        if(bakery){
          b(u,1.49,z,.202,.13,.196,i%2?'#b76136':'#ffaf50',0,.25)
          b(u,1.568,z,.18,.04,.16,i%2?cream:'#e88e31',0,.25)
          b(u,1.6,z,.067,.034,.099,i%2?red:'#7c9a35',0,j)
        }else{
          const h=1.5+.14*(1-Math.abs(j)*.34-Math.abs(k)*.35)
          b(u,(h+1.4)/2,z,.24,h-1.4,.22,c)
          for(let l=0;l<4;l++)b(u+(l%2-.5)*.11,h,z+(l<2?.06:-.06),.099,.089,.133,[cream,'#94522d','#96aa46','#dfa34d','#622733'][i+2],0,j+l)
        }
      }
    }
    for(const x of [-3.28,-1.69,1.69,3.28])lamp(b,x,2.47,1.32,.44)
  })
}

// Join the backs of the corner stalls to the neighboring houses on the street.
function sideWing(b,s){
  const x=20+s*13.23, trim=s<0?'#8f3442':'#166568'
  b(x,1.94,15.91,4.76,3.98,5.84,'#995747')
  b(x,.28,12.925,4.78,.59,.14,wood)
  for(const d of [-2.15,0,2.15]){
    b(x+d,1.99,12.89,.2,3.97,.23,dark)
    for(const y of [.48,3.16,3.44])b(x+d,y,12.87,.28,.12,.28,gold)
  }
  for(const d of [-1.08,1.08]){
    const u=x+d
    b(u,1.83,12.91,1.63,2.23,.22,trim)
    b(u,1.85,12.76,1.32,1.85,.1,'!#fca75c')
    for(let i=-3;i<=3;i++)b(u+i*.21,1.85,12.69,.048,1.88,.08,wood)
    for(const y of [1,1.65,2.38,2.74])b(u,y,12.66,1.37,.063,.1,dark)
    for(let i=-2;i<=2;i++)b(u+i*.246,2.56,12.62,.147,.147,.06,i%2?blue:red,.785)
    b(u,.84,12.69,1.81,.16,.51,dark)
    b(u,.953,12.53,1.83,.078,.24,snow)
  }
  for(const y of [3.18,3.63])b(x,y,12.86,4.77,.146,.29,wood)
  b(x,3.407,12.88,4.72,.35,.19,trim)
  for(let j=-7;j<=7;j++)b(x+j*.306,3.4,12.765,.147,.147,.073,j%2?gold:cream,.785)
  b(x,3.87,15.84,4.95,.22,6.42,dark)
  b(x,4.026,15.84,4.99,.127,6.47,snow)
  // Recessed street-facing shutter at the end of each striped counter.
  const end=20+s*9.74
  b(end,2.13,12.524,1.93,1.56,.078,dark)
  for(let i=-4;i<=4;i++){
    const u=end+i*.196
    b(u,2.13,12.465,.182,1.38,.07,i%2?wood:'#9f5134')
    b(u,2.13,12.413,.155,.066,.044,gold)
    for(const y of [1.57,2.69])b(u,y,12.402,.078,.078,.048,cream,.785)
  }
  for(const d of [-1,1]){
    b(end+d*.97,2.1,12.441,.104,1.87,.17,wood)
    b(end,2.12+d*.824,12.44,2.12,.104,.23,gold)
    for(const y of [.64,3.38])for(let i=-2;i<=2;i++)
      b(end+i*.422,y,12.51,.188,.188,.09,i%2?cream:gold,.785)
  }
  b(end,3.01,12.403,2.27,.112,.44,dark)
  b(end,3.094,12.403,2.3,.063,.46,snow)
  // A return wall overlaps the junction of the rear arcade and side counter.
  b(20+s*10,2,20.84,2.36,4,2.7,wood)
  b(20+s*10,4.09,20.84,2.44,.2,2.76,snow)
}

function bazaarRoof(b){
  for(const s of [-1,1])sideWing(b,s)
  // Continuous brick arcade closes the gaps between the three rear counters.
  b(20,1.98,22.35,21.4,4,.58,'#673544')
  for(const x of [11.77,17.5,22.5,28.23]){
    b(x,1.92,21,Math.abs(x-20)>5?1.86:.42,3.83,2.38,wood)
    for(const y of [.23,2.94,3.55])b(x,y,21,Math.abs(x-20)>5?1.91:.46,.12,2.47,gold)
  }
  for(const y of [3.64,4.27])b(20,y,21,20,.17,2.61,dark)
  b(20,3.95,21,19.7,.58,2.22,blue)
  for(let i=-16;i<=16;i++)jewel(b,20+i*.585,3.95,19.86,.269,i%2?gold:red)
  b(20,4.38,21,20.18,.15,2.78,snow)
  for(const x of [15,25]){
    b(x,5.04,21.3,4.28,1.27,2.23,'#9b5042')
    for(let i=-2;i<=2;i++){
      const u=x+i*.765
      b(u,5.04,20.13,.63,1.06,.17,dark)
      b(u,5.04,20.02,.47,.86,.075,'!#ffc266')
      b(u,5.04,19.96,.053,.91,.05,wood)
      b(u,5.19,19.96,.51,.055,.05,wood)
    }
    for(let i=0;i<5;i++){
      b(x,5.71+i*.15,21.3,4.92-i*.77,.17,3.01,red)
      b(x,5.814+i*.15,21.3,4.94-i*.77,.049,3.04,snow)
    }
  }
  b(20,5.92,21.48,2.53,3.12,2.48,wood)
  for(let i=0;i<9;i++){
    const w=3.12-i*.322
    b(20,7.44+i*.172,21.48,w,.178,w,blue)
    b(20,7.556+i*.172,21.48,w+.02,.068,w+.02,snow)
  }
  b(20,9.12,21.48,.13,.55,.13,gold)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/12
    b(20,5.98,20.16,2.18,.45,.16,gold,a)
    b(20,5.98,20.04,1.9,.46,.12,'!#ffe2a1',a)
    b(20+.79*Math.sin(2*a),5.98+.79*Math.cos(2*a),19.942,.079,.157,.081,dark,-2*a)
  }
  b(20,5.98,19.82,.16,.16,.07,red,.785)
}

function gardenFence(b,x){
    for(const sign of [-1,1]){
      const a=x+sign*2.85
      for(const y of [.26,.54])b(a,y,-8.7,3.65,.098,.127,wood)
      for(let j=-3;j<=3;j++){
        const u=a+j*.556
        b(u,.338,-8.7,.17,.73,.18,'#603b48')
        b(u,.719,-8.7,.208,.095,.237,snow)
      }
      b(a,.63,-8.7,3.65,.079,.147,snow)
    }
    b(x-1.23,.661,-8.64,.211,1.4,.226,dark)
    b(x-1.23,1.565,-8.64,.189,.341,.189,'!#ffc768')
    for(const h of [1.38,1.75])b(x-1.23,h,-8.64,.291,.071,.296,wood)
    b(x-1.23,1.82,-8.64,.297,.083,.301,snow)

}
function rearHome(b,i,x,z,rnd){
    const h=1.82+rnd()*.67,w=3.45+rnd()*.85
    const accent=[blue,'#923646','#58446d','#347272'][((i%4)+4)%4]
    b(x,h/2,z,w,h,3,plaster[((i%5)+5)%5])
    b(x,.2,z,w+.14,.42,3.09,'#504054')
    b(x,h,z,w+.32,.16,3.38,wood)
    const flat=i%3===0
    for(let j=0;j<(flat?1:7);j++){
      const width=w+.48-j*w/7
      b(x,h+.12+j*.132,z,width,.148,3.46,accent)
      b(x,h+.22+j*.132,z,width+.03,.09,3.5,snow)
    }
    const chimney=x+(i%2?1:-1)*1.12
    b(chimney,h+.49,z-.36,.4,1.09,.49,wood)
    b(chimney,h+1.05,z-.36,.56,.14,.59,snow)
    b(x,.85,z+1.56,.74,1.69,.13,dark)
    b(x,.8,z+1.64,.58,1.55,.09,accent)
    b(x+.19,.76,z+1.72,.077,.077,.051,gold)
    for(const s of [-1,1]){
      const a=x+s*w*.301
      b(a,1.15,z+1.53,.81,.94,.13,wood)
      b(a,1.15,z+1.61,.64,.76,.045,rnd()<.18?'#524871':'!#ffb35a')
      b(a,1.15,z+1.65,.062,.76,.06,dark)
      b(a,1.27,z+1.65,.68,.054,.06,dark)
      b(a,.69,z+1.67,.96,.098,.28,snow)
    }
    // Snow banks against the foundations, worn steps and a trail through the yard.
    for(const k of [-1,1]){
      b(x+k*1.17,.034,z+1.79,1.22,.136,.51,snow)
      b(x+k*1.3,.01,z+2.06,1.1,.084,.33,'#bac9e7')
    }
    for(let j=0;j<3;j++)b(x,.128-j*.049,z+1.78+j*.26,.99+j*.16,.115,.274,'#696489')
    for(let j=0;j<19;j++){
      const a=j*.185+i
      b(x+.69*Math.sin(a)+(j%2?.103:-.103),-.022,z+2.62+j*.39,.117,.023,.24,'#7587b2',0,.26*Math.cos(a))
    }
    if(i%2===0)pine(b,x+2.49,z+1.4,2.38+rnd()*1.34)

}
function winterHomes(b){
  const rnd=random(239)
  for(let i=-7;i<=7;i++)gardenFence(b,i*10)
  for(let i=-15;i<=15;i++){
    const x=i*5.15+.66*rnd(),z=-14-rnd()*4.1
    rearHome(b,i,x,z,rnd)
  }
}
// Draw the same meandering asphalt in every ten-metre section. Samples use
// absolute X, not tile-local X, so neither the curve nor texture resets.
function road(b,origin,left,right){
  for(const {x,z:curve,n} of roadSamples(left,right)){
    const u=x-origin,distance=Math.abs(x-20),rnd=random(Math.imul(n,2654435761)^451)
    for(let j=-4;j<=4;j++){
      const z=curve+j*.55
      b(u,.018,z,ROAD_STEP+.018,.05,.55,['#797fa1','#8990ae','#919abb'][Math.floor(rnd()*3)])
      if(rnd()<.42)b(u,.051,z,ROAD_STEP*(.38+.62*rnd()),.025,.47,snow)
    }
    for(const side of [-1,1]){
      if(side===1&&distance<9.9)continue
      b(u,.01,curve+side*2.8,ROAD_STEP+.02,.155,.31,snow)
      b(u,.005,curve+side*3.08,ROAD_STEP+.02,.014,.29,'#8e9dc0')
      if(n%11!==0)b(u,.03,8+side*4.44,ROAD_STEP+.03,rnd()*.23,.76,snow)
    }
  }
}

// Small, deliberately asymmetric camps: no geometry in the through-road.
export function campScene(land,camp,offset,solid){
  const root=group(land,camp.x,0,camp.z)
  const rug=camp.kind==='rug'
  build(root,b=>{
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      if(Math.hypot(i,j)>6)continue
      b(i*.18,.067,j*.18,.179,.033,.179,rug?(i%3===0||j%3===0?gold:'#8f304b'):'#8293ae')
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      b(Math.sin(a)*.37,.13,Math.cos(a)*.37,.19,.24,.21,i%2?dark:'#55536a',0,a)
    }
    for(const a of [-.65,.65])b(0,.21,0,.57,.13,.15,wood,0,a)
    for(const side of [-1,1]){
      const x=side*.73
      b(x,.13,.22,.32,.23,.35,wood)
      lamp(b,x,.24,.22,.25)
      if(rug){b(x,.15,-.25,.25,.23,.25,blue);jewel(b,x,.29,-.25,.12,red)}
      else b(x,.12,-.36,.27,.25,.28,snow)
    }
    // Tea tray, samovar and seasonal fruit, kept off the footpath.
    b(.72,.22,-.48,.46,.12,.43,wood)
    b(.72,.36,-.48,.32,.23,.29,gold)
    b(.72,.53,-.48,.23,.14,.23,gold)
    b(.9,.39,-.48,.13,.06,.06,gold)
    b(-.72,.23,-.48,.39,.09,.34,blue)
    for(let j=0;j<3;j++)jewel(b,-.84+j*.12,.34,-.48,.105,red)
  })
  solid(camp.x-offset,camp.z,.83,.83)
  for(const seat of camp.seats){
    const target=group(root,seat.x-camp.x,0,seat.z-camp.z)
    target.userData.action='campSeat:'+seat.id
    build(target,b=>{
      if(rug){
        b(0,.2,0,.85,.39,.57,wood)
        b(0,.43,0,.9,.13,.6,'#a52e43')
        b(0,.5,seat.z<camp.z?-.22:.22,.86,.27,.18,blue)
        for(const x of [-.28,0,.28])jewel(b,x,.52,0,.105,gold)
      }else{
        b(0,.21,0,.82,.4,.55,wood)
        for(const x of [-.39,.39])b(x,.22,0,.06,.37,.45,'#bc8962')
        b(0,.43,0,.78,.09,.42,snow)
      }
    })
    solid(seat.x-offset,seat.z,.8,.55)
  }
  const fire=group(root,0,.19,0)
  build(fire,b=>{
    for(let j=0;j<9;j++){
      const a=j*2.4,r=.19*(1-j/12)
      b(Math.sin(a)*r,.14+j*.045,Math.cos(a)*r,.19-j*.009,.3,.17-j*.008,j%3===0?'!#ffe697':'!#ef7533',.14*Math.sin(a),a)
    }
  })
  const sparks=Array.from({length:6},(_,i)=>{
    const particle=group(root)
    build(particle,b=>b(0,0,0,.035,.035,.035,i%2?'!#ffd17b':'!#ff9748'))
    return particle
  })
  const smokeGeometry=new T.BoxGeometry(.14,.14,.14)
  const smokeMaterial=new T.MeshBasicMaterial({color:'#aaaac1',transparent:true,opacity:.18,depthWrite:false})
  const smoke=Array.from({length:5},()=>{
    const p=new T.Mesh(smokeGeometry,smokeMaterial)
    p.raycast=()=>{};root.add(p);return p
  })
  const glow=new T.PointLight(0xff9d54,2.2,3.7)
  glow.position.set(0,.52,0);root.add(glow)
  let crackleAt=-1
  const animate=(pos,t)=>{
    root.visible=Math.hypot(pos.x-(camp.x+land.position.x),pos.z-camp.z)<65
    const close=Math.hypot(pos.x-camp.x-land.position.x,pos.z-camp.z)<4.4
    glow.intensity=root.visible?(2.2+.22*Math.sin(t*7)):0
    if(t&&close&&t-crackleAt>3.5&&!document.hidden){
      crackleAt=t;document.dispatchEvent(new CustomEvent('gameSound',{detail:'campFire'}))
    }
    for(const [i,p] of smoke.entries()){
      const f=(t*.24+i/5)%1
      p.position.set(.56*f*f+.11*Math.sin(t+i),.76+f*1.8,.12*Math.cos(t+i))
      p.scale.setScalar(.6+f*2.7);p.visible=!!t&&f<.94
    }
    fire.scale.y=t?1+.16*Math.sin(t*7+camp.x):1
    fire.rotation.y=t*.27
    for(const [i,p] of sparks.entries()){
      const f=(t*.68+i/6)%1
      p.position.set(.18*Math.sin(t+i)+f*.27,.42+f*1.05,.17*Math.cos(t+i))
      p.scale.setScalar(Math.max(.12,1-f))
    }
  }
  animate.root=root
  return animate
}

export function landscape(scene,offset,solid,vents,cityEnabled=false){
  const rnd=random(451)
  scene.background=new T.Color('#14204e')
  scene.fog=new T.FogExp2('#586799',.022)
  const land=group(scene,-offset)
  build(land,b=>{
    b(0,-.43,3,150,.80,185,'#a8b9dc')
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
      if(cityEnabled&&z>0&&x>-95&&x<172)continue
      for(let i=0;i<12;i++){
        const w=(13-i)*1.61
        b(x+i*.18,h*(i+.5)/12,z,w,h/12+.05,w,i>8?snow:'#475587',0,.78)
      }
    }
    for(let j=0;j<90;j++){
      const x=rnd()*123-61,z=j%2?-13-rnd()*23:24+rnd()*14,h=z<0?1.3+rnd()*.85+Math.abs(z)*.04:2+rnd()*4+Math.abs(z)*.08
      if(z<0 && z>-23 || z>0 && Math.abs(x-20)<19 || cityEnabled&&z>0&&x>-95&&x<172)continue
      b(x,h/2,z,4,h,4,plaster[j%5])
      b(x,h,z,4.19,.25,4.27,snow)
      for(const a of [-1,1])b(x+a,h-1.3,z+(j%2?2:-2),.48,.76,.14,'!#ffba61')
    }
    road(b,0,-75,75)
    for(let i=-7;i<=7;i++){
      const x=i*10+5
      for(const s of [-1,1]){
        if(s===1 && x>10 && x<30)continue
        const z=s===1?11.8:4.26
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
    // The street continues into streamed lots beyond the original boundaries.
  })
  for(let i=-7;i<=7;i++){
    if(i>=1&&i<=3||cityEnabled&&i===4)continue
    frontage(group(land,i*10,0,13,Math.PI),i+13,false)
  }
  for(const s of [-1,1])stall(group(land,17.5+s*2.52,0,21,Math.PI),s)
  courtyard(group(land,20,0,14))
  boutique(group(land,25,0,21,Math.PI))
  const campAnimations=CAMPS.map(camp=>campScene(land,camp,offset,solid))
  solid(20-offset,14,3.54,3.54)
  for(const s of [-1,1]){
    cornerShop(group(land,20+s*10,0,16.56,-s*Math.PI/2),s)
    solid(20+s*9.91-offset,16.56,2.98,8)
    for(const x of [s*8.46,s*10])solid(20+x-offset,12.67,.4,.35)
    solid(20+s*6-offset,14,2,.95)
    solid(20+s*5.2-offset,16,.85,.85)
    for(const z of [10,18])solid(20+s*7-offset,z,.23,.23)
  }
  // Keep the rear garden and bazaar out of each other's draw batches.
  build(group(land),winterHomes)
  const smoke=mist(scene,15*18,'#c7c5df',.135)
  const puff=new T.Object3D()
  build(group(land),bazaarRoof)
  const minute=group(land,20,5.98,19.88)
  build(minute,b=>b(0,.34,0,.085,.73,.062,dark))
  const hour=group(land,20,5.98,19.92)
  build(hour,b=>b(0,.24,0,.11,.55,.07,dark))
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
  const animate=(pos,t,time,heating)=>{
    // The clock is viewed from negative Z.
    minute.rotation.z=time.minute
    hour.rotation.z=time.hour
    for(const update of campAnimations)update(pos,t)
    sky.position.copy(pos)
    let count=0
    if(t>0)for(const [x,y,z,own] of vents){
      if((own&&!heating)||Math.abs(x-pos.x)>38)continue
      for(let j=0;j<18;j++){
        const f=(t*.215+j/18+Math.abs(x))%1
        const w=.132+.49*f
        smoke.geometry.attributes.density.setX(count,1-T.MathUtils.smoothstep(f,.21,1))
        puff.position.set(x+1.7*f*f+.24*f*Math.sin(10*f-t+x),y+3.1*f,z+.17*f*Math.cos(12*f-t))
        puff.scale.set(w,w*1.35,w)
        puff.updateMatrix()
        smoke.setMatrixAt(count++,puff.matrix)
      }
    }
    smoke.geometry.attributes.density.needsUpdate=true
    smoke.count=count
    smoke.instanceMatrix.needsUpdate=true
    for(let i=0;i<flakes.count;i++){
      const x=pos.x+((i*5.37+Math.sin(t+i)-pos.x+120)%24)-12
      const z=pos.z+((i*7.83-pos.z+120)%24)-12
      const y=(i*3.153-t*(.51+i%7*.09)+1e6)%10
      const inside=z>-3.28&&z<3.28&&Math.abs(x)<4.8
      flakes.setMatrixAt(i,m.makeTranslation(x,inside?-2:y,z))
    }
    flakes.instanceMatrix.needsUpdate=true
  }
  animate.rebase=delta=>{land.position.x+=delta}
  return animate
}

// Occupied and vacant buildable lots share the same street details.
export function extension(tile,slot){
  const origin=slot*10,rnd=random(Math.imul(slot,2654435761)^239)
  build(tile,b=>{
    road(b,origin,origin-5,origin+5)
    // Align all boundaries to the same grid on BOTH sides of the village.
    const edge=4.92
    b(edge,.46,-2,.54,1.02,10,wood)
    b(edge,1,-2,.63,.16,10.13,snow)
    for(const z of [-6.6,2.68]){
      b(edge,.69,z,.84,1.45,.84,dark)
      b(edge,1.44,z,.97,.16,.97,snow)
      vase(b,edge,1.53,z,.184)
      for(let j=0;j<8;j++){
        const a=j*2.4,h=.3+rnd()*.41
        b(edge+.2*Math.cos(a),1.81+h*.5,z+.19*Math.sin(a),.12,h,.13,j%2?'#37605b':'#285549')
        b(edge+.2*Math.cos(a),1.82+h,z+.19*Math.sin(a),.14,.104,.14,j%3?snow:red)
      }
    }
    pine(b,edge,-9,5+rnd()*3)
    pine(b,edge,11.8,3+rnd()*2.5)
    b(edge,1.56,4.24,.15,3.12,.15,wood)
    b(edge,3.08,4.55,.16,.15,.8,dark)
    lamp(b,edge,2.52,4.84,.42)
    gardenFence(b,0)
    // Two individually seeded houses, like the original rear neighborhood.
    for(let i=0;i<2;i++){
      const x=-2.5+i*5+.42*rnd()
      if(Math.abs(origin+x)<80)continue // avoid overlapping the original end house
      rearHome(b,slot*2+i,x,-14-rnd()*4.1,rnd)
    }
  })
  frontage(group(tile,0,0,13,Math.PI),Math.abs(slot)+13,false)
}

// The horizon is streamed independently of occupied lots, with a continuous
// snowy ground slab and layered distant ridges on both sides of the road.
export function scenery(tile,slot,cityEnabled=false){
  const rnd=random(Math.imul(slot,1597334677)^451)
  build(tile,b=>{
    b(0,-.43,3,10,.80,185,'#a8b9dc')
    for(const side of [-1,1]){
      if(cityEnabled&&side>0&&slot*10>=-90&&slot*10<=170)continue
      for(let k=0;k<2;k++){
        const x=-3+k*6+(rnd()-.5)*3,z=side*(39+rnd()*22)
        const h=side<0?5+rnd()*6:9+rnd()*11
        const base=14+rnd()*9,shift=(rnd()-.5)*.8
        for(let i=0;i<12;i++){
          const w=base*(13-i)/13
          b(x+i*shift,h*(i+.5)/12,z,w,h/12+.05,w*.86,i>8?snow:(i>5?'#596a98':'#475587'),0,.78)
        }
      }
      // Softly stepped snowy hills and a varied tree line away from walkable paths.
      for(let k=0;k<3;k++){
        const x=-3.6+k*3.6+(rnd()-.5),z=side*(22+rnd()*11)
        const h=.38+rnd()*1.25,w=3+rnd()*2
        for(let i=0;i<4;i++)b(x,.15+h*(i+.5)/4,z,w*(1-i*.19),h/4+.13,w*(1-i*.19),i>0?snow:'#8e9dc0',0,.28)
        pine(b,x,z,2.9+rnd()*3.5)
      }
      // Secondary skyline: varied rooflines and lit windows behind the real houses.
      const x=(rnd()-.5)*4,z=side*(27+rnd()*7),h=2.2+rnd()*2.9,w=3.5+rnd()*.8
      b(x,h/2,z,w,h,3.4,plaster[Math.floor(rnd()*5)])
      const roof=[blue,'#923646','#58446d','#347272'][Math.floor(rnd()*4)]
      for(let i=0;i<5;i++){
        b(x,h+i*.19,z,w+.45-i*.58,.22,3.8-i*.44,roof)
        b(x,h+.12+i*.19,z,w+.48-i*.58,.1,3.84-i*.44,snow)
      }
      for(const dx of [-.9,.9]){
        b(x+dx,h*.53,z-side*1.72,.8,.93,.14,wood)
        b(x+dx,h*.53,z-side*1.81,.61,.72,.07,'!#ffba61')
        b(x+dx,h*.53,z-side*1.87,.06,.75,.07,dark)
        b(x+dx,h*.59,z-side*1.87,.63,.05,.07,dark)
      }
    }
  })
}

// A staggered woodland edge, in local coordinates facing into the street.
export function grove(root,side){
  const rnd=random(761+side)
  build(root,b=>{
    b(side*5,-.455,8,11,.8,11,snow)
    for(let row=0;row<3;row++){
      for(let i=0;i<6;i++){
        const z=4.2+i*1.52+(row%2)*.65+rnd()*.31
        const x=side*(1.55+row*2.35+rnd()*.86)
        const height=2.65+row*1.62+rnd()*2.32
        pine(b,x,z,height)
        if(row===0){
          for(let j=0;j<4;j++){
            const w=2.08-j*.39
            b(x,.08+j*.095,z,w,.135,w,j===0?'#99adcf':snow,0,.29)
          }
          if(i%2===0)pine(b,x-side*.77,z+.64,1.15+rnd()*.45)
        }
      }
    }
    for(let i=0;i<23;i++){
      const z=3.12+i*.45
      const x=side*(.83+rnd()*.43)
      b(x,.063,z,.94,.18+rnd()*.16,.49,snow)
      b(x+side*.36,.2,z,.79,.18+rnd()*.23,.49,snow)
    }
  })
}
export function vacantPlot(root,at){
  const rnd=random(901+at)
  build(root,b=>{
    for(let i=-2;i<=2;i++){
      pine(b,i*1.79,1.7-rnd()*1.7,3.8+rnd()*3)
      pine(b,i*1.8+.45,2.38,1.18+rnd()*1.1)
    }
  })
}

// The new blocks are rendered in shared world coordinates. Vacant houses
// remain closed until the server assigns a real plate; they never impersonate
// another player. Occupied lots use the full interactive house geometry.
export function districtGround(root,block,occupied){
  const {x,z,index,color}=block,style=block.style
  const rnd=random(10231+index*7919+block.tier*137)
  build(root,b=>{
    b(x,-.45,z,104,.82,60,'#a8b9dc')
    b(x,.005,z,102,.05,12,style==='moon'?'#9caecb':style==='woodland'?'#a0b7ba':'#b09eb0')
    // Central public plaza: four genuinely different silhouettes.
    const cx=x-9
    b(cx,.035,z,4.2,.13,4.2,'#777d9b')
    if(style==='woodland'){
      pine(b,cx,z,6.6)
      for(const s of [-1,1])b(cx+s*1.6,.34,z,.3,.68,2.4,wood)
    }else if(style==='bazaar'){
      for(const s of [-1,1])for(const t of [-1,1]){
        b(cx+s*1.65,1.55,z+t*1.65,.18,3.1,.18,dark)
        lamp(b,cx+s*1.65,2.65,z+t*1.65,.36)
      }
      for(let j=0;j<8;j++)b(cx,3.15+j*.12,z,3.9-j*.42,.16,3.9-j*.42,j%2?gold:color)
      b(cx,.9,z,2.7,.3,2.7,wood)
    }else if(style==='moon'){
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4
        b(cx+Math.sin(a)*1.26,.27,z+Math.cos(a)*1.26,.85,.5,.5,'#91a7cc',0,a)
      }
      for(let i=0;i<9;i++){
        const a=i*Math.PI/8
        b(cx+Math.cos(a)*1.05,1.13+Math.sin(a)*1.4,z,.37,.45,.46,'!#a7c7f5',a)
      }
    }else{
      for(const s of [-1,1])b(cx+s*1.62,1.45,z,.34,2.9,.65,color)
      for(let i=0;i<9;i++){const a=i*Math.PI/8;b(cx+Math.cos(a)*1.58,2.65+Math.sin(a)*1.2,z,.49,.43,.68,i%2?wood:color,a)}
      b(cx,.35,z,2.2,.65,1.8,blue)
      for(let j=0;j<5;j++)jewel(b,cx-.8+j*.4,.79,z,.2,red)
    }
    for(const dx of [-16,16]){
      b(x+dx,.23,z,1.2,.45,1.2,wood)
      if(style==='woodland')pine(b,x+dx,z,3.8)
      else{b(x+dx,.63,z,.86,.54,.86,color);lamp(b,x+dx,1.22,z,.34)}
    }
    // Closed plots are visibly unoccupied. Actual entrances use the same
    // door plane and width, so allocating a lot never changes a road.
    for(let i=0;i<BLOCK_CAPACITY;i++){
      const a=districtLot(index,block.tier,i)
      if(occupied.has(lotKey(a)))continue
      const s=a.side==='south'?-1:1,depth=a.z-s*3,h=2.85+rnd()*.42
      const facade=[color,'#b17f79','#b6a098','#8c879e'][i%4]
      b(a.x,h/2,depth,8.85,h,5.95,facade)
      b(a.x,.22,depth,9.0,.43,6.08,dark)
      const roofColor=style==='woodland'?'#346064':style==='moon'?'#586e99':style==='bazaar'?'#a36543':'#824352'
      const levels=style==='woodland'?8:style==='moon'?5:style==='bazaar'?3:1
      for(let j=0;j<levels;j++){
        const w=9.4-j*(8.4/levels)
        b(a.x,h+.13+j*.22,depth,w,.23,6.48,roofColor)
        b(a.x,h+.28+j*.22,depth,w+.04,.10,6.52,snow)
      }
      b(a.x,1.13,a.z+s*.09,1.62,2.26,.19,dark)
      for(let j=-3;j<=3;j++)b(a.x+j*.21,1.1,a.z+s*.2,.2,2.1,.12,wood)
      b(a.x+.58*s,1.07,a.z+s*.29,.09,.11,.11,gold)
      for(const side of [-1,1]){
        const wx=a.x+side*2.7
        b(wx,1.68,a.z+s*.13,1.48,1.35,.2,dark)
        b(wx,1.68,a.z+s*.25,1.17,1.06,.07,style==='moon'?'!#97b4da':'#676075')
        for(const j of [-.35,.35])b(wx+j,1.68,a.z+s*.30,.055,1.13,.08,wood)
        b(wx,1.57,a.z+s*.30,1.22,.056,.08,wood)
        b(wx,2.46,a.z+s*.18,1.78,.11,.45,snow)
        if(style==='bazaar')lamp(b,wx,2.53,a.z+s*.44,.34)
      }
      // A neutral boarded plaque distinguishes a vacant plot from a player.
      b(a.x,2.54,a.z+s*.24,1.85,.38,.12,wood)
      b(a.x,2.54,a.z+s*.32,1.55,.075,.05,'#b59d89')
      if(style==='courtyard')for(let j=-4;j<=4;j++)b(a.x+j*.89,h-.08,a.z+s*.12,.38,.2,.16,j%2?gold:blue)
    }
  })
}
export function districtRoadGeometry(root,roads){
  build(root,b=>{
    for(const {a,b:end} of roads){
      const x=(a.x+end.x)/2,z=(a.z+end.z)/2,dx=Math.abs(a.x-end.x),dz=Math.abs(a.z-end.z)
      const vertical=dz>dx
      b(x,-.45,z,vertical?8.2:dx+.2,.82,vertical?dz+.2:8.2,'#a8b9dc')
      b(x,.035,z,vertical?5.8:dx+.18,.075,vertical?dz+.18:5.8,'#8089a7')
      for(const s of [-1,1]){
        b(x+(vertical?s*3.13:0),.04,z+(vertical?0:s*3.13),vertical?.28:dx+.2,.14,vertical?dz+.2:.28,snow)
      }
      const len=Math.max(dx,dz)
      for(let u=3;u<len-2;u+=6)b(vertical?x:Math.min(a.x,end.x)+u,.079,vertical?Math.min(a.z,end.z)+u:z,vertical?.10:2.5,.018,vertical?2.5:.10,'#c7c2ae')
    }
  })
}
export function districtHouseStyle(root,style){
  build(root,b=>{
    if(style==='woodland')for(let i=0;i<7;i++){
      const w=9.5-i*1.28
      b(0,4.0+i*.26,-3,w,.27,6.75,'#386064')
      b(0,4.18+i*.26,-3,w+.04,.10,6.79,snow)
    }
    else if(style==='bazaar'){
      for(let i=-4;i<=4;i++)lamp(b,i*.92,3.08,.46,.28)
      b(0,3.75,.28,9.32,.19,.28,'#bf985b')
    }else if(style==='moon'){
      for(const s of [-1,1]){
        b(s*3.58,4.12,-2.5,1.15,.42,3.4,'#62759b')
        for(let i=0;i<4;i++)b(s*3.58,4.32+i*.17,-2.5,1.18-i*.23,.18,3.42-i*.54,snow)
        b(s*3.58,2.1,.44,.17,.9,.13,'!#a8c8ed')
      }
    }else for(let i=-5;i<=5;i++)jewel(b,i*.73,3.55,.31,.14,i%2?red:gold)
  })
}
