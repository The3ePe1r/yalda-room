import {COMMUNITY,COMMUNITY_SEATS,COMMUNITY_SOLIDS,COMMUNITY_ROOMS,COMMUNITY_WALLS,communityFloorHeight} from './community.js'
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
    // The central hall is a circulation spine rather than a furniture showroom.
    for(const floor of [0,1]){
      const y=communityFloorHeight(floor)
      for(let i=0;i<12;i++)for(let j=0;j<25;j++)b(-2.75+i*.5,y+.15,16.3+j*.5,.495,.045,.495,(i+j)%2?'#b3a18e':'#8d827d')
      for(let j=0;j<25;j++){b(-2.94,y+.18,16.3+j*.5,.13,.035,.49,teal);b(2.94,y+.18,16.3+j*.5,.13,.035,.49,teal)}
      for(let j=0;j<6;j++){const z=17.5+j*1.94;lamp(b,0,y+2.72,z,.26);b(0,y+3.04,z,.8,.09,.68,wood)}
      for(const s of [-1,1])for(let j=0;j<3;j++){const z=17.2+j*4.35;vase(b,s*2.56,y+.2,z,.18,teal)}
    }
    // Full-height partitions; all wall segments come from the walkability plan.
    for(const w of COMMUNITY_WALLS){
      const y=communityFloorHeight(w.floor),len=w.to-w.from,c=(w.to+w.from)/2,vertical=w.axis==='x',xx=vertical?x(w.at):x(c),zz=vertical?c:w.at
      const panel=(yy,h,th,col)=>b(xx,y+yy,zz,vertical?th:len,h,vertical?len:th,col)
      panel(1.65,3.28,.22,'#cab69f');panel(.44,.85,.28,'#4d4b52');panel(.91,.11,.30,gold);panel(3.09,.20,.30,wood)
      const n=Math.floor(len/.64)
      for(let j=0;j<n;j++){const u=w.from+.32+j*.64;b(vertical?xx:x(u),y+.43,vertical?u:zz,vertical?.30:.035,.69,vertical?.035:.30,'#7e6b62')}
    }
    for(const r of COMMUNITY_ROOMS){
      const y=communityFloorHeight(r.floor),[accent,deep,trim,pale]=r.colors
      const cx=x(r.x),cz=r.z,w=r.maxX-r.minX-.48,d=r.maxZ-r.minZ-.40
      // Hand-laid timber planks, border inlay, room-specific carpets and ceiling beams.
      for(let i=0;i<Math.ceil(w/.49);i++)for(let j=0;j<3;j++){
        const pw=Math.min(.485,w-i*.49);if(pw>0)b(cx-w/2+i*.49+pw/2,y+.15,cz-d/2+(j+.5)*d/3,pw,.042,d/3-.018,['#8d6754','#9b755c','#a78368'][(i+j)%3])
      }
      const rw=r.id==='event'?8.4:7.4,rd=r.back?3.45:3.85
      b(cx,y+.192,cz,rw,.035,rd,deep)
      b(cx,y+.218,cz,rw-.18,.018,rd-.18,accent)
      for(const s of [-1,1]){
        b(cx+s*(rw/2-.27),y+.234,cz,.09,.014,rd-.34,trim)
        b(cx,y+.234,cz+s*(rd/2-.27),rw-.34,.014,.09,trim)
        for(let j=0;j<13;j++){const xx=cx+(j-6)*(rw-.8)/13;b(xx,y+.25,cz+s*(rd/2-.48),.12,.009,.12,pale,0,.785)}
      }
      for(const xx of [-3,0,3])for(const zz of [-1.45,1.45]){lamp(b,cx+xx,y+2.70,cz+zz,.25);b(cx+xx,y+3.05,cz+zz,.64,.11,.68,wood)}
      for(const zz of [-2.05,0,2.05])b(cx,y+3.15,cz+zz,w,.19,.16,'#73504a')
      // The doorway has a real opening, lintel and two pilasters on both faces.
      const wx=x(r.doorX),dz=r.doorZ
      for(const s of [-1,1]){b(wx,y+1.32,dz+s*1.16,.33,2.62,.14,wood);b(wx,y+.19,dz+s*1.16,.39,.22,.23,trim)}
      b(wx,y+2.88,dz,.34,.71,2.42,accent);b(wx,y+2.58,dz,.39,.12,2.48,trim);b(wx,y+3.19,dz,.4,.14,2.52,wood)
      for(let j=-4;j<=4;j++)b(wx-r.side*.19,y+2.95,dz+j*.23,.028,.12,.12,trim,.785)
      // Art, curtains and dado panels are mounted on the exterior room walls.
      const outer=x(r.side<0?38.34:71.66)
      for(const zz of [cz-1.72,cz+1.72]){
        b(outer,y+1.89,zz,.11,1.64,1.40,wood);b(outer-r.side*.08,y+1.89,zz,.05,1.40,1.12,'#7496ac')
        for(const s of [-1,1]){b(outer-r.side*.12,y+1.9,zz+s*.69,.15,1.9,.23,accent);b(outer-r.side*.14,y+1.53,zz+s*.69,.19,.08,.27,trim)}
        b(outer-r.side*.15,y+2.77,zz,.16,.11,1.82,trim)
      }
      if(r.back){
        for(const dx of [-3.9,3.9]){b(cx+dx,y+1.95,28.62,1.36,1.0,.10,wood);b(cx+dx,y+1.95,28.54,1.17,.82,.05,pale);for(let j=-1;j<=1;j++)jewel(b,cx+dx+j*.28,y+1.95,28.49,.20,accent)}
      }
    }
    // Furniture is built from purpose-specific models; the same footprints drive collision.
    for(const s of COMMUNITY_SOLIDS){
      const xx=x(s.x),y=communityFloorHeight(s.floor)+.18,r=COMMUNITY_ROOMS.find(r=>r.floor===s.floor&&s.x>r.minX&&s.x<r.maxX&&s.z>r.minZ&&s.z<r.maxZ)
      const [a,deep,t,pale]=r?.colors||[teal,stone,gold,cream]
      const c=(dx,dy,dz,w,h,d,col,roll=0,yaw=0,pitch=0)=>b(xx+dx,y+dy,s.z+dz,w,h,d,col,roll,yaw,pitch)
      const legs=(w,d,h)=>{for(const u of [-1,1])for(const v of [-1,1]){c(u*(w/2-.13),h/2,v*(d/2-.13),.12,h,.12,wood);c(u*(w/2-.13),.065,v*(d/2-.13),.16,.13,.16,gold)}}
      const table=(h=.76,col=wood)=>{legs(s.w,s.d,h-.08);c(0,h,0,s.w,.16,s.d,col);c(0,h+.086,0,s.w-.13,.012,s.d-.12,t);c(0,h+.10,0,s.w-.22,.015,s.d-.22,col)}
      if(s.kind==='chair')continue
      if(s.kind==='salonTable'||s.kind==='teaTable'||s.kind==='council'){
        table(.72);c(0,.825,0,s.w*.57,.025,s.d-.24,a)
        for(let i=-1;i<=1;i++){
          const dz=i*Math.min(.88,s.d*.25)
          c(0,.87,dz,.4,.04,.40,t);c(0,.94,dz,.20,.13,.20,s.kind==='teaTable'?'#c87d44':red)
          c(0,1.01,dz,.13,.035,.13,cream)
          if(s.kind==='teaTable')for(const sign of [-1,1]){c(sign*.29,.86,dz,.16,.025,.16,pale);c(sign*.29,.94,dz,.10,.13,.10,'#b26c3d')}
        }
        if(s.kind==='council'){for(const dx of [-1.6,-.8,0,.8,1.6]){c(dx,.85,.55,.40,.025,.27,cream);c(dx+.04,.89,.55,.25,.016,.022,dark)}}
      }else if(s.kind==='fireplace'){
        c(0,.69,0,1.12,1.38,2.32,'#775d5d');c(.56,.55,0,.06,.85,1.42,dark);c(.61,.31,0,.05,.37,1.17,'!#d97731')
        for(let j=0;j<5;j++){c(.65,.26+(j%2)*.15,(j-2)*.20,.06,.23+(j%3)*.1,.19,j%2?'!#ffd17a':'!#f18a39')}
        c(0,1.47,0,1.23,.20,2.4,wood);c(-.16,2.31,0,.85,1.48,1.25,'#87695d');vase(b,xx+.2,y+1.60,s.z+.76,.19,blue)
      }else if(s.kind==='teabar'||s.kind==='reception'||s.kind==='mayorDesk'||s.kind==='cabinet'){
        const h=s.kind==='teabar'?1.04:s.kind==='cabinet'?1.35:.82
        c(0,h/2,0,s.w-.06,h,s.d-.06,deep)
        c(0,h+.045,0,s.w,.13,s.d,wood)
        const long=s.d>s.w,n=Math.max(2,Math.floor(Math.max(s.w,s.d)/.5))
        for(let j=0;j<n;j++){const u=(j-(n-1)/2)*Math.max(s.w,s.d)/n;c(long?-s.w/2-.015:u,h*.48,long?u:-s.d/2-.015,long?.035:.35,h*.63,long?.35:.035,a)}
        if(s.kind==='teabar'){for(let j=-2;j<=2;j++){const dz=j*.64;c(-.08,h+.16,dz,.26,.19,.26,'#b99b77');c(-.08,h+.26,dz,.22,.04,.22,'#e3cf9c');c(-.08,h+.31,dz,.08,.08,.08,gold)}vase(b,xx,y+h+.10,s.z+1.65,.24,teal)}
        else if(s.kind==='mayorDesk'){c(-1.1,h+.13,0,.58,.04,.38,cream);c(-1.1,h+.17,.09,.32,.02,.04,dark);c(1.24,h+.31,.14,.12,.48,.12,gold);c(1.24,h+.57,.14,.47,.20,.36,'!#ffcf82')}
        else if(s.kind==='reception'){c(0,h+.20,0,.32,.23,.40,cream);c(0,h+.33,0,.27,.055,.36,red)}
      }else if(s.kind==='bookshelf'){
        const long=s.d>s.w,h=2.45
        c(0,h/2,0,s.w,h,s.d,wood)
        for(let j=0;j<4;j++){const yy=.25+j*.57;c(0,yy,0,s.w+.03,.10,s.d+.03,t)
          const length=long?s.d:s.w,n=Math.floor((length-.2)/.18)
          for(let k=0;k<n;k++){const u=(k-(n-1)/2)*.18,bh=.26+(k%4)*.047;c(long?s.w*.17:u,yy+.05+bh/2,long?u:-s.d*.17,long?s.w*.62:.15,bh,long?.15:s.d*.64,[a,'#8e454b','#556e8b',pale,deep][(k+j)%5]);c(long?s.w*.49:u,yy+.12+bh*.6,long?u:-s.d*.48,long?.025:.11,.035,long?.11:.025,t)}
        }
        c(0,2.47,0,s.w+.05,.16,s.d+.06,t)
      }else if(s.kind==='reading'){
        table(.74);c(-.25,.86,0,.54,.035,.37,cream);c(-.25,.886,0,.022,.025,.36,wood);for(let j=-2;j<=2;j++)c(-.25,.893,j*.055,.43,.009,.012,'#b49e80')
        c(.65,1.07,.12,.065,.46,.065,wood);c(.65,1.32,.12,.31,.16,.31,'!#e5b777')
      }else if(s.kind==='display'){
        c(0,.40,0,s.w,.8,s.d,deep);c(0,.85,0,s.w+.04,.13,s.d+.04,t);c(0,.92,0,s.w-.16,.035,s.d-.16,a)
        if(s.w>2){for(let j=-2;j<=2;j++)vase(b,xx+j*.52,y+.96,s.z,.17,[teal,red,blue][(j+3)%3])}
        else{vase(b,xx,y+.96,s.z,.36,teal);for(let j=0;j<7;j++)c(Math.sin(j*2.4)*.25,1.62+(j%3)*.14,Math.cos(j*2.4)*.24,.12,.12,.12,j%2?red:cream)}
      }else if(s.kind==='stage'){
        c(0,.20,0,s.w,.40,s.d,wood);c(0,.42,0,s.w,.045,s.d,a)
        for(let j=0;j<15;j++){const dx=(j-7)*s.w/15;c(dx,.18,-s.d/2-.02,.18,.13,.06,t);c(dx,1.52,s.d/2-.11,s.w/15+.015,2.18,.17,j%2?'#733c51':'#924a61')}
        c(0,2.67,s.d/2-.1,s.w+.10,.22,.26,t)
        c(0,.84,0,.89,.84,.57,wood);c(0,1.32,-.04,1.03,.13,.67,t);c(0,1.55,.12,.035,.37,.035,dark)
      }else if(s.kind==='bench'){
        legs(s.w,s.d,.33);c(0,.38,0,s.w,.20,s.d,deep);c(0,.52,0,s.w-.08,.12,s.d-.07,a)
        c(0,.87,s.d*.38,s.w,.63,.19,deep)
        for(let j=0;j<Math.floor(s.w/.57);j++){const u=(j-(Math.floor(s.w/.57)-1)/2)*.57;c(u,.89,s.d*.27,.49,.43,.13,a);c(u,.89,s.d*.18,.10,.10,.035,t,.785)}
        for(const u of [-1,1]){c(u*(s.w/2-.14),.72,0,.23,.37,s.d,wood);c(u*(s.w/2-.14),.93,0,.26,.075,s.d+.04,t)}
      }else if(s.kind==='planter'){
        vase(b,xx,y,s.z,.37,jade)
        for(let i=0;i<9;i++){const h=.30+(i%4)*.12;c(Math.sin(i*2.4)*.25,.65+h/2,Math.cos(i*2.4)*.25,.13,h,.13,i%2?'#477458':'#34615a');c(Math.sin(i*2.4)*.30,.65+h,Math.cos(i*2.4)*.30,.17,.12,.17,i%3?cream:red)}
      }else if(s.kind==='telescope'){
        for(let i=0;i<3;i++){const a=i*Math.PI*2/3;c(Math.sin(a)*.28,.45,Math.cos(a)*.28,.10,.97,.10,wood,Math.sin(a)*.28,0,Math.cos(a)*.28)}
        c(0,1.02,0,.18,.26,.18,gold);c(0,1.26,0,.23,.23,1.12,teal,0,0,-.32);c(0,1.41,-.52,.32,.32,.16,gold,0,0,-.32);c(0,1.42,-.59,.25,.25,.07,'#849cba',0,0,-.32)
      }
    }
    // Rooftop pergola, garlands and snowy railing.
    for(const wx of [-12,-7,7,12])for(const z of [20,26]){b(wx,8.25,z,.23,2.9,.23,wood);b(wx,9.78,z,.42,.16,.42,gold)}
    for(const sx of [-1,1]){
      b(sx*9.5,9.72,23,6.5,.19,.22,wood)
      for(let i=0;i<7;i++)b(sx*9.5,9.77,20+i,6.4,.12,.11,wood)
    }
    for(let i=-14;i<=14;i++){const y=9.3+.003*i*i;b(i*.86,y,19,.88,.032,.032,dark);if(i%2===0)b(i*.86,y-.12,19,.13,.18,.13,'!#ffd18a')}
  })
  for(const s of COMMUNITY_SEATS)action(s.x,0,s.z,'campSeat:'+s.id,b=>{
    const side=s.yaw<0?-1:1, fabric=s.x<55?'#9b4052':'#307b78'
    for(const xx of [-.26,.26])for(const zz of [-.26,.26])b(xx,.23,zz,.095,.46,.095,wood)
    b(0,.48,0,.72,.13,.72,dark);b(0,.56,0,.66,.13,.66,fabric)
    b(side*.32,.85,0,.12,.65,.73,wood);b(side*.255,.87,0,.08,.49,.63,fabric);for(const z of [-.19,0,.19])b(side*.207,.87,z,.025,.09,.09,gold,.785)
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
  action(57.94,0,17.4,'communityNotice',b=>{b(0,1.75,0,.16,1.60,1.75,wood);b(-.10,1.75,0,.06,1.39,1.54,'#4b6866');for(let i=-1;i<=1;i++){b(-.15,1.79,i*.44,.025,.73,.35,cream);b(-.18,2.06,i*.44,.025,.05,.05,red)}})
  action(67.1,3.4,26.5,'communityMayor',b=>{b(0,1.07,0,1.1,.09,.65,dark);b(0,1.41,.19,.89,.63,.11,'#253342');b(0,1.42,.12,.78,.51,.02,'!#86c2ab');b(0,.99,-.15,1.05,.05,.29,gold)})
  return root
}
