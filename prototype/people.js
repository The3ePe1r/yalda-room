import {wardrobe,identityParts,encodeIdentity} from './appearance.js'
import {coldBreath,mist} from './effects.js'
import {taxiPassengerPose} from './city.js'
import {remotePosition,remoteSnapshot,remoteYaw} from './remote-motion.js'
import {extraEmotePose} from './street.js'
import {appearance,coats,tones,validLook,scarves} from './appearance.js'
import {smokingView} from './smoking-view.js'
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
  const parts=identityParts(person.look),hairColor=wardrobe.dye[parts.dye]
  if(parts.base){head.scale.x=parts.base===1?.95:1.04;body.scale.x=parts.base===1?.96:1.04}
  if(parts.hair)build(head,b=>{
    b(0,.207,-.015,.46,.14,.41,hairColor)
    for(const side of [-1,1]){
      const length=[0,.12,.33,.16,.21,.15,side===1?.38:.12,.32][parts.hair]
      b(side*.213,.17-(length??.15)/2,-.02,.083,length??.15,.32,hairColor,side*.07)
      for(let j=0;j<3;j++)b(side*(.035+j*.063),.146+j*.014,.19,.085,.065,.06,hairColor,-.16)
    }
    const h=parts.hair
    if([8,11,12].includes(h)){
      for(let row=0;row<(h===12?5:3);row++)for(let k=0;k<12;k++){
        const a=k*Math.PI/6+row*.23,r=h===8?.26:.212
        if(row>1&&Math.cos(a)>.45)continue
        b(r*Math.sin(a),.24-row*.072,r*Math.cos(a),.106,.107,.103,hairColor,a)
      }
    }
    if(h===9||h===10||h===28)for(let k=-2;k<=2;k++){
      const axis=h===9?0:k*.076
      b(axis,.28+.022*(2-Math.abs(k)),h===9?k*.075:.05,.085,.12+(h===28?.06:0),.12,hairColor,k*.12)
    }
    if([13,14,15,16,25,29].includes(h))for(const side of (h===13||h===29?[-1,1]:[h===16?1:0])){
      const x=side*.21,z=h===16?0:-.18
      b(x,.25,z,.16,.14,.16,hairColor,.3)
      if(h!==13&&h!==25)for(let k=0;k<(h===15?6:4);k++)b(x+side*k*.016,.21-k*.07,z-.06,.128-k*.009,.11,.13,hairColor,side*.22)
      if(h===25)b(0,.18,-.23,.29,.17,.16,hairColor,.25)
    }
    if([17,18,19].includes(h))for(const side of (h===19?[0]:[-1,1]))for(let k=0;k<7;k++){
      const crown=h===18,a=k*.23
      b(crown?side*Math.sin(a)*.22:side*.21+.018*(k%2),crown?.27-.15*Math.sin(a):.15-k*.065,crown?.12-.22*Math.cos(a):side?.045:-.23,.084,.09,.082,hairColor,.55)
    }
    if([20,21,22,23,24,26,27].includes(h))for(let k=-3;k<=3;k++){
      const fringe=h>=21&&h<=24
      const length=h===20?.24+.11*Math.abs(k/3):h===21?.12:h===22?.15+k*.023:h===23?.05+.035*Math.abs(k):h===24?.05+.025*(k+3):h===26?.43-.032*Math.abs(k):.09+.027*((k+3)%3)
      b(k*.059,.22-length/2,fringe?.191:-.185,.067,length,.08,hairColor,h===22?-.18:h===24?.22:0)
    }
    if(parts.hair===3)b(0,.04,-.245,.15,.37,.13,hairColor,-.13)
    if(parts.hair===4)for(const side of [-1,1])for(let j=0;j<5;j++)b(side*(.21+.018*(j%2)),.03-j*.065,.09,.08,.086,.085,hairColor,.45)
    if(parts.hair===5)b(0,.33,-.09,.21,.19,.2,hairColor,.22)
    if(parts.hair===7)for(let j=0;j<7;j++)b((j-3)*.06,-.008,-.19,.09,.38,.1,hairColor,.12*Math.sin(j))
  })
  if(parts.detail)build(head,b=>{
    for(const side of [-1,1]){
      if(parts.detail===1)for(let j=0;j<3;j++)b(side*(.118+j*.023),-.035+(j%2)*.015,.214,.012,.012,.012,'#975844')
      if(parts.detail===2)b(side*.1,.075,.208,.09,.018,.024,dark,.18*side)
      if(parts.detail===3)b(side*.04,-.053,.219,.08,.031,.029,hairColor,.14*side)
      if(parts.detail===4)b(side*.044,-.063,.215,.026,.014,.018,dark,.48*side)
    }
  })
  if(parts.outer||parts.bottom===3||parts.back)build(body,b=>{
    if(parts.outer===1)for(let j=0;j<5;j++)b(0,.71+j*.10,0,.53,.094,.39,coat)
    if(parts.outer===2)for(const s of [-1,1])b(s*.078,1.09,.19,.082,.29,.035,cream,s*-.39)
    if(parts.outer===3){b(0,.76,0,.54,.4,.39,coat);b(0,.87,.01,.55,.045,.4,dark)}
    if(parts.outer===4)for(let j=0;j<6;j++)b(0,1.18-j*.09,-.11,.54+j*.025,.106,.27,coat)
    if(parts.bottom===3)for(let j=-3;j<=3;j++)b(j*.064,.55,.015,.071,.26,.37,j%2?dark:coat,j*-.047)
    if(parts.back){const x=parts.back===2?.20:0;b(x,.94,-.224,.31,.35,.14,scarf);b(x,.88,-.305,.24,.13,.04,coat);b(x,.99,-.307,.22,.03,.031,gold)}
  })
  const friend=companion(root,style.pet,scarf)
  build(body,b=>{
    b(0,.92,0,.47,.64,.32,skin)
    if(parts.outer){
    b(0,.92,0,.49,.65,.34,coat)
    b(0,.615,0,.52,.094,.36,dark)
    b(0,.68,0,.51,.052,.355,gold)
    if(parts.outer===2)for(let i=0;i<3;i++)b(0,.78+i*.12,.18,.04,.04,.025,cream,.785)
    }
    if(!parts.neckwear)return
    b(0,1.22,0,.54,.145,.42,scarf)
    b(-.15,1.05,.2,.125,.32,.052,scarf)
    b(-.15,.93,.201,.132,.045,.056,cream)
  })
  build(head,b=>{
    b(0,.025,0,.43,.39,.39,skin)

    for(const s of [-1,1]){
      b(s*.099,.018,.2,.044,.055,.022,dark)
      b(s*.15,-.025,.2,.059,.028,.018,'#dc795e')
      b(s*.218,.012,.005,.042,.084,.065,skin)
    }
    if(style.glasses){
      const frame=style.glasses===1?dark:gold
      b(0,.02,.237,.086,.016,.018,frame)
      for(const s of [-1,1])for(const a of [-1,1]){
        b(s*.1,.02+.059*a,.236,.149,.015,.024,frame)
        b(s*.1+.069*a,.02,.236,.014,.12,.021,frame)
      }
    }
    if(parts.detail!==4)b(0,-.074,.2,.078,.018,.018,dark)
    else b(0,-.076,.203,.069,.015,.021,dark)
    if(parts.headwear){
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
    }
  })
  const limbs=[]
  for(const s of [-1,1])for(const arm of [false,true]){
    const limb=group(body,s*(arm?.325:.132),arm?1.165:.625,0)
    build(limb,b=>{
      b(0,-.24,0,.165,.49,.21,arm&&parts.outer?coat:skin)
      if(!arm&&parts.bottom===1){b(0,-.24,0,.18,.47,.225,'#456078');b(.06,-.14,.115,.044,.11,.016,'#81909c')}
      if(!arm&&parts.bottom===2)b(0,-.23,0,.218,.43,.25,dark)
      if(!arm&&parts.shoes){const h=[0,.28,.12,.21][parts.shoes];b(0,-.55+h/2,0,.194,h,.238,parts.shoes===2?cream:'#704735');b(0,-.595,.046,.195,.032,.32,cream)}
      if(arm&&parts.outer)b(0,-.454,0,.175,.057,.22,cream)
      b(0,-.53,arm?0:.043,.18,.153,arm?.202:.31,!arm&&parts.shoes?(parts.shoes===2?cream:'#704735'):skin)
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
  const breath=mist(scene,80,'#fff6ea',.19)
  breath.count=0
  breath.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const puff=new T.Object3D()
  function update(players,offset){
    const now=performance.now(),ids=new Set(players.map(a=>a.actor))
    for(const [id,p] of peers)if(!ids.has(id)){
      disposeTag(p.label)
      p.items.dispose()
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
        disposeTag(p.label);p.items?.dispose();discard(p.root)
        p={...p,...next,items:null,phase:p.phase,track:p.track,angle:p.angle}
        peers.set(info.actor,p)
      }
      if(p.name!==info.name||p.mayor!==!!info.mayor){
        disposeTag(p.label)
        p.label=nameTag(info)
        p.root.add(p.label)
        p.name=info.name;p.mayor=!!info.mayor
      }
      p.items??=smokingView(scene,camera,p.body,p.limbs)
      p.items.set(info.smoking)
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
      p.phase+=dt*9
      if(emote==='dance'&&!sit){
        body.rotation.z=.12*Math.sin(t*8)
        body.position.y+=.045*(1+Math.sin(t*12))
      }
      if(emote==='laugh')body.rotation.x=.13+.075*Math.sin(t*15)
      if(emote==='bow'&&!sit)body.rotation.x=.38*Math.max(0,Math.sin(t*2.8))
      for(const {limb,arm,s} of limbs){
        limb.scale.y=1
        limb.rotation.y=0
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
      if(!still&&!passenger&&root.visible&&p.home==null&&dist<18&&puffCount<80){
        const t=now/1000+p.actor*.37
        const count=Math.max(4,Math.min(32,Math.floor(80/peers.size)))
        head.updateWorldMatrix(true,false)
        for(let i=0;i<count&&puffCount<80;i++){
          const density=coldBreath(puff,t,i,count,1)
          if(!density)continue
          puff.position.y-=.074
          puff.position.z+=.235
          puff.position.applyMatrix4(head.matrixWorld)
          puff.updateMatrix()
          breath.geometry.attributes.density.setX(puffCount,density)
          breath.setMatrixAt(puffCount++,puff.matrix)
        }
      }
      p.items.tick(dt,!root.visible||dist>13||!!emote||p.throwTime>0,still)
      label.position.y=passenger?2.19:sit?1.99:2.14
    }
    breath.count=puffCount
    if(puffCount){
      breath.instanceMatrix.needsUpdate=true
      breath.geometry.attributes.density.needsUpdate=true
    }
  }
  function rebase(delta){
    for(const [id,p] of peers){
      if(p.home==null)p.root.position.x+=delta
      else{disposeTag(p.label);p.items?.dispose();discard(p.root);peers.delete(id)}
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
  const style=appearance(person)
  const parts=identityParts(person.look),classic=parts.classic
  const current=validLook(classic)?classic>=100?(classic-100)%45:classic:person.actor%5
  const classicRead=f=>Number(f.get('coat'))+5*Number(f.get('tone'))+15*Number(f.get('hat'))+100+45*Number(f.get('scarf'))+225*Number(f.get('glasses'))+675*Number(f.get('pet'))
  const read=f=>encodeIdentity(classicRead(f),Object.fromEntries(Object.keys(wardrobe).map(k=>[k,Number(f.get(k))])))
  show('اتاق پرو یلدانه',`<div id="closet"><div id="mirror"></div><div>
    ${Object.entries(wardrobe).map(([key,items])=>options(key,({base:'مدل بدن',hair:'مدل مو',dye:'رنگ مو',outer:'لباس رویی',bottom:'پایین‌تنه',shoes:'کفش',detail:'چهره',back:'کیف',headwear:'پوشش سر',neckwear:'پوشش گردن'})[key],items,parts[key])).join('')}
    ${options('coat','پالتو',coats,current%5)}
    ${options('tone','رنگ پوست',tones,Math.floor(current/5)%3)}
    ${options('hat','کلاه',['منگوله','گربه‌ای','گوش‌دار'],Math.floor(current/15))}
    ${options('scarf','شال',scarves,style.scarf)}
    ${options('glasses','عینک',['بدون','مشکی','طلایی'],style.glasses)}
    ${options('pet','همراه',['ندارم','گربه','خرگوش','هاسکی'],style.pet)}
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
  const form=box.closest('form')
  const tools=document.createElement('section')
  tools.className='wardrobe-tools'
  box.lastElementChild.prepend(tools)
  function control(label,fn){
    const btn=document.createElement('button')
    btn.type='button';btn.textContent=label;btn.onclick=fn;tools.append(btn)
  }
  function apply(id){
    const data=identityParts(id),legacy=data.classic>=100?data.classic-100:data.classic
    Object.assign(data,{coat:legacy%5,tone:Math.floor(legacy/5)%3,hat:Math.floor(legacy/15)%3,scarf:appearance({actor:person.actor,look:id}).scarf,pet:Math.floor(legacy/675),glasses:Math.floor(legacy/225)%3})
    for(const [k,v] of Object.entries(data)){const input=form.querySelector('input[name="'+k+'"][value="'+v+'"]');if(input)input.checked=true}
    render()
  }
  const render=box.onchange,undo=[],redo=[]
  let last=read(new FormData(form))
  box.onchange=()=>{undo.push(last);redo.length=0;last=read(new FormData(form));render()}
  control('واگرد',()=>{if(undo.length){redo.push(last);apply(last=undo.pop())}})
  control('تکرار',()=>{if(redo.length){undo.push(last);apply(last=redo.pop())}})
  control('نمای صورت / تمام‌قد',()=>{camera.zoom=camera.zoom===1?1.8:1;camera.lookAt(0,camera.zoom===1?.95:1.45,0);camera.updateProjectionMatrix();draw()})
  const search=document.createElement('input')
  search.placeholder='جست‌وجوی لباس و مدل';search.type='search';tools.append(search)
  search.oninput=()=>{
    const query=search.value.trim()
    for(const field of box.querySelectorAll('fieldset')){
      let count=0
      for(const label of field.querySelectorAll('label')){
        const matches=(field.querySelector('legend').textContent+' '+label.textContent).includes(query)
        label.style.display=matches?'':'none'
        if(matches)count++
      }
      field.hidden=!count
    }
  }
  control('ظاهر تصادفی',()=>{
    undo.push(last);redo.length=0
    const randomParts=Object.fromEntries(Object.entries(wardrobe).map(([k,v])=>[k,Math.floor(Math.random()*v.length)]))
    apply(last=encodeIdentity(classicRead(new FormData(form)),randomParts))
  })
  const slots=document.createElement('select'),title=document.createElement('input')
  title.maxLength=32;title.placeholder='نام ست';slots.setAttribute('aria-label','ست‌های این دستگاه')
  tools.append(slots,title)
  const storageKey='yalda-outfits-'+person.actor
  let saved=[]
  try{saved=JSON.parse(localStorage.getItem(storageKey)||'[]').slice(0,10)}catch{}
  function names(){const i=slots.selectedIndex;slots.replaceChildren();for(let j=0;j<10;j++)slots.add(new Option(saved[j]?.name||'ست '+(j+1),j));slots.selectedIndex=Math.max(0,i)}
  names()
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify(saved));names()}catch{title.placeholder='حافظهٔ دستگاه در دسترس نیست'}}
  control('ذخیره در این جایگاه',()=>{const i=slots.selectedIndex;saved[i]={name:title.value.trim()||'ست '+(i+1),look:last};persist()})
  control('پوشیدن ست',()=>{const v=saved[slots.selectedIndex]?.look;if(validLook(v)){undo.push(last);redo.length=0;apply(last=v)}})
  control('حذف ست',()=>{saved[slots.selectedIndex]=null;persist()})
  render()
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
