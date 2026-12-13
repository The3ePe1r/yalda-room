// The same pixel landscape continues beyond the casement.
const {floor:f,sin,cos,PI}=Math
export function night(c,w,h,t,look=0,lunar=null){
 let seed=316
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Work in physical pixels so adjacent tiles share exactly the same edge.
 c.save()
 const m=c.getTransform()||{a:1,d:1,e:0,f:0}
 const X=x=>Math.round(x*m.a+m.e),Y=y=>Math.round(y*m.d+m.f)
 const density=Math.min(m.a,m.d)
 c.resetTransform()
 function box(x,y,a,b,k){
 const left=f(x),top=f(y),px=X(left),py=Y(top)
 c.fillStyle=k;c.fillRect(px,py,X(left+Math.ceil(a))-px,Y(top+Math.ceil(b))-py)
 }
 function dot(x,y,k){box(x,y,1,1,k)}
 function halo(x,y,r,k){
 const px=X(x),py=Y(y),size=r*density
 const g=c.createRadialGradient(px,py,0,px,py,size)
 g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(px-size,py-size,size*2,size*2)
 }
 function disc(x,y,r,k){
 for(let j=-r;j<=r;j++){let a=f(Math.sqrt(r*r-j*j));box(x-a,y+j,2*a+1,1,k)}
 }
 const bg=c.createLinearGradient(0,Y(0),0,Y(h*.78))
 ;['#100f4e','#253399','#3459d4','#658ff7','#cb95e2','#ffb77f'].forEach((v,i)=>bg.addColorStop(i/5,v))
 box(0,0,w,h,bg)
 const mx=f(w*(h<160?.648:.756)-look*.03),my=f(h*.242),r=f(Math.min(h*.074,w*.089))
 if(lunar)halo((lunar.x-m.e)/m.a,(lunar.y-m.f)/m.d,lunar.radius*3.9/density,'#ffd9a060')
 else halo(mx,my,r*3.9,'#ffd9a060')
 // Fixed star positions, with independent slow changes in brightness.
 const count=Math.ceil(Math.max(w*1.92,w*h*.009))
 for(let j=0;j<count;j++){
 const x=rnd()*w,y=rnd()*h*.67
 const pulse=.5+.5*sin(rnd()*PI*2+t*(.45+rnd()*1.25))
 const depth=rnd(),bright=j%33===0
 c.globalAlpha=(1-y/h*.87)*(bright?.19+.81*pulse:(.14+.8*depth)*(.24+.76*pulse))
 const px=X(x),py=Y(y),size=Math.max(1,Math.round(density*(.38+.46*depth)))
 if(bright){
 halo(x,y,4+depth*5,'#b5e5ff83')
 const ray=Math.max(1,Math.round(density)),line=Math.max(1,Math.round(density*.36))
 c.fillStyle='#c7eaff'
 c.fillRect(px-ray,py,ray*2+line,line);c.fillRect(px,py-ray,line,ray*2+line)
 }
 c.fillStyle=j%5?'#e1edff':'#fff2c4';c.fillRect(px,py,size,size)
 }
 c.globalAlpha=1
 seed=417
 // Rasterize the crescent at output resolution, one span per visible arc.
 const radius=lunar?.radius??Math.max(1,Math.round(r*density)),cx=lunar?.x??X(mx),cy=lunar?.y??Y(my)
 const cut=radius*.92,offset=radius*.44
 const moon=c.createLinearGradient(cx-radius,cy+radius,cx,cy-radius)
 moon.addColorStop(0,'#ffb960');moon.addColorStop(.35,'#ffe79d');moon.addColorStop(1,'#fffde6')
 c.fillStyle=moon
 for(let y=-radius;y<radius;y++){
 const v=y+.5,outer=Math.round(Math.sqrt(radius*radius-v*v))
 const half=Math.sqrt(Math.max(0,cut*cut-(v+radius*.31)**2))
 const left=Math.min(outer,Math.round(offset-half)),right=Math.max(-outer,Math.round(offset+half))
 if(left>-outer)c.fillRect(cx-outer,cy+y,outer+left,1)
 if(right<outer)c.fillRect(cx+right,cy+y,outer-right,1)
 }
 for(let i=0;i<13;i++){
 let x=((rnd()*(w+125)+t*(.55+i%3*.42))%(w+125))-64,y=h*(.34+rnd()*.3)
 for(let j=0;j<8;j++){
 let a=x+rnd()*46,b=y-f(rnd()*5)
 box(a,b,13+rnd()*25,2,'#ffe9fc32');box(a+5,b-1,12,1,'#dddfff47')
 }
 }
 const shot=(t+1.6)%12
 if(shot<2.1)for(let i=0;i<28;i++){
 let x=w*.68-shot*60+i,y=h*.07+shot*23-i*.38
 c.globalAlpha=Math.min(1,shot*4,(2.1-shot)*3)*(1-i/28)
 box(x,y,2,1,'#fffada')
 }
 c.globalAlpha=1
 // Snowfields and ridgelines
 for(let l=0;l<2;l++){
 let start=-75
 while(start<w+80){
 let size=24+rnd()*58,peak=h*(.53+.12*l+.12*rnd())
 for(let i=-f(size)-55;i<=size+55;i++){
 let y=peak+Math.abs(i)*.63+sin(i*.33)*2+sin(i*.9)*.8
 let x=start+i-look*.055
 box(x,y,1,h,l?'#344297':i>0?'#6876cd':'#5856ac')
 if(!l)box(x,y,1,Math.max(1,(size*.21-Math.abs(i)*.46)+sin(i*.5)*3),i>0?'#e7eaff':'#9ab4ff')
 }
 start+=size*.96
 }
 }
 // Stagger the skyline independently of the animated stars and clouds.
 seed=167
 const walls=[['#414994','#5159ab','#45408d'],['#303478','#3c3478','#283679'],['#211f58','#312355','#192059']]
 for(let l=0;l<3;l++){
 let start=-68,lastDome=-180
 box(0,h*(.727+l*.105),w,h,walls[l][0])
 const snow=['#bebef6','#dfe7ff','#f4faff'][l]
 while(start<w+55){
 const x=f(start-look*(.08+l*.036)),width=11+l*6+f(rnd()*(14+l*9))
 const y=f(h*(.713+l*.105)-(rnd()-.31)*Math.min(h*.122,16+l*14))
 const wall=walls[l][f(rnd()*3)],roof=rnd(),cx=x+f(width/2)
 box(x,y,width,h,wall)
 box(x+width-f(width*.21),y,f(width*.21),h,'#10114370')
 if(roof<.12&&x-lastDome>115&&width>=21){
 lastDome=x
 const a=f(Math.min(width*.4,16))
 for(let i=-a;i<=a;i++){
 const u=f(Math.sqrt(a*a-i*i)*.86)
 box(cx+i,y-u,1,u+1,i<0?'#37769f':'#244583')
 if(i%5===0)box(cx+i,y-u,1,u+1,'#669bc2')
 box(cx+i,y-u-1,1,2+(i<0?1:0),snow)
 }
 box(cx,y-f(a*.86)-7,1,7,'#ffb54d');disc(cx,y-f(a*.86)-6,1,'#ffe788')
 }else{
 const pitch=roof>.62?.26+rnd()*.36:0
 if(rnd()<.48){
 const chimney=x+f(width*(.15+.52*rnd())),top=y-f(width*pitch*.5)-4-f(rnd()*7)
 box(chimney,top,4,y-top,wall);box(chimney-1,top-1,6,2,snow)
 if(l===2)for(let i=0;i<8;i++){
 const p=(i*3+t*4)%24
 box(chimney+sin(i+t)*1.5+p*.29,top-p-2,2+f(p/7),2,'#efffff42')
 }
 }
 if(pitch)for(let i=-1;i<=width;i++){
 const rise=f(Math.min(i+1,width-i)*pitch)
 box(x+i,y-rise,1,rise+1,i<width*.5?'#394280':'#292859')
 box(x+i,y-rise-2,1,3,snow)
 }else{
 box(x-1,y-2,width+2,3,snow)
 for(let i=2;i<width;i+=4)box(x+i,y,1,1+f(rnd()*4),snow)
 }
 }
 box(x,y+1,width,2,'#10134394')
 const ww=2+l+f(rnd()*(l+3)),wh=3+l*2+f(rnd()*5),gap=3+f(rnd()*5)
 const cols=Math.max(1,f((width-2)/(ww+gap)))
 const left=x+f((width-cols*(ww+gap)+gap)/2)
 const arch=rnd()<.38,balcony=l&&rnd()<.3
 for(let row=0;row<2;row++)for(let j=0;j<cols;j++){
 const wx=left+j*(ww+gap),wy=y+5+row*(wh+6)
 box(wx-1,wy-1,ww+2,wh+2,'#161443')
 const lamp=rnd(),warm=lamp>.37?rnd()>.45:false
 // Use world coordinates so a pan cannot switch the lights.
 const phase=start*13+row*19+j*37+l*5
 const lit=lamp>.37
 const toggle=lamp>.29&&lamp<.48&&sin(t*.38+phase)>.68
 if(lit!==toggle){
 halo(wx+ww/2,wy+wh/2,ww+6,'#ff733880')
 box(wx,wy,ww,wh,warm?'#ff8b42':'#e26a47')
 box(wx,wy,ww,f(wh*.62),warm?'#fff39c':'#ffb46b')
 if(ww>4)box(wx+f(ww/2),wy,1,wh,'#893836')
 if(wh>7)box(wx,wy+3,ww,1,'#893836')
 if(arch){dot(wx,wy,wall);dot(wx+ww-1,wy,wall)}
 }
 if(balcony&&!row){
 box(wx-2,wy+wh,ww+4,2,snow)
 for(let k=-1;k<=ww;k+=3)box(wx+k,wy+wh-3,1,3,'#211943')
 }
 }
 const gapWidth=f(rnd()*10)
 if(gapWidth>=7&&l){
 const pine=x+width+f(gapWidth/2),top=y-6-f(rnd()*19)
 for(let i=0;i<42;i++){
 const a=f(i*.2+(i%8)*.49)
 box(pine-a,top+i,2*a+1,1,i%8===7||i%8===6?'#9db5f8':i%8===0?'#495aaf':'#17194c')
 }
 }
 start+=width+gapWidth
 }
 }
 for(let s of [0,1])for(let n=0;n<4;n++){
 let x=(s?w:0)+(s?-1:1)*(n*12+sin(t*.6+n)),y=h*(.59+n*.086)
 for(let j=0;j<8;j++)for(let i=0;i<9;i++){
 let a=1+i*(.48+j*.12),v=y+j*7+i
 box(x-a,v,2*a,1,i<3?'#b4d8ff':i===3?'#5c81dc':'#151454')
 }
 box(x-2,y+55,4,h,'#191447')
 }
 for(let i=0;i<w*.53;i++){
 let y=(rnd()*h+t*(5+i%14))%h,x=rnd()*w+sin(i+t*.45)*5
 const flake=Math.max(1,Math.round(density*(i%9?.65:1.16)))
 c.fillStyle=i%3?'#d3eaffaa':'#fff';c.fillRect(X(x),Y(y),flake,flake)
 }
 c.restore()
}
