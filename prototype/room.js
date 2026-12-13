import * as T from './three.module.js'
import {plaza,build,wood,dark,gold,red,blue,parcel,present,envelope,jewel} from './models.js'
import {furnish} from './house.js'
import {frontage,landscape} from './village.js'
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.03,80)
camera.rotation.order='YXZ'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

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

function put(o,x,y,z,parent=scene){
  parent.add(o);o.position.set(x,y,z);return o
}
const group=(...args)=>put(new T.Group(),...args)
function box(x,y,z,w,h,d,color,p){
  return put(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color})),x,y,z,p)
}

function sign(x,y,z,label,p){
  const map=texture(240,64,c=>{
    c.fillStyle='#30182a';c.fillRect(0,0,240,64)
    c.strokeStyle='#edb366';c.lineWidth=3;c.strokeRect(4,4,232,56)
    c.fillStyle='#ffe2a1';c.font='34px title';c.textAlign='center';c.fillText(label,120,43)
  })
  const edge=new T.MeshLambertMaterial({color:dark})
  const front=new T.MeshBasicMaterial({map})
  return put(new T.Mesh(new T.BoxGeometry(1.66,.44,.085),[edge,edge,edge,edge,front,edge]),x,y,z,p)
}
scene.add(new T.HemisphereLight(0xffe6f4,0xba8ba8,1.28))
put(new T.DirectionalLight(0xaccaff,1.05),-6,9,5)
put(new T.PointLight(0xffbc75,15,7),0,2.7,.2)
for(const s of [-1,1])put(new T.PointLight(0xff9238,3.8,3.6),s*1.52,2.49,-2.04)

const obstacles=[]
function solid(x,z,w,d){obstacles.push([x,z,w/2+.19,d/2+.19])}
furnish(scene,solid)
const lots=[0,-10,10,-20,20,-30,30,-40,40]
let weather,offset=0,market=20
const built=new Set()
function neighborhood(data){
  if(!weather){
    offset=lots[Object.keys(data.homes).indexOf(String(data.actor))]
    market-=offset
    plaza.value=market
    weather=landscape(scene,offset,solid)
    for(const s of [-1,1]){
      const marker=group(market+s*2.52,2.76,13.63)
      marker.rotation.y=Math.PI
      sign(0,0,0,s<0?'هدیه‌سرا':'ادارهٔ پست',marker).userData.action=s<0?'shop':'post'
      put(new T.PointLight(0xffb05c,8,5),market+s*2.52,2.52,13.42)
    }
  }
  Object.entries(data.homes).forEach(([id,name],index)=>{
    if(built.has(id))return
    built.add(id)
    const x=lots[index]-offset, own=Number(id)===data.actor
    frontage(group(x,0,3),index,own)
    const label=name+' • '+id
    sign(x,2.78,3.53,label)
    if(own){
      const plaque=group(0,2.74,2.74)
      plaque.rotation.y=Math.PI
      sign(0,0,0,label,plaque)
    }
  })
}
const door=group(-.9,0,3)
for(let i=0;i<9;i++)box(.1+i*.2,1.24,0,.195,2.48,.1,i%2?wood:'#703437',door)
for(const y of [.23,2.26])box(.9,y,0,1.8,.12,.14,dark,door)
box(1.55,1.18,0,.12,.12,.27,gold,door)
door.userData.action='door'
const panes=[-1,1].map(s=>{
  const hinge=group(s,1.736,-2.97)
  hinge.rotation.y=s*1.48
  hinge.userData.action='window'
  for(let i=0;i<5;i++)box(-s*(.1+i*.2),0,0,.196,1.96,.06,wood,hinge)
  for(const y of [-.8,.8])box(-s*.5,y,0,1,.09,.09,gold,hinge)
  return hinge
})
build(door,b=>{
  for(const s of [-1,1])for(let i=0;i<5;i++){
    b(.18+i*.36,1.24,s*.062,.29,1.79,.035,wood)
    for(const y of [.5,1.22,1.94])jewel(b,.18+i*.36,y,s*.102,.148,i%2?blue:dark)
  }
})
export function carry(value){
  if(gift)gift.visible=!value
}
let doorOpen=false,windowOpen=true,letter,gift,state,drop=0,wrap=0
export function update(data){
  neighborhood(data)
  const item=data.received
  if(item && !gift){
    letter=group(0,2,-4)
    letter.userData.action='letter'
    build(letter,b=>envelope(b,item.design?blue:red))
    gift=group(0,0,0)
    gift.userData.action='gift'
    build(group(0,0,0,gift),b=>present(b,item.gift,0,-.18,0))
    build(group(0,0,0,gift),b=>parcel(b,0,0,0))
  }
  if(item){
    if(data.ready && !state?.ready && state?.received)drop=performance.now()
    if(item.opened && state?.received && !state.received.opened)wrap=performance.now()
    const n=item.slot
    gift.position.set(...(n==null?[.53,.912,-2.76]:[2.34+n%4*.44,2.147-Math.floor(n/4)*.672,-2.78]))
  }
  state=data
}
export function toggle(which){
  if(which==='window')return windowOpen=!windowOpen
  if(Math.abs(camera.position.z-3)<.27 && Math.abs(camera.position.x)<1)return null
  return doorOpen=!doorOpen
}
const keys=new Set()
let pointer
window.onkeydown=e=>{
  if(document.querySelector('dialog[open]'))return
  if(e.code==='KeyH' && !e.repeat) document.body.classList.toggle('photo')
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
    if(!h.object.visible || h.object.parent.visible===false || h.object.parent.parent?.visible===false)continue
    for(let o=h.object;o;o=o.parent){
      if(o.userData.action){
        const action=o.userData.action
        if((action==='shop'||action==='post') && camera.position.z<4)return
        if(action==='shelf' && h.point.x<0)return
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
  if(z>10.2 && Math.abs(x-market)<5.4)return x<market?'shop':'post'
  if(z>5.3 || z>3.32 && Math.abs(x)>1.65)return 'market'
  if(z>2.65 || (z>0 && Math.cos(camera.rotation.y)<0))return 'door'
  if(x>1.6 && z<-.6)return 'shelf'
  return 'window'
}
export function face(target){

  const points={door:[0,1.42,3],window:[0,1.8,-3],market:[market,1.6,13],shop:[market-2.52,1.6,15],post:[market+2.52,1.6,15],shelf:[3,1.48,-3]}
  if(target==='market' && Math.abs(camera.position.x-market)>6)points.market=[market,1.6,8.7]
  if(target==='door' && camera.position.z>5.3 && Math.abs(camera.position.x)>2)points.door=[0,1.6,7.5]
  camera.lookAt(...points[target])
}
function free(x,z){
  if(z< -2.26 || (z<3.32 && Math.abs(x)>4.09))return false
  if(Math.abs(x+offset)>40.5 || z>(Math.abs(x-market)<5.15?13.46:12.32))return false
  if(Math.abs(z-3)<.28 && (!doorOpen||Math.abs(x)>.68))return false
  if(doorOpen && Math.abs(x+.9)<.24 && z>2.8 && z<5)return false
  return !obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
camera.position.set(0,1.59,2.17)
camera.rotation.x=-.164
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const k=Math.min(1,1100/innerWidth,760/innerHeight)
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
    v.normalize().multiplyScalar(dt*(camera.position.z>5?4.65:2.7)).applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y)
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
    letter.position.set(-.42+.5*Math.sin(Math.PI*u),2.37-1.42*u+(still?0:.07*Math.sin(ms*.002)*(1-u)),-4.8+2.04*u)
    letter.rotation.z=still?0:.09*Math.sin(ms*.002)*(1-u)
    const progress=item.opened?(still||!wrap?1:Math.min(1,(ms-wrap)/550)):0
    gift.children[0].visible=item.opened
    gift.children[1].visible=progress<1
    gift.children[1].rotation.z=progress*1.3
    gift.children[1].scale.setScalar(1-progress)
  }
  weather?.(camera.position,still?0:ms*.001)
  renderer.render(scene,camera)
})
