import {mist,hearthShape,fire as hearthFire} from './effects.js'
import {communityBuilding} from './community-building.js'
import {COMMUNITY,communityPlot} from './community.js'
import {roadSamples,ROAD_STEP,CAMP_AREA} from './street.js'
import {SQUARE_FIRES,COMPLEX,CINEMA_SEATS} from './city.js'
import {courtyard,boutique} from './winter.js'
import * as T from './three.module.js'
import {group,build,wood,dark,blue,gold,cream,red,snow,jewel,lamp,arch,vase,present,parcel,envelope,campLights} from './models.js'
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const plaster=['#bf7660','#ae695c','#d49a71','#905169','#d28a59']
function pine(b,x,z,h){
  const seed=Math.sin(x*13+z*4.17),tilt=seed*.4
  b(x,h*.22,z,.23,h*.44,.23,'#513139')
  b(x,h*.14,z+.112,.071,h*.28,.018,'#905949')
  for(let i=0;i<8;i++){
    const a=tilt+i*.69,w=h*(.34-.039*i)*(1+.064*Math.sin(i+seed)),y=h*(.29+i*.096)
    for(const angle of [a,a+.785]){
      b(x,y,z,w,h*.118,w,i%2?'#165354':'#103947',0,angle)
      b(x,y+h*.063,z,w*.98,h*.026,w*.98,i%3?'#dce7ff':'#b8d5ef',0,angle)
    }
    if(i<6){
      const xx=x+w*.62*Math.cos(a+.785),zz=z-w*.62*Math.sin(a+.785)
      b(xx,y+.026*h,zz,w*.18,h*.071,w*.19,'#bcd5ef',0,a)
    }
  }
  b(x,h*1.028,z,h*.045,h*.09,h*.045,snow,0,tilt)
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
    // One uninterrupted asphalt strip per sample, with a world-space pixel
    // surface instead of the old checkerboard of nine flat colored blocks.
    b(u,.018,curve,ROAD_STEP+.018,.05,4.95,'#8b91a5',0,0,0,true)
    for(let j=-4;j<=4;j++){
      const edge=Math.abs(j)/4
      // Packed snow in the wheel paths; thicker, stepped drifts at the edges.
      if(rnd()<.18+.72*edge**2){
        const w=ROAD_STEP*(.55+.43*rnd()),d=.22+.29*rnd(),h=.018+.035*edge*rnd()
        const sx=u+(rnd()-.5)*(ROAD_STEP-w),sz=curve+j*.55+(rnd()-.5)*.07
        b(sx,.044+h/2,sz,w,h,d,edge>.7?snow:'#b9c9e5')
        if(edge>.75&&rnd()<.36)b(sx,.044+h+.013,sz,w*.66,.026,d*.66,snow)
      }
    }
    for(const side of [-1,1]){
      if(side===1&&distance<9.9)continue
      b(u,.028,curve+side*2.8,ROAD_STEP+.02,.19,.38,snow)
      if(rnd()<.38)b(u,.135,curve+side*2.82,ROAD_STEP*.76,.07,.29,snow)
      b(u,.005,curve+side*3.08,ROAD_STEP+.02,.014,.29,'#8e9dc0')
      if(n%11!==0)b(u,.03,8+side*4.44,ROAD_STEP+.03,rnd()*.23,.76,snow)
    }
  }
}

// Small, deliberately asymmetric camps: no geometry in the through-road.
// Deterministic motion keeps the original pixel silhouette while giving each
// flame tongue, coal spark and smoke puff an independent lifetime.
export function campfireFlicker(t,seed=0){
  return 1+.115*Math.sin(t*7.1+seed)+.057*Math.sin(t*13.7+seed*.8)+.035*Math.cos(t*3.1)
}
export function campfireParticle(kind,i,count,t,seed=0){
  const phase=i*2.399963+seed*.11,mod=x=>x-Math.floor(x)
  if(kind==='flame'){
    const layer=Math.min(3,Math.floor(i/count*4)),rank=mod(i*.618034+.37)
    const radius=[.245,.18,.108,.052][layer]*(.45+.55*rank)
    const wave=Math.sin(t*(4.2+rank*2)+phase),sway=Math.sin(t*2.4+phase)
    const w=(.079+.036*rank)*(1+.12*wave)
    const height=[.46,.63,.85,.67][layer]*(.75+.42*rank)
    return {x:Math.cos(phase)*radius,y:.18+.043*rank,z:Math.sin(phase)*radius,
      w,h:height*(1+.18*wave),d:w*.88,yaw:phase,roll:.13*sway,pitch:.1*wave}
  }
  if(kind==='ember'){
    const f=mod(t*(.4+.12*mod(i*.47))+i/count)
    const fade=Math.min(1,f*12,(1-f)*4),w=(.026+.017*mod(i*.73))*Math.max(.015,fade)
    return {x:Math.sin(phase)*(.12+.35*f)+.46*f*f,y:.43+f*(1.55+.65*mod(i*.37)),z:Math.cos(phase)*(.12+.23*f)+.09*f*Math.sin(t+phase),
      w,h:w*(1.2+f*.9),d:w,yaw:phase+t*.7,roll:f*.4}
  }
  const f=mod(t*.205+i/count),grow=.11+.52*f
  const alpha=Math.min(1,f*15)*Math.pow(1-f,1.35)
  return {x:.74*f*f+.14*f*Math.sin(t*1.6+phase),y:.79+2.55*f,z:.16*f*Math.cos(t*1.2+phase),
    w:grow*(.85+.22*Math.sin(phase)),h:grow*(.95+.32*f),d:grow*(.86+.15*Math.cos(phase)),yaw:phase+t*.12,alpha}
}
function campScene(land,camp,offset,solid){
  const root=group(land,camp.x,0,camp.z)
  const rug=camp.kind==='rug'
  if(camp.large)root.scale.setScalar(1.55)
  build(root,b=>{
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      if(Math.hypot(i,j)>6)continue
      b(i*.18,.067,j*.18,.179,.033,.179,rug?(i%3===0||j%3===0?gold:'#8f304b'):'#8293ae')
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      b(Math.sin(a)*.37,.13,Math.cos(a)*.37,.19,.24,.21,i%2?dark:'#55536a',0,a)
    }
    // A blackened bed, glowing coals, bark, split end grain and ash.
    const rng=random(Math.round(camp.x*100+camp.z*71))
    for(let i=0;i<36;i++){
      const a=i*2.39996,r=.27*Math.sqrt((i+.5)/36)
      b(Math.cos(a)*r,.154+rng()*.025,Math.sin(a)*r,.065+rng()*.06,.035+rng()*.045,.065+rng()*.06,
        ['#36232c','#593039','!#ad3621','!#f76c28','!#ffad42'][i%5],.1*Math.sin(a),a)
    }
    for(const a of [-.75,.65,2.1]){
      const x=.025*Math.sin(a*3),z=.025*Math.cos(a*3),y=.24+(a===2.1?.055:0)
      b(x,y,z,.61,.12,.145,'#492d30',0,a)
      b(x,y+.059,z,.53,.025,.115,'#704136',0,a)
      for(const side of [-1,1]){
        const ex=x+side*.295*Math.cos(a),ez=z-side*.295*Math.sin(a)
        b(ex,y,ez,.024,.10,.118,'#ac6742',0,a)
        b(ex+side*.014*Math.cos(a),y,ez-side*.014*Math.sin(a),.019,.054,.072,'#623c35',0,a)
      }
      for(let j=0;j<4;j++){
        const d=-.21+j*.14
        b(x+d*Math.cos(a),y+.073,z-d*Math.sin(a),.038,.017,.103,j%2?'!#d74a26':'#211d26',0,a)
      }
    }
    for(let i=0;i<24;i++){
      const a=rng()*Math.PI*2,r=.46+rng()*.21
      b(Math.sin(a)*r,.091,Math.cos(a)*r,.035+rng()*.06,.018,.036+rng()*.04,
        i%5===0?'!#b44b30':i%3===0?'#aaa0a3':'#60515a',0,a)
    }
    for(const side of [-1,1]){
      const x=side*.73
      b(x,.13,.22,.32,.23,.35,wood)
      lamp(b,x,.24,.22,.25)
      if(rug){b(x,.15,-.25,.25,.23,.25,blue);jewel(b,x,.29,-.25,.12,red)}
      else b(x,.12,-.36,.27,.25,.28,snow)
    }
    // Tea tray, samovar and seasonal fruit, kept off the footpath.
    // Copper samovar with a curved belly, dark handles and enamel teapot.
    b(.72,.195,-.48,.46,.085,.43,wood)
    for(const [y,w,h,c] of [[.257,.31,.05,dark],[.313,.205,.065,gold],[.38,.29,.085,'#b4653c'],[.46,.332,.09,gold],[.528,.27,.051,'#e9ad67'],[.573,.178,.043,dark],[.61,.27,.035,gold],[.661,.143,.078,blue],[.708,.104,.024,cream]]){
      for(const a of [0,.785])b(.72,y,-.48,w,h,w*.66,c,0,a)
    }
    for(const s of [-1,1]){
      b(.72+s*.179,.465,-.48,.104,.032,.06,gold)
      b(.72+s*.22,.43,-.48,.032,.094,.069,dark)
      b(.72+s*.096,.665,-.48,.078,.029,.031,cream,s*.46)
    }
    b(.72,.37,-.29,.043,.043,.172,gold)
    b(.72,.355,-.22,.04,.087,.042,cream)
    b(.72,.43,-.24,.032,.078,.029,dark)
    b(-.72,.23,-.48,.39,.09,.34,blue)
    for(let j=0;j<3;j++)jewel(b,-.84+j*.12,.34,-.48,.105,red)
  })
  solid(camp.x-offset,camp.z,camp.large?1.65:.83,camp.large?1.65:.83)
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
  // Three batched effects: tapered flames, flying embers and
  // translucent expanding smoke. No per-particle meshes or frame allocations.
  const large=!!camp.large,mobile=matchMedia('(pointer:coarse)').matches
  const flameCount=large?(mobile?17:24):(mobile?12:18),sparkCount=large?(mobile?20:32):(mobile?12:20)
  const smokeCount=large?(mobile?22:34):(mobile?14:22)
  const geometry=new T.IcosahedronGeometry(.46,0)
  const material=new T.MeshBasicMaterial({color:0xffffff})
  const flames=new T.InstancedMesh(hearthShape,hearthFire,flameCount)
  const sparks=new T.InstancedMesh(geometry,material,sparkCount)
  for(const mesh of [flames,sparks]){
    mesh.raycast=()=>{};mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
  }
  const smoke=mist(root,smokeCount,'#9594ac',large?.23:.19)
  smoke.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const density=smoke.geometry.attributes.density
  density.setUsage(T.DynamicDrawUsage)
  const obj=new T.Object3D(),color=new T.Color()
  const emberPalette=['#ff8b38','#ffc35b','#fff1ac']
  for(let i=0;i<sparkCount;i++)sparks.setColorAt(i,color.set(emberPalette[i%3]))
  sparks.instanceColor.needsUpdate=true
  let crackleAt=-1
  const lightIndex=large?2:SQUARE_FIRES.findIndex(c=>c.x===camp.x&&c.z===camp.z)
  const light=campLights.value[lightIndex]
  const update=(pos,t)=>{
    const x=camp.x+land.position.x
    root.visible=Math.hypot(pos.x-x,pos.z-camp.z)<55
    if(light)light.set(x,large?.86:.56,camp.z,root.visible?(large?1.45:1)*campfireFlicker(t,camp.x):0)
    if(!root.visible)return
    const close=Math.hypot(pos.x-x,pos.z-camp.z)<4.4
    if(t&&close&&t-crackleAt>3.5&&!document.hidden){
      crackleAt=t;document.dispatchEvent(new CustomEvent('gameSound',{detail:'campFire'}))
    }
    const write=(mesh,i,p)=>{
      obj.position.set(p.x,p.y,p.z)
      obj.scale.set(p.w,p.h,p.d)
      obj.rotation.set(p.pitch||0,p.yaw||0,p.roll||0)
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
    }
    for(let i=0;i<flameCount;i++)write(flames,i,campfireParticle('flame',i,flameCount,t,camp.x))
    flames.instanceMatrix.needsUpdate=true
    for(let i=0;i<sparkCount;i++)write(sparks,i,campfireParticle('ember',i,sparkCount,t,camp.x))
    sparks.instanceMatrix.needsUpdate=true
    smoke.count=t?smokeCount:0
    for(let i=0;i<smoke.count;i++){
      const p=campfireParticle('smoke',i,smokeCount,t,camp.x)
      write(smoke,i,p);density.setX(i,p.alpha)
    }
    density.needsUpdate=true;smoke.instanceMatrix.needsUpdate=true
  }
  update({x:camp.x+land.position.x,z:camp.z},0)
  return update
}

// Camera-following snowfall uses absolute coordinates so rebasing does not
// restart the storm. All particles have bounded, deterministic lifetimes.
export function windStrength(t){return Math.max(0,Math.min(1,.48+.30*Math.sin(t/12)+.19*Math.sin(t/3.7+.8)))}
export function snowflakePose(i,t,px,pz,offset,out,wind=0){
  const wrap=(v,m)=>v-Math.floor(v/m)*m
  const seed=wrap(i*.61803398875,1),phase=i*2.399963
  const speed=.36+seed*.8
  const drift=.19*t+.32*Math.sin(t*.72+phase)+.12*Math.sin(t*1.6+phase)+wind*1.5*Math.sin(t*.4+phase*.06)
  const x=px+wrap(i*5.371+drift-px+12,24)-12
  const z=pz+wrap(i*7.837+.17*t+.28*Math.sin(t*.57+phase)-pz+12,24)-12
  const y=wrap(i*3.153-t*speed,10)
  const localX=wrap(x+5,10)-5
  const inside=z>-3.28&&z<3.28&&Math.abs(localX)<4.8
  const underCommunityRoof=Math.abs(x-COMMUNITY.x)<17.55&&z>15.65&&z<29.35&&y<6.95
  out.x=x-offset;out.y=inside||underCommunityRoof?-2:y;out.z=z
  out.size=.014+.025*seed*seed
  out.angle=t*(.35+seed*.6)+phase
  return out
}

export function landscape(scene,offset,solid,vents){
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
      if(z>0&&z<52&&(Math.abs(x-CAMP_AREA.x)<26||Math.abs(x-55)<29||x>-55&&x<15&&z>44&&z<73))continue
      for(let i=0;i<12;i++){
        const w=(13-i)*1.61
        b(x+i*.18,h*(i+.5)/12,z,w,h/12+.05,w,i>8?snow:'#475587',0,.78)
      }
    }
    for(let j=0;j<90;j++){
      const x=rnd()*123-61,z=j%2?-13-rnd()*23:24+rnd()*14,h=z<0?1.3+rnd()*.85+Math.abs(z)*.04:2+rnd()*4+Math.abs(z)*.08
      if(z>0&&Math.abs(x+20)<7&&z<28||z<0 && z>-23 || z>0 && Math.abs(x-20)<19 || z>0&&z<45&&(Math.abs(x-CAMP_AREA.x)<19||Math.abs(x-55)<23) || x>-55&&x<15&&z>44&&z<73)continue
      b(x,h/2,z,4,h,4,plaster[j%5])
      b(x,h,z,4.19,.25,4.27,snow)
      for(const a of [-1,1])b(x+a,h-1.3,z+(j%2?2:-2),.48,.76,.14,'!#ffba61')
    }
    road(b,0,-75,75)
    for(let i=-7;i<=7;i++){
      const x=i*10+5
      for(const s of [-1,1]){
        if(s===1 && (x>10 && x<30||x>=35&&x<=75||x>=-33&&x<=-7))continue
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
    const frontageX=i*10+5
    // Reserve the entire cinema footprint; no residential facades may be built through its walls or entrance.
    if(i===-2||i>=1&&i<=3||i*10===CAMP_AREA.entryX||communityPlot(i)||(frontageX>=-32&&frontageX<=-8))continue
    frontage(group(land,i*10,0,13,Math.PI),i+13,false)
  }
  cinema(land,offset,solid)
  communityBuilding(land)
  for(const s of [-1,1])stall(group(land,17.5+s*2.52,0,21,Math.PI),s)
  courtyard(group(land,20,0,14))
  boutique(group(land,25,0,21,Math.PI))
  const campAnimations=SQUARE_FIRES.map(camp=>campScene(land,camp,offset,solid))
  const complex=complexCamp(land,offset,solid)
  campAnimations.push(complex)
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
  const baseFlakes=matchMedia("(pointer:coarse)").matches?760:1480
  const flakes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),Math.ceil(baseFlakes*1.45))
  flakes.frustumCulled=false;flakes.raycast=()=>{}
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const flakeColor=new T.Color(),flakeObject=new T.Object3D(),flakePose={}
  for(let i=0;i<flakes.count;i++){
    flakes.setColorAt(i,flakeColor.set(['#e3efff','#f4f8ff','#ffffff','#c8dbf5'][i%4]))
  }
  flakes.instanceColor.needsUpdate=true
  scene.add(flakes)
  // Bounded, purely decorative fireworks above the public square.
  const fireworks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),96)
  fireworks.frustumCulled=false;fireworks.raycast=()=>{};fireworks.count=0
  fireworks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const spark=new T.Object3D()
  for(let i=0;i<96;i++)fireworks.setColorAt(i,flakeColor.set(['#ffcc6d','#ee7297','#79e2cd','#f4eaff'][i%4]))
  fireworks.instanceColor.needsUpdate=true
  scene.add(fireworks)
  const animate=(pos,t,time,heating,town,realNow=Date.now())=>{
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
    const offset=-land.position.x,px=pos.x+offset
    const density={off:0,light:.36,normal:1,heavy:1.45}[town?.weather]??1
    const wind=t>0?windStrength(realNow/1000):0
    flakes.count=Math.floor(baseFlakes*Math.min(1.45,density*(.88+.20*wind)))
    const event=town?.event
    fireworks.count=t>0&&event&&event.until>realNow&&Math.abs(px-20)<65&&pos.z>=3.35?96:0
    for(let i=0;i<fireworks.count;i++){
      const group=Math.floor(i/24),k=i%24,f=((realNow-event.started)/2100+group*.27)%1
      const a=k*2.399963,vertical=Math.sin(k*1.7)
      const radius=.20+f*3.0
      spark.position.set(20-offset+(group-1.5)*3.1+Math.cos(a)*radius,6.8+group*.85+vertical*radius-f*f*1.5,14+Math.sin(a)*radius)
      const size=.11*(1-f)+.025
      spark.scale.set(size,size,size);spark.rotation.set(f,a,0);spark.updateMatrix();fireworks.setMatrixAt(i,spark.matrix)
    }
    fireworks.instanceMatrix.needsUpdate=true
    for(let i=0;i<flakes.count;i++){
      const p=snowflakePose(i,t,px,pos.z,offset,flakePose,wind)
      flakeObject.position.set(p.x,p.y,p.z)
      flakeObject.scale.set(p.size,p.size*(i%3===0?1.65:.9),p.size)
      flakeObject.rotation.set(p.angle*.37,p.angle,p.angle*.6)
      flakeObject.updateMatrix()
      flakes.setMatrixAt(i,flakeObject.matrix)
    }
    flakes.instanceMatrix.needsUpdate=true
  }
  animate.rebase=delta=>{land.position.x+=delta}
  animate.campActivity=complex.act
  animate.snowBuild=complex.snowBuild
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
export function scenery(tile,slot){
  const rnd=random(Math.imul(slot,1597334677)^451)
  build(tile,b=>{
    b(0,-.43,3,10,.80,185,'#a8b9dc')
    for(const side of [-1,1]){
      if(side===1&&slot>=3&&slot<=8)continue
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


// A physical, continuous cable from anchor to anchor. The span never floats
// past its supports, and each bulb has a visible hanging socket.
export function campGarlandPoints(x1,x2,y,sag,segments){
  return Array.from({length:segments+1},(_,i)=>{
    const t=i/segments
    return {x:x1+(x2-x1)*t,y:y-4*sag*t*(1-t)}
  })
}
function drawCampGarland(b,x1,x2,y,z,sag,segments,colors){
  const points=campGarlandPoints(x1,x2,y,sag,segments)
  for(let i=1;i<points.length;i++){
    const a=points[i-1],p=points[i],dx=p.x-a.x,dy=p.y-a.y
    b((a.x+p.x)/2,(a.y+p.y)/2,z,Math.hypot(dx,dy)+.018,.034,.038,dark,Math.atan2(dy,dx))
    const x=(a.x+p.x)/2,h=(a.y+p.y)/2
    b(x,h-.065,z,.032,.13,.032,dark)
    b(x,h-.135,z,.10,.065,.10,gold)
    b(x,h-.225,z,.14,.15,.14,colors[(i-1)%colors.length])
    b(x,h-.305,z,.09,.045,.09,colors[(i-1)%colors.length])
  }
  for(const x of [x1,x2])b(x,y,z,.10,.10,.10,gold)
}
// Four furniture families with a common sitting height and separate hit target.
// Local +Z is the back; the camera faces local -Z (toward the table or fire).
function campChair(b,seat){
  const snowSeat=seat.zone==='snow',fire=seat.zone==='fire',music=seat.zone==='music',tea=seat.zone==='tea'
  const timber=snowSeat?'#9c7355':tea?'#936044':'#754535'
  const grain=snowSeat?'#624435':'#472c2e'
  const cloth=fire?(seat.kind==='logs'?'#355c61':'#a43749'):tea?'#2f7776':music?'#813b64':'#315c68'
  // Four carved feet, diagonal-looking joints, stretchers and visible seat rails.
  for(const x of [-.36,.36])for(const z of [-.26,.26]){
    b(x,.23,z,.13,.46,.13,timber)
    b(x,.07,z,.17,.13,.17,grain)
    b(x,.31,z,.155,.07,.155,gold)
  }
  for(const z of [-.28,.28]){
    b(0,.23,z,.64,.078,.09,grain)
    b(0,.41,z,.88,.13,.12,timber)
  }
  for(const x of [-.38,.38]){
    b(x,.25,0,.085,.075,.49,grain)
    b(x,.41,0,.10,.13,.57,timber)
  }
  b(0,.455,0,.91,.085,.71,timber)
  b(0,.415,-.368,.76,.045,.035,grain)
  if(snowSeat){
    // Rustic timber slats, rounded voxel edges and frost only on exposed wood.
    for(let i=0;i<5;i++){
      const z=-.27+i*.135
      b(0,.514,z,.83,.075,.124,'#ae805e')
      b(0,.558,z,.77,.018,.105,i%2?'#b8c5d5':'#d6e0ed')
    }
  }else{
    b(0,.52,0,.84,.105,.64,cloth)
    b(0,.577,0,.78,.024,.57,cloth)
    for(const z of [-.26,.26])b(0,.587,z,.77,.016,.026,'#e1ac68')
    for(const x of [-.36,.36])b(x,.587,0,.026,.016,.50,'#e1ac68')
    if(fire||music)for(const x of [-.22,0,.22])b(x,.592,0,.055,.014,.055,gold,0,.785)
  }
  for(const x of [-.36,.36]){
    b(x,.78,.30,.13,.69,.14,timber)
    b(x,1.13,.30,.17,.09,.18,grain)
    b(x,1.185,.30,.12,.045,.12,snowSeat?snow:gold)
  }
  if(tea){
    // Persian lattice back with a contrasting central geometric ornament.
    b(0,1.08,.30,.81,.11,.14,timber)
    b(0,.65,.30,.72,.10,.10,timber)
    for(let i=-2;i<=2;i++)b(i*.12,.865,.30,.055,.32,.055,grain)
    for(const y of [.78,.94])b(0,y,.30,.70,.052,.065,gold)
    jewel(b,0,.86,.22,.115,red)
  }else if(snowSeat){
    for(const y of [.75,.91,1.06])b(0,y,.30,.78,.12,.115,timber)
    b(0,1.136,.30,.78,.035,.15,snow)
    for(const x of [-.28,.28])for(const y of [.75,.91,1.06])b(x,y,.23,.037,.037,.026,grain)
  }else if(seat.zone==='gazebo'){
    b(0,1.08,.30,.81,.10,.14,timber)
    b(0,.66,.30,.75,.095,.13,timber)
    for(let i=-2;i<=2;i++)b(i*.13,.87,.30,.07,.34,.075,'#b17f52')
    b(0,.86,.238,.48,.052,.036,gold)
  }else{
    // A thick padded backrest and quilted central pattern for fireside/music.
    b(0,.89,.30,.77,.49,.145,grain)
    b(0,.89,.205,.70,.43,.09,cloth)
    b(0,1.115,.205,.71,.036,.10,gold)
    for(const x of [-.22,0,.22])for(const y of [.79,.99])b(x,y,.151,.064,.064,.018,fire?gold:'#d5a5a9',0,.785)
  }
  if(fire||music){
    for(const x of [-.43,.43]){
      b(x,.63,-.25,.10,.30,.10,timber)
      b(x,.80,-.025,.15,.09,.64,timber)
      b(x,.86,-.025,.13,.045,.55,grain)
      b(x,.79,-.35,.12,.12,.10,gold)
    }
  }
}
// The sole camp destination. Original square and household seats stay intact.
function complexCamp(land,offset,solid){
  const c=COMPLEX,root=group(land,c.x,0,c.z),rand=random(41061)
  const block=(x,z,w,d)=>solid(c.x+x-offset,c.z+z,w,d)
  const action=(x,y,z,id,draw)=>{
    const g=group(root,x,y,z)
    g.userData.action='campActivity:'+id
    build(g,draw)
    return g
  }
  // An enclosed snowy garden with a short, detailed alley entrance.
  build(root,b=>{
    b(0,-.43,2,28.6,.80,20.8,'#a8b9dc')
    for(let i=0;i<15;i++){
      const z=-15.5+i*.625
      b(0,.018,z,6.05,.05,.643,'#8b91a5',0,0,0,true)
      for(let j=-5;j<=5;j++){
        // Preserve the original garden's random sequence for later scenery.
        const variation=rand(),chance=rand(),edge=Math.abs(j)/5
        if(chance<.23+.72*edge**2){
          const h=.018+.028*edge
          b(j*.55,.044+h/2,z,.30+.23*variation,h,.32+.26*variation,edge>.65?snow:'#b9c9e5')
        }
      }
    }
    for(const s of [-1,1]){
      for(let z=-14;z<-8;z+=.75)b(s*3.13,.08,z,.28,.16,.77,snow)
      for(const z of [-12.5,-8.5]){
        b(s*3.02,1.35,z,.16,2.7,.16,wood)
        lamp(b,s*3.02,2.41,z,.43)
      }
    }
    for(let x=-13.6;x<=13.6;x+=1.25){
      for(const z of [-7.65,11.65]){
        if(z<0&&Math.abs(x)<3.65)continue
        b(x,.48,z,1.3,.96,.28,wood)
        b(x,1.01,z,1.31,.14,.38,snow)
        if(Math.round(x*10)%5===0)b(x,1.17,z,.18,.2,.18,gold)
      }
    }
    for(const x of [-13.65,13.65])for(let z=-7;z<12;z+=1.3){
      b(x,.47,z,.31,.94,1.32,wood);b(x,1.01,z,.41,.13,1.34,snow)
    }
    // Same evergreens and pottery as the village, outside the footpaths.
    for(const x of [-12.5,12.5])for(const z of [-5.8,0,5.7,10.3]){
      pine(b,x,z,3.8+rand()*2.9)
      b(x,.07,z,1.52,.17,1.42,snow)
    }
    for(const x of [-10.5,-4,4,10.5]){
      pine(b,x,10.8,3.7+rand()*2)
      b(x,.21,10.8,.7,.42,.7,wood);vase(b,x,.47,10.8,.21)
    }
    // Flagstone walking paths connect the four zones.
    for(let x=-11;x<=11;x+=.65)for(const z of [-.9,-.25,.4,1.05]){
      b(x,.022,z,.63,.055,.63,['#797fa1','#8990ae','#919abb'][Math.floor(rand()*3)])
    }
    for(let z=-6;z<=9;z+=.65)for(const x of [-.65,0,.65]){
      b(x,.024,z,.63,.055,.63,'#8990ae')
    }
    // Entrance arch and overhead garlands in the original alley style.
    for(const x of [-3.15,3.15]){
      b(x,2.55,-7.2,.32,5.1,.32,wood);lamp(b,x,3.6,-7.2,.65)
      b(x,.27,-7.2,.56,.54,.56,dark);b(x,4.78,-7.2,.51,.22,.52,gold)
    }
    arch(b,0,5.05,-7.2,6.1,1.2,wood)
    b(0,5.15,-7.2,6.85,.17,.48,snow)
    for(let i=0;i<9;i++){const x=-2.56+i*.64;b(x,4.86,-7.04,.10,.14,.12,gold);jewel(b,x,4.67,-7.04,.14,i%2?red:blue)}
    // Woven valance, paired lanterns and a carved snow-covered entrance.
    for(let i=-8;i<=8;i++){
      const x=i*.346,h=.21+.009*i*i
      b(x,5.02-h/2,-7.41,.349,h,.12,i%2?'#852b47':'#b63946')
      b(x,5.02-h,-7.44,.352,.062,.136,gold)
      b(x,5.11-h,-7.515,.104,.104,.034,i%2?cream:blue,.785)
    }
    for(const s of [-1,1]){
      const x=s*3.15
      for(const y of [.64,1.12,3.98,4.46,5.23])b(x,y,-7.2,.436,.091,.44,gold)
      for(let i=0;i<6;i++)b(x,1.37+i*.34,-7.377,.146,.146,.036,i%2?blue:gold,.785)
      for(let i=0;i<4;i++)b(x,5.28+i*.105,-7.2,.94-i*.18,.115,.93-i*.18,i%2?snow:wood)
      for(let j=0;j<3;j++){
        const u=s*(2.61-j*.44),y=3.31+j*.36
        b(u,(y+4.99)/2,-7.23,.023,4.99-y,.023,dark)
        b(u,y,-7.23,.238,.38,.238,['!#ffad56','!#ef5062','!#ffdc8a'][j],0,.785)
        for(const dy of [-.2,.2])b(u,y+dy,-7.23,.29,.066,.29,wood)
        b(u,y-.316,-7.23,.042,.185,.042,gold)
      }
      for(let i=0;i<14;i++){
        const z=-15.3+i*.55
        b(s*1.34,.058,z,.115,.015,.52,i%2?blue:'#b45243')
        if(i%3===0)b(s*1.34,.074,z,.14,.024,.14,gold,0,.785)
      }
    }
    // The main string spans two dedicated timber poles beside the fence.
    for(const x of [-12.95,12.95]){
      b(x,2.12,1.5,.25,4.24,.25,wood)
      b(x,.25,1.5,.48,.50,.48,dark)
      b(x,3.95,1.5,.34,.12,.34,gold)
      b(x,4.28,1.5,.40,.12,.40,dark)
      b(x,4.37,1.5,.43,.06,.43,snow)
      b(x,4.14,1.5,.33,.10,.33,gold)
      lamp(b,x,2.95,1.5,.43)
    }
    drawCampGarland(b,-12.95,12.95,4.14,1.5,.70,24,['!#fbc879','!#ea8296','!#79d4bc'])
  })
  // Obstacles match the furniture, fences and tree trunks.
  block(0,11.65,28,.32)
  for(const x of [-3.15,3.15])block(x,-7.2,.56,.56)
  for(const s of [-1,1]){
    block(s*8.6,-7.65,10.2,.32);block(s*13.65,2.1,.32,19.5)
    for(const z of [-5.8,0,5.7,10.3])block(s*12.5,z,.9,.9)
    for(const z of [-12.5,-8.5])block(s*3.02,z,.23,.23)
  }
  for(const x of [-10.5,-4,4,10.5])block(x,10.8,.8,.8)
  for(const x of [-12.95,12.95])block(x,1.5,.48,.48)
  const fire=campScene(land,{x:c.x,z:c.z-2,kind:'rug',seats:[],large:true},offset,solid)
  // 1. Traditional open-air tea terrace; rugs and pillows, samovar and tray.
  function carpet(b,x,z,w,d){
    b(x,.08,z,w,.16,d,wood)
    const dx=.28,dz=.28,nx=Math.floor(w/dx),nz=Math.floor(d/dz)
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const edge=i<2||j<2||i>=nx-2||j>=nz-2
      const pattern=(i+j)%6===0||(i-j)%6===0
      b(x+(i-(nx-1)/2)*dx,.176,z+(j-(nz-1)/2)*dz,dx-.008,.045,dz-.008,edge?blue:pattern?gold:'#8f304b')
    }
  }
  build(root,b=>{
    carpet(b,-8,-2,6.5,5.7)
    // Only the six interactive tea chairs occupy the terrace; the old
    // decorative benches looked sittable but had no interaction.
    b(-8,.42,-2,1.35,.53,2.1,wood)
    b(-8,.71,-2,1.52,.13,2.27,dark)
    // Household tea glasses and snacks are added by the room's original controllers.
    b(-8,.781,-2,1.38,.023,2.05,'#99435a')
    for(const z of [-2.94,-1.06])b(-8,.794,z,1.36,.017,.05,gold)
    for(const x of [-10.65,-5.35]){
      b(x,.43,-4.45,.36,.46,.34,wood)
      b(x,.69,-4.45,.42,.07,.42,gold)
      b(x,.933,-4.45,.23,.396,.23,'!#ffd587')
      for(const s of [-1,1])for(const k of [-1,1])b(x+s*.128,.93,-4.45+k*.128,.031,.45,.031,dark)
      b(x,1.16,-4.45,.36,.08,.36,wood)
      b(x,1.226,-4.45,.39,.061,.39,snow)
    }
  })
  block(-8,-2,1.52,2.27)
  // 2. Snow-covered wooden gazebo with a genuinely walkable interior.
  build(root,b=>{
    carpet(b,8,-2,6.9,6.2)
    for(const x of [4.8,11.2])for(const z of [-5,1]){
      b(x,1.55,z,.24,3.1,.24,wood)
      b(x,.19,z,.48,.38,.48,dark);lamp(b,x,2.68,z,.44)
    }
    for(const z of [-5,1])b(8,3.02,z,6.85,.26,.24,wood)
    for(const x of [4.8,11.2])b(x,3.02,-2,.26,.26,6.45,wood)
    for(let i=0;i<9;i++){
      const w=7.6-i*.78,y=3.2+i*.205
      b(8,y,-2,w,.24,6.9,'#774850')
      b(8,y+.16,-2,w+.08,.11,7,snow)
    }
    b(8,.42,-2,1.35,.53,3.1,wood);b(8,.72,-2,1.57,.13,3.25,dark)
    b(8,.785,-2,1.36,.018,2.25,'#99435a')
    for(const z of [-3.06,-.94])b(8,.798,z,1.34,.016,.045,gold)
    drawCampGarland(b,4.8,11.2,2.96,-5,.22,9,['!#ffd486','!#d6a2a3'])
  })
  block(8,-2,1.57,3.25)
  for(const x of [4.8,11.2])for(const z of [-5,1])block(x,z,.48,.48)
  // 3. A retro wooden radio / music console, no instruments.
  build(root,b=>{
    carpet(b,-7,6.2,8.5,6.3)
    b(-7,.31,4.7,5.3,.41,1.65,wood)
    b(-7,.57,4.7,5.5,.13,1.83,'#8f304b')
    for(const x of [-9.3,-4.7]){
      b(x,.54,4.7,.6,.28,.63,blue);lamp(b,x,.72,4.7,.46)
      for(let j=0;j<3;j++)b(x,.19+j*.085,5.48,.45,.075,.29,j%2?blue:red)
    }
    // Backdrop lattice and warm little lanterns.
    for(const x of [-10.5,-3.5]){
      b(x,1.45,3.5,.2,2.9,.2,wood);lamp(b,x,2.52,3.5,.45)
    }
    b(-7,2.85,3.5,7.2,.19,.23,wood);b(-7,2.98,3.5,7.35,.13,.35,snow)
    drawCampGarland(b,-10.5,-3.5,2.85,3.5,.22,13,['!#ffce87','!#e68d9c'])
  })
  block(-7,4.7,5.5,1.83)
  for(const x of [-10.5,-3.5])block(x,3.5,.2,.2)
  const radio=action(-7,1.12,4.7,'music',b=>{
    b(0,0,0,2.2,.95,.68,wood)
    b(0,.02,.35,2.05,.81,.065,dark)
    b(0,.15,.4,.92,.35,.07,'#533a43')
    b(0,.15,.45,.78,.26,.025,'!#ffc66d')
    for(let i=0;i<9;i++)b(-.34+i*.085,.15,.472,.018,i%3===0?.19:.115,.018,dark)
    b(.13,.15,.485,.027,.22,.019,red)
    for(const s of [-1,1]){
      b(s*.76,.05,.4,.51,.6,.075,gold)
      b(s*.76,.05,.448,.43,.51,.025,'#322637')
      for(let j=0;j<7;j++)b(s*.76,-.15+j*.066,.47,.39,.024,.02,wood)
    }
    for(const x of [-.24,.24]){
      b(x,-.25,.44,.17,.17,.09,gold,0,.785)
      b(x,-.25,.497,.085,.085,.015,dark,0,.785)
    }
    b(.84,.71,-.25,.045,.53,.045,gold,0,0,.2)
    b(.84,.99,-.25,.10,.09,.10,gold)
  })
  // The paths stay clear; details live on fences, eaves and unused edges.
  build(root,b=>{
    for(const x of [-11.6,11.6])for(const z of [-4,2.2,8.5]){
      b(x,.15,z,.55,.3,.53,wood);vase(b,x,.32,z,.21,blue)
      for(let i=0;i<7;i++){
        const a=i*2.4,h=.21+rand()*.31
        b(x+.12*Math.sin(a),.53+h/2,z+.12*Math.cos(a),.07,h,.07,'#37605b')
        b(x+.12*Math.sin(a),.54+h,z+.12*Math.cos(a),.10,.09,.10,i%3?snow:red)
      }
    }
    for(let i=0;i<8;i++){
      const x=-12.25+i*3.5
      b(x,1.06,11.65,.32,.18,.43,dark);lamp(b,x,1.23,11.65,.38)
    }
    for(const x of [-11.25,11.25]){
      b(x,.43,-6.8,.72,.72,.62,wood);b(x,.85,-6.8,.82,.16,.71,snow)
      for(let j=0;j<3;j++)b(x,.37+j*.17,-6.46,.60,.037,.035,gold)
    }
  })
  for(const x of [-11.6,11.6])for(const z of [-4,2.2,8.5])block(x,z,.55,.53)
  for(const x of [-11.25,11.25])block(x,-6.8,.72,.62)
  // 4. Snowplay arena: existing multiplayer snowballs plus a shared snowman.
  build(root,b=>{
    for(const x of [5.1,11.1])for(const z of [4.1,8.25]){
      b(x,.18,z,1.58,.35,.73,'#9badd0')
      b(x,.49,z,1.35,.36,.63,snow)
      b(x,.77,z,.97,.22,.53,snow)
    }
    for(let i=0;i<7;i++){
      b(8+i*.36,.08,9.3,.55,.17,1.15,snow)
      b(8+i*.36,.16+i*.058,9.4,.51,.19,1.04,snow)
    }
    // Ice lanterns, woven pennants and blue shadows on the snow banks.
    for(const x of [5.1,11.1])for(const z of [4.1,8.25]){
      for(let j=-2;j<=2;j++){
        b(x+j*.272,.39,z-.325,.245,.21,.062,j%2?'#82b5d3':'#aed6eb')
        b(x+j*.272,.59,z-.331,.24,.055,.05,'#dbedff')
      }
      b(x,1.02,z,.34,.36,.33,'!#ffc677')
      for(const k of [-1,1])b(x+k*.164,1.04,z-.17,.04,.45,.04,wood)
      b(x,1.26,z,.47,.09,.46,wood);b(x,1.34,z,.49,.09,.48,snow)
    }
    for(const x of [8.14,10.26]){
      b(x,1.68,9.3,.14,3.36,.14,wood)
      b(x,3.36,9.3,.28,.16,.28,snow)
      b(x,2.52,9.3,.23,.09,.23,gold)
    }
    for(let i=-5;i<=5;i++){
      const y=3.03+.009*i*i,x=9.2+i*.202
      b(x,y,9.3,.215,.035,.04,wood)
      b(x,y-.14,9.3,.148,.24,.047,i%2?red:blue)
      b(x,y-.31,9.3,.076,.087,.07,'!#ffd385')
    }
  })
  for(const x of [5.1,11.1])for(const z of [4.1,8.25])block(x,z,1.58,.73)
  block(9.1,9.4,2.7,1.2)
  const snowman=action(9.4,0,6.1,'snowman',b=>{
    b(0,.082,0,1.04,.18,1.04,'#b2d8ed',0,.22)
    b(0,.192,0,.92,.105,.94,snow,0,.45)
  })
  snowman.rotation.y=-2.18
  const stages=[0,1,2,3].map(stage=>{
    const g=group(snowman)
    build(g,b=>{
      if(!stage){
        for(const [x,z,r] of [[-.19,.18,.22],[.17,.04,.27],[-.13,-.19,.18]]){
          b(x,.27,z,r*1.6,r*1.5,r*1.6,snow,0,.45)
          b(x,.27+r*.78,z,r,.07,r,'#eff8ff')
        }
        b(0,.51,0,.47,.08,.45,blue);b(0,.61,0,.33,.15,.32,red)
        b(0,.72,0,.106,.106,.106,cream)
        return
      }
      const [,cy,r]=[[0],[1,.59,.49],[2,1.26,.39],[3,1.83,.32]][stage]
      for(let j=-4;j<=4;j++){
        const w=1.82*r*Math.sqrt(1-(j/4.7)**2)
        for(const a of [0,.785])b(0,cy+j*r*.208,0,w,r*.215,w,j<-2?'#bad5ef':j<1?snow:'#edf7ff',0,a)
      }
      if(stage===2){
        for(const s of [-1,1]){
          b(s*.55,1.35,0,.57,.064,.071,wood,s*.49)
          b(s*.742,1.54,0,.063,.20,.067,wood)
          b(s*.79,1.627,0,.165,.19,.156,red,-s*.34)
          b(s*.772,1.535,0,.184,.065,.17,cream)
        }
        for(const y of [1.09,1.31])b(0,y,.354,.085,.085,.056,dark,.785)
        for(let i=0;i<5;i++)b(.19-i*.018,1.482-i*.095,.391,.148,.097,.083,i%2?gold:red)
        for(const a of [0,.785])b(0,1.548,0,.595,.149,.595,red,0,a)
      }
      if(stage===3){
        for(const s of [-1,1]){
          b(s*.116,1.86,.301,.073,.08,.044,dark)
          b(s*.115,1.882,.328,.019,.018,.014,'!#ffffff')
          b(s*.20,1.778,.248,.084,.047,.061,'#ef9998')
        }
        for(let j=-2;j<=2;j++)b(j*.052,1.683+.011*j*j,.257,.033,.031,.048,dark)
        for(let j=0;j<5;j++)b(0,1.805-j*.007,.332+j*.056,.113-j*.019,.11-j*.018,.06,j%2?'#ff8e27':'#e76620')
        for(let i=0;i<5;i++)b(-i*.021,2.054+i*.061,0,.64-i*.087,.092,.64-i*.087,i===0?blue:i===2?gold:red,0,.13)
        b(-.116,2.39,0,.162,.162,.162,cream,.52)
        for(let i=-3;i<=3;i++)b(i*.078,2.055,.33-i*.01,.039,.039,.02,cream,.785)
      }
    })
    return g
  })
  block(9.4,6.1,.92,.92)
  // All 26 original interactive targets retain their IDs and coordinates.
  for(const s of c.seats){
    const target=group(root,s.x-c.x,0,s.z-c.z,s.yaw)
    target.userData.action='campSeat:'+s.id
    build(target,b=>campChair(b,s))
    const w=s.zone==='fire'||s.zone==='music'?1.01:.91,d=.78
    const a=Math.abs(Math.cos(s.yaw)),n=Math.abs(Math.sin(s.yaw))
    solid(s.x-offset,s.z,w*a+d*n,w*n+d*a)
  }
  const warm=new T.PointLight(0xffbe83,2.6,8);warm.position.set(-8,2.3,-2);root.add(warm)
  const roofLight=new T.PointLight(0xffb875,2.8,8);roofLight.position.set(8,2.7,-2);root.add(roofLight)
  const tick=(pos,t)=>{
    root.visible=Math.abs(pos.x-c.x-land.position.x)<65
    warm.visible=roofLight.visible=root.visible
    fire(pos,t)
  }
  tick.snowBuild=(stage,remaining)=>{
    stages.forEach((g,i)=>{g.visible=i===0?!stage:i<=stage})
    snowman.scale.y=stage ? .19+.81*T.MathUtils.smoothstep(remaining,0,90000):1
  }
  tick.snowBuild(0,0)
  tick.act=(id,pos)=>{
    const target=id==='music'?radio:id==='snowman'?snowman:null
    return !!target&&Math.hypot(pos.x-(target.position.x+c.x+land.position.x),pos.z-(target.position.z+c.z))<=3.7
  }
  return tick
}

// Moonlight cinema — rebuilt as a proper 70-seat, stepped auditorium.
// The numbered homes along the street remain untouched; the extension grows
// into the unused rear garden footprint, not across the residential frontage.
function cinema(land,offset,solid){
  const hall=group(land,-20,0,34),velvet='#8c203b',ink='#242139',trim='!#ffcb78'
  build(hall,b=>{
    // Wide, deep auditorium shell and clear central entrance.
    b(0,0,24.8,22.8,.18,25.4,ink)
    b(0,.10,24.8,22.4,.035,25.0,'#8a6447')
    b(0,6.95,24.8,22.9,.28,25.5,ink)
    b(0,7.12,24.8,23.05,.14,25.7,snow)
    // Side walls with warm acoustic panels and brass pilasters.
    for(const side of [-1,1]){
      b(side*11.25,3.45,24.8,.34,6.9,24.8,ink)
      for(let i=0;i<8;i++){
        const z=14.1+i*2.85
        b(side*11.02,3.15,z,.14,5.8,2.15,velvet)
        b(side*10.91,3.15,z,.08,5.35,1.82,'#572a40')
        b(side*10.82,3.15,z,.05,4.95,1.52,ink)
        b(side*10.72,3.15,z,.08,5.6,.10,trim)
        lamp(b,side*10.68,5.72,z,.22)
      }
    }
    // Rear acoustic wall and ceiling coffers.
    b(0,3.45,37.28,22.8,6.9,.36,ink)
    for(let i=0;i<13;i++){
      const x=-9.6+i*1.6
      b(x,6.70,24.8,.08,.08,23.4,trim)
      b(x,6.52,24.8,.05,.08,23.4,velvet)
    }
    // Grand entrance portal remains open; foyer leads directly to the centre aisle.
    for(const side of [-1,1]){
      b(side*8.7,2.1,12.28,.38,4.2,.38,wood)
      b(side*8.7,4.2,12.28,.62,.22,.62,gold)
      lamp(b,side*8.7,3.35,12.48,.46)
    }
    b(0,4.22,12.28,18.0,.32,.42,velvet)
    b(0,4.43,12.28,18.2,.12,.48,snow)
    // Carpeted centre aisle and seven stepped rows, with an unobstructed route
    // from the entrance to the front row.
    b(0,.14,24.1,1.72,.20,23.4,'#7e263e')
    b(0,.25,24.1,1.48,.025,23.2,gold)
    for(let row=0;row<7;row++){
      const z=[17.2,19.5,21.8,24.1,26.4,28.7,31][row]
      const rise=(6-row)*.18
      for(const side of [-1,1]){
        const cx=side*5.25
        if(rise>0){
          b(cx,rise/2,z,10.15,rise,1.92,'#65464b')
          b(cx,rise+.018,z,10.12,.036,1.90,'#a47b65')
          b(cx,rise+.042,z,10.1,.018,1.86,gold)
        }else{
          b(cx,.035,z,10.15,.07,1.92,'#65464b')
        }
        // Low brass row markers at the outer aisle edges.
        b(side*10.25,rise+.13,z,.16,.26,.18,gold)
      }
    }
    // Six entrance treads rise gently from the foyer to the rear seating tier.
    for(let i=0;i<6;i++){
      const z=14.35+i*.30,h=(i+1)*.18
      b(0,h/2,z,1.52,h,.30,'#76545a')
      b(0,h+.018,z,1.54,.035,.32,gold)
    }
    // Six broad stair treads in the centre aisle connect the stepped floor.
    for(let i=0;i<6;i++){
      const z=18.35+i*2.3,h=1.08-(i+1)*.18
      b(0,h/2,z,1.52,h,2.32,'#76545a')
      b(0,h+.018,z,1.54,.035,2.34,gold)
    }
    // A continuous rear landing joins the entrance stairs to the back row.
    b(0,.54,16.55,1.56,1.08,1.42,'#76545a')
    b(0,1.09,16.55,1.58,.035,1.44,gold)
    // Front stage, velvet wings and a genuinely large projection surface.
    b(0,.36,35.82,15.8,.72,1.30,velvet)
    b(0,.77,35.78,15.6,.10,1.22,gold)
    for(const side of [-1,1]){
      b(side*8.0,3.65,35.88,.42,7.3,1.45,ink)
      b(side*7.72,3.65,35.12,.48,7.0,.22,velvet)
      for(let i=0;i<10;i++)b(side*(7.55+i*.12),3.6,35.0,.12,6.9,.18,i%2?velvet:'#b53644')
    }
    b(0,3.90,36.83,15.2,7.35,.42,ink)
    b(0,3.92,36.58,14.3,6.55,.12,gold)
    b(0,3.92,36.48,14.0,6.25,.075,'#e7edf5')
    // Soft perimeter lights and a dark surround improve contrast.
    for(const side of [-1,1]){
      b(side*7.23,3.92,36.48,.10,6.32,.11,trim)
      b(side*7.23,7.14,36.48,.20,.10,.14,gold)
      lamp(b,side*7.55,6.45,35.0,.25)
    }
    for(const y of [.64,7.15])b(0,y,36.48,14.5,.12,.14,gold)
    // Ceiling spots point towards the screen without washing out the picture.
    for(const x of [-8,-4,0,4,8])lamp(b,x,6.5,33.2,.18)
  })
  const screen=group(hall)
  screen.userData.action='cinema'
  build(screen,b=>{b(0,3.92,36.39,14.0,6.25,.045,'#e7edf5')})
  // Every one of the seventy chairs is independently selectable and reserved
  // through the existing multiplayer seat-lease flow.
  for(const seat of CINEMA_SEATS){
    const g=group(hall,seat.x+20,seat.elevation,seat.z,seat.yaw)
    g.userData.action='campSeat:'+seat.id
    build(g,b=>{
      const fabric='#a52f4b'
      for(const x of [-.29,.29])for(const z of [-.28,.28]){
        b(x,.22,z,.10,.44,.10,wood)
        b(x,.045,z,.13,.09,.13,gold)
      }
      b(0,.43,0,.82,.16,.82,ink)
      b(0,.53,0,.76,.14,.76,fabric)
      b(0,1.04,.31,.82,1.02,.16,velvet)
      b(0,1.03,.405,.68,.82,.045,fabric)
      b(0,1.48,.405,.84,.09,.20,gold)
      for(const x of [-.25,0,.25])b(x,1.14,.432,.08,.08,.025,trim,.785)
      for(const side of [-1,1]){
        b(side*.39,.69,0,.12,.42,.78,wood)
        b(side*.39,.91,0,.15,.08,.82,gold)
      }
    })
    solid(seat.x-offset,seat.z,.78,.82)
  }
}
