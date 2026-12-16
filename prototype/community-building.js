import {shelfVolumes} from './library-books.js'
import {COMMUNITY,COMMUNITY_SEATS,COMMUNITY_SOLIDS,COMMUNITY_ROOMS,COMMUNITY_WALLS,COMMUNITY_STAGE,COMMUNITY_SIDE_SCREENS,COMMUNITY_ROOF_TABLES,COMMUNITY_ROOF_POSTS,communityFloorHeight} from './community.js'
import {build,group,lamp,jewel,vase,arch,wood,dark,gold,cream,red,blue,snow} from './models.js'
const stone='#6b5c70',ivory='#bda58a',teal='#245a61',jade='#3a7773',brick='#82434d'
// Shallow exterior relief only: no new objects enter the existing door corridor,
// interior, or roof deck. Local X is relative to COMMUNITY.x.
export function pomegranateFacade(b){
  const glaze='#245b67',tile='#318e89',lapis='#263c66',sand='#d7b490',base='#765357',bronze='#c59055'
  // Each facade uses the same stepped arch vocabulary, rotated into its own plane.
  const face=(axis,side,plane)=>(u,y,n,w,h,d,c,roll=0)=>{
    if(axis==='front')b(u,y,plane+side*n,w,h,d,c,side<0?roll:-roll)
    else b(plane+side*n,y,u,d,h,w,c,0,0,side*roll)
  }
  const front=face('front',-1,15.87),rear=face('front',1,29.095)
  const sides=[-1,1].map(side=>face('side',side,side*17.02))
  const band=(draw,u,y,w)=>{
    draw(u,y,.015,w,.24,.055,lapis)
    draw(u,y+.115,.048,w,.038,.045,bronze)
    draw(u,y-.115,.048,w,.038,.045,bronze)
    for(let i=0;i<Math.floor(w/.56);i++){
      const xx=u-w/2+.28+i*.56
      draw(xx,y,.052,.13,.13,.038,tile,.785)
      draw(xx,y,.077,.055,.055,.018,sand,.785)
    }
  }
  const window=(draw,u,y,w,h,lit=true)=>{
    const spring=h*.54
    // Layered stepped pointed arch: limestone, turquoise mosaic, dark recess, warm glass.
    const archLayer=(width,bottom,height,depth,n,color)=>{
      const count=9,dx=width/count
      for(let j=0;j<count;j++){
        const a=Math.abs((j+.5-count/2)/(count/2)),top=bottom+height*(.57+.43*Math.sqrt(1-a))
        draw(u+(j+.5-count/2)*dx,(bottom+top)/2,n,dx+.005,top-bottom,depth,color)
      }
    }
    archLayer(w,y,h,.075,.035,sand)
    archLayer(w-.15,y+.075,h-.15,.055,.082,lapis)
    archLayer(w-.32,y+.16,h-.34,.045,.120,tile)
    archLayer(w-.47,y+.24,h-.48,.033,.151,dark)
    archLayer(w-.60,y+.30,h-.62,.026,.172,lit?'!#dba367':'#416775')
    // Timber lattice follows the arch profile rather than filling the rectangular corners.
    for(const q of [-1,0,1]){
      const xx=u+q*(w-.60)/3,ratio=Math.abs(q*2/3)
      const hh=(h-.62)*(.57+.43*Math.sqrt(1-ratio))
      draw(xx,y+.30+hh/2,.196,.055,hh,.031,wood)
    }
    for(const yy of [.31,.59])draw(u,y+.30+(h-.62)*yy,.198,w-.60,.052,.032,wood)
    for(const q of [-1,1])draw(u+q*(w/2-.055),y+spring*.5,.087,.07,spring,.045,bronze)
    draw(u,y-.07,.084,w+.20,.13,.13,sand)
    draw(u,y-.14,.052,w+.31,.055,.075,base)
    draw(u,y+h+.075,.082,.14,.14,.065,bronze,.785)
  }
  const pier=(draw,u,y)=>{
    draw(u,y+1.50,.028,.34,2.77,.075,base)
    draw(u,y+1.50,.074,.22,2.66,.038,sand)
    draw(u,y+1.50,.098,.052,2.49,.018,bronze)
    for(const yy of [.19,2.83]){
      draw(u,y+yy,.081,.49,.18,.09,sand)
      draw(u,y+yy+.11,.085,.38,.07,.07,glaze)
    }
  }
  for(const floor of [0,1]){
    const y=floor*3.4
    for(const side of [-1,1]){
      for(const u of [5.65,10.05,14.4])window(front,side*u,y+.79,2.46,2.09)
      for(const u of [3.65,7.85,12.25,16.55])pier(front,side*u,y)
      band(front,side*10.15,y+3.16,13.3)
      band(front,side*10.15,y+.42,13.3)
      // Small flush lanterns provide warm accents without freestanding obstacles.
      if(floor===0)for(const u of [7.85,12.25]){
        const xx=side*u
        front(xx,2.24,.115,.22,.46,.085,dark)
        front(xx,2.24,.166,.14,.29,.035,'!#ffc775')
        for(const yy of [2.05,2.43])front(xx,yy,.18,.27,.055,.095,bronze)
      }
    }
    for(const draw of sides){
      for(const z of [18.2,22.5,26.8])window(draw,z,y+.80,2.36,2.08,false)
      for(const z of [16.4,20.35,24.65,28.6])pier(draw,z,y)
      band(draw,22.5,y+3.15,12.75)
      band(draw,22.5,y+.43,12.75)
    }
    for(const u of [-14,-9.4,-4.7,0,4.7,9.4,14])window(rear,u,y+.82,2.58,2.02,false)
    for(const u of [-16.55,-11.7,-7.05,-2.35,2.35,7.05,11.7,16.55])pier(rear,u,y)
    band(rear,0,y+3.15,33.7)
    band(rear,0,y+.43,33.7)
  }
  // Grand central portal: jambs remain beyond the 2.34m entry half-width.
  for(const side of [-1,1]){
    const u=side*2.91
    front(u,1.52,.07,.52,2.92,.13,glaze)
    front(u,1.52,.145,.32,2.74,.045,tile)
    for(let j=0;j<7;j++){
      front(u,.42+j*.36,.176,.18,.18,.03,lapis,.785)
      front(u,.42+j*.36,.195,.075,.075,.018,bronze,.785)
    }
    for(const yy of [.17,2.97])front(u,yy,.12,.76,.22,.16,sand)
    front(side*3.08,4.90,.04,.48,2.84,.12,lapis)
    for(let j=0;j<7;j++)front(side*3.08,3.8+j*.36,.11,.19,.19,.045,tile,.785)
  }
  // Above the existing sign: a broad ceremonial upper bay and pomegranate mosaic.
  window(front,0,3.93,4.42,2.40)
  band(front,0,6.57,6.55)
  for(const side of [-1,1]){
    front(side*2.65,5.08,.12,.54,.67,.085,lapis)
    front(side*2.65,5.08,.17,.35,.35,.035,'#a9324b',.785)
    front(side*2.65,5.34,.19,.20,.09,.035,bronze)
  }
}
export function communityBuilding(land){
  const root=group(land,COMMUNITY.x,0,0)
  const x=w=>w-COMMUNITY.x
  const action=(wx,y,z,id,draw,angle=0)=>{const g=group(root,x(wx),y,z,angle);g.userData.action=id;build(g,draw);return g}
  // Raised tiled forecourt, central arched portico, stepped parapets and snow.
  build(root,b=>{
    b(0,.02,14.1,38,.16,4.35,stone)
    for(let i=-18;i<=18;i++)for(let j=0;j<5;j++)b(i*.96,.108,12.42+j*.78,.9,.025,.73,(i+j)%2?'#927e83':'#a29192')
    b(0,.11,22.55,34.3,.20,13.15,dark)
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
          b(xx+q,yy,s.z+.87,width,.40,width,j%2?'#315f58':'#3e7365',0,.785)
          b(xx+q,yy+.19,s.z+.87,width+.04,.09,width+.04,snow,0,.785)
        }
      }
    }
    for(const f of [0,1]){
      const y=f*3.4
      for(const sx of [-1,1]){
        b(sx*16.91,y+1.7,22.5,.22,3.4,13,ivory)
        b(sx*16.78,y+.46,22.5,.12,.78,12.8,teal)
        b(sx*10.2,y+1.7,16,13.55,3.4,.24,brick)
        b(sx*10.2,y+.4,15.86,13.55,.8,.10,stone)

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
    // Four winter pavilions separated by open circulation and stargazing space.
    for(let i=0;i<22;i++)for(let j=0;j<12;j++)b(-3.2+i*.305,6.94,16.75+j*.96,.30,.045,.94,(i+j)%2?'#9d8276':'#b09a88')
    for(const t of COMMUNITY_ROOF_TABLES){
      const xx=x(t.x),zz=t.z
      b(xx,6.945,zz,5.75,.055,4.55,'#664c46')
      for(let j=0;j<11;j++)b(xx+(j-5)*.51,6.98,zz,.50,.045,4.38,j%2?'#9d7356':'#a88162')
      b(xx,7.015,zz,4.15,.023,3.8,t.color)
      for(const s of [-1,1]){
        b(xx+s*2.0,7.035,zz,.07,.017,3.67,gold);b(xx,7.035,zz+s*1.83,4.0,.017,.07,gold)
        b(xx,9.56,zz+s*2.12,5.65,.23,.28,wood);b(xx+s*2.7,9.56,zz,.28,.23,4.5,wood)
        for(let j=-5;j<=5;j++){b(xx+j*.48,9.72,zz+s*1.1,.20,.14,2.1,wood);b(xx+j*.48,9.83,zz+s*1.99,.23,.09,.38,snow)}
        for(let j=-4;j<=4;j++){const h=9.39+.015*j*j;b(xx+j*.56,h,zz+s*2.05,.57,.033,.033,dark);b(xx+j*.56,h-.10,zz+s*2.05,.12,.17,.12,j%2?'!#ed939b':'!#ffd28c')}
      }
      lamp(b,xx,9.10,zz,.34)
    }
    for(const p of COMMUNITY_ROOF_POSTS){const xx=x(p.x);b(xx,8.24,p.z,.26,2.56,.26,wood);b(xx,7.11,p.z,.42,.25,.42,dark);b(xx,9.48,p.z,.44,.17,.44,gold)}
    // Patterned observation deck and low decorative border (no obstacles in lift path).
    for(let i=-5;i<=5;i++)for(let j=0;j<3;j++)jewel(b,i*.48,6.975,20.2+j*.64,.22,(i+j)%2?gold:teal)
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
      b(0,2.2,.60,.64,.3,.09,'!#80d8bb')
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
