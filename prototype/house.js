import {build,group,arch,lamp,jewel,vase,korsi,sofa,dark,wood,gold,cream,red,blue} from './models.js'
import {random} from './village.js'
export function furnish(scene,solid,cutaway=false){
  const rnd=random(76)
  build(scene,raw=>{
    // Preview only: remove the roof and upper outer walls while preserving the original interior models.
    const b=(...a)=>{const [x,y,z,w,h,d]=a;if(cutaway&&(y>=3.25||((Math.abs(x)>4.12||z>2.65||z< -2.60)&&y>.55&&h>.065)))return;raw(...a)}
    for(let i=0;i<24;i++)b(0,-.052,-2.875+i*.25,9,.11,.249,i%3?'#71393a':'#64323c')
    b(0,3.55,0,9.3,.22,6.42,dark)
    for(let i=-5;i<=5;i++){
      b(i*.87,3.39,0,.16,.18,6.15,wood)
      b(i*.87,3.29,0,.075,.026,6.15,gold)
    }
    for(const s of [-1,1]){
      b(s*4.52,1.75,0,.17,3.5,6.1,'#975044')
      b(s*2.7,1.75,2.88,3.6,3.5,.15,'#974839')
      solid(s*2.7,3,3.6,.38)
      for(let j=0;j<20;j++){
        b(s*(1.02+j*.177),.46,2.78,.168,.92,.07,j%2?dark:wood)
        b(s*4.395,.46,j*.3-2.85,.09,.92,.287,j%2?dark:wood)
      }
      for(const z of [-2.7,-1.5,0,1.5,2.7])b(s*4.37,1.7,z,.14,3.4,.15,wood)
      for(const y of [.15,.95,3.1]){
        b(s*4.35,y,0,.18,.1,6,wood)
        b(s*2.7,y,2.75,3.55,.1,.12,wood)
      }
      b(s*1.98,1.75,-3.19,1.94,3.5,.28,'#6e3235')
      b(s*3.86,1.75,-3.19,1.85,3.5,.28,'#6e3235')
      b(s*1.47,1.64,-2.91,.73,3.29,.34,'#a9563c')
      b(s*4.25,1.64,-2.91,.43,3.29,.34,'#a9563c')
      // Glazed panels set between fluted timber rails.
      for(const dx of [-.29,.29]){
        b(s*1.47+dx,1.52,-2.718,.073,3,.064,dark)
        b(s*1.47+dx,1.52,-2.681,.019,3,.014,gold)
      }
      for(const y of [.12,.28,2.875,3.015]){
        b(s*1.47,y,-2.7,.79,.087,.17,dark)
        b(s*1.47,y+.032,-2.604,.782,.022,.021,gold)
      }
      for(let i=0;i<8;i++){
        const y=.475+i*.308
        b(s*1.47,y,-2.71,.411,.297,.069,i%2?'#253451':'#204854')
        jewel(b,s*1.47,y,-2.657,.174,i%2?red:blue)
        for(const t of [-1,1])b(s*1.47+t*.157,y,-2.664,.052,.052,.028,gold,.785)
      }
      lamp(b,s*1.45,2.61,-2.29,.5)
      b(s*1.13,1.7,-2.96,.14,3.4,.32,wood)
      b(s*1.13,1.7,-2.79,.035,3.4,.032,gold)
      for(let i=0;i<35;i++)b(s*(1.28+.38*rnd()),rnd()*3.15,-2.735,.095,.03,.014,'#ae6245')
      solid(s*3,-2.84,2.32,.62)
      solid(s*3.53,.1,1.12,2.48)
    }
    b(0,.35,-3,2.24,.7,.25,wood)
    b(0,3.14,-3,2.24,.8,.25,dark)
    b(0,.68,-2.81,2.4,.105,.56,wood)
    b(0,.72,-2.51,2.41,.03,.035,gold)
    b(0,3.04,2.89,1.83,1.12,.15,dark)
    arch(b,0,2.91,-2.94,2.04,.71,wood)
    b(0,3.126,-2.69,8.85,.321,.137,'#32213a')
    for(const y of [2.96,3.27]){
      b(0,y,-2.591,8.84,.067,.129,wood)
      b(0,y+.016,-2.516,8.84,.012,.026,gold)
    }
    for(let j=-19;j<=19;j++){
      const c=[gold,blue,red][Math.abs(j)%3]
      jewel(b,j*.223,3.11,-2.593,j%3?.103:.154,c)
      if(j%3)for(const d of [-1,1])b(j*.223,3.11+d*.106,-2.588,.043,.039,.037,blue,.785)
    }
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){
        const x=s*(.17+.114*i),h=.027*i+.0025*i*i
        b(x,2.896-h/2,-2.772,.116,.06+h,.091,i%2?'#136e75':'#284c70')
        b(x,2.857-h,-2.746,.116,.036,.105,gold)
        if(i>2)jewel(b,x,2.899-h*.45,-2.715,.057,i%2?gold:red)
      }
      for(let j=-11;j<=11;j++){
        const z=j*.141
        b(s*3.061,.026,z,.17,.019,.027,cream)
        b(s*3.124,.029,z,.055,.022,.053,j%2?red:gold)
      }
    }
    for(let j=-5;j<=5;j++)b(j*.193,.647,-2.518,.14,.026,.037,j%2?blue:red)
    for(let j=-11;j<=11;j++){
      b(0,.012,j*.149,5.96,.024,.15,Math.abs(j)===10?gold:Math.abs(j)>8?blue:'#861830')
      for(let k=-20;k<=20;k++){
        const a=Math.abs(k),d=Math.abs(a%8-4)+Math.abs(j%8)
        const edge=a>=18||Math.abs(j)>8
        if(edge||d<4)b(k*.144,.029,j*.149,.137,.01,.144,edge?(j+k)%2?blue:gold:[cream,red,blue,gold][d])
      }
    }
    korsi(b)
  })
  solid(0,0,2.38,1.67)
  for(const s of [-1,1]){
    // Hand-laid landscape panel above each divan, facing inwards.
    if(!cutaway)build(group(scene,s*4.235,2.067,.1,-s*Math.PI/2),b=>{
      b(0,0,0,2.34,1.3,.096,dark)
      b(0,0,.052,2.23,1.19,.027,gold)
      b(0,0,.079,2.17,1.12,.031,'#0c294d')
      for(let j=0;j<7;j++)b(0,.456-j*.09,.102,2.117,.09,.015,
        ['#1e2c57','#243364','#383771','#50407b','#724978','#b65d62','#fa965b'][j])
      for(let i=-4;i<=4;i++){
        const w=Math.sqrt(21-i*i)*.066
        b(s*.48,.209+i*.033,.116,w,.034,.018,'!#ffc163')
      }
      for(let i=-20;i<=20;i++){
        const x=i*.051
        const ridge=.207-.034*Math.min(Math.abs(i+8*s),Math.abs(i-16*s)+4,Math.abs(i+18*s)+3)+rnd()*.047
        b(x,(ridge-.52)/2,.144,.052,.52+ridge,.036,'#665380')
        b(x,ridge-.038,.166,.052,.092,.019,cream)
        const h=.186+.132*(1+Math.sin(i*.255+s))
        b(x,-.52+h/2,.196,.052,h,.05,'#12626c')
        if(i%4===0)b(x,-.51+h,.217,.048,.118,.023,'#16364b')
      }
      for(const t of [-1,1]){
        b(0,t*.623,.053,2.3,.044,.036,wood)
        lamp(b,1.49*t,.053,.136,.656)
        b(1.49*t,.602,.044,.186,.121,.22,gold)
      }
    })
    const couch=build(group(scene,s*3.52,0,.1,-s*Math.PI/2),sofa)
    couch.userData.action='sit'
    couch.userData.facing=-s
    const shelf=group(scene,s*3,0,-2.95)
    shelf.userData.action='shelf'
    build(shelf,b=>{
      b(0,1.71,-.086,2.02,3.42,.09,"#742f30")
      arch(b,0,2.94,.16,1.93,.62,wood)
      for(const s of [-1,1]){
        for(const x of [.874,.929])b(s*x,1.39,.012,.024,2.51,.045,x>.9?gold:wood)
        for(let j=0;j<5;j++){
          const x=s*(.101+j*.19),y=2.86-j*j*.022
          b(x,y,.265,.188,.18,.065,'#17506a')
          jewel(b,x,y,.311,.09,j%2?gold:blue)
        }
      }
      for(let i=0;i<3;i++){
        const y=.58+i*.672
        b(0,y,0,1.96,.086,.51,wood)
        b(0,y+.016,.27,1.97,.024,.038,gold)
        b(0,y-.06,.18,1.94,.047,.09,dark)
        for(const t of [-1,1])for(let k=0;k<3;k++)
          b(t*.788,y-.097-k*.04,.108-k*.04,.11,.041,.217-k*.066,wood)
        for(let j=-8;j<=8;j++)b(j*.112,y-.026,.258,.047,.022,.012,j%2?blue:cream)
      }
      b(0,.27,.12,2,.52,.21,wood)
      for(let i=-4;i<=4;i++)jewel(b,i*.21,.28,.234,.145,blue)
    })
    if(!cutaway)build(group(scene,s*2.71,0,2.74,Math.PI),b=>{
      b(0,1.9,0,1.64,1.6,.16,dark)
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
        b(i*.162,1.9+j*.16,.1,.16,.158,.068,[gold,red,blue,cream,dark][(Math.abs(i)+Math.abs(j))%5])
    })
  }
}
