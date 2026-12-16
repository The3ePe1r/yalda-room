import {COMMUNITY,COMMUNITY_SEATS,COMMUNITY_SOLIDS,communityFloorHeight} from './community.js'
import {build,group,lamp,jewel,vase,arch,wood,dark,gold,cream,red,blue,snow} from './models.js'
const stone='#6b5c70',ivory='#bda58a',teal='#245a61',jade='#3a7773',brick='#82434d'
export function communityBuilding(land){
  const root=group(land,COMMUNITY.x,0,0)
  const x=w=>w-COMMUNITY.x
  const action=(wx,y,z,id,draw)=>{const g=group(root,x(wx),y,z);g.userData.action=id;build(g,draw);return g}
  // Raised tiled forecourt, central arched portico, stepped parapets and snow.
  build(root,b=>{
    b(0,.02,14.1,38,.16,4.35,stone)
    for(let i=-18;i<=18;i++)for(let j=0;j<5;j++)b(i*.96,.108,12.42+j*.78,.9,.025,.73,(i+j)%2?'#927e83':'#a29192')
    b(0,.11,22.55,34.3,.20,13.15,dark)
    for(const wx of [-15,-10,-5,5,10,15]){
      b(wx,1.62,15.73,.56,3.05,.64,ivory);b(wx,.24,15.73,.86,.35,.86,stone);b(wx,3.16,15.73,.84,.28,.86,gold)
      lamp(b,wx,2.52,15.16,.35)
    }
    for(const f of [0,1]){
      const y=f*3.4
      for(const sx of [-1,1]){
        b(sx*16.91,y+1.7,22.5,.22,3.4,13,ivory)
        b(sx*16.78,y+.46,22.5,.12,.78,12.8,teal)
        b(sx*10.2,y+1.7,16,13.55,3.4,.24,brick)
        b(sx*10.2,y+.4,15.86,13.55,.8,.10,stone)
        for(const dx of [5.2,9.9,14.5]){
          const xx=sx*dx
          b(xx,y+1.92,15.85,2.45,1.72,.16,dark)
          b(xx,y+1.92,15.75,2.22,1.48,.06,'!#edb874')
          for(const q of [-.73,0,.73])b(xx+q,y+1.92,15.69,.08,1.52,.1,wood)
          b(xx,y+1.93,15.65,2.28,.09,.12,wood);b(xx,y+1.04,15.64,2.7,.18,.34,ivory)
          for(const q of [-.55,.55])jewel(b,xx+q,y+2.78,15.64,.18,teal)
        }
      }
      b(0,y+1.7,28.97,34,3.4,.25,ivory)
      b(0,y+.45,28.82,33.7,.9,.11,teal)
      for(let xx=-15;xx<=15;xx+=3){b(xx,y+1.95,28.79,2.25,1.65,.13,wood);b(xx,y+1.95,28.71,1.96,1.38,.05,'#547c94')}
      b(0,y+3.26,22.5,34.5,.29,13.35,dark)
      b(0,y+3.41,22.5,34.25,.08,13.18,gold)
      for(const z of [16.12,28.88])b(0,y+3.11,z,34.4,.18,.24,teal)
    }
    // Doorway stays open on the ground floor; upper central bay is glazed.
    b(0,2.96,16,6.82,.88,.30,ivory)
    arch(b,0,3.24,15.82,5.5,1.05,wood)
    b(0,4.98,16,6.82,3.12,.28,teal)
    b(0,5.13,15.8,4.78,2.20,.1,dark)
    for(let i=-2;i<=2;i++){b(i*.9,5.13,15.72,.73,1.95,.05,'!#edb874');b(i*.9,5.13,15.66,.06,1.95,.08,wood)}
    b(0,6.84,22.5,35,.16,13.65,snow)
    for(const s of [-1,1]){
      b(s*16.95,7.4,22.5,.35,1.14,13.3,teal)
      b(s*17.0,8.02,22.5,.53,.12,13.4,snow)
      b(0,7.4,s<0?16:29,34.1,1.14,.36,teal)
      b(0,8.02,s<0?16:29,34.3,.12,.58,snow)
      for(let i=0;i<8;i++)jewel(b,-14+i*4,7.45,s<0?15.78:29.22,.28,gold)
    }
    // Two square corner towers, stepped snowy caps and lantern crown.
    for(const sx of [-1,1]){
      const xx=sx*15.1
      b(xx,8.37,18.1,3.5,1.65,3.3,brick)
      for(let i=0;i<5;i++){b(xx,9.21+i*.22,18.1,3.85-i*.53,.28,3.65-i*.49,teal);b(xx,9.39+i*.22,18.1,3.91-i*.53,.09,3.71-i*.49,snow)}
      b(xx,10.5,18.1,.20,.76,.20,gold);jewel(b,xx,10.91,18.1,.34,red)
    }
    // Ground salon: continuous carpets, ceiling lights, notice wall and fireplace.
    for(const [f,y] of [[0,.14],[1,3.58]]){
      for(let i=-16;i<=16;i++)b(i*.99,y,22.48,.98,.07,12.72,i%2?'#79504e':'#88594e')
      b(0,y+.05,21.1,8.2,.04,8.2,f?'#304e65':'#94374b')
      for(const s of [-1,1])for(let i=-7;i<=7;i++)jewel(b,i*.49,y+.08,21.1+s*3.84,.22,gold)
      for(const wx of [-12,-6,0,6,12]){lamp(b,wx,y+2.83,20.4,.45);lamp(b,wx,y+2.83,26,.45)}
    }
    for(const s of COMMUNITY_SOLIDS){
      const xx=x(s.x),y=communityFloorHeight(s.floor)
      if(s.floor===0&&s.d===4.5){
        b(xx,y+.78,s.z,s.w,.16,s.d,wood);b(xx,y+.87,s.z,s.w-.16,.035,s.d-.18,red)
        for(const dx of [-.56,.56])for(const dz of [-1.92,1.92])b(xx+dx,y+.39,s.z+dz,.14,.78,.17,dark)
        for(let i=-2;i<=2;i++){b(xx,y+.94,s.z+i*.78,.42,.07,.34,gold);b(xx,y+1.05,s.z+i*.78,.23,.16,.23,red)}
      }else if(s.floor===0&&s.w===.76){continue}
      else if(s.floor===1&&s.d===.65){
        b(xx,y+1.25,s.z,s.w,2.5,.65,wood)
        for(let h=0;h<4;h++){b(xx,y+.22+h*.62,s.z-.03,s.w,.09,.72,gold);for(let i=0;i<18;i++)b(xx-s.w/2+.22+i*.24,y+.44+h*.62,s.z-.23,.20,.36,.31,[red,teal,'#78649c',cream][(i+h)%4])}
      }else if(s.floor===2&&s.w===.95){vase(b,xx,y+.09,s.z,.42,jade);for(let i=0;i<6;i++)b(xx+Math.sin(i)*.22,y+.75+i*.045,s.z+Math.cos(i)*.23,.23,.17,.23,i%2?'#477458':'#34615a')}
      else{
        b(xx,y+.33,s.z,s.w,.66,s.d,wood)
        b(xx,y+.75,s.z,s.w-.14,.18,s.d-.12,s.floor===2?teal:brick)
        b(xx,y+.87,s.z,s.w+.04,.06,s.d+.04,gold)
      }
    }
    // Enclosed municipal office on the second floor. The central doorway is role-gated in movement.
    b(x(63.9),5.1,25.45,.22,3.4,6.9,teal)
    b(x(64.7),5.1,22,1.6,3.4,.23,teal);b(x(70),5.1,22,4,3.4,.23,teal)
    b(x(67),6.45,22,2.65,.7,.28,wood)
    // Rooftop pergola, garlands and snowy railing.
    for(const wx of [-12,-7,7,12])for(const z of [20,26]){b(wx,8.25,z,.23,2.9,.23,wood);b(wx,9.78,z,.42,.16,.42,gold)}
    for(const sx of [-1,1]){
      b(sx*9.5,9.72,23,6.5,.19,.22,wood)
      for(let i=0;i<7;i++)b(sx*9.5,9.77,20+i,6.4,.12,.11,wood)
    }
    for(let i=-14;i<=14;i++){const y=9.3+.003*i*i;b(i*.86,y,19,.88,.032,.032,dark);if(i%2===0)b(i*.86,y-.12,19,.13,.18,.13,'!#ffd18a')}
  })
  for(const s of COMMUNITY_SEATS)action(s.x,0,s.z,'campSeat:'+s.id,b=>{
    const side=s.yaw<0?-1:1
    for(const xx of [-.26,.26])for(const zz of [-.26,.26])b(xx,.23,zz,.095,.46,.095,wood)
    b(0,.48,0,.72,.13,.72,dark);b(0,.56,0,.66,.13,.66,teal)
    b(side*.32,.85,0,.12,.65,.73,wood);b(side*.255,.87,0,.08,.49,.63,red)
  })
  for(let floor=0;floor<3;floor++){
    const y=communityFloorHeight(floor)
    action(55,y,26.9,'communityLift',b=>{
      b(0,.09,0,2.8,.18,1.8,teal);b(0,1.52,.82,2.8,2.85,.15,wood)
      for(const s of [-1,1])b(s*1.27,1.49,0,.17,2.85,1.8,gold)
      b(0,2.87,0,2.86,.17,1.89,teal);b(0,1.55,.70,1.91,2.53,.12,'#493950')
      b(0,2.2,.60,.64,.3,.09,'!#80d8bb')
    })
  }
  action(55,0,28.35,'communityNotice',b=>{b(0,1.82,0,4.8,1.95,.20,wood);b(0,1.82,-.14,4.4,1.6,.08,'#4b6866');for(let i=-2;i<=2;i++){b(i*.74,1.88,-.21,.48,.70,.02,cream);b(i*.74,2.15,-.24,.05,.05,.02,red)}})
  action(68,3.4,26.6,'communityMayor',b=>{b(0,1.07,0,1.1,.09,.65,dark);b(0,1.41,.19,.89,.63,.11,'#253342');b(0,1.42,.12,.78,.51,.02,'!#86c2ab');b(0,.99,-.15,1.05,.05,.29,gold)})
  return root
}
