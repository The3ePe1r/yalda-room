import {shelfVolumes} from './library-books.js'
import {COMMUNITY,COMMUNITY_SEATS,COMMUNITY_SOLIDS,COMMUNITY_ROOMS,COMMUNITY_WALLS,COMMUNITY_STAGE,COMMUNITY_SIDE_SCREENS,COMMUNITY_ROOF_TABLES,COMMUNITY_ROOF_POSTS,communityFloorHeight} from './community.js'
import {build,group,lamp,jewel,vase,arch,wood,dark,gold,cream,red,blue,snow} from './models.js'
const stone='#6b5c70',ivory='#974839',teal='#ac223c',jade='#3a7773',brick='#974839'
// Shallow exterior relief only: no new objects enter the existing door corridor,
// interior, or roof deck. Local X is relative to COMMUNITY.x.
export function pomegranateFacade(b){
  const sandstone='#ac223c',shadow='#3b2030',brick='#974839',mortar='#80392e',tile='#116477',navy='#253451',gold='#e49548'
  const face=(axis,side,plane)=>(u,y,n,w,h,d,c)=>axis===0?b(u,y,plane+side*n,w,h,d,c):b(plane+side*n,y,u,d,h,w,c)
  const front=face(0,-1,15.84),rear=face(0,1,29.10),sides=[face(1,-1,-17.04),face(1,1,17.04)]
  const masonry=(draw,u,y,w,h)=>{
    draw(u,y+h/2,.035,w,h,.08,mortar)
    const rows=Math.floor(h/.32),cols=Math.ceil(w/(draw===front?1.26:1.75))
    for(let j=0;j<rows;j++)for(let k=0;k<cols+1;k++){
      const left=Math.max(-w/2,-w/2+(k-(j%2)*.5)*w/cols),right=Math.min(w/2,-w/2+(k+1-(j%2)*.5)*w/cols)
      if(right-left>.04)draw(u+(left+right)/2,y+.16+j*.32,.085,right-left-.025,.295,.035,[brick,'#a9563c','#974839','#80392e'][(j*7+k*3)%4])
    }
  }
  const column=(draw,u,y,w=.62)=>{
    draw(u,y+1.53,.14,w*.78,2.78,.20,'#66323a')
    for(const k of [-1,1])draw(u+k*w*.25,y+1.53,.26,.055,2.58,.065,shadow)
    draw(u,y+1.53,.28,.035,2.52,.025,gold)
    for(const yy of [.17,.34,2.72,2.91]){
      draw(u,y+yy,.19,w*1.05,.13,.28,wood)
      draw(u,y+yy+.035,.35,w*.96,.025,.025,gold)
    }
    for(let j=0;j<3;j++){
      draw(u,y+1.12+j*.35,.30,w*.48,.25,.06,navy)
      draw(u,y+1.12+j*.35,.35,w*.24,.14,.045,j===1?'#aa2138':tile)
    }
  }
  const cornice=(draw,u,y,w)=>{
    for(const [dy,h,n,d,c] of [[0,.14,.12,.23,shadow],[.12,.10,.15,.25,wood],[.23,.12,.17,.29,'#ac223c'],[.34,.10,.19,.33,wood]])draw(u,y+dy,n,w,h,d,c)
    for(let i=0;i<Math.floor(w/.65);i++)draw(u-w/2+.34+i*.65,y+.23,.34,.19,.075,.035,i%3===0?gold:i%3===1?tile:'#aa2138')
  }
  const window=(draw,u,y,w=2.5,h=2.15)=>{
    // Three recessed orsi lights with stepped lancet heads.
    draw(u,y+h*.48,.16,w,h,.25,shadow)
    draw(u,y+h*.48,.31,w-.14,h-.06,.09,wood)
    draw(u,y+h*.48,.36,w-.27,h-.18,.04,navy)
    const span=(w-.36)/3
    for(let i=-1;i<=1;i++){
      const xx=u+i*span,top=h*(i===0?.81:.70)
      draw(xx,y+.12+(top-.12)/2,.40,span-.086,top-.12,.048,i?'!#ffad52':'!#ffcf76')
      for(let j=0;j<3;j++){
        draw(xx,y+top+.03+j*.071,.41,(span-.08)*(1-j*.29),.076,.05,j===0?'!#ffdc87':i?'!#52b5ac':'!#ef6870')
      }
      draw(xx,y+.42,.44,span-.08,.09,.04,i?tile:sandstone)
      draw(xx,y+top-.26,.44,span-.08,.046,.048,shadow)
      draw(xx,y+top*.51,.45,.037,top-.18,.04,shadow)
      draw(xx,y+top-.26,.48,.105,.12,.038,gold)
    }
    for(const k of [-1,1]){
      draw(u+k*(w-.2)/2,y+h*.47,.45,.086,h*.95,.12,sandstone)
      draw(u+k*(w-.2)/2,y+h*.47,.52,.022,h*.90,.04,gold)
    }
    draw(u,y-.055,.25,w+.30,.12,.48,wood)
    draw(u,y+.025,.25,w+.32,.045,.49,'#dce7ff')
    draw(u,y+h+.045,.22,w+.35,.09,.43,wood)
    draw(u,y+h+.115,.22,w+.37,.05,.45,'#dce7ff')
    draw(u,y-.15,.17,w+.12,.07,.30,shadow)
    for(let i=0;i<7;i++)draw(u+(i-3)*w*.12,y-.055,.50,.085,.045,.025,i%2?tile:gold)
  }
  for(const f of [0,1]){
    const y=f*3.4
    for(const side of [-1,1]){
      masonry(front,side*10.0,y+.38,13.2,2.53)
      for(const u of [5.65,10.05,14.4])window(front,side*u,y+.65)
      for(const u of [3.65,7.85,12.25,16.55])column(front,side*u,y)
      cornice(front,side*10.0,y+3.0,13.2)
      front(side*10,y+.22,.15,13.2,.30,.26,sandstone)
    }
    for(const draw of sides){
      masonry(draw,22.5,y+.38,12.6,2.53)
      for(const u of [18.5,22.5,26.5])window(draw,u,y+.65,2.35)
      for(const u of [16.4,20.5,24.5,28.6])column(draw,u,y)
      cornice(draw,22.5,y+3.0,12.6)
    }
    masonry(rear,0,y+.38,33.4,2.53)
    for(const u of [-14,-9.4,-4.7,0,4.7,9.4,14])window(rear,u,y+.65,2.5)
    for(const u of [-16.5,-11.7,-7,-2.35,2.35,7,11.7,16.5])column(rear,u,y)
    cornice(rear,0,y+3.0,33.4)
  }
  for(const side of [-1,1]){
    column(front,side*2.99,0,.78)
    column(front,side*2.99,3.4,.78)
    for(let j=0;j<9;j++)front(side*2.99,.60+j*.24,.51,.22,.15,.07,j%2?gold:tile)
    front(side*3.75,2.2,.55,.30,.55,.24,shadow)
    front(side*3.75,2.2,.70,.19,.33,.06,'!#ffc775')
  }
  // Recessed portal and illuminated fruit in the spandrel.
  front(0,4.62,.21,5.48,3.98,.22,navy)
  front(0,4.58,.35,5.20,3.9,.12,tile)
  front(0,4.56,.45,4.86,3.84,.12,shadow)
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const x=(i+.5)*.165,top=6.38-.24*x-.19*x*x
      front(side*x,(top+3.78)/2,.56,.166,top-3.78,.13,'#174655')
      front(side*x,top,.64,.18,.17,.12,gold)
      front(side*x,top-.14,.645,.166,.11,.08,i%2?'!#73c3b4':tile)
    }
    for(const dx of [2.52,3.32]){
      front(side*dx,3.28,.51,.23,6.45,.75,wood)
      front(side*dx,3.28,.905,.074,6.3,.04,gold)
      for(const y of [.34,2.57,3.88,6.37])front(side*dx,y,.56,.31,.16,.82,shadow)
    }
    for(let i=0;i<12;i++){
      front(side*2.92,3.22+i*.26,.58,.35,.245,.14,i%2?navy:tile)
      front(side*2.92,3.22+i*.26,.67,.12,.12,.05,i%2?gold:'#77c6ac')
    }
    for(let i=0;i<4;i++){
      front(side*(1.22+i*.315),4.34,.68,.19,1.04-.18*i,.1,i%2?'!#eea054':'!#ffcd78')
    }
  }
  const fruit=['..r.r.r..','..rrrrr..','.rrrrrrr.','rrggrrrrr','rgrrrrrrr','rrrdrdrdr','rrdrdrdrr','.rrdrdrr.','..rrrrr..']
  fruit.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v!=='.')front((i-4)*.187,5.76-j*.187,.73,.19,.19,.16,{r:'!#d8334d',g:'!#ffba79',d:'!#ff7850'}[v])
  }))
  front(0,3.04,.71,6.86,.19,1.01,wood)
  front(0,3.16,.71,6.94,.075,1.07,'#dce7ff')
  cornice(front,0,6.40,6.5)
  for(let i=0;i<15;i++)front((i-7)*.35,2.91,.20,.29,.19,.25,i%2?tile:gold)
}
export function communityBuilding(land){
  const root=group(land,COMMUNITY.x,0,0)
  const x=w=>w-COMMUNITY.x
  const action=(wx,y,z,id,draw,angle=0)=>{const g=group(root,x(wx),y,z,angle);g.userData.action=id;build(g,draw);return g}
  // Raised tiled forecourt, central arched portico, stepped parapets and snow.
  build(root,b=>{
    b(0,.02,14.1,38,.16,4.35,stone)
    for(let i=-18;i<=18;i++)for(let j=0;j<5;j++)b(i*.96,.108,12.42+j*.78,.9,.025,.73,(i+j)%2?'#927e83':'#a29192')
    b(0,.065,22.55,34.3,.12,13.15,dark)
    // Snow-capped side garden screens close the sightline into unfinished
    // scenery. They sit beyond the sidewalk, leaving the main entry open.
    for(const s of COMMUNITY_SIDE_SCREENS){
      const xx=x(s.x)
      b(xx,.34,s.z,s.w,.68,s.d+ .12,stone)
      b(xx,1.85,s.z,s.w,2.38,s.d,brick)
      b(xx,3.12,s.z,s.w+.12,.19,s.d+.17,teal)
      b(xx,3.27,s.z,s.w+.24,.13,s.d+.24,snow)
      b(xx,1.90,s.z-.26,s.w-.53,1.87,.06,'#664b52')
      b(xx,1.90,s.z-.31,s.w-.78,1.62,.045,teal)
      for(const q of [-1,1]){
        const u=xx+q*(s.w/2-.20)
        b(u,1.61,s.z,.36,3.22,s.d+.24,ivory)
        b(u,3.29,s.z,.52,.16,.72,wood);b(u,3.40,s.z,.61,.09,.79,snow)
        b(u,1.0,s.z-.38,.32,.12,.06,gold)
        lamp(b,u,2.48,s.z-.48,.32)
      }
      for(let j=-2;j<=2;j++)for(let h=0;h<3;h++)jewel(b,xx+j*.40,1.40+h*.48,s.z-.35,.19,(j+h)%2?gold:brick)
      // Dense little winter evergreens behind the decorative screen.
      for(const q of [-.72,.70]){
        b(xx+q,.78,s.z+.87,.24,1.56,.24,wood)
        for(let j=0;j<8;j++){
          const width=1.04-j*.093,yy=.74+j*.39
          b(xx+q,yy,s.z+.87,width,.40,width,j%2?'#315f58':'#3e7365',0,.785+j*.35)
          b(xx+q,yy+.19,s.z+.87,width+.04,.09,width+.04,snow,0,.785+j*.35)
          b(xx+q+Math.sin(j*2)*width*.48,yy-.05,s.z+.87+Math.cos(j*2)*width*.48,.105,.15,.105,j%2?gold:"!#ffb460")
        }
      }
    }
    for(const f of [0,1]){
      const y=f*3.4
      for(const sx of [-1,1]){
        b(sx*16.91,y+1.7,22.5,.22,3.4,13,ivory)
        b(sx*16.78,y+.46,22.5,.12,.78,12.8,teal)
        b(sx*9.67,y+1.7,16,14.66,3.4,.30,brick)
        b(sx*9.67,y+.4,15.82,14.66,.8,.12,stone)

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
    pomegranateFacade(b)
    // Crown and paired lanterns above the public entry.
    for(let i=0;i<6;i++){
      const w=7.65-i*1.1,y=7.93+i*.205
      b(0,y,15.87,w,.235,.63,i%2?blue:'#174655')
      b(0,y+.112,15.86,w+.08,.06,.74,snow)
    }
    for(const side of [-1,1]){
      for(const dx of [3.74,16.55]){
        const xx=side*dx
        b(xx,7.44,15.8,.66,1.22,.67,wood)
        b(xx,8.29,15.8,.44,.58,.45,'!#ffc571')
        for(const a of [-1,1])b(xx+.23*a,8.29,15.56,.05,.6,.05,dark)
        b(xx,8.61,15.8,.78,.13,.78,dark)
        b(xx,8.71,15.8,.83,.09,.83,snow)
        b(xx,8.84,15.8,.34,.19,.34,gold)
      }
      for(let j=0;j<3;j++){
        const xx=side*(5.65+j*4.38)
        b(xx,7.4,15.78,3.63,.67,.14,'#5b2336')
        for(let k=-4;k<=4;k++)b(xx+k*.38,7.4,15.68,k%2?.13:.22,.23,.09,k%2?gold:blue,.785)
      }
    }
    b(0,6.84,22.5,35,.16,13.65,snow)
    for(const s of [-1,1]){
      b(s*16.95,7.4,22.5,.35,1.14,13.3,teal)
      b(s*17.0,8.02,22.5,.53,.12,13.4,snow)
      b(0,7.4,s<0?16:29,34.1,1.14,.36,teal)
      b(0,8.02,s<0?16:29,34.3,.12,.58,snow)
      for(let i=0;i<8;i++)jewel(b,-14+i*4,7.45,s<0?15.78:29.22,.28,gold)
    }
    // The central hall is a circulation spine rather than a furniture showroom.
    for(const floor of [0,1]){
      const y=communityFloorHeight(floor)
      // Handwoven corridor runner and coffered oak ceiling.
      b(0,y+.189,22.46,2.81,.024,12.42,'#642039')
      b(0,y+.205,22.46,2.35,.014,12.33,'#ac3443')
      for(const side of [-1,1]){
        for(const dx of [1.12,1.34])b(side*dx,y+.22,22.46,.044,.014,12.31,cream)
        b(side*1.63,y+3.02,22.46,.16,.2,12.48,wood)
        for(let j=0;j<5;j++){
          const zz=17.64+j*2.4
          b(side*1.46,y+3.08,zz,2.86,.065,2.27,'#794138')
          b(side*1.46,y+3.03,zz,2.48,.052,1.91,'#462038')
          b(side*1.46,y+3.05,zz-1.17,2.89,.2,.125,wood)
          b(side*1.46,y+2.94,zz-1.17,2.85,.035,.075,gold)
          // A corbel crossing a doorway goes over the nearest jamb instead.
          const beamZ=zz-1.17
          const door=COMMUNITY_ROOMS.find(r=>r.floor===floor&&r.side===side&&Math.abs(r.doorZ-beamZ)<1.1)
          const supportZ=door?door.doorZ+Math.sign(beamZ-door.doorZ)*1.16:beamZ
          for(const k of [-1,1]){
            b(side*(2.73+k*.13),y+2.85,supportZ,.23,.29+k*.2,.21,wood)
          }
        }
      }
      for(let i=0;i<8;i++){
        const z=17.07+i*1.53
        for(const [j,col] of [gold,blue,'#5c2335',cream].entries())b(0,y+.222+.012*j,z,.99-.25*j,.01,.99-.25*j,col,0,.785)
        for(const side of [-1,1])b(side*.91,y+.226,z,.2,.012,.2,gold,0,.785)
      }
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
      // Recessed textile panels between doorways, clear of the notice board.
      if(vertical&&len>3){
        const side=Math.sign(xx),face=xx-side*.13
        for(const z of [c-.89,c+.89]){
          b(face,y+1.94,z,.08,1.79,1.43,wood)
          b(face-side*.052,y+1.94,z,.034,1.64,1.29,'#144759')
          for(let j=-2;j<=2;j++){
            const size=j===0?.68:.21
            b(face-side*.088,y+1.94+j*.28,z,.027,size,size,j===0?gold:cream,0,0,.785)
          }
          b(face-side*.105,y+1.94,z,.022,.49,.49,teal,0,0,.785)
          b(face-side*.12,y+1.94,z,.02,.22,.22,cream,0,0,.785)
        }
        lamp(b,xx-side*.35,y+2.32,c,.58)
      }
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
      for(const dx of [-2,0,2])for(const [i,col] of [trim,deep,pale,accent].entries()){
        const size=1.44-i*.32
        b(cx+dx,y+.239+i*.006,cz,size,.005,size,col,0,.785)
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
      if(['chair','stagePost','stageCurtain','roofPost'].includes(s.kind))continue
      if(s.kind==='roofTable'){
        table(.72);c(0,.825,0,s.w-.18,.028,s.d-.18,s.color)
        for(const z of [-1,1]){c(0,.845,z*(s.d/2-.15),s.w-.25,.015,.045,gold);for(const dx of [-.38,.38]){c(dx,.85,z*.30,.23,.04,.22,cream);c(dx,.92,z*.30,.13,.14,.13,'#ae6346')}}
        jewel(b,xx,y+.92,s.z,.23,red)
      }else if(s.kind==='salonTable'||s.kind==='teaTable'||s.kind==='council'){
        table(.72);c(0,.825,0,s.w*.57,.025,s.d-.24,a)
        for(let i=-1;i<=1;i++){
          const dz=i*Math.min(.88,s.d*.25)
          c(0,.87,dz,.4,.04,.40,t);c(0,.94,dz,.20,.13,.20,s.kind==='teaTable'?'#c87d44':red)
          c(0,1.01,dz,.13,.035,.13,cream)
          if(s.kind==='teaTable')c(0,.87,dz,.32,.035,.28,'#dab980')
        }
        if(s.kind==='council'){for(const dx of [-1.8,-.6,.6,1.8])for(const side of [-1,1]){c(dx,.85,side*.47,.44,.028,.32,cream);for(let k=0;k<3;k++)c(dx,.873,side*.47+k*.055,.30,.009,.013,'#baad93');c(dx+.29,.88,side*.47,.055,.055,.055,gold)}c(0,.88,0,1.2,.06,.30,deep);for(const dx of [-.4,0,.4]){c(dx,1.01,0,.055,.25,.055,dark);c(dx,1.14,0,.12,.08,.12,'#c9a568')}}
      }else if(s.kind==='fireplace'){
        c(0,.69,0,1.12,1.38,2.32,'#775d5d');c(.56,.55,0,.06,.85,1.42,dark);c(.61,.31,0,.05,.37,1.17,'!#d97731')
        for(let j=0;j<5;j++){c(.65,.26+(j%2)*.15,(j-2)*.20,.06,.23+(j%3)*.1,.19,j%2?'!#ffd17a':'!#f18a39')}
        c(0,1.47,0,1.23,.20,2.4,wood);c(-.16,2.31,0,.85,1.48,1.25,'#87695d');vase(b,xx+.2,y+1.60,s.z+.76,.19,blue)
      }else if(s.kind==='teabar'||s.kind==='reception'||s.kind==='mayorDesk'||s.kind==='cabinet'||s.kind==='mayorCredenza'||s.kind==='councilCabinet'){
        const h=s.kind==='teabar'?1.04:s.kind==='cabinet'?1.35:.82
        c(0,h/2,0,s.w-.06,h,s.d-.06,deep)
        c(0,h+.045,0,s.w,.13,s.d,wood)
        const long=s.d>s.w,n=Math.max(2,Math.floor(Math.max(s.w,s.d)/.5))
        for(let j=0;j<n;j++){const u=(j-(n-1)/2)*Math.max(s.w,s.d)/n;c(long?-s.w/2-.015:u,h*.48,long?u:-s.d/2-.015,long?.035:.35,h*.63,long?.35:.035,a)}
        if(s.kind==='teabar'){for(let j=-2;j<=2;j++){const dz=j*.64;c(-.08,h+.16,dz,.26,.19,.26,'#b99b77');c(-.08,h+.26,dz,.22,.04,.22,'#e3cf9c');c(-.08,h+.31,dz,.08,.08,.08,gold)}vase(b,xx,y+h+.10,s.z+1.65,.24,teal)}
        else if(s.kind==='mayorDesk'){c(.12,h+.13,-.92,.54,.04,.38,cream);for(let j=0;j<4;j++)c(.12,h+.16,-1.04+j*.07,.38,.012,.018,'#b4a28e');c(.20,h+.31,1.24,.12,.48,.12,gold);c(.20,h+.57,1.24,.45,.20,.36,'!#ffcf82');c(-.56,h+.15,-.65,.12,.25,.65,gold);c(-.64,h+.25,-.65,.05,.13,.57,deep)}
        else if(s.kind==='reception'){c(0,h+.20,0,.32,.23,.40,cream);c(0,h+.33,0,.27,.055,.36,red)}
      }else if(s.kind==='bookshelf'){
        // Open cabinetry: no solid block obscuring the books.
        const long=s.d>s.w,len=long?s.d:s.w,depth=long?s.w:s.d,face=long?1:s.z<19?1:-1
        c(long?-face*(depth/2-.045):0,1.25,long?0:-face*(depth/2-.045),long?.09:len,2.50,long?len:.09,deep)
        for(const u of [-1,1])c(long?0:u*(len/2-.07),1.25,long?u*(len/2-.07):0,long?depth:.14,2.5,long?.14:depth,wood)
        for(let j=0;j<5;j++){const yy=.25+j*.57;c(0,yy,0,long?depth:len,.10,long?len:depth,wood);c(long?face*depth/2:0,yy,long?0:face*depth/2,long?.055:len,.09,long?len:.055,t)}
        c(0,2.54,0,s.w+.08,.15,s.d+.08,t)
      }else if(s.kind==='reading'){
        table(.74);c(-.25,.86,0,.54,.035,.37,cream);c(-.25,.886,0,.022,.025,.36,wood);for(let j=-2;j<=2;j++)c(-.25,.893,j*.055,.43,.009,.012,'#b49e80')
        c(.65,1.07,.12,.065,.46,.065,wood);c(.65,1.32,.12,.31,.16,.31,'!#e5b777')
      }else if(s.kind==='display'){
        c(0,.40,0,s.w,.8,s.d,deep);c(0,.85,0,s.w+.04,.13,s.d+.04,t);c(0,.92,0,s.w-.16,.035,s.d-.16,a)
        if(s.w>2){for(let j=-2;j<=2;j++)vase(b,xx+j*.52,y+.96,s.z,.17,[teal,red,blue][(j+3)%3])}
        else{vase(b,xx,y+.96,s.z,.36,teal);for(let j=0;j<7;j++)c(Math.sin(j*2.4)*.25,1.62+(j%3)*.14,Math.cos(j*2.4)*.24,.12,.12,.12,j%2?red:cream)}
      }else if(s.kind==='lectern'){
        // Freestanding podium on top of the walkable platform.
        c(0,.60+.35,0,.66,.70,.60,deep);c(0,.60+.79,0,.85,.13,.74,wood)
        c(0,.60+.87,0,.71,.055,.62,gold);c(-.24,.60+1.06,0,.035,.36,.035,dark);c(-.30,.60+1.25,0,.17,.075,.075,'#30343c')
      }else if(s.kind==='largePlant'){
        vase(b,xx,y,s.z,.43,'#42706c')
        c(0,.86,0,.17,.44,.16,'#6c4837')
        for(let j=0;j<13;j++){const angle=j*2.399,h=.98+(j%5)*.19,r=.18+(j%3)*.13
          c(Math.cos(angle)*r,h,Math.sin(angle)*r,.38,.13,.24,['#48754f','#658b59','#305f50'][j%3],.2,angle,.23)
          c(Math.cos(angle)*r*.75,h-.07,Math.sin(angle)*r*.75,.12,.18,.12,'#38604a')}
      }else if(s.kind==='planter'){
        vase(b,xx,y,s.z,.37,jade)
        for(let i=0;i<9;i++){const h=.30+(i%4)*.12;c(Math.sin(i*2.4)*.25,.65+h/2,Math.cos(i*2.4)*.25,.13,h,.13,i%2?'#477458':'#34615a');c(Math.sin(i*2.4)*.30,.65+h,Math.cos(i*2.4)*.30,.17,.12,.17,i%3?cream:red)}
      }else if(s.kind==='telescope'){
        for(let i=0;i<3;i++){const a=i*Math.PI*2/3;c(Math.sin(a)*.28,.45,Math.cos(a)*.28,.10,.97,.10,wood,Math.sin(a)*.28,0,Math.cos(a)*.28)}
        c(0,1.02,0,.18,.26,.18,gold);c(0,1.26,0,.23,.23,1.12,teal,0,0,-.32);c(0,1.41,-.52,.32,.32,.16,gold,0,0,-.32);c(0,1.42,-.59,.25,.25,.07,'#849cba',0,0,-.32)
      }
    }
    // Auditorium: seats face east, away from the west entry. Actual platform and low steps.
    const stage=COMMUNITY_STAGE,sw=stage.maxX-stage.minX,sd=stage.maxZ-stage.minZ,sz=(stage.minZ+stage.maxZ)/2
    b(x((stage.minX+stage.maxX)/2),.48,sz,sw,.60,sd,'#68433f')
    b(x((stage.minX+stage.maxX)/2),.795,sz,sw,.035,sd,'#b18b65')
    for(let i=0;i<3;i++){const w=(stage.minX-stage.stepX)/3,h=.2*(i+1);b(x(stage.stepX+(i+.5)*w),.18+h/2,sz,w,h,sd,'#906b52');b(x(stage.stepX+i*w+.035),.18+h+.012,sz,.07,.025,sd,gold)}
    for(let i=0;i<20;i++){const z=stage.minZ+(i+.5)*sd/20;b(x(stage.curtainX),1.87,z,.16,2.10,sd/20+.012,i%2?'#733b51':'#9d4b60')}
    b(x(stage.curtainX),2.99,sz,.29,.18,sd+.09,gold)
    for(const z of [stage.minZ+.26,stage.maxZ-.26]){b(x(stage.minX+.28),1.89,z,.33,2.17,.28,wood);b(x(stage.minX+.28),2.95,z,.50,.17,.46,gold);lamp(b,x(stage.minX+.28),2.58,z,.15)}
    // Council and mayor wall features, distinct from each other.
    for(const dx of [-1,0,1]){b(x(65.5+dx*1.22),5.36,16.28,1.03,.91,.12,wood);b(x(65.5+dx*1.22),5.36,16.37,.85,.73,.045,'#c7b293');jewel(b,x(65.5+dx*1.22),5.37,16.41,.42,'#814e70')}
    b(x(70.8),5.5,27.65,.12,1.48,1.36,wood);b(x(70.7),5.5,27.65,.06,1.27,1.16,'#38665d')
    for(let j=0;j<7;j++)b(x(70.65),5.04+j*.14,27.65,.035,.04,.84,j%2?gold:cream)
    // A cedar promenade around a turquoise eight-pointed compass.
    b(0,6.925,22.5,33,.03,12.55,'#482b32')
    for(let i=-14;i<=14;i++){
      b(i*1.13,6.942,22.5,1.11,.02,12.38,i%2?'#845340':'#714238')
    }
    for(const sign of [-1,1]){
      b(sign*16.72,6.98,22.5,1.08,.14,13.2,snow)
      b(0,6.98,22.5+sign*6.38,32.4,.14,.64,snow)
      b(0,6.958,22.5+sign*1.65,32,.01,.09,gold)
      b(sign*2.35,6.958,22.5,.1,.01,12,gold)
      for(let j=-10;j<=10;j++)b(j*1.45,6.966,22.5+sign*1.4,.2,.018,.2,j%2?gold:jade,0,.785)
      // Festoon cables strung between the inner columns.
      for(const row of [18.08,27.77])for(let i=0;i<13;i++){
        const dx=(i+.5)*7.6/13,h=8.88+.015*dx*dx
        b(sign*dx,h,row,.61,.038,.038,dark,sign*.03*dx)
        b(sign*dx,h-.105,row,.105,.18,.105,i%3?'!#ffcd81':'!#ff9070')
      }
    }
    const colors=['#153d51',gold,'#166a78','#162d48',gold,'#319389']
    colors.forEach((c,i)=>{
      const w=[3.95,3.8,3.59,2.52,1.69,1.5][i]
      for(const angle of [0,.7854])b(0,6.97+i*.009,22.5,w,.012,w,c,0,angle)
    })
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      b(Math.sin(a)*1.48,7.004,22.5+Math.cos(a)*1.48,.19,.012,.39,i%2?cream:gold,0,a+.785)
    }
    for(const t of COMMUNITY_ROOF_TABLES){
      const xx=x(t.x),zz=t.z
      const trim={ruby:'#882439',jade:'#145758',violet:'#483565',amber:'#9b4624'}[t.id]
      b(xx,6.945,zz,5.75,.055,4.55,'#664c46')
      for(let j=0;j<11;j++)b(xx+(j-5)*.51,6.98,zz,.50,.045,4.38,j%2?'#9d7356':'#a88162')
      b(xx,7.015,zz,4.15,.023,3.8,t.color)
      for(const s of [-1,1]){
        b(xx+s*2.0,7.035,zz,.07,.017,3.67,gold);b(xx,7.035,zz+s*1.83,4.0,.017,.07,gold)
        b(xx,9.56,zz+s*2.12,5.65,.23,.28,wood);b(xx+s*2.7,9.56,zz,.28,.23,4.5,wood)
        for(let j=-4;j<=4;j++){
          const drop=.13+.028*j*j
          b(xx+j*.59,9.48-drop/2,zz+s*2.12,.60,drop,.15,trim)
          b(xx+j*.59,9.48-drop,zz+s*2.12,.60,.049,.18,gold)
          if(j%2===0)b(xx+j*.59,9.35-drop,zz+s*2.12,.107,.2,.107,'!#ffc379')
        }
        for(let j=-3;j<=3;j++){
          const drop=.15+.048*j*j
          b(xx+s*2.7,9.48-drop/2,zz+j*.59,.15,drop,.60,t.color)
          b(xx+s*2.7,9.48-drop,zz+j*.59,.18,.052,.60,gold)
        }
        for(let i=-3;i<=3;i++)b(xx+i*.5,7.039,zz+s*1.58,.15,.02,.15,cream,0,.785)
      }
      b(xx,9.68,zz,5.97,.16,4.88,trim)
      for(let i=0;i<6;i++){
        const w=6.1-i*.95,d=4.97-i*.78,h=9.81+i*(zz<23?.21:.145)
        b(xx,h,zz,w,.215,d,i===0?gold:trim)
        b(xx,h+.10,zz,w+.06,.07,d+.06,snow)
      }
      for(const a of [0,.785])b(xx,9.57,zz,2.34,.09,2.34,gold,0,a)
      b(xx,9.49,zz,1.88,.08,1.88,trim,0,.785)
      for(const s of [-1,1])for(const a of [-1,1]){
        b(xx+s*2.35,9.12,zz+a*2.12,.15,1.02,.16,wood,-s*.77)
        b(xx+s*2.71,9.12,zz+a*1.79,.16,1.02,.15,wood,0,0,a*.77)
      }
      const cap=zz<23?11.2:10.88
      b(xx,cap,zz,.32,.54,.32,gold,0,.785)
      b(xx,cap+.32,zz,.26,.26,.26,'!#ffd797',.785)
      lamp(b,xx,9.10,zz,.34)
    }
    for(const p of COMMUNITY_ROOF_POSTS){const xx=x(p.x);b(xx,8.24,p.z,.26,2.56,.26,wood);b(xx,7.11,p.z,.42,.25,.42,dark);b(xx,9.48,p.z,.44,.17,.44,gold)}
  })
  // Three selectable editions per shelf row, three physical copies per edition.
  for(const v of shelfVolumes(COMMUNITY_SOLIDS.filter(s=>s.kind==='bookshelf'))){
    action(v.x,v.y,v.z,'libraryBook:'+v.book.id,b=>{
      for(let k=0;k<3;k++){
        const w=.22+(k%2)*.035,h=.34+k*.045,u=(k-1)*.31
        b(u,h/2,0,w,h,.28,v.book.color)
        b(u,h/2,-.015,w-.045,h-.045,.25,cream)
        for(const side of [-1,1])b(u+side*(w/2-.018),h/2,0,.035,h,.30,v.book.color)
        b(u,h/2,.146,w,h,.036,v.book.color)
        for(const yy of [.055,h-.065])b(u,yy,.168,w*.82,.024,.012,gold)
        b(u,h*.56,.17,w*.45,.07,.016,gold)
      }
    },v.yaw)
  }
  for(const s of COMMUNITY_SEATS){
    const y=communityFloorHeight(s.floor)+.18,g=group(root,x(s.x),y,s.z,s.yaw)
    g.userData.action='campSeat:'+s.id
    const fabric={salon:'#9b4052',tea:'#307b78',event:'#913c55',reading:'#59775c',council:'#814e70',mayor:'#38665d',visitor:'#68796b',roof:'#426c72'}[s.style]
    build(g,b=>{
      // -Z is the sitter's forward direction, +Z the backrest.
      const executive=s.style==='mayor',back=executive?1.36:1.03
      for(const xx of [-.26,.26])for(const zz of [-.26,.26]){b(xx,.23,zz,.095,.46,.095,wood);b(xx,.04,zz,.125,.08,.125,gold)}
      b(0,.40,0,.72,.13,.72,dark);b(0,.49,0,.66,.13,.66,fabric)
      b(0,(back+.49)/2,.32,.72,back-.49,.13,wood);b(0,(back+.49)/2,.25,.61,back-.55,.10,fabric)
      for(const xx of [-.19,0,.19])b(xx,back-.25,.188,.075,.075,.022,gold,.785)
      if(executive||s.style==='council'||s.style==='roof')for(const xx of [-.32,.32]){b(xx,.68,.01,.085,.37,.55,wood);b(xx,.88,.01,.14,.08,.59,gold)}
    })
  }
  for(let floor=0;floor<3;floor++){
    const y=communityFloorHeight(floor)
    action(55,y,26.9,'communityLift',b=>{
      b(0,.09,0,2.8,.18,1.8,teal);b(0,1.52,.82,2.8,2.85,.15,wood)
      for(const s of [-1,1])b(s*1.27,1.49,0,.17,2.85,1.8,gold)
      b(0,2.87,0,2.86,.17,1.89,teal);b(0,1.55,.70,1.91,2.53,.12,'#493950')
      for(const s of [-1,1]){
        b(s*.48,1.38,.615,.91,2.23,.046,'#74444a')
        b(s*.48,1.39,.58,.712,1.92,.025,'#452e40')
        b(s*.48,1.38,.556,.35,.35,.04,gold,.785)
        b(s*.48,1.38,.529,.24,.24,.02,blue,.785)
        b(s*.89,1.39,.56,.035,2.14,.026,gold)
        b(s*1.262,1.49,-.928,.21,2.83,.07,wood)
        b(s*1.262,1.49,-.972,.043,2.21,.04,'!#ffcd79')
      }
      b(0,2.2,.50,.64,.3,.09,'!#80d8bb')
      b(1.46,1.48,-.65,.46,.62,.16,dark)
      b(1.46,1.60,-.75,.34,.25,.055,'!#76dfac')
      b(1.46,1.29,-.75,.24,.22,.055,'!#eec57f')
      for(const s of [-1,1])b(1.46+s*.07,1.62,-.79,.065,.18,.04,cream,s*.65)
    })
  }
  action(57.94,0,17.4,'communityNotice',b=>{b(0,1.75,0,.16,1.60,1.75,wood);b(-.10,1.75,0,.06,1.39,1.54,'#4b6866');for(let i=-1;i<=1;i++){b(-.15,1.79,i*.44,.025,.73,.35,cream);b(-.18,2.06,i*.44,.025,.05,.05,red)}})
  action(67.05,3.4,26.25,'communityMayor',b=>{b(0,1.14,0,1.1,.09,.65,dark);b(0,1.48,.19,.89,.63,.11,'#253342');b(0,1.49,.25,.78,.51,.02,'!#86c2ab');b(0,1.06,.45,1.05,.05,.29,gold)},Math.PI/2)
  return root
}
