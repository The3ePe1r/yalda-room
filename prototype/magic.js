import {flame} from './effects.js'
import * as T from './three.module.js'
import {servingHand,build,present,parcel,envelope,blue,red,cream,gold} from './models.js'

let atlas
export function catalog(){
  if(atlas)return atlas
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.25,1.25,1,-1,.1,9)
  camera.position.z=4
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(800,640)
  for(let n=0;n<20;n++){
    const g=new T.Group()
    build(g,b=>present(b,n,0,-.18,0,(x,y,z)=>flame(g,x,y,z)))
    g.rotation.set(.22,-.32,0)
    g.position.set(n%5*.5-1,.75-Math.floor(n/5)*.5,0)
    scene.add(g)
  }
  renderer.render(scene,camera)
  atlas=renderer.domElement.toDataURL()
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  renderer.dispose()
  renderer.forceContextLoss()
  return atlas
}
export function heavens(scene){
  const time={value:0},sunDir={value:new T.Vector3(0,-1,0)},daylight={value:0},twilight={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(76,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{time,sunDir,daylight,twilight},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time,daylight,twilight;uniform vec3 sunDir;varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      float a=atan(d.x,-d.z),y=max(d.y,0.);
      float band=y-.21-.064*sin(4.*a+time*.12)-.022*sin(13.*a+time*.23);
      float stream=exp(-abs(band)*12.)*(.75+.17*sin(a*37.+y*4.+time*.5)+.08*cos(94.*a-time));
      vec3 color=mix(vec3(.67,.34,.54),vec3(.044,.045,.22),smoothstep(.0,.32,y));
      color+=stream*vec3(.08,.38,.38)+vec3(.28,.11,.44)*exp(-abs(band-.125)*14.);
      color+=vec3(.53,.32,.095)*exp(-length(d-normalize(vec3(4.,8.,-53.)))*17.);
      float radius=length(d-sunDir);
      vec3 noon=mix(vec3(.82,.9,.98),vec3(.18,.48,.83),smoothstep(.0,.68,y));
      vec3 evening=mix(vec3(1.,.51,.27),vec3(.16,.18,.45),smoothstep(.0,.44,y));
      color=mix(mix(color,noon,daylight),evening,.86*twilight);
      color+=twilight*exp(-radius*3.)*vec3(.46,.22,.07);
      float halo=exp(-radius*8.)*.68+exp(-radius*29.)*.35;
      color+=halo*vec3(1.,.84,.49)*smoothstep(-.09,.04,sunDir.y);
      color=mix(color,vec3(1.,.99,.85),(1.-smoothstep(.037,.041,radius))*smoothstep(-.02,.022,d.y));
      gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=-100
  sky.raycast=()=>{}
  scene.add(sky)
  const glints=new T.Group()
  scene.add(glints)
  for(let i=0;i<60;i++){
    const star=build(new T.Group(),b=>{
      b(0,0,0,.052,.39,.052,'!#fff0bf')
      b(0,0,0,.26,.057,.057,'!#e1faff')
    })
    const a=i*2.4
    star.position.set(Math.sin(a)*39,4+(i*7.51)%17,-Math.cos(a)*39)
    star.rotation.y=-a
    star.children[0].material=star.children[0].material.clone()
    star.children[0].material.fog=false
    glints.add(star)
  }
  return (pos,t,sun)=>{
    if(sun){
      sunDir.value.set(sun.x,sun.y,sun.z)
      daylight.value=sun.day;twilight.value=sun.dusk
      glints.visible=sun.night>0
    }
    sky.position.copy(pos);glints.position.copy(pos);time.value=t
    if(glints.visible)glints.children.forEach((g,i)=>g.scale.setScalar((sun?.night??1)*(.85+.42*Math.sin(t*1.6+i))))
  }
}

export function mail(scene,camera,canvas){
  const boxes=new Map(), slots=[],ray=new T.Raycaster()
  let side=0,held,hover,ready=false,focus=false,selection=0,previous,armed=false,privateVisible=true
  const handScene=new T.Scene(),handCamera=new T.PerspectiveCamera(54,1,.01,4)
  const hand=new T.Group()
  const carryHand=servingHand(handScene,handCamera)
  const palm=new T.Object3D()
  handScene.add(hand)
  const center=n=>[(n>=12?-3.66:2.34)+n%4*.44,2.144-Math.floor(n%12/4)*.672,-2.78]
  for(let i=0;i<24;i++){
    const slot=new T.Mesh(new T.BoxGeometry(.414,.484,.034),new T.MeshBasicMaterial({color:0xffd288,transparent:true,opacity:.22}))
    slot.position.set(...center(i));slot.position.z+=.17
    slot.visible=false;scene.add(slot);slots.push(slot)
  }
  function occupied(n){
    return [...boxes.values()].some(entry=>entry.item.id!==held && entry.item.slot===n)
  }
  function carry(id){
    if(held){
      const old=boxes.get(held)
      scene.add(old.gift)
      old.gift.scale.setScalar(1);old.gift.rotation.set(0,0,0)
    }
    held=id
    if(held){
      const {gift}=boxes.get(id)
      gift.visible=true;hand.add(gift);gift.position.set(0,.066,0);gift.scale.setScalar(.72)
    }
  }
  function update(data){
    privateVisible=!data.hidePrivate
    for(const entry of boxes.values()){entry.letter.visible=privateVisible;entry.gift.visible=privateVisible&&!!entry.item?.collected}
    if(!privateVisible){hover=null;return}
    for(const [id,entry] of boxes){
      if(id===held||data.inbox.some(i=>i.id===id))continue
      for(const group of [entry.letter,entry.gift]){
        group.removeFromParent()
        group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
      }
      entry.star.traverse(o=>o.material?.dispose())
      boxes.delete(id)
      hover=null
    }
    const now=performance.now()
    data.inbox.forEach((item,index)=>{
      if(!boxes.has(item.id)){
        const letter=new T.Group(),gift=new T.Group()
        scene.add(letter,gift)
        letter.userData.action='letter:'+item.id
        gift.userData.action='gift:'+item.id
        const paper=build(new T.Group(),b=>envelope(b,item.design?blue:red))
        const star=build(new T.Group(),b=>{
          for(let i=0;i<4;i++)b(0,0,0,.047,i%2?.28:.49,.052,'!#ffe298',i*Math.PI/4)
          b(0,0,0,.17,.17,.11,'!#fff6b8',.785)
          b(0,0,.07,.092,.092,.054,'!#ffffff',.785)
        })
        star.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.fog=false}})
        letter.add(paper,star)
        const model=new T.Group(), flames=[]
        build(model,b=>present(b,item.gift,0,-.18,0,(x,y,z)=>flames.push(flame(model,x,y,z))))
        gift.add(model,build(new T.Group(),b=>parcel(b,0,0,0)))
        gift.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.layers.enable(1)})
        boxes.set(item.id,{gift,letter,star,paper,flames,index,arrival:armed?now:0})
      }
      const entry=boxes.get(item.id)
      if(!ready && data.ready && armed)entry.drop=now
      if(item.opened && entry.item && !entry.item.opened)entry.unwrap=now
      if(item.collected && entry.item && !entry.item.collected)entry.fall=now
      entry.item=item
    })
    ready=data.ready;armed=true
  }
  function aim(x,y){
    if(!privateVisible)return null
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    if(focus){
      const hit=ray.intersectObjects(slots.slice(side,side+12),false)[0]
      if(hit)selection=slots.indexOf(hit.object)
      return hit?'slot':null
    }
    hover=null
    if(!ready && camera.position.z<2.8){
      for(const entry of boxes.values()){
        const {letter}=entry
        if(ray.ray.distanceToPoint(letter.position)>1.41)continue
        const v=ray.ray.direction
        if(v.z>=0)continue
        const pt=ray.ray.at((-2.94-camera.position.z)/v.z,new T.Vector3())
        if(Math.abs(pt.x)<.98 && pt.y>.75 && pt.y<2.67){hover=entry;return letter.userData.action}
      }
    }
  }
  function placeMode(on,left=false){
    if(on===focus)return
    focus=on
    if(on){
      scene.add(boxes.get(held).gift)
      previous=[camera.position.clone(),camera.quaternion.clone()]
      side=left?12:0
      selection=Math.max(side,slots.findIndex((_,n)=>n>=side && n<side+12 && !occupied(n)))
      camera.position.set(left?-3:3,1.53,-2.78+Math.max(1.97,1.62/camera.aspect))
      camera.lookAt(left?-3:3,1.53,-2.78)
    }else{
      carry(held)
      camera.position.copy(previous[0]);camera.quaternion.copy(previous[1])
    }
    slots.forEach((s,n)=>s.visible=on&&n>=side&&n<side+12)
  }
  function animate(ms,still,open){
    if(!privateVisible)return
    const t=still?0:ms*.001
    const age=(start,duration)=>still||!start?1:Math.max(0,Math.min(1,(ms-start)/duration))
    if(!open)hover=null
    for(const entry of boxes.values()){
      const {item,gift,letter,paper,star,index:i,drop,arrival,unwrap}=entry
      const u=ready?age(drop,2250):0
      const flight=ready?1:age(arrival,1650)
      const glow=hover===entry?1.52:1+.105*Math.sin(t*3+i)
      const sx=([-.079,.004,.076,-.121,.122,-.04,.041,-.015][i%8]+.007*Math.floor(i/8))
      const sy=.154+.019*(i%3)-.045*Math.floor(i/8)
      const far=flight*(1-u)
      const endX=((i%4)-1.5)*.49
      letter.position.set(endX*(1-far)+sx*51*far,.94+(i%6)*.012+far*(1.59+sy*51-.94+.15*Math.sin(t+i)),-2.74-48.26*far)
      if(u===1 && boxes.size>3){
        letter.position.set(endX,.85+Math.floor(i/4)*.206,-2.74)
      }
      letter.rotation.z=.074*Math.sin(t*1.5+i)*(1-u)
      const size=boxes.size>12?.44:boxes.size>3?.61:.84
      star.visible=u<.8 && flight>.48
      star.scale.setScalar(size*(1+5.9*far)*glow*Math.max(0,Math.min(1,flight*2-1))*Math.min(1,(1-u)*5))
      paper.visible=u>.63||flight<.56
      paper.scale.setScalar(size*(u>.63?Math.min(1,(u-.63)*3):Math.max(0,1-flight*1.86)))
      if(item.id===held && focus){
        gift.position.set(...center(selection))
        gift.rotation.set(0,0,0)
        gift.scale.setScalar(occupied(selection)?0:1)
      }else if(item.id!==held){
        const fall=age(entry.fall,830)
        gift.visible=!!item.collected
        gift.position.set(...(item.slot==null?[1.41+(.47*(i%6)-.22)*fall,.19+.75*(1-fall)**2+.17*Math.abs(Math.sin(fall*10))*(1-fall),2.43-(.18+Math.floor(i/6)*.42)*fall]:center(item.slot)))
      }
      if(item.opened)entry.flames.forEach((f,j)=>{
        f.rotation.z=still?0:.24*Math.sin(t*9+j+i)
        f.scale.y=still?1:1+.18*Math.cos(t*13+j)+.09*Math.sin(t*7+i)
      })
      const progress=item.opened?age(unwrap,550):0
      gift.children[0].visible=item.opened
      gift.children[1].visible=progress<1
      gift.children[1].rotation.z=progress*1.3
      gift.children[1].scale.setScalar(1-progress)
    }
    if(focus)slots.forEach((s,n)=>{
      s.material.color.set(occupied(n)?0xa52d39:n===selection?0x83ffcc:0xffda88)
      s.material.opacity=n===selection?.24:.12
    })
    hand.position.set(Math.min(.34,camera.aspect*.29),-.2+.009*Math.sin(t*2),-1)
    hand.rotation.set(.18,-.34+.055*Math.sin(t),-.08)
    hand.scale.setScalar(Math.min(1,camera.aspect*1.36))
    palm.position.set(0,-.066,0).applyQuaternion(hand.quaternion).multiplyScalar(hand.scale.x).add(hand.position)
    carryHand(palm,1,.75,0,1.51*hand.scale.x)
  }
  function overlay(renderer){
    if(!privateVisible||!held||focus)return
    handCamera.aspect=camera.aspect;handCamera.updateProjectionMatrix()
    renderer.autoClear=false;renderer.clearDepth();renderer.render(handScene,handCamera);renderer.autoClear=true
  }
  return {update,carry,placeMode,aim,animate,overlay,get placing(){return focus},get slot(){return selection},
    move:n=>selection=side+(selection+n+12)%12,occupied}
}
