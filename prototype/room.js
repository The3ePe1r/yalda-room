import * as T from './three.module.js'
import {wall,transom,quilt,pillar} from './interior.js'
import {night} from './night.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.03,80)
camera.rotation.order='YXZ'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const atlas=new Image()
atlas.src='/items.webp'
await atlas.decode()
await document.fonts.load('30px title')
function texture(w,h,paint){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  const c=el.getContext('2d')
  c.imageSmoothingEnabled=false
  paint(c)
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=map.minFilter=T.NearestFilter
  return map
}
const tile=(n)=>texture(128,128,c=>c.drawImage(atlas,n%6*128,Math.floor(n/6)*128,128,128,0,0,128,128))
function put(o,x,y,z,parent=scene){
  parent.add(o);o.position.set(x,y,z);return o
}
const group=(...args)=>put(new T.Group(),...args)
function box(x,y,z,w,h,d,color,p){
  return put(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color})),x,y,z,p)
}
function panel(x,y,z,w,h,map,p){
  return put(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map,side:T.DoubleSide,alphaTest:.38
  })),x,y,z,p)
}
function sign(x,y,z,label,p){
  return panel(x,y,z,1.66,.44,texture(240,64,c=>{
    c.fillStyle='#30182a';c.fillRect(0,0,240,64)
    c.strokeStyle='#edb366';c.lineWidth=3;c.strokeRect(4,4,232,56)
    c.fillStyle='#ffe2a1';c.font='34px title';c.textAlign='center';c.fillText(label,120,43)
  }),p)
}
scene.add(new T.HemisphereLight(0xffe6d9,0xc598bc,1.65))
put(new T.PointLight(0xffaf63,16,8),0,2.7,0)
const wood='#894337',dark='#421f32',gold='#e59548',red='#b22e43',blue='#17687a'
scene.background=texture(900,480,c=>night(c,900,480,0,0,{x:486,y:217,radius:14}))
for(const s of [-1,1]){
  const sky=panel(0,2,s*13,36,17,scene.background)
  sky.rotation.y=s===1?Math.PI:0
  panel(s*13,2,0,36,17,scene.background).rotation.y=Math.PI/2
}
const obstacles=[]
function solid(x,z,w,d){obstacles.push([x,z,w/2+.19,d/2+.19])}
box(0,-.18,3,23,.3,22,'#463454')
for(let i=-6;i<=6;i++){
  box(i*.42,-.025,5.6,.4,.04,5,i%2?'#875254':'#774651')
}
for(let i=0;i<24;i++)box(0,-.06,-2.875+i*.25,9,.12,.246,i%3?'#71393a':'#64323c')
box(0,3.55,0,9.5,.22,6.6,dark)
for(let i=-4;i<=4;i++)box(i,3.39,0,.13,.16,6.2,wood)
const wallMap=window=>texture(258,250,c=>{
  c.translate(129,0);wall(c,window)
  if(window){transom(c);c.clearRect(-86,56,172,140)}
})
const alcove=wallMap(false)
panel(0,1.75,-3,3,3.5,wallMap(true)).userData.action='window'
solid(0,-3,9,.12)
for(const s of [-1,1]){
  panel(s*3,1.75,-3,3,3.5,alcove).userData.action='shelf'
  for(const y of [111,159,207]){
    const ledge=box(s*3,3.5-y*.014,-2.83,1.92,.075,.36,wood)
    ledge.userData.action='shelf'
    box(s*3,3.52-y*.014,-2.64,1.9,.016,.02,gold)
  }
  solid(s*3,-2.84,2,.4)
  panel(s*1.5,1.75,-2.96,1,3.5,texture(80,250,c=>{c.translate(40,0);pillar(c)}))
  panel(s*1.47,2.45,-2.68,.46,.58,tile(3))
  box(s*1.47,2.99,-2.68,.024,.59,.024,dark)
  put(new T.PointLight(0xff893e,2,3),s*1.47,2.37,-2.48)
  panel(s*.97,.99,-2.59,.48,.48,tile(s>0?15:9))
  box(s*4.55,1.75,0,.12,3.5,6,wood)
  solid(s*4.55,0,.12,6)
  for(const z of [-1.5,1.5])panel(s*4.48,1.75,z,3,3.5,alcove).rotation.y=Math.PI/2
  box(s*2.7,1.75,3,3.6,3.5,.16,wood)
  solid(s*2.7,3,3.6,.16)
  for(let i=0;i<11;i++)box(s*(1+i*.33),1.68,3,.04,3.36,.2,dark)
}
box(0,2.99,3,1.8,1.02,.16,dark)
box(0,.655,-2.8,2.4,.11,.52,wood)
solid(0,-2.8,2.4,.52)
const number=sign(0,2.89,2.9,'خانه')
const outside=group(0,2.89,3.1)
outside.rotation.y=Math.PI
const door=group(-.9,0,3)
for(let i=0;i<9;i++)box(.1+i*.2,1.24,0,.195,2.48,.1,i%2?wood:'#703437',door)
for(const y of [.23,2.26])box(.9,y,0,1.8,.12,.14,dark,door)
box(1.55,1.18,0,.12,.12,.27,gold,door)
door.userData.action='door'
const panes=[-1,1].map(s=>{
  const hinge=group(s,1.736,-2.97)
  hinge.userData.action='window'
  for(let i=0;i<5;i++)box(-s*(.1+i*.2),0,0,.196,1.96,.06,wood,hinge)
  for(const y of [-.8,.8])box(-s*.5,y,0,1,.09,.09,gold,hinge)
  return hinge
})
// A low korsi and woven carpet
const rug=texture(240,140,c=>{
  for(let x=0;x<240;x++)for(let y=0;y<140;y++){
    const edge=Math.min(x,y,239-x,139-y), r=Math.abs(x-120)+Math.abs(y-70)
    const j=Math.abs(x%20-10)+Math.abs(y%20-10)
    c.fillStyle=edge<3||edge===17||r===49?gold:edge<16?j<6?red:blue:r<46?j<6?gold:blue:j<3?'#db6541':'#92203a'
    c.fillRect(x,y,1,1)
  }
})
panel(0,.01,.23,5.4,3.3,rug).rotation.x=-Math.PI/2
box(0,.32,0,1.75,.54,1.08,red)
solid(0,0,2,1.3)
const cloth=texture(240,70,c=>{c.translate(120,0);quilt(c)})
for(const s of [-1,1])panel(0,.32,s*.56,2.32,.62,cloth)
box(0,.63,0,1.88,.09,1.17,wood)
for(const [x,n] of [[-.58,22],[0,21],[.59,26]])panel(x,.92,.07,.5,.5,tile(n))
function person(p,s){
  box(0,1.09,0,.57,.79,.38,s<0?blue:red,p)
  box(0,1.68,0,.47,.48,.42,'#ffa56f',p)
  box(0,1.94,0,.55,.16,.51,s<0?red:blue,p)
  box(0,1.85,.21,.53,.1,.09,dark,p)
  for(const x of [-.12,.12]){
    box(x,1.68,.22,.055,.07,.04,dark,p)
    box(2.6*x,1.22,.19,.15,.16,.17,'#ffb579',p)
  }
  box(0,1.48,.22,.56,.11,.08,gold,p)
}
for(const s of [-1,1]){
  const stall=group(s*2.18,0,8)
  stall.rotation.y=Math.PI
  stall.userData.action=s<0?'shop':'post'
  solid(s*2.18,8,3.94,1.9)
  panel(0,1.63,-.85,3.9,3.26,alcove,stall)
  for(const x of [-1.86,1.86]){
    box(x,1.56,.83,.14,3.12,.14,wood,stall)
    panel(x*.84,2.14,.86,.46,.52,tile(3),stall)
  }
  for(let i=-6;i<=6;i++)box(i*.32,3.04,0,.32,i%2?.54:.38,2.3,i%2?s<0?red:blue:'#ffc170',stall)
  sign(0,2.8,1.18,s<0?'هدیه‌سرا':'ادارهٔ پست',stall)
  box(0,.54,.67,3.8,1.08,.54,dark,stall)
  box(0,1.08,.67,4,.09,.62,wood,stall)
  panel(0,.55,.95,3.42,.84,rug,stall)
  person(group(0,0,-.04,stall),s)
  for(let i=0;i<3;i++)panel((i-1)*1.12,1.36,.83,.48,.48,tile((s<0?[2,14,15]:[11,6,11])[i]),stall)
  put(new T.PointLight(0xffc475,6,5),0,2,1.8,stall)
}

export function carry(value){
  if(gift)gift.visible=!value
}
let doorOpen=false,windowOpen=true,letter,gift,state,drop=0,wrap=0
export function update(data){
  if(!state){
    const label='خانهٔ '+data.homes[data.actor]+' • '+data.actor
    number.material.map=sign(0,0,0,label,outside).material.map
  }
  const item=data.received
  if(item && !gift){
    letter=group(0,2,-4)
    letter.userData.action='letter'
    box(0,0,0,.62,.4,.06,item.design?blue:red,letter)
    panel(0,0,.04,.57,.53,tile(11),letter)
    gift=group(0,0,0)
    gift.userData.action='gift'
    panel(0,0,0,.45,.45,tile(item.gift),gift)
    panel(0,0,.01,.46,.46,tile(6),gift)
  }
  if(item){
    if(data.ready && !state?.ready && state?.received)drop=performance.now()
    if(item.opened && state?.received && !state.received.opened)wrap=performance.now()
    const n=item.slot
    gift.position.set(...(n==null?[.53,.91,-2.61]:[2.34+n%4*.44,2.18-Math.floor(n/4)*.672,-2.78]))
  }
  state=data
}
export function toggle(which){
  if(which==='window')return windowOpen=!windowOpen
  if(Math.abs(camera.position.z-3)<.32 && Math.abs(camera.position.x)<1)return null
  return doorOpen=!doorOpen
}
const keys=new Set()
let pointer
window.onkeydown=e=>{
  if(document.querySelector('dialog[open]'))return
  keys.add(e.code)
  if(e.code==='KeyE'&&!e.repeat)hit(innerWidth/2,innerHeight/2)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
function look(dx,dy){
  camera.rotation.y-=dx
  camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-dy,-1.15,1.15)
}
const ray=new T.Raycaster()
function hit(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  for(const h of ray.intersectObjects(scene.children)){
    if(!h.object.visible || h.object.parent.visible===false)continue
    for(let o=h.object;o;o=o.parent){
      if(o.userData.action){
        const action=o.userData.action
        if((action==='shop'||action==='post') && camera.position.z<4)return
        if(action==='window' && windowOpen && h.object.geometry.type==='PlaneGeometry'
          && Math.abs(h.point.x)<1 && h.point.y>.76 && h.point.y<2.72)continue
        if(h.distance<5.7)canvas.dispatchEvent(new CustomEvent('use',{detail:action}))
        return
      }
    }
    return
  }
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointer={x:e.clientX,y:e.clientY,d:0}
}
canvas.onpointermove=e=>{
  if(!pointer)return
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y
  pointer={x:e.clientX,y:e.clientY,d:pointer.d+Math.abs(x)+Math.abs(y)}
  look(x*.005,y*.005)
}
canvas.onpointerup=e=>{
  if(pointer?.d<6)hit(e.clientX,e.clientY)
  pointer=null
}
canvas.onpointercancel=()=>pointer=null
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(button.dataset.key)}
  button.onlostpointercapture=()=>keys.delete(button.dataset.key)
}
export function near(){
  const {x,z}=camera.position
  if(z>4.65 && Math.cos(camera.rotation.y)<.45)return x<0?'shop':'post'
  if((z>2.65 || (z>0 && Math.cos(camera.rotation.y)<0)) && Math.abs(x)<1.9)return 'door'
  if(x>1.6 && z<-.6)return 'shelf'
  return 'window'
}
export function face(target){

  const points={door:[0,1.42,3],window:[0,1.8,-3],shop:[-2.18,1.6,8],post:[2.18,1.6,8],shelf:[3,1.48,-3]}
  camera.lookAt(...points[target])
}
function free(x,z){
  if(Math.abs(x)>4.22||z< -2.52||z>6.54)return false
  if(Math.abs(z-3)<.28 && (!doorOpen||Math.abs(x)>.68))return false
  if(doorOpen && Math.abs(x+.9)<.24 && z>2.8 && z<5)return false
  return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
camera.position.set(0,1.63,1.54)
camera.rotation.x=-.14
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const k=Math.min(1,980/innerWidth,720/innerHeight)
  renderer.setSize(innerWidth*k,innerHeight*k,false)
}
window.addEventListener('resize',resize)
resize()
let last=0
const pressed=k=>Number(keys.has(k))
renderer.setAnimationLoop(ms=>{
  const dt=Math.min(.14,(ms-last)/1000), still=reduced.matches
  last=ms
  if(!document.querySelector('dialog[open]')){
    look((pressed('ArrowRight')-pressed('ArrowLeft'))*dt*2,(pressed('ArrowDown')-pressed('ArrowUp'))*dt)
    const v=new T.Vector3(pressed('KeyD')-pressed('KeyA'),0,pressed('KeyS')-pressed('KeyW'))
    v.normalize().multiplyScalar(dt*2.7).applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y)
    const p=camera.position
    for(let step=0;step<4;step++){
      if(free(p.x+v.x/4,p.z))p.x+=v.x/4
      if(free(p.x,p.z+v.z/4))p.z+=v.z/4
    }
  }
  const ease=(a,b)=>still?b:T.MathUtils.damp(a,b,9,dt)
  door.rotation.y=ease(door.rotation.y,doorOpen?-Math.PI/2:0)
  panes.forEach((p,i)=>p.rotation.y=ease(p.rotation.y,windowOpen?(i?1:-1)*1.48:0))
  const item=state?.received
  if(item){
    const u=state.ready?(still||!drop?1:Math.min(1,(ms-drop)/2400)):0
    letter.position.set(-.42+.5*Math.sin(Math.PI*u),2.37-1.42*u+(still?0:.07*Math.sin(ms*.002)*(1-u)),-4.8+2.21*u)
    letter.rotation.z=still?0:.09*Math.sin(ms*.002)*(1-u)
    const progress=item.opened?(still||!wrap?1:Math.min(1,(ms-wrap)/550)):0
    gift.children[0].visible=item.opened
    gift.children[1].visible=progress<1
    gift.children[1].rotation.z=progress*1.3
    gift.children[1].scale.setScalar(1-progress)
  }
  renderer.render(scene,camera)
})
