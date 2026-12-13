import {build,group,arch,lamp,jewel,vase,korsi,sofa,dark,wood,gold,cream,red,blue} from './models.js'
import {random} from './village.js'
export function furnish(scene,solid){
  const rnd=random(76)
  build(scene,b=>{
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
      for(let i=0;i<14;i++)jewel(b,s*1.47,.22+i*.223,-2.73,.14,i%2?blue:dark)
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
    for(let j=-19;j<=19;j++)jewel(b,j*.223,3.11,-2.68,.125,[gold,blue,red][Math.abs(j)%3])
    for(let j=-11;j<=11;j++){
      b(0,.012,j*.149,5.96,.024,.15,Math.abs(j)===10?gold:Math.abs(j)>8?blue:'#861830')
      for(let k=-20;k<=20;k++){
        const a=Math.abs(k),d=Math.abs(a%8-4)+Math.abs(j%8)
        const edge=a>=18||Math.abs(j)>8
        if(edge||d<4)b(k*.144,.029,j*.149,.137,.01,.144,edge?(j+k)%2?blue:gold:[cream,red,blue,gold][d])
      }
    }
    for(let i=0;i<5;i++){
      b(0,.036+i*.002,0,2.87-i*.11,.003,1.99-i*.072,['#7d1c32','#6c1931','#5d1425','#43102a',dark][i])
    }
    korsi(b)
  })
  solid(0,0,2.38,1.67)
  for(const s of [-1,1]){
    build(group(scene,s*3.52,0,.1,-s*Math.PI/2),sofa)
    const shelf=group(scene,s*3,0,-2.95)
    shelf.userData.action='shelf'
    build(shelf,b=>{
      b(0,1.71,-.15,2.22,3.42,.09,dark)
      arch(b,0,2.94,.16,1.93,.62,wood)
      for(let i=0;i<3;i++){
        const y=.58+i*.672
        b(0,y,0,1.96,.086,.51,wood)
        b(0,y+.016,.27,1.97,.024,.038,gold)
        b(0,y-.06,.18,1.94,.047,.09,dark)
        if(s<0)for(let k=-1;k<=1;k++)vase(b,k*.54,y+.042,.053,k?.134:.192,[blue,'#2e498d',red][(i+k+1)%3])
      }
      b(0,.27,.12,2,.52,.21,wood)
      for(let i=-4;i<=4;i++)jewel(b,i*.21,.28,.234,.145,blue)
    })
    build(group(scene,s*2.71,0,2.74,Math.PI),b=>{
      b(0,1.9,0,1.64,1.6,.16,dark)
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
        b(i*.162,1.9+j*.16,.1,.16,.158,.068,[gold,red,blue,cream,dark][(Math.abs(i)+Math.abs(j))%5])
    })
  }
}
