import {night} from './night.js'

// All coordinates here are pixels in the same world space as the skyline.
export const pane=Object.freeze({left:-86,right:86,top:56,bottom:196,width:172,height:140})
const {floor:f,round:r,sin,abs}=Math
const ink='#201635',edge='#482338',walnut='#79393a',honey='#c47247',lit='#f5b667',oat='#ffe3a2',petrol='#185269'
function pen(c){
 function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(r(x),r(y),r(w),r(h))}
 function jewel(x,y,n,k){
 for(let j=-n;j<=n;j++){let dx=n-abs(j);box(x-dx,y+j,dx*2+1,1,k)}
 }
 function beam(x,y,w,h){
 box(x-1,y-1,w+2,h+3,ink)
 box(x,y,w,h,edge)
 box(x,y,w,h-2,walnut)
 box(x+1,y,w-2,2,honey)
 box(x+2,y,w-4,1,lit)
 for(let i=3;i<w-8;i+=17)box(x+i,y+3+i%2,4+i%5,1,'#4823357f')
 }
 function post(x,y,w,h){
 box(x-1,y,w+2,h,ink);box(x,y,w,h,edge);box(x+1,y,w-3,h,walnut)
 box(x+2,y,2,h,honey);box(x+w-4,y,1,h,'#994944')
 for(let j=8;j<h-10;j+=14)box(x+4+j%3,y+j,1,7,edge)
 }
 function stripe(x,y,w){
 // Stepped tulips and paired leaves woven into the shelf rail.
 box(x,y-1,w,10,'#231b32')
 box(x,y,w,8,'#14364a')
 for(let j=-5;j<=5;j++){
 const m=x+w/2+j*16
 const [light,mid,shade]=j%2?['#ffd284','#dd813d','#944036']:['#ff9372','#cc394b','#842447']
 for(const d of [-1,1]){
 const dot=(i,k,color)=>box(m+d*i,y+k,1,1,color)
 dot(2,1,mid); dot(2,2,shade);dot(1,2,light);dot(1,3,mid);dot(1,4,shade)
 for(let i=0;i<4;i++){
 dot(2+i,6-i,'#23818a');dot(3+i,6-i,'#15586c')
 }
 dot(5,3,'#60bfaf');dot(4,4,'#44a79d')
 }
 box(m,y+1,1,3,mid);box(m,y+2,1,1,light)
 box(m,y+4,1,1,shade);box(m,y+5,1,2,'#d39251')
 if(j<5)box(m+8,y+4,1,1,'#e1a15e')
 }
 }
 return {box,jewel,beam,post,stripe}
}
const palettes=[
 {wall:['#1b183c','#393466','#584168','#9b5659','#583047'],rug:['#752237','#92293b','#5e1c38'],folds:['#771331','#ae1f3a','#d7383f','#b61f32','#761535','#94152e']},
 {wall:['#101f36','#194652','#246566','#427e73','#294452'],rug:['#164452','#207078','#173448'],folds:['#103347','#165368','#278281','#1b676e','#103847','#194659']},
 {wall:['#161838','#303369','#424c92','#68639a','#363054'],rug:['#302a64','#514191','#261e51'],folds:['#29205a','#443886','#6861b2','#494293','#251c53','#392967']},
 {wall:['#2d1933','#683338','#914638','#b96c40','#763b33'],rug:['#833926','#b45430','#652438'],folds:['#7a2430','#b44b25','#d97b32','#b8542c','#80232b','#943122']}
]
export function wall(c,isWindow,theme=0){
 const {box,beam,post,stripe,jewel}=pen(c)
 const g=c.createLinearGradient(0,0,0,250)
 palettes[theme].wall.forEach((k,i)=>g.addColorStop(i/4,k))
 box(-129,-95,258,345,g)
 let s=19
 function rnd(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 for(let i=0;i<1150;i++)box(rnd()*258-129,rnd()*240,1+rnd()*3,1,i%2?'#fad08011':'#160c2a22')
 for(let x=-129;x<129;x+=18){
 box(x,203,18,47,edge);box(x+1,203,15,44,'#62303c');box(x+2,203,1,42,'#9b4540')
 }
 beam(-129,199,258,6);beam(-129,242,258,8)

 // Receding ceiling rafters
 for(let y=-85;y<25;y+=15){box(-129,y,258,14,'#2d1e39');box(-129,y,258,3,'#4e2a41')}
 beam(-129,13,258,10)
 if(isWindow){
 // Wide window with a carved transom, deep jambs and a projecting sill.
 box(-99,39,198,177,'#160d2880')
 for(const m of [-1,1]){
 c.save();c.scale(m,1)
 box(86,44,12,152,ink)
 box(87,45,10,150,'#5a2830')
 box(89,45,7,150,'#9a4935')
 box(89,45,1,150,'#d78449')
 box(94,45,1,150,'#713031')
 box(96,45,1,150,'#ba6038')
 for(let j=0;j<10;j++){
 const y=58+j*13
 box(90+j%3,y,1,5+j%6,'#7c3730')
 box(91+j%3,y+3,1,4,'#b65b38')
 }
 for(const y of [55,188]){
 box(86,y,12,6,edge);box(87,y+1,10,3,walnut)
 box(87,y+1,10,1,honey);jewel(92,y+2,1,lit)
 }
 c.restore()
 }
 }else{
 // Recessed walnut niches with stepped corners and brass joinery.
 box(-97,46,194,183,'#190e285e')
 box(-93,44,186,178,ink)
 for(const y of [111,159,207]){
 const top=y-41
 const recess=c.createLinearGradient(0,top,0,y)
 ;['#23162e','#402037','#54293a','#6b3539'].forEach((v,i)=>recess.addColorStop(i/3,v))
 box(-78,top-5,156,46,recess)
 for(let x=-74;x<76;x+=15){
 box(x,top,1,39,'#230f252d');box(x+1,top,1,39,'#f1a36512')
 for(let j=0;j<7;j++)box(x+2+rnd()*10,top+rnd()*28,1,3+rnd()*8,'#280f2425')
 }
 for(const d of [-1,1]){
 c.save();c.scale(d,1)
 for(let i=0;i<8;i++)box(68+i,top,1,40,'rgba(24,10,32,'+(i*.055)+')')
 // Small stepped corbels under the lip, clear of the gift silhouettes.
 for(let i=0;i<5;i++){
 const j=64+[0,4,7,9,10][i]
 box(j,top-1+i*2,78-j,3,ink)
 box(j+1,top-1+i*2,77-j,2,i%2?walnut:'#9c4933')
 box(j+1,top-1+i*2,1,1,honey)
 }
 c.restore()
 }
 for(let i=0;i<4;i++)box(-76-i,y-4+i,152+i*2,1,['#713339','#874237','#9d503b','#b46340'][i])
 }
 for(const d of [-1,1]){
 c.save();c.scale(d,1)
 box(76,51,16,164,ink);box(77,51,14,164,'#5a2830')
 box(79,51,10,164,'#984835');box(79,51,1,164,'#db8146')
 box(88,51,1,164,'#bc623a');box(86,51,1,164,'#713031')
 for(let y=68;y<204;y+=12){
 box(81+y%5,y,1,7,'#713031');box(82+y%5,y+2,1,4,'#ba6038')
 }
 for(const y of [63,111,159,207]){
 box(76,y-1,16,9,ink);box(77,y,14,7,'#853b30')
 box(78,y,12,1,honey);jewel(84,y+3,2,'#d78945');box(84,y+3,1,1,oat)
 }
 box(78,223,13,4,ink);box(79,223,11,2,walnut)
 box(80,227,9,2,edge)
 c.restore()
 }
 for(const y of [111,159,207]){
 box(-79,y,158,8,ink)
 box(-79,y,158,1,'#efa960');box(-79,y+1,158,2,'#b6653d')
 box(-78,y+3,156,3,'#713130')
 for(let i=0;i<10;i++)box(-76+i*15,y+4,4+i%6,1,'#53232c')
 box(-77,y+6,154,1,'#984631')
 }
 beam(-99,40,198,8);stripe(-88,50,176);beam(-95,59,190,5)
 for(const x of [-92,92]){
 box(x-3,49,7,10,walnut);jewel(x,54,2,lit);box(x,54,1,1,edge)
 }
 beam(-94,215,188,5);beam(-97,220,194,4)
 }
}
// Look along a swinging leaf from its hinge. Rails converge toward the
// receding latch, while the near edge stays seated in the jamb.
function leaf(c,open){
 const {box}=pen(c)
 const angle=open*Math.PI/2, depth=sin(angle)
 const span=r(pane.width/2*Math.cos(angle)/(1+.24*depth))
 const inset=r(14*depth)
 const stile=Math.min(span,Math.max(1,r(4*Math.cos(angle))))
 const thickness=r(3*depth)
 const end=span-stile
 const mid=(pane.top+pane.bottom)/2
 const project=(y,x)=>r(y+(mid-y)*inset*x/(70*span))
 if(span>0){
 // Keep each bevel continuous at fractional camera scales.
 function rail(y,colors){
 c.save()
 c.translate(0,y)
 c.transform(1,(mid-y)*inset/(70*span),0,1-inset/70,0,0)
 box(0,0,span,colors.length,colors.at(-1))
 for(let i=colors.length-2;i>=0;i--)box(0,0,span,i+1,colors[i])
 c.restore()
 }
 rail(56,['#321b2d','#643039','#995036','#492432','#18153088'])
 rail(136,['#391e30','#e29a5b','#a55436','#723434','#412033','#21172d'])
 rail(191,['#381c2a','#bc693f','#7d3b31','#512331','#26172c'])
 // Vertical grain is contained inside the stile, including at grazing angles.
 const height=pane.height-2*inset
 box(end,56+inset,stile,height,'#361c2d')
 if(stile>1)box(end+1,56+inset,stile-1,height,'#874032')
 if(stile>2)box(end+1,56+inset,1,height,'#ca7441')
 if(stile===4){
 for(const y of [65,92,149,173])box(end+2,y,1,7,'#6f302f')
 box(end+3,56+inset,1,height,'#50212b')
 }
 if(thickness)box(span,56+inset,thickness,height,'#311928')
 if(stile>=2&&end>5){
 const y=project(122,end),w=stile-1
 box(end-1,y,w+1,12,'#321929')
 box(end,y+1,w,10,'#91502d')
 box(end,y+2,w,1,lit);box(end,y+8,w,1,lit)
 box(end-1,y+3,w,5,'#da893c')
 box(end-1,y+3,1,4,'#ffe19a')
 }
 }
 // Fixed hinge barrel and warm brass collars.
 box(0,56,3,140,'#38202e')
 box(1,56,1,140,'#9b5039')
 for(const y of [76,163]){
 box(-2,y,5,11,'#321924')
 box(-1,y+1,3,9,'#a55a32')
 box(-1,y+2,1,6,'#edac60')
 for(const j of [1,8])box(-2,y+j,5,1,'#da8e4d')
 }
}
export function casement(c,x,t,open,lunar){
 const {box}=pen(c)
 c.save()
 c.translate(pane.left,pane.top)
 c.beginPath();c.rect(0,0,pane.width,pane.height);c.clip()
 night(c,pane.width,pane.height,t,x,lunar)
 c.restore()
 for(const m of [-1,1]){
 c.save();c.translate(m*pane.width/2,0);c.scale(-m,1)
 leaf(c,open)
 c.restore()
 }
 // One sill supports both leaves and all four gifts.
 box(-100,195,200,10,ink)
 box(-98,195,196,1,'#9e5639')
 box(-99,196,198,1,'#efa960')
 box(-99,197,198,2,'#b6653d')
 box(-99,199,198,4,'#6c2d30')
 box(-98,199,196,1,'#894134')
 for(let j=0;j<12;j++)box(-94+j*16,200+j%2,5+j%6,1,'#502535')
 box(-91,203,182,1,'#a04c35')
 box(-88,205,176,2,'#351c2a')
}
export function floorBoards(c,theme=0){
 const rug=palettes[theme].rug
 const {box,jewel}=pen(c)
 for(let y=0;y<240;y+=14){
 box(-129,y,258,14,ink);box(-129,y,258,12,y%4?'#693242':'#592940')
 box(-129,y,258,1,'#9f544a')
 for(let x=-115+y%49;x<129;x+=78){
 box(x,y,2,12,'#351a32');box(x+5,y+4,19,1,'#853e40');box(x+26,y+7,17,1,'#351a3255')
 }
 }
 box(-129,23,258,108,rug[0])
 for(let y of [23,116]){
 box(-129,y,258,14,'#351834')
 for(let j of [0,3,11,13])box(-129,y+j,258,1,j%2?'#b24a3b':'#d69954')
 for(let x=-122;x<129;x+=13){jewel(x,y+7,3,'#ce693e');jewel(x,y+7,1,'#692137')}
 }
 for(let y=47;y<116;y+=24)for(let x=-123+(y%16===7?12:0);x<129;x+=24){
 jewel(x,y,5,rug[1]);jewel(x,y,3,rug[2]);jewel(x,y,1,'#c96942')
 }
}
export function quilt(c,theme=0){
 const {box,jewel,beam}=pen(c)
 // Stepped weave, weighted folds and an opening in the hem.
 for(let y=0;y<63;y++){
 const w=87+f(28*(y/63)**2)
 for(let x=-w;x<=w;x++){
 const d=abs(x),u=f(d*87/w)
 const hem=62-f(2*sin(d*.18))-f(30*Math.max(0,1-(d/39)**2)**.63)
 if(y>hem)continue
 let color=palettes[theme].folds[f((u+2*sin(y*.08))/5+6)%6]
 const j=abs(y-21)+abs(u%30-15)
 if(j<=11)color=j>9?'#f19549':j>7?'#702335':j>4?'#195169':j>2?'#f7b755':'#ca4030'
 if(j===0)color='#ffe0a2'
 if(j===13&&u%2===0)color='#e77845'
 if(hem-y===7 && u%4===0)color='#f6aa61'
 if(y===7||y===9||hem-y===4)color='#ef964e'
 if(hem-y===2)color='#56142d'
 if(hem-y<2)color='#320e29'
 box(x,y,1,1,color)
 }
 }
 for(let x=-70;x<=70;x+=14)if(abs(x)>36)jewel(x,43,2,'#f47938')
 // One continuous walnut top, widening towards the front lip.
 for(let i=0;i<17;i++){
 const half=81+f(i/2)
 box(-half-1,i-19,half*2+2,1,ink)
 if(i===0)continue
 box(-half,i-19,half*2,1,i===1?'#e1a162':i<5?'#915035':i<11?'#ab6039':'#bd7042')
 box(-half,i-19,1,1,honey)
 box(half-1,i-19,1,1,'#e8a45b')
 for(let j=0;j<4;j++){
 const x=-half+3+(i*53+j*39)%144
 box(x,i-19,4+(i*7+j)%11,1,(i+j)%3?'#71362d3d':'#ffd78d40')
 }
 }
 beam(-89,-2,178,6)
}
export function plants(c,side,t){
 const {box}=pen(c)
 c.save();c.scale(side,1)
 for(let j=0;j<3;j++){
 let x=101+j*5
 for(let y=23;y<54+j*14;y++){
 let dx=r(2*sin(y*.12+j)+sin(t*.72+j)*(y-23)/36)
 box(x+dx,y,1,1,'#36514c')
 if((y+j*2)%9===0){
 let d=y%2?1:-1
 for(let k=0;k<6;k++){
 let w=[2,4,5,5,3,1][k]
 box(x+dx+(d>0?1:-w),y+k,w,1,k<2?'#94af52':k<4?'#488157':'#1f5353')
 }
 }
 }
 }
 c.restore()
}

// The transom has its own fine grid for brass inlay and faceted glass.
export function transom(c){
 const {box,jewel}=pen(c)
 const brass='#cd8749',spark='#ffe2a0',dark='#301a2c'
 const glass=[
 ['#103b54','#136b79','#2aa8aa','#8ce2d2'],
 ['#511635','#982343','#d84651','#fa9072'],
 ['#232458','#344e92','#4687ba','#89cddc'],
 ['#753426','#bc562e','#ea9545','#ffd278']
 ]
 c.save();c.translate(0,35);c.scale(1/3,1/3)
 box(-299,0,598,63,dark)
 box(-297,2,594,23,'#693132')
 box(-296,3,592,3,'#d78445');box(-292,3,584,1,spark)
 box(-294,8,588,2,'#9b4c32')
 box(-293,20,586,2,'#a95736')
 // Fine walnut grain above a spaced row of cut glass lozenges.
 for(let j=0;j<25;j++){
 const x=-285+j*23,y=12+(j*7)%6
 box(x,y,9+j%8,2,'#4e2430')
 box(x+3,y-1,8,1,'#995039')
 }
 box(-276,25,552,36,'#211d36')
 for(let i=-7;i<=7;i++){
 const x=i*36,p=glass[Math.abs(i)%4],n=i===0?5:4
 for(let dy=-n;dy<=n;dy++){
 const span=n-abs(dy)
 for(let dx=-span;dx<=span;dx++){
 const distance=abs(dx)+abs(dy)
 let color=distance===n?p[0]:dy<0?(dx<=0?p[3]:p[2]):dx<0?p[1]:p[2]
 if(distance===1)color=i%2?'#65b9bb':'#e79b47'
 if(!distance)color=spark
 box(x+3*dx-1,42+3*dy,3,3,color)
 }
 }
 if(i<7)box(x+17,42,3,3,'#d59158')
 }
 for(const d of [-1,1]){
 c.save();c.scale(d,1)
 box(272,24,21,37,'#723131');box(274,25,17,34,'#ab5935')
 box(276,26,13,31,dark);box(278,28,9,27,'#803731')
 jewel(282,42,6,brass);jewel(282,42,4,petrol);jewel(282,42,1,spark)
 for(const y of [31,53])jewel(282,y,2,lit)
 c.restore()
 }
 box(-272,60,544,2,brass);box(-268,62,536,1,'#74372f')
 c.restore()
}

// A pegged timber post with shoulders below the beam and a projecting foot.
export function pillar(c){
 const {box,beam}=pen(c)
 for(let i=0;i<6;i++)box(-18+i,24,36-2*i,226,'#210e2314')
 for(const sign of [-1,1]){
 c.save();c.scale(sign,1)
 for(let i=0;i<25;i++){
 const y=42-i
 box(9+i,y,1,9,ink)
 box(9+i,y,1,6,'#733634')
 box(9+i,y+4,1,1,'#b45f3c')
 }
 c.restore()
 }
 // Contact shadow cast over the floorboards.
 for(let i=0;i<6;i++)box(-18-i,251+i,36+2*i,1,'rgba(28,9,24,'+(.50-i*.08)+')')
 box(-11,25,22,222,ink)
 box(-10,26,20,218,'#4e2630')
 box(-8,26,16,215,'#884236')
 box(-8,28,2,214,'#b2603b');box(6,28,2,214,'#682c2c')
 box(-5,35,10,199,'#723131')
 box(-4,36,8,197,'#914332')
 for(let i=0;i<18;i++){
 const y=38+i*10
 box(-3+(i*5)%6,y,1,6+i%5,'#6326347a')
 box(-2+(i*5)%6,y+3,1,4,'#c577403f')
 }
 box(-11,31,22,5,'#200c2060')
 beam(-12,28,24,5);beam(-16,22,32,6)
 beam(-12,229,24,5)
 box(-13,235,26,14,ink);box(-12,235,24,12,'#632a30')
 box(-10,236,20,10,'#914333');box(-8,237,16,8,'#552331')
 box(-7,238,14,6,'#773432')
 beam(-15,246,30,6)
}
