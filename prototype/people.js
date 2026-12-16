import {taxiPassengerPose} from './city.js'
import {remotePosition,remoteSnapshot,remoteYaw} from './remote-motion.js'
import {extraEmotePose} from './street.js'
import {appearance,coats,tones,validLook} from './appearance.js'
import * as T from './three.module.js'
import {communityGround} from './community.js'
import {build,group,cream,gold,dark} from './models.js'

// A compact camera-facing name tag, independent from the wooden house plaques.
function nameTag(person){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const font='30px body, Tahoma, sans-serif'
  ctx.font=font
  const name=(person.mayor?'شهردار · ':'')+String(person.name||'همسایه')
  const width=Math.min(440,Math.max(72,Math.ceil(ctx.measureText(name).width)+32))
  canvas.width=width*2
  canvas.height=96
  ctx.scale(2,2)
  ctx.font=font
  ctx.direction='rtl'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle='rgba(19,22,32,.92)'
  ctx.beginPath()
  ctx.roundRect(2,3,width-4,42,15)
  ctx.fill()
  ctx.fillStyle=person.mayor?'#ffdc82':'#fff5e8'
  ctx.fillText(name,width/2,24,width-20)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=T.LinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=false
  const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  const label=new T.Sprite(material)
  label.position.set(0,2.14,0)
  label.scale.set(width/48*.26,.26,1)
  label.raycast=()=>{}
  return label
}
function disposeTag(label){
  label.removeFromParent()
  label.material.map.dispose()
  label.material.dispose()
}

function neighbor(scene,person,preview=false){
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
    build(limb,b=>{
      b(0,-.24,0,.165,.49,.21,arm?coat:'#28213c')
      b(0,-.454,0,.175,.057,.22,arm?cream:dark)
      b(0,-.53,arm?0:.043,.18,.153,arm?.202:.31,arm?scarf:'#4c2731')
    })
    limbs.push({limb,arm,s})
  }
  const label=preview?null:nameTag(person)
  if(label)root.add(label)
  root.traverse(o=>o.raycast=()=>{})
  return {root,body,head,label,look:validLook(person.look)?person.look:person.actor%5,name:person.name,mayor:!!person.mayor,limbs,phase:0,track:null}
}

export function photoAvatar(scene,person){return neighbor(scene,person,true)}
export function crowd(scene,camera,discard,taxiPose=()=>null,currentOffset=()=>0){
  const peers=new Map()
  // One bounded instanced draw for all visible remote breaths.
  const breath=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xe9f3ff,transparent:true,opacity:.2,depthWrite:false}),80)
  breath.count=0;breath.frustumCulled=false;breath.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(breath)
  const puff=new T.Object3D()
  function update(players,offset){
    const now=performance.now(),ids=new Set(players.map(a=>a.actor))
    for(const [id,p] of peers)if(!ids.has(id)){
      disposeTag(p.label)
      discard(p.root)
      peers.delete(id)
    }
    for(const info of players){
      const fresh=!peers.has(info.actor)
      if(fresh)peers.set(info.actor,neighbor(scene,info))
      let p=peers.get(info.actor)
      if(p.track&&p.track.home===(info.home??null)&&info.at<p.track.at)continue
      if(p.look!==(validLook(info.look)?info.look:info.actor%5)){
        const next=neighbor(scene,info)
        next.root.position.copy(p.root.position)
        next.root.rotation.copy(p.root.rotation)
        disposeTag(p.label);discard(p.root)
        p={...p,...next,phase:p.phase,track:p.track,angle:p.angle}
        peers.set(info.actor,p)
      }
      if(p.name!==info.name||p.mayor!==!!info.mayor){
        disposeTag(p.label)
        p.label=nameTag(info)
        p.root.add(p.label)
        p.name=info.name;p.mayor=!!info.mayor
      }
      p.home=info.home??null
      const track=remoteSnapshot(p.track,info,now)
      if(!track)continue
      p.track=track
      if(fresh||!track.duration){const pos=remotePosition(track,now);p.root.position.set(pos.x-(p.home==null?offset:0),0,pos.z)}
      if(!fresh&&info.jump&&info.jump!==p.jump)p.air=.66
      p.jump=info.jump
      p.angle=info.yaw+Math.PI
      if(fresh)p.body.rotation.y=p.angle
      p.seated=info.seated
      p.actor=info.actor;p.taxi=info.taxi??null
      if(info.pair&&p.pair?.id!==info.pair.id){p.pair=info.pair;p.pairUntil=now+Math.max(0,info.pair.remaining)}
      else if(!info.pair){p.pair=null;p.pairUntil=0}
      p.communityFloor=info.communityFloor
      p.elevation=info.mayor&&Number.isFinite(info.elevation)?Math.max(0,Math.min(5.41,info.elevation)):0
      const shot=info.snowballs?.at(-1)
      if(shot&&p.snowId!==shot.id){p.snowId=shot.id;if(!fresh)p.throwTime=.65}
      if(info.emote&&info.emote.at!==p.emoteAt){
        p.emoteAt=info.emote.at
        p.emote=info.emote.kind
        p.emoteTime=Math.min(6.5,Math.max(0,info.emote.remaining/1000||0))
      }
    }
  }
  function tick(dt,still){
    const now=performance.now(),offset=currentOffset()
    let puffCount=0
    for(const p of peers.values()){
      const {root,body,head,limbs,label}=p
      if(!p.track)continue
      const passenger=p.taxi&&taxiPassengerPose(p.taxi,taxiPose(p.actor,p.taxi.id))
      const pos=remotePosition(p.track,now),x=pos.x-(p.home==null?offset:0)
      const gap=Math.hypot(x-root.position.x,pos.z-root.position.z)
      if(passenger)root.position.set(passenger.x-offset,0,passenger.z)
      else root.position.set(x,root.position.y,pos.z)
      p.air=Math.max(0,(p.air||0)-dt)
      root.position.y=passenger?0:communityGround(pos.x,pos.z,p.communityFloor)+(p.seated&&p.communityFloor!=null ? .18 : 0)+(p.seated?0:(p.elevation||0)+6*p.air*(.66-p.air))
      const dist=root.position.distanceTo(camera.position)
      const close=Math.hypot(root.position.x-camera.position.x,root.position.z-camera.position.z)<.32
      root.visible=!close&&(p.home==null?camera.position.z>=3.35:camera.position.z<3.35)
      label.visible=dist<15
      label.position.y=p.seated?1.99:2.14
      label.material.opacity=dist>12?Math.max(0,(15-dist)/3):1
      const partner=peers.get(p.pair?.with),paired=!passenger&&p.pair&&now<p.pairUntil
      const pairAngle=paired&&partner?Math.atan2(partner.root.position.x-root.position.x,partner.root.position.z-root.position.z):p.angle
      body.rotation.y=passenger?passenger.yaw:remoteYaw(body.rotation.y,pairAngle,dt)
      p.emoteTime=Math.max(0,(p.emoteTime||0)-dt)
      const emote=p.emoteTime>0&&!passenger?p.emote:null
      p.throwTime=Math.max(0,(p.throwTime||0)-dt)
      const t=6.5-p.emoteTime
      const sit=passenger?passenger.seat:p.seated||(emote==='sit'&&gap<.18&&!p.air)
      body.position.y=passenger?-.32*passenger.inside:sit?-.15:0
      body.rotation.x=0
      body.rotation.z=0
      head.rotation.set(0,0,0)
      const extra=extraEmotePose(emote,still?1:t,sit)
      if(extra){body.rotation.x=extra.bodyX;body.rotation.z=extra.bodyZ;body.position.y+=extra.lift;head.rotation.x=extra.headX;head.rotation.z=extra.headZ}
      const walk=still||sit?0:passenger?.inside>0?.45:Math.min(1,gap/Math.max(.016,dt)*.24)
      if(!passenger&&!sit&&!p.air&&!p.elevation&&root.visible&&gap<1&&gap>.002&&dist<14){
        p.stepDistance=(p.stepDistance||0)+gap
        if(p.stepDistance>.85&&now-(p.stepAt||0)>240){
          p.stepDistance=0;p.stepAt=now
          const dx=root.position.x-camera.position.x,dz=root.position.z-camera.position.z,pan=(dx*Math.cos(camera.rotation.y)-dz*Math.sin(camera.rotation.y))/Math.max(1,Math.hypot(dx,dz))
          document.dispatchEvent(new CustomEvent('remoteStep',{detail:{surface:p.home==null?'snow':'rug',volume:.33*(1-dist/14)**2,pan,x:root.position.x+(p.home==null?offset:0),z:root.position.z,yaw:body.rotation.y-Math.PI,actor:p.actor,home:p.home}}))
        }
      }else p.stepDistance=0
      if(!still&&!passenger&&root.visible&&p.home==null&&dist<18){
        for(let i=0;i<4&&puffCount<80;i++){
          const u=((now/1000+p.actor*.37)%3.5-i*.13)/.8
          if(u<=0||u>=1)continue
          const a=body.rotation.y,len=.26+u*.44,scale=(.035+u*.09)*Math.sin(Math.PI*u)
          puff.position.set(root.position.x+Math.sin(a)*len,root.position.y+(sit?1.27:1.41)+u*.21,root.position.z+Math.cos(a)*len)
          puff.scale.set(scale,scale*1.35,scale);puff.updateMatrix();breath.setMatrixAt(puffCount++,puff.matrix)
        }
      }
      p.phase+=dt*9
      if(emote==='dance'&&!sit){
        body.rotation.z=.12*Math.sin(t*8)
        body.position.y+=.045*(1+Math.sin(t*12))
      }
      if(emote==='laugh')body.rotation.x=.13+.075*Math.sin(t*15)
      if(emote==='bow'&&!sit)body.rotation.x=.38*Math.max(0,Math.sin(t*2.8))
      for(const {limb,arm,s} of limbs){
        limb.rotation.x=sit?(arm?-.31:-1.35):s*(arm?1:-1)*.52*walk*Math.sin(p.phase)
        limb.rotation.z=0
        limb.rotation.y=0
        if(paired&&arm&&(p.pair.kind==='hug'||s===1)){
          limb.rotation.x=p.pair.kind==='hug'?-1.08:-1.22+.16*Math.sin(now*.012)
          limb.rotation.z=p.pair.kind==='hug'?-s*.38:-.12
          continue
        }
        if(!still&&p.throwTime>0&&arm&&s===1){
          const u=.65-p.throwTime
          const pull=Math.sin(Math.PI*Math.min(1,u/.16))
          const follow=T.MathUtils.smoothstep(u,.055,.205)*(1-T.MathUtils.smoothstep(u,.21,.65))
          limb.rotation.set(.84*pull-1.85*follow,-.31*follow,.57*pull+.22*follow)
          continue
        }
        if(extra&&arm){
          const pose=s===1?extra.right:extra.left
          limb.rotation.set(pose.x,pose.y,pose.z)
        }else if(extra&&!arm&&!sit){limb.rotation.x+=s*extra.leg}
        else if(emote==='wave'&&arm&&s===1){
          limb.rotation.x=-.35
          limb.rotation.z=s*(2.35+.28*Math.sin(t*10))
        }else if(emote==='dance'&&arm&&!sit){
          limb.rotation.z=s*(1.15+.65*Math.sin(t*8+s))
          limb.rotation.x=.45*Math.sin(t*8+s)
        }else if(emote==='laugh'&&arm){
          limb.rotation.x=-1.05+.14*Math.sin(t*15)
          limb.rotation.z=s*.2
        }else if(emote==='bow'&&arm&&!sit){
          limb.rotation.x=-.3
        }
      }
      label.position.y=passenger?2.19:sit?1.99:2.14
    }
    breath.count=puffCount;breath.instanceMatrix.needsUpdate=true
  }
  function rebase(delta){
    for(const [id,p] of peers){
      if(p.home==null)p.root.position.x+=delta
      else{disposeTag(p.label);discard(p.root);peers.delete(id)}
    }
  }
  return {tick,update,rebase}
}


// Original closet UI and voxel model from Yaldane-Character.zip.
// The preview is rendered only on change or drag, not every world frame.
let mirror
export function outfitPicker(person,show,save){
  const options=(name,title,items,selected)=>`<fieldset><legend>${title}</legend>${items.map((item,i)=>
    `<label><input type="radio" name="${name}" value="${i}" ${i===selected?'checked':''} aria-label="${title} ${i+1}"><em ${item.startsWith('#')?'style="background:'+item+'"':''}>${item.startsWith('#')?'':item}</em></label>`
  ).join('')}</fieldset>`
  const current=validLook(person.look)?person.look:person.actor%5
  const read=f=>Number(f.get('coat'))+5*Number(f.get('tone'))+15*Number(f.get('hat'))
  show('کاراکتر من',`<div id="closet"><div id="mirror"></div><div>
    ${options('coat','پالتو',coats,current%5)}
    ${options('tone','رنگ پوست',tones,Math.floor(current/5)%3)}
    ${options('hat','کلاه',['منگوله','گربه‌ای','گوش‌دار'],Math.floor(current/15))}
    </div></div>`,'ذخیرهٔ ظاهر',f=>save(read(f)),'wardrobe')
  const box=document.querySelector('#closet')
  if(!box)return
  try{mirror??=new T.WebGLRenderer({alpha:true,antialias:true})}catch{
    box.firstChild.textContent='پیش‌نمایش سه‌بعدی روی این دستگاه در دسترس نیست.'
    return
  }
  const canvas=mirror.domElement
  box.firstChild.append(canvas)
  mirror.setSize(300,440,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.8,.8,1.18,-1.18,.1,15)
  camera.position.set(0,1.48,5)
  camera.lookAt(0,.95,0)
  let model,angle=.38,lastX=null
  function clear(){
    if(!model)return
    model.removeFromParent()
    model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    model=null
  }
  function draw(){
    if(!model)return
    model.rotation.y=angle
    mirror.render(scene,camera)
  }
  box.onchange=()=>{
    clear()
    model=neighbor(scene,{actor:person.actor,look:read(new FormData(box.closest('form')))},true).root
    draw()
  }
  box.onchange()
  canvas.onpointerdown=e=>{lastX=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(lastX!==null&&canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-lastX)*.025;lastX=e.clientX;draw()}
  }
  canvas.onpointerup=canvas.onpointercancel=()=>{lastX=null}
  box.closest('dialog').addEventListener('close',()=>{
    clear()
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
    mirror.renderLists.dispose()
    canvas.remove()
    box.remove()
  },{once:true})
}
