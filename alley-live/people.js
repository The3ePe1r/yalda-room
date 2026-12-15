import {mist} from './effects.js'
import {appearance,coats,tones} from './appearance.js'
import * as T from './three.module.js'
import {build,group,cream,gold,dark} from './models.js'

function neighbor(scene,person,sign){
  const root=group(scene),body=group(root),head=group(body,0,1.42,0)
  const {coat,skin,hat}=appearance(person)
  const scarf=person.actor%2?'#f3953a':'#ef4658'
  build(body,b=>{
    b(0,.92,0,.49,.65,.34,coat)
    b(0,.615,0,.52,.094,.36,dark)
    b(0,.68,0,.51,.052,.355,gold)
    for(let i=0;i<3;i++)b(0,.78+i*.12,.18,.04,.04,.025,cream,.785)
    b(0,1.22,0,.54,.145,.42,scarf)
    b(-.15,1.05,.2,.125,.32,.052,scarf)
    b(-.15,.93,.201,.132,.045,.056,cream)
  })
  build(head,b=>{
    b(0,.025,0,.43,.39,.39,skin)
    b(0,.08,-.075,.46,.39,.31,dark)
    for(const s of [-1,1]){
      b(s*.099,.018,.2,.044,.055,.022,dark)
      b(s*.15,-.025,.2,.059,.028,.018,'#dc795e')
      b(s*.22,.027,.02,.055,.145,.31,dark)
    }
    b(0,-.074,.2,.078,.018,.018,dark)
    b(0,.22,0,.47,.21,.435,coat)
    b(0,.15,0,.51,.084,.47,cream)
    if(hat===0){
      b(0,.34,0,.31,.06,.33,coat)
      b(0,.408,0,.115,.115,.12,cream)
    }else if(hat===1){
      for(const s of [-1,1]){
        b(s*.166,.35,0,.115,.135,.17,coat)
        b(s*.175,.43,0,.075,.05,.12,coat)
        b(s*.166,.355,.09,.06,.072,.02,scarf)
      }
    }else{
      b(0,.324,0,.42,.055,.38,cream)
      for(const s of [-1,1]){
        b(s*.247,.06,0,.093,.23,.26,coat)
        b(s*.256,-.064,0,.092,.055,.26,cream)
        b(s*.30,.055,0,.025,.104,.104,gold,0,0,.785)
      }
    }
    for(let i=-2;i<=2;i++)b(.085*i,.255,.221,.044,.044,.011,gold,.785)
  })
  const limbs=[]
  for(const s of [-1,1])for(const arm of [false,true]){
    const limb=group(body,s*(arm?.325:.132),arm?1.165:.625,0)
    const joint=group(limb,0,-.29,0)
    build(limb,b=>b(0,-.143,0,.165,.322,.21,arm?coat:'#28213c'))
    build(joint,b=>{
      b(0,-.088,0,.165,.22,.21,arm?coat:'#28213c')
      b(0,-.164,0,.175,.057,.22,arm?cream:dark)
      b(0,-.24,arm?0:.043,.18,.153,arm?.202:.31,arm?scarf:'#4c2731')
    })
    limbs.push({limb,joint,arm,s})
  }
  const label=sign?.(0,2.1,0,person.name,root)
  root.traverse(o=>o.raycast=()=>{})
  return {look:person.look,root,body,label,limbs,goal:new T.Vector3(),phase:0,walk:0,breath:(person.actor*.83+1.5)%3.8}
}

export function crowd(scene,camera,sign,discard){
  const peers=new Map()
  const vapor=mist(scene,20*14,'#e6efff',.23)
  const puff=new T.Object3D()
  vapor.count=0
  function update(players,offset){
    for(const [id,p] of peers)if(!players.some(a=>a.actor===id)){
      discard(p.root)
      peers.delete(id)
    }
    for(const info of players){
      const old=peers.get(info.actor)
      if(old&&old.look!==info.look){
        discard(old.root)
        peers.delete(info.actor)
      }
      const fresh=!peers.has(info.actor)
      if(fresh)peers.set(info.actor,neighbor(scene,info,sign))
      const p=peers.get(info.actor)
      p.goal.set(info.x-offset,0,info.z)
      if(fresh||p.goal.distanceTo(p.root.position)>12)p.root.position.copy(p.goal)
      if(!fresh&&info.jump&&info.jump!==p.jump)p.air=.66
      p.jump=info.jump
      p.angle=info.yaw+Math.PI
      if(fresh)p.body.rotation.y=p.angle
      p.seated=info.seated
      p.room=info.room??null
    }
  }
  function tick(dt,still){
    let n=0
    for(const p of peers.values()){
      const {root,goal,body,limbs,label}=p
      const dx=goal.x-root.position.x,dz=goal.z-root.position.z
      const gap=Math.hypot(dx,dz)
      const step=still?gap:Math.min(gap*(1-Math.exp(-dt*3)),dt*6)
      const k=gap?step/gap:0
      root.position.x+=dx*k
      root.position.z+=dz*k
      p.air=Math.max(0,(p.air||0)-dt)
      const jump=p.seated?0:6*p.air*(.66-p.air)
      root.position.y=jump
      const dist=root.position.distanceTo(camera.position)
      root.visible=p.room===(camera.userData.room??null)&&dist>(p.room===null?1.65:.65)
      label.visible=dist<15
      label.scale.setScalar(T.MathUtils.smoothstep(dist,10,15)*-.25+Math.min(1.25,Math.max(.54,dist*.29)))
      label.quaternion.copy(camera.quaternion)
      const turn=p.angle-body.rotation.y
      body.rotation.y+=still?turn:Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-12*dt))
      const gait=Math.min(1,step/Math.max(.001,dt*2))
      p.walk=still||p.seated||jump?0:T.MathUtils.damp(p.walk,gait,14,dt)
      if(!jump&&!p.seated)p.phase=(p.phase+step*4.5)%(2*Math.PI)
      const swing=Math.sin(p.phase)*p.walk
      body.position.y=p.seated?-.28:.033*p.walk*Math.cos(p.phase*2)
      label.position.y=2.1+body.position.y
      for(const {limb,joint,arm,s} of limbs){
        const lift=Math.max(0,s*Math.cos(p.phase))*p.walk
        const upper=arm?.42*s*swing:-.59*s*swing-.23*lift
        const bend=arm?-.14-.27*p.walk:.72*lift
        const pose=p.seated?(arm?-.39:-1.45):upper-jump*(arm?1.12:.85+s*.31)
        const flex=p.seated?(arm?-.84:1.45):bend+jump*(arm?-.36:1.1)
        limb.rotation.x=still?pose:T.MathUtils.damp(limb.rotation.x,pose,23,dt)
        joint.rotation.x=still?flex:T.MathUtils.damp(joint.rotation.x,flex,23,dt)
      }
      p.breath=(p.breath+dt)%3.8
      if(still||!root.visible||dist>13||p.room!==null)continue
      for(let i=0;i<14;i++){
        const u=(p.breath-i*.055)/1.58
        if(u<=0||u>=1)continue
        puff.position.set(.085*u*Math.sin(i*12),1.346+u*(.21+.11*Math.cos(i*5)),.224+.93*u)
        puff.position.applyQuaternion(body.quaternion).add(body.position).add(root.position)
        const r=(.038+.123*u)*Math.sin(Math.PI*u)
        puff.scale.set(r,r*1.35,r)
        puff.updateMatrix()
        vapor.geometry.attributes.density.setX(n,1-T.MathUtils.smoothstep(u,.3,1))
        vapor.setMatrixAt(n++,puff.matrix)
      }
    }
    vapor.count=n
    vapor.geometry.attributes.density.needsUpdate=true
    vapor.instanceMatrix.needsUpdate=true
  }
  return {tick,update}
}

let mirror
export function outfitPicker(person,show,save){
  const options=(name,title,items,selected)=>`<fieldset><legend>${title}</legend>${items.map((item,i)=>
    `<label><input type="radio" name="${name}" value="${i}" ${i===selected?'checked':''} aria-label="${title} ${i+1}"><em ${item.startsWith('#')?'style="background:'+item+'"':''}>${item.startsWith('#')?'':item}</em></label>`
  ).join('')}</fieldset>`
  const current=person.look??person.actor%5
  const read=f=>Number(f.get('coat'))+5*Number(f.get('tone'))+15*Number(f.get('hat'))
  show('کاراکتر من',`<div id="closet"><div id="mirror"></div><div>
    ${options('coat','پالتو',coats,current%5)}
    ${options('tone','رنگ پوست',tones,Math.floor(current/5)%3)}
    ${options('hat','کلاه',['منگوله','گربه‌ای','گوش‌دار'],Math.floor(current/15))}
    </div></div>`,'ذخیرهٔ ظاهر',f=>save(read(f)))
  const box=document.querySelector('#closet')
  mirror??=new T.WebGLRenderer({alpha:true,antialias:true})
  const canvas=mirror.domElement
  box.firstChild.append(canvas)
  mirror.setSize(300,440,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.8,.8,1.18,-1.18,.1,15)
  camera.position.set(0,1.48,5)
  camera.lookAt(0,.95,0)
  let model,angle=.38
  function clear(){
    if(!model)return
    model.removeFromParent()
    model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  }
  function draw(){
    model.rotation.y=angle
    mirror.render(scene,camera)
  }
  box.onchange=()=>{
    clear()
    model=neighbor(scene,{actor:person.actor,look:read(new FormData(box.closest('form')))}).root
    draw()
  }
  box.onchange()
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{
    if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.025;draw()}
  }
  box.closest('dialog').addEventListener('close',()=>{
    clear()
    canvas.onpointerdown=canvas.onpointermove=null
    mirror.renderLists.dispose()
    box.remove()
  },{once:true})
}
