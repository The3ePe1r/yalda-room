import * as T from './three.module.js'
import {servingHand} from './models.js'
import {stage,durations,burnTime,capacity} from './smoking.js'

const V=T.Vector3,pi=Math.PI,down=new V(0,-1,0)
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10)
const brass=0xe6b066,wine=0x862337,paper=0xffedd2,steel=0xadc2c8,ink=0x173342
const materials=new Map()
const visibleSlots=Math.min(20,capacity)
function paint(color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,
    metalness:color===steel||color===brass?.42:0,roughness:color===steel?.23:.69}))
  return materials.get(color)
}
function attach(parent,o,x=0,y=0,z=0){
  parent.add(o);o.position.set(x,y,z);return o
}
const group=(p,...args)=>attach(p,new T.Group(),...args)
function part(p,x,y,z,w,h,d,c,geometry=cube){
  const o=attach(p,new T.Mesh(geometry,c.isMaterial?c:paint(c)),x,y,z)
  o.scale.set(w,h,d)
  o.castShadow=true;o.receiveShadow=true
  return o
}
function shell(p,w,h,d,y,c){
  const r=.006,a=w/2,b=d/2,path=new T.Shape()
  path.moveTo(-a+r,-b)
  path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r)
  path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b)
  path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r)
  path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b)
  const geometry=new T.ExtrudeGeometry(path,{depth:h,curveSegments:2,bevelSegments:1,bevelSize:.001,bevelThickness:.001})
  geometry.center()
  part(p,0,y,0,1,1,1,c,geometry).rotation.x=-pi/2
}
function slots(i){
  i=Math.min(i,visibleSlots-1)
  return [((i%5)-2)*.021,((i/5|0)-1.5)*.021]
}
function packModel(root){
  const pack=group(root)
  shell(pack,.116,.136,.092,0,wine)
  shell(pack,.117,.069,.093,-.012,ink)
  shell(pack,.112,.006,.089,.069,brass)
  part(pack,0,.073,0,.108,.002,.086,0x382735)
  const lid=group(pack,0,.073,.047)
  const flap=group(lid,0,0,-.047)
  shell(flap,.117,.046,.094,.023,wine)
  shell(flap,.118,.004,.095,.003,brass)
  part(flap,0,.032,-.048,.095,.003,.002,paper)
  // Gold crown and pixel pomegranate, with a split seed.
  for(const [j,row] of ['01010','00100','01110','11111','11011','01110'].entries())
    for(let i=0;i<5;i++)if(row[i]==='1')part(pack,(i-2)*.009,.012-j*.009,-.048,.009,.009,.002,j<2?brass:j===3&&i===1?paper:0xe94346)
  for(const y of [-.048,.024])part(pack,0,y,-.048,.107,.002,.002,brass)
  const sticks=[]
  for(const [r,h,y,c] of [[.0096,.034,.091,wine],[.008,.001,.1085,paper],[.0098,.003,.079,brass]]){
    const mesh=attach(pack,new T.InstancedMesh(tube,paint(c),visibleSlots))
    const matrix=new T.Matrix4()
    for(let i=0;i<visibleSlots;i++){
      const [x,z]=slots(i)
      mesh.setMatrixAt(i,matrix.makeScale(r,h,r).setPosition(x,y,z))
    }
    sticks.push(mesh)
  }
  return {pack,lid,sticks}
}
function lighterModel(root){
  const lighter=group(root)
  shell(lighter,.082,.09,.04,0,steel)
  shell(lighter,.083,.012,.041,-.028,brass)
  part(lighter,0,.006,-.022,.03,.03,.002,ink).rotation.z=pi/4
  part(lighter,0,.006,-.024,.016,.016,.002,brass).rotation.z=pi/4
  const cap=group(lighter,.042,.046,0)
  shell(group(cap,-.042),.082,.04,.04,.02,steel)
  part(lighter,.041,.045,0,.006,.035,.006,brass,tube).rotation.x=pi/2
  part(lighter,0,.059,0,.032,.029,.03,steel)
  for(const x of [-.01,0,.01])for(const y of [.054,.065])
    part(lighter,x,y,-.016,.003,.002,.003,ink,tube).rotation.x=pi/2
  part(lighter,0,.074,0,.01,.006,.01,ink,tube)
  const wheel=group(lighter,-.026,.061)
  part(wheel,0,0,0,.013,.024,.013,ink,tube).rotation.x=pi/2
  for(let i=0;i<6;i++)part(wheel,0,0,0,.003,.028,.022,steel).rotation.z=i*pi/6
  const flame=group(lighter,0,.075)
  for(const [y,r,h,color] of [[.023,.014,.052,0xff8421],[.014,.009,.034,0xffef99],[.004,.006,.012,0x83ceff]]){
    part(flame,0,y,-y*.15,r,h,r,new T.MeshBasicMaterial({color}),new T.ConeGeometry(1,1,7))
  }
  return {lighter,cap,wheel,flame}
}
function cigaretteModel(root){
  const stick=group(root)
  part(stick,0,.02,0,.0096,.04,.0096,wine,tube)
  for(const y of [.006,.035,.039])part(stick,0,y,0,.0098,.0015,.0098,brass,tube)
  const shaft=part(stick,0,0,0,.0095,1,.0095,paper,tube)
  const ember=part(stick,0,0,0,.0097,.005,.0097,new T.MeshBasicMaterial(),tube)
  const ash=part(stick,0,0,0,.0098,1,.0098,0x99928a,tube)
  return {stick,shaft,ember,ash}
}

// One draw call per active emitter pool. Billboards remain in world space after emission.
function particles(scene){
  const limit=64,free=[],matrix=new T.Matrix4(),scale=new V()
  const geo=new T.PlaneGeometry()
  const alpha=new T.InstancedBufferAttribute(new Float32Array(limit),1)
  geo.setAttribute('opacity',alpha)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute float opacity; varying float a; varying vec2 v;
    void main(){a=opacity;v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float a; varying vec2 v;
    void main(){
      float r=length(v)+.08*sin(v.y*9.+v.x*5.)+.06*cos(v.x*12.);
      float f=a<0.?1.-smoothstep(.6,.9,r):pow(max(0.,1.-r),1.7);
      gl_FragColor=vec4(a<-.8?vec3(1.,.49,.08):a<0.?vec3(.3):vec3(.74,.77,.81),abs(a)*f);
      #include <colorspace_fragment>
    }`})
  const mesh=attach(scene,new T.InstancedMesh(geo,mat,limit))
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.count=0
  for(let i=0;i<limit;i++)free.push({p:new V(),v:new V(),life:0})
  let cursor=0
  function emit(source,kind){
    const e=free[cursor++%limit],rand=()=>Math.random()-.5
    source.getWorldPosition(e.p)
    const breath=kind==='breath',spark=kind==='spark',fall=kind==='ash'
    e.v.set(rand()*.09,.08+Math.random()*.06,rand()*.07)
    if(breath){source.getWorldDirection(e.v).multiplyScalar(.38+rand()*.2);e.v.y+=rand()*.12;e.v.x+=rand()*.18}
    if(spark||fall)e.v.set(rand()*.6,spark?.5:-.12,rand()*.4)
    e.life=e.total=spark?.22:fall?.67:1.55+Math.random()*.75
    e.size=(breath?.31:spark?.009:fall?.012:.13)*(.75+Math.random()*.5)
    e.alpha=spark?-1:fall?-.7:breath?.115:.22
  }
  function tick(dt,camera){
    let n=0
    for(const e of free){
      if((e.life-=dt)<=0)continue
      const u=1-e.life/e.total
      e.p.addScaledVector(e.v,dt)
      if(e.alpha<0)e.v.y-=3*dt
      else{
        e.v.x+=dt*(.03+.09*Math.sin(u*7+e.total*5))
        e.v.y+=dt*.09;e.v.z*=Math.exp(-dt)
      }
      const r=e.size*(e.alpha<0?1:.14+u)
      scale.set(r,r*1.25,1)
      mesh.setMatrixAt(n,matrix.compose(e.p,camera.quaternion,scale))
      alpha.setX(n++,e.alpha<0?e.alpha:e.alpha*(1-u*u))
    }
    mesh.count=n;mesh.visible=n>0
    if(n){alpha.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true}
  }
  return {tick,emit,dispose(){mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose()}}
}

function glove(root,side,local){
  const hand=group(root)
  if(local){
    // Bake the existing camera-space hand pose once, then animate its anchor.
    const frame=group(hand)
    frame.rotation.y=pi
    frame.scale.x=-side
    const anchor=new T.Object3D()
    anchor.userData.action=side===1?'packGrip':'pinch'
    servingHand(frame,anchor)(anchor,1,1,0,1)
    return hand
  }
  part(hand,.065*side,-.043,-.021,.096,.092,.095,wine)
  for(let i=0;i<4;i++)
    part(hand,side*(i<2?.04:.052),.026-.027*i,-.003,.082,.023,.043,0xc7424c)
  part(hand,.021*side,-.022,-.047,.048,.045,.045,wine).rotation.z=side*.43
  return hand
}
function bundle(root){
  // Batch stationary details on each moving piece, preserving the pivots.
  const groups=new Map()
  for(const o of root.children)if(o.isMesh&&!o.isInstancedMesh&&o.geometry===cube){
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material).push(o)
  }
  for(const [m,parts] of groups)if(parts.length>1){
    const batch=attach(root,new T.InstancedMesh(cube,m,parts.length))
    parts.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);o.removeFromParent()})
    batch.castShadow=batch.receiveShadow=true
  }
}
function model(parent,local){
  const root=group(parent),right=glove(root,-1,local),left=glove(root,1,local)
  const props={...packModel(root),...lighterModel(root),...cigaretteModel(root)}
  const mouth=group(root,0,local?-.068:1.346,local?.105:.215)
  const light=local?attach(root,new T.PointLight(0xff8430,0,.42,1.4)):null
  for(const o of [right,left,props.pack,props.lighter,props.wheel])bundle(o)
  root.traverse(o=>o.raycast=()=>{})
  return {root,right,left,mouth,light,...props}
}
const cues={
  pack:[[0,'pick']],open:[[50,'packOpen']],take:[[300,'pullStick'],[990,'packOpen']],
  lighter:[[0,'pick']],light:[[40,'flipCap'],[360,'flint'],[450,'ignite'],[1240,'flameOff'],[1410,'flipCap']],
  cancel:[[0,'flameOff']],puff:[[560,'inhale']],ash:[[295,'ashFall']],out:[[320,'snuff']],discard:[[180,'rustleButt']]
}
export function smokingView(scene,camera,body=null,limbs=[]){
  const local=!body,delta=new V(),target=new V(),base=new V(),tip=new V(),grip=new V()
  let view,fx,s,offset=0,previous=-1,smoke=0,breath=0,cycle=0,queue=[],latest=0
  const sound=name=>{if(local)document.dispatchEvent(new CustomEvent('itemSound',{detail:name}))}
  function set(data){
    if(!data){if(s||latest){s=null;queue=[];latest=0}return}
    if(data.rev<=latest)return
    const now=performance.now()
    if(!local&&(latest||data.now-data.at<2200)){
      for(const event of [...data.history,data]){
        if(event.rev<=latest||!latest&&data.now-event.at>2400)continue
        queue.push(event)
      }
      queue=queue.slice(-6)
    }else{
      s=data;offset=data.now-now;previous=-1
    }
    latest=data.rev
  }
  function tick(dt,hidden=false,still=false){
    const now=performance.now()
    if(queue.length&&(!s||queue[0].action==='cancel'||now+offset-s.at>=(durations[s.action]||0))){
      s=queue.shift()
      offset=s.at-now;previous=-1
    }
    if(view)view.root.visible=false
    if(fx)fx.tick(dt,camera)
    if(!s||!s.action)return
    const time=now+offset,t=time-s.at,a=s.action,phase=stage(s,time)
    const crossed=at=>previous<at&&t>=at&&t-at<240
    if(!hidden)for(const [at,name] of cues[a]||[])if(crossed(at))sound(name)
    const spark=crossed(360)&&a==='light',flick=crossed(295)&&a==='ash'
    previous=t
    if(hidden||phase==='idle'&&t>=durations[a])return
    if(!view)view=model(body||scene,local)
    const {root,pack,lid,sticks,lighter,cap,wheel,flame,stick,shaft,ash,ember,left,right,light,mouth}=view
    root.visible=true
    if(local){
      root.position.copy(camera.position)
      root.quaternion.copy(camera.quaternion);root.rotateY(pi)
    }
    const ramp=(start,length)=>smooth((t-start)/length)
    const draw=a==='take',dropping=a==='discard',lighting=a==='light'
    const lift=lighting?ramp(390,720)-ramp(1270,610):a==='puff'?ramp(0,580)-ramp(1330,620):0
    const atRest=local?-.182:1.04
    const sway=still?0:.006*Math.sin(now*.003)
    const y=atRest+sway
    pack.visible=['pack','open','stow'].includes(a)||draw&&t<1500
    const lower=a==='pack'?1-ramp(0,520):draw?ramp(1040,460):a==='stow'?ramp(210,440):0
    pack.position.set(.085,y-lower*.36,local?.475:.42)
    pack.rotation.x=-.26
    lid.rotation.x=1.99*(a==='open'?ramp(0,480):draw?1-ramp(920,350):a==='stow'&&s.opened?1-ramp(0,320):0)
    for(const mesh of sticks)mesh.count=Math.min(visibleSlots,s.count??capacity,visibleSlots-Number(draw))
    const equip=a==='lighter',cancel=a==='cancel'
    lighter.visible=equip||cancel||lighting&&t<1900||dropping&&s.from==='lighter'&&t<400
    const retreat=equip?1-ramp(0,520):lighting?ramp(1430,470):dropping?ramp(0,400):0
    lighter.position.set(.137,y-.34*retreat,local?.45:.38)
    cap.rotation.z=-2.24*(lighting?ramp(0,330)-ramp(1340,330):cancel?1-ramp(0,380):0)
    wheel.rotation.z=lighting?-3*ramp(290,160):0
    flame.visible=lighting&&t>=430&&t<1240
    flame.scale.y=.94+.13*Math.sin(now*.052)
    stick.visible=!pack.visible||draw
    const tap=a==='ash'?Math.sin(pi*ramp(100,380)):0
    const press=a==='out'?Math.sin(pi*ramp(0,900)):0
    stick.position.set(-.158,y+.045-.065*press,local?.434:.36)
    stick.position.lerp(mouth.position,lift)
    stick.rotation.set((local?1.23:.93)+(local?-.21:.64)*lift+.65*tap+1.6*press,.62*(1-lift)+.24*lift,0,'YXZ')
    if(draw){
      const [x,z]=slots(s.count??capacity-1)
      base.set(x,.109+ramp(260,620)*.197,z).applyQuaternion(pack.quaternion).add(pack.position)
      const u=ramp(840,640)
      stick.position.lerp(base,1-u)
      stick.rotation.set((pi-.26)*(1-u)+(local?1.23:.93)*u,.62*u,0,'YXZ')
    }
    const burnClock=Math.min(s.ended||time,s.lit+burnTime)
    const age=s.lit?Math.max(0,burnClock-s.lit):0
    const burn=clamp(age/burnTime),end=.186-.14*burn
    shaft.scale.y=end-.04;shaft.position.y=.04+shaft.scale.y/2
    ember.position.y=end
    const sinceTap=s.ashAt&&s.ashAt<=burnClock?burnClock-s.ashAt:age
    const ashAge=sinceTap%12000
    ash.scale.y=.029*ashAge/12000
    ash.visible=ash.scale.y>.001;ash.position.y=end+.002+ash.scale.y/2
    const heat=(lighting?ramp(920,255):s.lit?1:0)*(1-smooth((burn-.976)/.024))*
      (a==='out'?1-ramp(210,560):a==='discard'?(s.from==='lit'?1-ramp(0,550):0):1)
    ember.material.color.setRGB(.16+heat*(.84+lift),.059+heat*(.068+.26*lift),.02)
    tip.copy(ember.position).applyQuaternion(stick.quaternion).add(stick.position)
    if(lighting)lighter.position.lerp(target.copy(tip).add(delta.set(.01,-.106,-.009)),ramp(455,630)-ramp(1240,580))

    right.visible=stick.visible&&(!dropping||t<850)
    grip.set(0,.034,0).applyQuaternion(stick.quaternion).add(stick.position)
    if(draw)grip.lerp(target.set(-.19,y-.29,.38),1-ramp(0,295))
    right.position.copy(grip)
    right.rotation.x=-.3*lift-.43*tap
    right.rotation.z=.48*lift
    if(dropping){
      const toss=.045*Math.sin(pi*ramp(0,320))
      const u=clamp((t-205)/895)
      stick.position.x-=.21*u;stick.position.z+=.52*u;stick.position.y+=toss+.31*u-1.6*u*u
      stick.rotation.x+=u*9
      right.position.y+=toss-.4*ramp(300,540)
    }
    if(light){
      if(flame.visible){
        light.position.copy(lighter.position)
        light.position.y+=.1
      }else light.position.copy(ember.position).applyQuaternion(stick.quaternion).add(stick.position)
      light.intensity=flame.visible?.037:stick.visible?heat*(.004+.008*lift):0
    }
    left.visible=pack.visible||lighter.visible
    left.position.copy(pack.visible?pack.position:lighter.position)
    if(!local)left.position.x+=pack.visible?.052:.036
    for(const {limb,arm,s:side} of limbs)if(arm){
      const hand=side===1?left:right
      if(!hand.visible)continue
      target.copy(hand.position).add(delta.set(.092*side,-.112,-.083)).sub(limb.position)
      limb.quaternion.setFromUnitVectors(down,delta.copy(target).normalize())
      limb.scale.y=target.length()/.53
    }
    const number=Math.floor(sinceTap/12000)
    if(!fx&&(heat||spark||flick||phase==='exhaling'))fx=particles(scene)
    if(spark)for(let i=0;i<8;i++)fx.emit(wheel,'spark')
    if(flick||heat&&number>cycle&&ashAge<220){
      for(let i=0;i<5;i++)fx.emit(ember,'ash')
      if(!flick)sound('ashFall')
    }
    cycle=number
    if(heat&&(smoke-=dt)<=0){fx.emit(ember,'tip');smoke=still?.18:.085}
    if(phase==='exhaling'&&(breath-=dt)<=0){
      for(let i=0;i<2;i++)fx.emit(mouth,'breath')
      breath=still?.14:.067
    }
  }
  function dispose(){
    fx?.dispose()
    view?.root.removeFromParent()
    view?.root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.geometry&&!o.isInstancedMesh&&o.geometry!==cube&&o.geometry!==tube)o.geometry.dispose()
      if(o.material?.isMeshBasicMaterial)o.material.dispose()
    })
  }
  return {set,tick,dispose}
}
