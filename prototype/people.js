import {taxiPassengerPose} from './city.js'
import {remotePosition,remoteSnapshot,remoteYaw} from './remote-motion.js'
import {extraEmotePose} from './street.js'
import {appearance,coats,tones,validLook,scarves,decodeIdentity,defaultIdentity} from './appearance.js'
import {encodeIdentity,bodyTypes,hairStyles,hairColors,tops,bottoms,outerwear,shoes,hats,glasses as glassesOptions,scarves as scarfOptions,accessories,expressions,palettes} from './identity-catalog.js'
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

function companion(parent,kind,scarf){
  if(!kind)return null
  const pet=group(parent),body=group(pet),tail=group(body,0,.254,-.193)
  const fur=['','#d98643','#fff1d2','#9caac2'][kind],ink='#382334',white='#ffebcc'
  build(body,b=>{
    b(0,.224,0,.272,.236,.425,fur)
    b(0,.296,.14,.302,.073,.181,scarf)
    b(0,.27,.239,.04,.05,.028,gold)
    b(0,.435,.169,.341,.302,.306,fur)
    b(0,.39,.33,.204,.105,.05,white)
    b(0,.42,.366,.047,.034,.027,kind===2?'#ee8e94':ink)
    for(const s of [-1,1]){
      b(s*.086,.475,.33,.043,.054,.03,ink)
      b(s*.093,.49,.348,.015,.017,.007,'!#ffffff')
      const h=kind===2?.29:.114
      b(s*.112,.564+h/2,.168,.099,h,.112,fur,-s*.13)
      b(s*.112,.57+h/2,.23,.045,h*.69,.016,'#e58b87',-s*.13)
      if(kind!==2)b(s*.124,.687,.169,.067,.041,.087,kind===3?ink:fur)
      if(kind===3)b(s*.126,.539,.308,.085,.097,.04,ink)
      for(const z of [-.14,.14])b(s*.088,.082,z,.075,.148,.096,white)
    }
    if(kind===1)for(let i=-1;i<=1;i++)b(i*.058,.565,.321,.027,.059,.022,'#a74e2b')
  })
  build(tail,b=>{
    if(kind===2)b(0,0,-.055,.128,.139,.123,white)
    else{
      b(0,.093,-.064,.093,.26,.092,fur,-.12,0,-.47)
      b(.018,.235,-.119,.094,.116,.094,white)
    }
  })
  pet.traverse(o=>o.raycast=()=>{})
  pet.position.set(-.54,.005,.12)
  let t=0
  return {pet,tick(dt,walking,still){
    if(!still)t+=dt
    body.position.y=still?0:walking?Math.abs(Math.sin(t*9))*(kind===2?.137:.055):.007*Math.sin(t*3)
    tail.rotation.z=still?0:.46*Math.sin(t*4)
  }}
}
export function localPet(scene,camera,discard,free){
  let friend,key
  const target=new T.Vector3()
  return {
    change(person){
      const {pet,scarf}=appearance(person)
      if(key===pet*5+scarf)return
      key=pet*5+scarf
      if(friend)discard(friend.pet)
      friend=companion(scene,pet,scarves[scarf])
      if(friend)friend.pet.visible=false
    },
    tick(dt,still,ground){
      if(!friend)return
      const {pet}=friend,p=camera.position
      if(camera.userData.taxiRide){pet.visible=false;return}
      const yaw=camera.rotation.y
      const open=[.83,-.83,0].some(side=>{
        target.set(p.x+side*Math.cos(yaw)-1.12*Math.sin(yaw),ground,p.z-side*Math.sin(yaw)-1.12*Math.cos(yaw))
        return free(target.x,target.z)
      })
      if(!open){pet.visible=false;return}
      const gap=pet.position.distanceTo(target)
      if(!pet.visible||gap>4||Math.abs(pet.position.y-ground)>.6||still)pet.position.copy(target)
      pet.visible=true
      const step=Math.min(1,dt*6/Math.max(.001,gap),1-Math.exp(-dt*5))
      if(gap>.13)pet.position.lerp(target,step)
      if(!free(pet.position.x,pet.position.z))pet.position.copy(target)
      const facing=gap>.3?Math.atan2(target.x-pet.position.x,target.z-pet.position.z):Math.atan2(p.x-pet.position.x,p.z-pet.position.z)
      pet.rotation.y=remoteYaw(pet.rotation.y,facing,still?1:dt)
      friend.tick(dt,gap>.2,still)
    }
  }
}

function neighbor(scene,person,preview=false){
  const root=group(scene),body=group(root),head=group(body,0,1.42,0)
  const {coat,skin,hat}=appearance(person)
  const style=appearance(person),scarf=scarves[style.scarf]
  const friend=companion(root,style.pet,scarf)
  build(body,b=>{
    b(0,.92,0,.49,.65,.34,coat)
    b(0,.615,0,.52,.094,.36,dark)
    b(0,.68,0,.51,.052,.355,gold)
    for(let i=0;i<3;i++)b(0,.78+i*.12,.18,.04,.04,.025,cream,.785)
    b(0,1.22,0,.54,.145,.42,style.legacy?scarf:style.scarfColor)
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
    if(style.glasses){
      const frame=style.glasses===1?dark:gold
      b(0,.02,.237,.086,.016,.018,frame)
      for(const s of [-1,1])for(const a of [-1,1]){
        b(s*.1,.02+.059*a,.236,.149,.015,.024,frame)
        b(s*.1+.069*a,.02,.236,.014,.12,.021,frame)
      }
    }
    b(0,-.074,.2,.078,.018,.018,dark)
    if(!style.legacy){
      if([2,3,8,11].includes(style.expression))b(0,-.105,.214,.12,.018,.018,'#9b3c4c')
      if(style.expression===4||style.expression===11)for(const s of [-1,1])b(s*.1,.11,.203,.045,.045,.02,'#fff0c8')
      if(style.expression===6||style.expression===12)for(const s of [-1,1])b(s*.1,.09,.207,.13,.025,.02,dark)
      if(style.expression===8)b(.105,.075,.22,.07,.022,.018,cream)
      if(style.expression===9)b(0,-.11,.22,.09,.025,.018,'#a33d4b')
    }
    if(!style.legacy){
      const hc=style.hairColor
      const h=hairStyles[style.hair]
      b(0,.225,-.015,.48,.18,.43,hc)
      if([1,2,3,4,7,8,9,14,17,18,19,20,21,23,24,25,28,29].includes(style.hair))b(0,-.035,-.16,.49,.38,.18,hc)
      if([1,2,7,8,9,18,19,20,21,23,24,25,29].includes(style.hair))for(const s of [-1,1])b(s*.23,-.035,-.01,.12,.44,.17,hc,0,0,s*.08)
      if([3,4,18,19,25,28].includes(style.hair))for(let i=-2;i<=2;i++)b(i*.085,.15,-.17,.1,.22,.13,hc,0,0,i*.09)
      if([0,5,6,12,13,16,17,22,26,27].includes(style.hair))b(0,.035,-.14,.47,.3,.16,hc)
      if([1,2,7,8,9,18,19,20,21,23,24,25,29].includes(style.hair))for(let i=0;i<5;i++)b((i-2)*.085,-.12,-.17,.085,.42+(style.hair%3)*.06,.14,hc,0,0,(i-2)*.05)
      if([10,14,15,16,23].includes(style.hair))b(0,.035,.19,.46,.12,.09,hc)
      if(style.hair===7||style.hair===9)for(const s of [-1,1])b(s*.14,-.27,.05,.09,.28,.11,hc)
    }
    b(0,.22,0,.47,.21,.435,coat)
    b(0,.15,0,.51,.084,.47,cream)
    if(!style.legacy&&style.hat>0){
      b(0,.34,0,.48,.11,.44,['#493022','#75452c','#211713','#8e466d'][style.hat%4])
      if(style.hat%3===0)b(0,.43,0,.27,.12,.25,gold)
    }else if(style.legacy && hat===0){
      b(0,.34,0,.31,.06,.33,coat)
      b(0,.408,0,.115,.115,.12,cream)
    }else if(style.legacy && hat===1){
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
  return {root,body,head,label,friend,look:validLook(person.look)?person.look:person.actor%5,name:person.name,mayor:!!person.mayor,limbs,phase:0,track:null}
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
      if(p.friend){
        p.friend.pet.visible=!passenger&&dist<19
        p.friend.pet.rotation.y=body.rotation.y
        p.friend.tick(dt,walk>.1,still)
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
  return {tick,update,rebase,visiblePeers:()=>peers.values()}
}


// Expanded layered character creator. Legacy appearance IDs remain untouched.
let mirror
export function outfitPicker(person,show,save){
  const legacy=appearance(person)
  const current=decodeIdentity(person.look)||{...defaultIdentity(),skin:tones.indexOf(legacy.skin)<0?0:tones.indexOf(legacy.skin),scarf:legacy.scarf+1,glasses:legacy.glasses,hat:legacy.hat,pet:legacy.pet}
  const fields=[
    ['body','مدل بدن',bodyTypes],['skin','رنگ پوست',tones],['hair','مدل مو',hairStyles],['hairColor','رنگ مو',hairColors],
    ['top','بالاتنه',tops],['bottom','پایین‌تنه',bottoms],['outerwear','لباس رویی',outerwear],['shoes','کفش',shoes],
    ['hat','کلاه',hats],['glasses','عینک',glassesOptions],['scarf','شال و روسری',scarfOptions],
    ['accessory','اکسسوری',accessories],['expression','حالت چهره',expressions],['pet','همراه',['بدون همراه','گربه','خرگوش','هاسکی']]
  ]
  const controls=fields.map(([name,title,items])=>`<fieldset class="identity-option-group"><legend>${title}</legend><div class="identity-options">${items.map((item,i)=>`<label class="identity-option"><input type="radio" name="${name}" value="${i}" ${i===current[name]?'checked':''}><em>${item}</em></label>`).join('')}</div></fieldset>`).join('')
  const read=f=>encodeIdentity(Object.fromEntries(fields.map(([name])=>[name,Number(f.get(name)??current[name]??0)])))
  show('کاراکتر من',`<div id="closet" class="identity-closet"><div id="mirror" aria-label="پیش‌نمایش سه‌بعدی کاراکتر"></div><div class="identity-controls">${controls}<p class="identity-hint">برای دیدن جزئیات، کاراکتر را با انگشت یا ماوس بچرخان.</p></div></div>`,'ذخیرهٔ ظاهر',f=>save(read(f)),'wardrobe')
  const box=document.querySelector('#closet')
  if(!box)return
  try{mirror??=new T.WebGLRenderer({alpha:true,antialias:true})}catch{
    box.firstChild.textContent='پیش‌نمایش سه‌بعدی روی این دستگاه در دسترس نیست.'
    return
  }
  const canvas=mirror.domElement
  box.firstChild.append(canvas)
  mirror.setPixelRatio(Math.min(devicePixelRatio||1,1.5))
  mirror.setSize(300,420,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.8,.8,1.18,-1.18,.1,15)
  camera.position.set(0,1.48,5);camera.lookAt(0,.95,0)
  scene.add(new T.HemisphereLight(0xffe6f4,0x76566b,2))
  const light=new T.DirectionalLight(0xffffff,2);light.position.set(-3,5,4);scene.add(light)
  let model,angle=.38,lastX=null
  function clear(){if(!model)return;model.removeFromParent();model.traverse(o=>{if(o.isInstancedMesh){o.geometry.dispose();o.material.dispose()}});model=null}
  function draw(){if(!model)return;model.rotation.y=angle;mirror.render(scene,camera)}
  function preview(){
    clear()
    const form=box.closest('form')
    const values=Object.fromEntries(fields.map(([name])=>[name,Number(new FormData(form).get(name)??current[name]??0)]))
    model=neighbor(scene,{actor:person.actor,look:encodeIdentity(values)},true).root
    draw()
  }
  box.onchange=preview
  preview()
  canvas.onpointerdown=e=>{lastX=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{if(lastX!==null&&canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-lastX)*.025;lastX=e.clientX;draw()}}
  canvas.onpointerup=canvas.onpointercancel=()=>{lastX=null}
  box.closest('dialog').addEventListener('close',()=>{
    clear();canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
    mirror.renderLists.dispose();canvas.remove();box.remove()
  },{once:true})
}
