import {divan} from './seating.js'
import {pane,wall,pillar,transom,casement,quilt,floorBoards,plants} from './interior.js'
import {night} from './night.js'
const sin=Math.sin,cos=Math.cos,pi=Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
let c,t,seed
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function round(x,y,w,h,k){c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=k;c.fill()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function glow(x,y,r,k){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,'#ff912000');rect(x-r,y-r,2*r,2*r,g)}
function at(x,y,s,fn){c.save();c.translate(x,y);c.scale(s,s);fn();c.restore()}
const gold='#ffc379',cream='#ffebb3'
const atlas=new Map()
function cachedTile(key,x,y,w,h,paint,res=3){
 let tile=atlas.get(key)
 if(!tile){
  let old=c,previous=seed
  tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w*res,h*res):document.createElement('canvas')
  tile.width=w*res;tile.height=h*res
  c=tile.getContext('2d');c.scale(res,res);c.translate(-x,-y);seed=711
  paint();c=old;seed=previous;atlas.set(key,tile)
 }
 return tile
}
function layer(key,x,y,w,h,paint,res=3){
 c.drawImage(cachedTile(key,x,y,w,h,paint,res),x,y,w,h)
}
let items,tableArt
export function setItems(image,table){items=image;tableArt=table;atlas.clear()}

// Cache the alpha outline once per sprite. The tint fades from the base to
// the far end of the cast shadow, leaving the wood and weave visible.
function cast(key,draw,x,y,size,dx,dy,strength,softness=1){
 c.save()
 c.translate(x,y)
 c.imageSmoothingEnabled=true
 const alpha=c.globalAlpha
 for(const [offset,weight] of [[-1,.24],[1,.24],[0,.6]]){
 c.save()
 c.globalAlpha=alpha*strength*weight
 c.transform(1,0,-(dx+offset*softness)/size,-(dy+offset*softness*.35)/size,0,0)
 layer('shade'+key,-size/2,-size,size,size,()=>{
 draw()
 c.globalCompositeOperation='source-in'
 rect(-size/2,-size,size,size,grad(-size,size,'#471c3428','#38132c9c','#260f22ee'))
 },3)
 c.restore()
 }
 c.restore()
}
function itemShade(n,x,y,size,dx,dy,strength){
 cast('item'+n,()=>item(n,0,0,size),x,y,size,dx,dy,strength,2)
}
function quiltShade(cloth){
 // Trace the actual stepped hem, including its folds and the opening.
 layer('hem',-127,27,254,51,()=>{

 for(let j=12;j>0;j--){
 c.globalAlpha=.016+(12-j)*.008
 c.drawImage(cloth,-120-j*.36,-23+j*.68,240,91)
 }
 c.globalAlpha=1
 c.globalCompositeOperation='source-in'
 rect(-127,27,254,51,'#200c24')
 },2)
}
function detail(n,x,y,size,flicker){
 if(!tableArt){item([23,24,21,22,26][n],x,y,size);return}
 const d=c
 d.save()
 d.imageSmoothingEnabled=true
 d.imageSmoothingQuality='high'
 if(n===4){
 const split=87,k=size/256
 d.drawImage(tableArt,256,256+split,256,256-split,x-size/2,y-size+split*k,size,(256-split)*k)
 d.translate(x-size/2,y-size+split*k)
 d.transform(1,0,flicker*.15,1+flicker*.12,0,0)
 d.drawImage(tableArt,256,256,256,split,0,-split*k,size,split*k)
 }else d.drawImage(tableArt,n%3*256,Math.floor(n/3)*256,256,256,x-size/2,y-size,size,size)
 d.restore()
}
function item(n,x,y,size,stretch=1){
 const width=Math.round(size),height=Math.round(size*stretch)
 const base=Math.round(y),left=Math.round(x-width/2)
 c.save()
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(items,n%6*128,Math.floor(n/6)*128,128,128,left,base-height,width,height)
 c.restore()
}
const bay=258
export function catReaction(elapsed){
 const smooth=x=>{const p=clamp(x,0,1);return p*p*(3-2*p)}
 const pulse=(center,width)=>smooth(1-Math.abs(elapsed-center)/width)
 return {
 eye:smooth(elapsed/.24)*smooth((2.65-elapsed)/.65)*(1-.9*pulse(1.74,.13)),
 twitch:1.55*pulse(.84,.24)+.84*pulse(1.25,.17)
 }
}
function sleepingCat(wakeAt){
 const elapsed=t-wakeAt,breath=1+.016*sin(t*1.65)
 const {eye,twitch}=catReaction(elapsed)
 c.save();c.translate(-26,62);c.scale(53/128,53*breath/128);c.translate(0,-128)
 // Move just the ear tip above the forehead, pivoting at its base.
 const draw=()=>c.drawImage(items,256,384,128,128,0,0,128,128)
 if(twitch){
 c.save();c.beginPath();c.rect(0,0,128,128);c.rect(0,65,21,24);c.clip('evenodd');draw();c.restore()
 c.save();c.translate(15,89);c.rotate(-.27*twitch);c.translate(-15,-89)
 c.beginPath();c.rect(0,65,21,25);c.clip();draw();c.restore()
 }else draw()
 if(eye>0)for(const [x,y,a] of [[30,104,.21],[51,99,-.58]]){
 c.save();c.translate(x,y);c.rotate(a);c.scale(1,eye)
 round(0,0,6,3.8,'#421d18');round(0,.4,4.6,2.7,'#a5ad59')
 round(0,0,2.3,3.1,'#23141e');round(-1,-1,1,1,'#fff1c1');c.restore()
 }
 c.restore()
}
function korsi(wakeAt,theme){
 const cloth=cachedTile('cloth'+theme,-120,-23,240,91,()=>quilt(c,theme),1)
 // The recessed space behind the cat receives little direct light.
 rect(-39,30,78,35,grad(30,35,'#221023e0','#2b1023ac','#310e2100'))
 quiltShade(cloth)
 // Amber reflected from inside the quilt, with a much softer spill on the rug.
 const heat=.94+.04*sin(t*1.6)+.02*sin(t*3.1)
 c.save()
 c.globalAlpha=heat
 c.translate(0,49);c.scale(1.45,.91)
 glow(0,0,36,'#fa5318db')
 glow(-14,0,14,'#ffb23fc9');glow(14,0,14,'#ffb23fc9')
 c.restore()
 c.drawImage(cloth,-120,-23,240,91)
 c.save();c.beginPath();c.rect(-120,-3,240,73);c.clip()
 glow(49,9,65,'#fa772122')
 glow(-19,48,38,'#f6772617')
 c.restore()
 itemShade(20,0,60.5,53,-10,8,.43)
 itemShade(20,0,61,53,-2,3,.65)
 sleepingCat(wakeAt)
 c.save();c.translate(0,59);c.scale(1,.46);c.globalAlpha=heat
 glow(0,0,49,'#ff651334')
 c.restore()
 const flicker=.55*sin(t*6.2)+.32*sin(t*13)+.13*sin(t*19.4)
 glow(65,-31,23+flicker*4,'#ffac4545')
 const dishes=[[0,-64,-11,37],[2,-3,-12,39],[4,69,-11,26],[1,-34,-7,22],[3,37,-8,35]]
 c.save()
 c.beginPath();c.rect(-85,-17,170,14);c.clip()
 for(const [n,x,y,size] of dishes){
 const dx=n===4?3:n===0?8:-(6+(69-x)*.065)+flicker*.9
 const dy=n===4?2:4.7+flicker*.35
 const draw=()=>detail(n,0,0,size,0)
 cast('dish'+n,draw,x,y+1,size,dx,dy,.55,2)
 cast('dish'+n,draw,x,y+1,size,dx*.14,1.35,.58,.5)
 }
 c.restore()
 for(const [n,x,y,size] of dishes)detail(n,x,y+1,size,flicker)
 steam()
}
// A travelling wave bends each plume as it rises; density fades at the tip.
function steam(){
 c.save()
 c.translate(-34,-26)
 for(let i=0;i<3;i++){
 const clock=t*(1.85+i*.16)+i*2.15
 const height=21+3*sin(clock*.65)+i*2
 const path=new Path2D()
 for(let j=0;j<=32;j++){
 const u=j/32
 const x=(i-1)*1.95+(1+u*2)*sin(u*8-clock)*u+u*u*3*sin(t*.74+i*.62)
 if(j===0)path.moveTo(x,0)
 else path.lineTo(x,-u*height)
 }
 c.strokeStyle=grad(-height,height,'#fffae600','#fff2dd48','#fff2ddad','#fff6d929')
 c.lineCap='round'
 const strength=.48+.16*sin(clock)
 c.globalAlpha=strength*.26;c.lineWidth=2.3;c.stroke(path)
 c.globalAlpha=strength;c.lineWidth=.64;c.stroke(path)
 }
 c.restore()
}
export function lanternMotion(time,index){
 const phase=time*(1.57+.09*cos(index*4))+index*2.35
 const swing=sin(phase)*(.054+.017*sin(time*.61+index))+.011*sin(phase*1.83+.8)
 return {swing,tilt:-swing*.52+.017*sin(phase-.85),pulse:.65*sin(time*3.1+index)+.35*sin(time*6.8+index*2)}
}
function pendant(index){
 const {swing,tilt,pulse}=lanternMotion(t,index)
 c.save()
 c.translate(0,18);c.rotate(swing)
 rect(-.75,0,1.5,50,'#321a28')
 for(let j=1;j<49;j+=4){
 rect(-1,j,2,2.7,'#65372c');rect(-.75,j,.8,2,'#d69451')
 }
 c.translate(0,49);c.rotate(tilt)
 glow(0,24,76+pulse*4,'#ff853669')
 item(3,0,41,43)
 glow(0,26,26+pulse*2.6,'#ffb43163')
 c.restore()
 rect(-3,16,6,3,'#562a31');rect(-2,17,4,1,'#e1a355')
}
function gift(n,pos,col,lift){
 const direction=pos?Math.sign(pos):col<2?1:-1
 const fade=1-lift/22
 // The projected silhouette stays on the ledge as a gift drops.
 c.save()
 c.beginPath();c.rect(-19,-35,38,37);c.clip()
 if(pos)itemShade(n,direction*(2+lift*.2),-lift*.65,31,direction*6,-23,.45*fade)
 itemShade(n,direction*lift*.15,0,31,direction*4,2,.66*fade)
 c.restore()
 item(n,0,-lift,31)
}
export function icon(canvas,n){
 c=canvas.getContext('2d');c.clearRect(0,0,80,80)
 item(n,40,77,74)
}
export function point(n){return {pos:n<12?1:n<16?0:-1-Math.floor((n-16)/12),row:n<12?Math.floor(n/4):n<16?0:Math.floor((n-16)%12/4),col:n%4}}
// A single backing store for every layer. Bound fill rate on large monitors.
export function frameSize(width,height,dpr=1){
 const scale=Math.min(dpr,4096/Math.max(width,height),Math.sqrt(4194304/(width*height)))
 return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))]
}
// Keep the distant buildings and horizon independent of device density.
export function skySize(width,height){
 const aspect=width/height,h=Math.max(380,Math.round(210/aspect))
 return [Math.round(aspect*h),h]
}
// Both views use the same screen-space crescent throughout the dissolve.
function skyFrame(ctx,W,H,time,lunar){
 const [w,h]=skySize(W,H)
 ctx.save();ctx.scale(W/w,H/h)
 night(ctx,w,h,time,0,lunar)
 ctx.restore()
}
let skyBuffer
export function composition(w,h){
 const portrait=clamp((1.12-w/h)/.55,0,1)
 return {anchor:.493-.048*portrait,table:1.13-.14*portrait}
}
export function render(ctx,W,H,a,game,time){
 c=ctx;t=time;seed=77
 const base=Math.min(H/350,W/206)*(1+a.z*.5)
 const fill=Math.max(W/(pane.width-4),H/(pane.height-6))
 const u=base+(fill-base)*a.open
 const {anchor,table}=composition(W,H)
 const center=(pane.top+pane.bottom)/2
 const X=Math.round(W/2-a.x*u)
 const Y=Math.round((H*anchor-(168-a.z*21)*base)*(1-a.open)+(H/2-center*fill)*a.open)
 const [sw,sh]=skySize(W,H)
 const phase=clamp((a.open-.36)/.64,0,1)
 const blend=phase*phase*(3-2*phase)
 const mix=(v,w)=>Math.round(v+(w-v)*blend)
 const lunar=blend?{
 x:mix(X+25*u,Math.floor(sw*.756)*W/sw),
 y:mix(Y+89*u,Math.floor(sh*.242)*H/sh),
 radius:mix(10*u,Math.floor(Math.min(sh*.074,sw*.089))*Math.min(W/sw,H/sh))
 }:null
 const theme=game.theme??0
 const hits=[]
 function hit(n,x,y,r){hits.push({n,x:X+x*u,y:Y+y*u,r:r*u})}
 c.save();c.translate(X,Y);c.scale(u,u)
 c.imageSmoothingEnabled=false
 const visible=j=>Math.abs(j*bay-a.x)<W/u/2+131
 const width=W/u+1000+game.extra*bay
 rect(-width,-500,width*2,1200,grad(0,320,'#211832','#4d2a41','#2a142c'))
 for(let j=-1-game.extra;j<=1;j++)if(visible(j)){
 at(j*bay,0,1,()=>{
 layer((j===0?'center':'shelf')+theme,-129,-95,258,345,()=>wall(c,j===0,theme),1)
 layer('floor'+theme,-129,250,258,235,()=>at(0,250,1,()=>floorBoards(c,theme)),1)
 if(j===0){
 for(const side of [-1,1])glow(side*123,108,109,'#ff802524')
 glow(51,235,105,'#f77a2524')
 }else glow(0,148,132,'#f97a2016')
 })
 }
 // One structural post per shared bay joint, crossing the wall/floor seam.
 for(let j=-1-game.extra;j<=0;j++){
 const axis=(j+.5)*bay
 if(Math.abs(axis-a.x)<W/u/2+40)
 at(axis,0,1,()=>layer('pillar',-40,20,80,245,()=>pillar(c),2))
 }
 if(visible(0)){
 layer("transom",-100,35,200,21,()=>transom(c),3)
 casement(c,a.x,t,a.leaves??Math.min(1,a.open*1.35),lunar)
 for(const s of [-1,1])glow(s*88,143,49,'#705ef827')
 for(let s of [-1,1])plants(c,s,t)
 }
 for(let v=-1-game.extra;v<=0;v++)if(Math.abs((v+.5)*bay-a.x)<W/u/2+90)at(v*bay+bay/2,0,1,()=>{
 pendant(v)
 })
 const bySlot=new Map(game.gifts.map(g=>[g.slot,g]))
 for(let n=0;n<28+game.extra*12;n++){
 let {pos,row,col}=point(n),x=pos*bay+(col-1.5)*(pos?37:41),y=pos?111+48*row:196
 let g=bySlot.get(n)
 if(Math.abs(x-a.x)>W/u/2+20)continue
 if(g||game.placing){
 if(!g||game.slot===n){glow(x,y-17,25,'#ffc23988');c.strokeStyle=gold;c.lineWidth=1;c.setLineDash([3,2]);c.strokeRect(x-16,y-34,32,34);c.setLineDash([])}
 if(g||game.slot===n)at(x,y,.94,()=>{
 const k=g?g.kind:game.kind
 const p=game.landing?.slot===n?clamp((time-game.landing.start)/.6,0,1):1
 const lift=p<.65?17*(1-(p/.65)**2):2.1*sin(pi*(p-.65)/.35)
 if(p<1)c.globalAlpha=Math.min(1,p*6)
 const hover=g?a.hover?.get(n)??0:0
 if(hover){
 c.save();c.globalAlpha*=hover;glow(0,-16,24,'#ffb05268');c.restore()
 }
 gift(k,pos,col,lift+hover*2.5)
 })
 else{rect(x-5,y-18,10,2,cream);rect(x-1,y-22,2,10,cream)}
 hit(n,x,y-17,18)
 }}
 // Lock the divans to the floor. Only the shared camera transform applies.
 for(const side of [-1,1]){
 const inset=clamp((1.05-W/H)/.44,0,1)
 const seatX=side*(211+39*inset)
 if(Math.abs(seatX-a.x)>W/u/2+88)continue
 at(seatX,219,1,()=>{
 c.scale(-side,1)
 const seat=cachedTile('divan',-70,0,140,96,()=>{c.translate(-67,0);divan(c)},1)
 for(let i=1;i<=6;i++){
 c.globalAlpha=.16-i*.018
 c.drawImage(seat,-70-i, i,140,96)
 }
 c.globalAlpha=1
 c.drawImage(seat,-70,0,140,96)
 glow(45,50,45,'#f77d2622')
 })
 }
 const ty=240,scale=table
 at(0,ty,scale,()=>korsi(a.wakeAt??-Infinity,theme))
 // Match the visible body in the lower half of the padded cat sprite.
 const cat={x:X,y:Y+(ty+47*scale)*u,rx:28*scale*u,ry:17*scale*u}
 c.restore()
 seed=123
 for(let j=0;j<55;j++){let px=(rand()*W+W+sin(t*.6+j)*6-a.x*.23)%W;rect(px,(rand()*H+H-(t*4)%H)%H,1,1,'#ffdc8744')}
 const vignette=c.createRadialGradient(W/2,H*.45,H*.22,W/2,H*.48,Math.hypot(W,H)*.56)
 vignette.addColorStop(0,'#10062500');vignette.addColorStop(1,'#09061962');rect(0,0,W,H,vignette)

 // Composite the distant landscape through the open frame. At full
 // coverage this is exactly the image used by the interactive night view.
 if(blend===1)skyFrame(c,W,H,t)
 else if(blend>0){
 if(!skyBuffer)skyBuffer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas')
 if(skyBuffer.width!==W||skyBuffer.height!==H){skyBuffer.width=W;skyBuffer.height=H}
 skyFrame(skyBuffer.getContext('2d'),W,H,t,lunar)
 c.save();c.beginPath()
 const edge=3*(1-blend)
 c.rect(X+(pane.left+edge)*u,Y+pane.top*u,(pane.width-2*edge)*u,(pane.height+1)*u)
 c.clip();c.globalAlpha=blend;c.drawImage(skyBuffer,0,0);c.restore()
 }
 return {hits,cat,window:[X+pane.left*u,Y+pane.top*u,X+pane.right*u,Y+pane.bottom*u]}
}
// Fixed stops. Keep the outside edge of each end wall inside the viewport.
export function stopPose(pos,extra,w,h){
 const index=clamp(Math.round(pos),-1-extra,1)
 const z=index===0?0:clamp((w/h-.65)*.7+.23,.23,.51)
 const half=w/(2*Math.min(h/350,w/206)*(1+z*.5))
 const margin=clamp(half-126,0,222)
 return {index,x:index*bay-(index===1?margin:index===-1-extra?-margin:0),z}
}
export function windowMotion(ms){
 const ease=p=>{const x=clamp(p,0,1);return x*x*(3-2*x)}
 return {leaves:ease(ms/950),open:ease((ms-320)/1380)}
}
export function play(canvas,get,select){
 let openedAt=null,returnAt=null,queuedStop=null
 const ctx=canvas.getContext('2d',{alpha:false})
 let pose={x:0,z:0,open:0},index=0,drag=null,frame,layout,prev=0,opening=false,transition=null,swipeAt=-Infinity
 function go(pos){
 if(pose.open>0&&!opening){queuedStop=pos;return}
 const target=stopPose(pos,get().extra,canvas.width,canvas.height)
 index=target.index
 get().onStop?.(index)
 transition={start:prev,from:{...pose},target,duration:Math.min(1500,540+Math.abs(pose.x-target.x)*.8)}
 }
 function walk(d){
 if(opening||returnAt!==null||get().modal||get().sky)return
 const dest=clamp(index+d,-1-get().extra,1)
 if(dest!==index)go(dest)
 }
 function down(e){
 if(e.repeat||get().modal||get().sky)return
 if(['KeyD','ArrowRight'].includes(e.code))walk(1)
 if(['KeyA','ArrowLeft'].includes(e.code))walk(-1)
 if(['KeyW','KeyS','Home','ArrowUp','ArrowDown'].includes(e.code)&&!opening)go(0)
 }
 window.addEventListener('keydown',down)
 const hover=pose.hover=new Map()
 let pointer=null
 canvas.onpointermove=e=>{pointer=e.pointerType==='touch'?null:{x:e.clientX,y:e.clientY}}
 canvas.onpointerleave=()=>{pointer=null}
 function updateHover(game,dt){
 let slot
 if(pointer&&layout&&!drag&&!game.modal&&!game.placing&&!opening&&!transition&&returnAt===null){
 const b=canvas.getBoundingClientRect()
 const x=(pointer.x-b.left)*canvas.width/b.width,y=(pointer.y-b.top)*canvas.height/b.height
 slot=layout.hits.find(h=>Math.abs(h.x-x)<h.r&&Math.abs(h.y-y)<h.r)?.n
 }
 if(canvas.style)canvas.style.cursor=slot==null?'':'pointer'
 if(slot!=null&&!hover.has(slot))hover.set(slot,0)
 const step=game.quiet?1:Math.min(1,dt/150)
 for(const [n,v] of hover){
 const next=clamp(v+(n===slot?step:-step),0,1)
 if(next)hover.set(n,next);else hover.delete(n)
 }
 }
 canvas.onpointerdown=e=>{
 if(opening||returnAt!==null||drag||e.button>0)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
 canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null
 if(!layout||opening)return
 if(Math.abs(dx)>=clamp(canvas.getBoundingClientRect().width*.065,24,64)&&Math.abs(dx)>Math.abs(dy))return walk(dx<0?1:-1)
 if(Math.hypot(dx,dy)>8||transition)return
 const bounds=canvas.getBoundingClientRect()
 const px=(e.clientX-bounds.left)*canvas.width/bounds.width,py=(e.clientY-bounds.top)*canvas.height/bounds.height
 const cat=layout.cat
 if(Math.abs(px-cat.x)<=cat.rx&&Math.abs(py-cat.y)<=cat.ry){
 if(prev/1000-(pose.wakeAt??-Infinity)>=2.65)pose.wakeAt=prev/1000
 return
 }
 const hit=layout.hits.find(h=>Math.abs(h.x-px)<h.r&&Math.abs(h.y-py)<h.r)
 if(hit)return select(hit.n)
 const [l,h,r,b]=layout.window
 if(px>l&&px<r&&py>h&&py<b)select(null)
 }
 // Use absolute destinations so repeated wheel ticks cannot overshoot.
 const surface=canvas.parentElement||canvas
 function wheel(e){
 if(e.ctrlKey||e.metaKey||drag||opening||returnAt!==null||get().modal||get().sky)return
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){
 const now=performance.now()
 if(Math.abs(e.deltaX)>6&&now-swipeAt>220)walk(Math.sign(e.deltaX))
 swipeAt=now
 return
 }
 if(!e.deltaY)return
 const {left,width}=canvas.getBoundingClientRect()
 const target=e.deltaY>0?0:e.clientX<left+width/2?-1:1
 if(target!==index)go(target)
 }
 surface.addEventListener('wheel',wheel,{passive:true})
 function tick(ms){
 frame=requestAnimationFrame(tick)
 if(ms-prev<31)return
 const game=get()
 const {width,height}=canvas.getBoundingClientRect()
 if(!width||!height)return
 const [W,H]=frameSize(width,height,window.devicePixelRatio||1)
 if(canvas.width!==W||canvas.height!==H){
 canvas.width=W;canvas.height=H
 if(!transition)Object.assign(pose,stopPose(index,game.extra,W,H))
 }
 if(game.sky){
 prev=ms
 skyFrame(ctx,W,H,ms/1000)
 return
 }
 if(!opening&&pose.open===1&&returnAt===null)returnAt=ms
 if(returnAt!==null){
 const remaining=Math.max(0,1700-(ms-returnAt)*1.3)
 Object.assign(pose,windowMotion(remaining))
 if(remaining<650)canvas.classList?.remove('departing')
 if(!remaining){
 returnAt=null
 if(queuedStop!==null){const pos=queuedStop;queuedStop=null;go(pos)}
 }
 }
 if(transition){
 const {start,duration,from,target}=transition
 const p=clamp((ms-start)/duration,0,1),v=p*p*(3-2*p)
 pose.x=from.x+(target.x-from.x)*v
 pose.z=from.z+(target.z-from.z)*v

 if(p===1)transition=null
 }
 if(opening&&!transition){
 if(!openedAt){
 openedAt={time:ms,open:pose.open,leaves:pose.leaves||0}
 game.creak?.()
 }
 const motion=windowMotion(ms-openedAt.time)
 pose.leaves=openedAt.leaves+(1-openedAt.leaves)*motion.leaves
 pose.open=openedAt.open+(1-openedAt.open)*motion.open
 }
 updateHover(game,ms-prev)
 prev=ms
 layout=render(ctx,W,H,pose,game,ms/1000)
 if(opening&&openedAt&&ms-openedAt.time>=1700){opening=false;openedAt=null;game.show()}
 }
 frame=requestAnimationFrame(tick)
 return {go,walk,open(){if(opening||returnAt!==null)return;canvas.classList?.add("departing");opening=true;drag=null;if(index!==0||transition)go(0)},destroy(){surface.removeEventListener('wheel',wheel);cancelAnimationFrame(frame);window.removeEventListener('keydown',down)}}
}
