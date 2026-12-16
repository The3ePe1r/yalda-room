import * as T from './three.module.js'
import {furnish} from './house.js'
import {paint} from './winter.js'
import {build} from './models.js'
import {FURNITURE,SLOTS,slotById} from './home-layout.js'
import {drawFurniture,renderHomeDecor} from './home-decor.js'
// A lightweight, separate cutaway scene. The playable camera and room are never moved.
export function createHomePreview({canvas,viewport,overlay,getDecor,onSlot,theme=0}){
  let renderer
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})}catch{return null}
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,80)
  scene.background=new T.Color('#211c2c')
  const solid=new T.MeshLambertMaterial({color:0xffffff}),glow=new T.MeshBasicMaterial({color:0xffffff})
  const applyMaterials=root=>root.traverse(o=>{if(o.isInstancedMesh){o.material=o.layers.isEnabled(2)?solid:glow;o.layers.set(0)}})
  const room=new T.Group(),decor=new T.Group()
  scene.add(room,decor,new T.HemisphereLight(0xffead9,0x765d82,2.2))
  const sun=new T.DirectionalLight(0xffd5a5,2.2);sun.position.set(-5,12,8);scene.add(sun)
  const fill=new T.DirectionalLight(0xb9c9ff,1.1);fill.position.set(6,5,-8);scene.add(fill)
  furnish(room,()=>{},true)
  paint(room,theme)
  const original=getDecor?.();if(original)room.add(original)
  applyMaterials(room)
  const base=new T.Mesh(new T.BoxGeometry(9.25,.25,6.2),new T.MeshLambertMaterial({color:'#3e2938'}));base.position.y=-.19;scene.add(base)
  let yaw=.35,elevation=.98,zoom=1,items=[],marks=[],width=0,height=0,dead=false
  const projected=new T.Vector3(),raycaster=new T.Raycaster(),thumbs=new Map()
  const itemHeight=kind=>kind.startsWith('lamp')?1.52:kind.startsWith('chair')?1.05:kind.startsWith('plant')?.85:kind==='table'?.66:kind==='basket'?.48:kind==='cushion'?.4:.27
  const position=(s,item)=>new T.Vector3(s.x,s.y+(s.zone==='wall'?.28:item?Math.max(.15,itemHeight(item.kind))+.08:.08),s.z)
  function fit(){
    width=Math.max(1,viewport.clientWidth);height=Math.max(1,viewport.clientHeight)
    const scale=Math.min(1.35,900/width,650/height)
    renderer.setPixelRatio(1);renderer.setSize(Math.round(width*scale),Math.round(height*scale),false)
    const aspect=width/height,v=Math.max(5.3,6.1/aspect)/zoom
    camera.left=-v*aspect;camera.right=v*aspect;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix()
    camera.position.set(Math.sin(yaw)*Math.cos(elevation)*17,Math.sin(elevation)*17,Math.cos(yaw)*Math.cos(elevation)*17)
    camera.lookAt(0,.65,0);camera.updateMatrixWorld()
  }
  function draw(){
    if(dead||!viewport.clientWidth||!viewport.clientHeight)return
    fit();renderer.render(scene,camera)
    for(const m of marks){
      projected.copy(position(m.slot,m.item)).project(camera)
      m.button.style.left=((projected.x+1)*50)+'%';m.button.style.top=((1-projected.y)*50)+'%'
      m.button.hidden=Math.abs(projected.x)>1||Math.abs(projected.y)>1
    }
  }
  function setLayout(next,selected,allowedSlots){
    items=next;renderHomeDecor(decor,items);applyMaterials(decor)
    overlay.replaceChildren();marks=[]
    for(const s of SLOTS){
      const item=items.find(p=>p.slot===s.id),valid=allowedSlots.has(s.id)
      if(!item&&!valid)continue
      const b=document.createElement('button');b.type='button';b.className='home-hotspot';b.dataset.valid=String(valid);b.dataset.selected=String(item?.id===selected)
      b.textContent=item?'•':'+';b.title=item?FURNITURE[item.kind].label:s.label
      b.setAttribute('aria-label',item?FURNITURE[item.kind].label+'، '+s.label:'قرار دادن در '+s.label)
      b.onclick=()=>onSlot(s.id);overlay.append(b);marks.push({slot:s,item,button:b})
    }
    draw()
  }
  function thumbnail(kind){
    if(thumbs.has(kind))return thumbs.get(kind)
    const s=new T.Scene();s.background=new T.Color('#34283c')
    s.add(new T.HemisphereLight(0xffead9,0x8c719c,2.5))
    const l=new T.DirectionalLight(0xffdec0,2);l.position.set(3,5,4);s.add(l)
    const model=new T.Group();s.add(model);build(model,b=>drawFurniture(kind,b));applyMaterials(model)
    model.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
    const extent=Math.max(.15,size.x,size.y,size.z)*.76
    const c=new T.OrthographicCamera(-extent*1.25,extent*1.25,extent,-extent,.01,30)
    c.position.copy(center).add(new T.Vector3(3,2.3,4));c.lookAt(center)
    renderer.setSize(120,96,false);renderer.render(s,c)
    let url='';try{url=canvas.toDataURL('image/png')}catch{}
    model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    thumbs.set(kind,url);return url
  }
  let drag=null
  canvas.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId)}
  canvas.onpointermove=e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){yaw-=(e.clientX-drag.lastX)*.009;elevation=T.MathUtils.clamp(elevation+(e.clientY-drag.lastY)*.008,.55,1.52);drag.lastX=e.clientX;drag.lastY=e.clientY;draw()}}
  canvas.onpointerup=e=>{
    if(!drag)return;const moved=drag.moved;drag=null;if(moved)return
    const r=canvas.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1)),camera)
    let closest=null,distance=Infinity
    for(const {slot,item} of marks){
      const f=item&&FURNITURE[item.kind],h=item?itemHeight(item.kind):.15,w=f?Math.max(.22,f.w/2):.28,d=f?Math.max(.15,f.d/2):.28
      const y=slot.y,wall=slot.zone==='wall',box=new T.Box3(new T.Vector3(slot.x-w,y-(wall?.23:.04),slot.z-d),new T.Vector3(slot.x+w,y+(wall?.23:h),slot.z+d))
      const hit=raycaster.ray.intersectBox(box,new T.Vector3());if(hit){const dist=hit.distanceTo(raycaster.ray.origin);if(dist<distance){distance=dist;closest=slot.id}}
    }
    if(closest)onSlot(closest)
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.75,1.8);draw()}
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;observer?.observe(viewport)
  return {setLayout,thumbnail,draw,rotate:d=>{yaw+=d;draw()},top:()=>{elevation=elevation>1.3?.98:1.52;draw()},zoom:d=>{zoom=T.MathUtils.clamp(zoom*d,.75,1.8);draw()},dispose(){
    dead=true;observer?.disconnect();overlay.replaceChildren()
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onwheel=null
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});base.geometry.dispose();base.material.dispose();solid.dispose();glow.dispose();renderer.dispose()
  }}
}
