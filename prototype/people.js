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
  const fur=['','#d98643','#fff1d2','#9caac2'][kind],ink='#382334',white='#ffebcc',hasScarf=!!scarf&&scarf!=='#00000000',hasScarf=!!scarf&&scarf!=='#00000000'
  build(body,b=>{
    b(0,.224,0,.272,.236,.425,fur)
    if(hasScarf){b(0,.296,.14,.302,.073,.181,scarf);b(0,.27,.239,.04,.05,.028,gold)}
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
      const style=appearance(person),{pet}=style
      const scarf=style.legacy?scarves[style.scarf]:style.scarfColor
      if(key===pet*16+(style.scarf||0))return
      key=pet*16+(style.scarf||0)
      if(friend)discard(friend.pet)
      friend=companion(scene,pet,scarf||'#00000000')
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

function identityNeighbor(scene,person,style,preview=false){
  const root=group(scene),body=group(root),head=group(body,0,1.42,0)
  const skin=tones[style.skin]||tones[0]
  const friend=companion(root,style.pet,style.scarfColor)
  const bodyScale=style.body===1?1.06:.96
  const topColor=palettes.top[style.top%palettes.top.length]
  const bottomColor=palettes.bottom[style.bottom%palettes.bottom.length]
  const outerColor=palettes.outer[(style.outerwear-1+palettes.outer.length)%palettes.outer.length]
  const hairColor=hairColors[style.hairColor]||hairColors[0]
  const shoeColors=['#f1e7d6','#d34b50','#30263a','#6d463b','#252b3b','#b98d62','#c6a9a0','#273f59','#486c64','#6b4a39','#25202a','#b52d43']
  // Neutral anatomy: no legacy coat, hat, scarf, boots or hair are part of this base.
  build(body,b=>{
    b(0,.91,0,.405*bodyScale,.58,.285,skin)
    b(0,1.245,0,.16,.13,.16,skin)
  })
  // One selected top occupies the torso garment slot.
  const topGroup=group(body)
  build(topGroup,b=>{
    b(0,.91,0,.47*bodyScale,.61,.345,topColor)
    if([1,2,5,6,7,12,15,19,20].includes(style.top)){
      b(0,1.205,.178,.245,.09,.028,topColor)
      b(0,1.145,.198,.105,.07,.02,cream)
    }
    if([3,10,13,21].includes(style.top)){
      b(0,1.19,.18,.27,.09,.025,cream)
      b(0,1.19,.199,.018,.085,.014,topColor)
    }
    if([8,16].includes(style.top))b(0,.91,.177,.23,.3,.025,skin)
    if([10,14,22,23,24].includes(style.top)){
      for(let i=-2;i<=2;i++)b(i*.078,.91,.181,.012,.51,.018,i%2?cream:gold)
    }
    if(style.top===11||style.top===24){
      for(let i=-2;i<=2;i++)b(i*.065,.94,.18,.025,.025,.025,i%2?red:gold,.785)
    }
    if([1,2,6,7,12,15,19,20].includes(style.top)){
      b(0,.62,.18,.31,.06,.025,topColor)
      b(0,.66,.197,.07,.33,.02,gold)
    }else b(0,.62,.18,.3,.035,.02,cream)
  })
  // Bottom slot: skirts are shaped as skirts; trousers are split into two legs.
  const bottomGroup=group(body)
  const skirt=[4,5,10,13,18].includes(style.bottom)
  build(bottomGroup,b=>{
    if(skirt){
      b(0,.54,0,.48,.22,.35,bottomColor)
      b(0,.35,0,.59,.22,.43,bottomColor)
      if([10,13,18].includes(style.bottom))for(let i=-4;i<=4;i++)b(i*.057,.35,.222,.025,.2,.018,cream)
      b(0,.65,.18,.49,.045,.03,bottomColor)
    }else{
      b(-.132,.39,0,.205,.48,.27,bottomColor)
      b(.132,.39,0,.205,.48,.27,bottomColor)
      if([8,9,14,17].includes(style.bottom)){
        for(const x of [-.24,.24])b(x,.46,.145,.075,.16,.025,style.bottom===8?wood:cream)
      }
      b(0,.64,.17,.46,.055,.025,bottomColor)
    }
  })
  // Outerwear is its own optional garment slot. Index zero is truly empty.
  if(style.outerwear>0){
    const outer=group(body)
    build(outer,b=>{
      const long=[1,2,6,7,14].includes(style.outerwear)
      b(0,long?.83:.94,0,.515,long?.85:.58,.39,outerColor)
      b(0,long?.83:.405:.94,.52,long?.85:.08,.035,outerColor)
      b(0,1.23,.02,.54,.07,.42,outerColor)
      for(const x of [-.19,.19]){
        b(x,.82,.22,.055,.055,.025,gold)
        b(x,1.02,.22,.055,.055,.025,gold)
      }
      if([3,12].includes(style.outerwear))for(let i=-2;i<=2;i++)b(i*.095,.88,.205,.025,.55,.025,outerColor)
      if(style.outerwear===6||style.outerwear===14){
        b(-.28,.78,0,.18,.68,.35,outerColor,0,0,.24)
        b(.28,.78,0,.18,.68,.35,outerColor,0,0,-.24)
      }
    })
  }
  // Arms are skin plus the sleeve belonging to the selected top/outerwear.
  const limbs=[]
  for(const side of [-1,1])for(const arm of [false,true]){
    const limb=group(body,side*(arm?.325:.132),arm?1.165:.625,0)
    build(limb,b=>{
      if(arm){
        b(0,-.24,0,.135,.49,.18,skin)
        b(0,-.24,0,.174,.49,.215,style.outerwear>0?outerColor:topColor)
        b(0,-.49,0,.18,.045,.22,cream)
        b(0,-.56,.025,.14,.12,.16,skin)
      }else{
        b(0,-.24,0,.145,.49,.18,skin)
        if(!skirt)b(0,-.24,0,.19,.49,.235,bottomColor)
        b(0,-.49,0,.19,.045,.235,bottomColor)
        const shoe=shoeColors[style.shoes%shoeColors.length]
        // A replaceable shoe object: the default red boot from the old avatar is absent.
        b(0,-.535,.055,.22,.145,.33,shoe)
        b(0,-.605,.07,.225,.03,.34,style.shoes===0?'#fffaf0':shoe)
        if([2,3,7,10].includes(style.shoes))b(0,-.49,.12,.19,.15,.17,shoe)
        if(style.shoes===6)b(0,-.49,.04,.205,.08,.29,shoe)
      }
    })
    limbs.push({limb,arm,s:side})
  }
  // Head and facial features are independent from hair and headwear.
  build(head,b=>{
    b(0,.025,0,.43,.39,.39,skin)
    for(const side of [-1,1]){
      b(side*.099,.018,.2,.044,.055,.022,dark)
      b(side*.15,-.025,.2,.059,.028,.018,'#dc795e')
      b(side*.22,.027,.02,.055,.145,.31,skin)
      b(side*.105,.035,.207,.045,.055,.02,dark)
    }
    b(0,-.074,.2,.078,.018,.018,dark)
    if([1,2,3,8,11,14].includes(style.expression))b(0,-.105,.214,.12,.025,.018,'#9b3c4c')
    if([4,5,11].includes(style.expression))b(0,-.105,.216,.075,.045,.018,'#a33d4b')
    if(style.expression===8)b(.105,.075,.22,.07,.022,.018,cream)
    if([6,12].includes(style.expression))for(const side of [-1,1])b(side*.105,.105,.208,.12,.025,.02,dark)
  })
  // Hair is rebuilt from the selected style only; no default hair-cap remains underneath.
  const hair=group(head)
  build(hair,b=>{
    const h=style.hair
    const backLong=[1,2,3,4,7,8,9,14,17,18,19,20,21,23,24,25,28,29].includes(h)
    const capWide=[0,5,6,10,11,12,13,15,16,22,26,27].includes(h)
    b(0,.225,-.035,capWide?.45:.4,.16,.39,hairColor)
    if(backLong)b(0,-.035,-.155,.45,.43,.17,hairColor)
    if([1,2,7,8,9,14,17,18,19,20,21,23,24,25,28,29].includes(h)){
      const length=[1,2,8,9,17,18,19,20,23,24,25,29].includes(h)?.58:.38
      for(const side of [-1,1])b(side*.225,-.05,-.015,.105,length,.15,hairColor,0,0,side*.04)
    }
    if([3,4,16,18,19,24,25,28].includes(h)){
      for(let i=-3;i<=3;i++)b(i*.061,.16,-.17,.085,.22+(h%3)*.035,.13,hairColor,0,0,i*.045)
    }
    if([5,6,12,13,15,16,22,26,27].includes(h)){
      b(0,.13,-.12,.43,.18,.16,hairColor)
      if([6,12,13,22,27].includes(h))b(0,.03,-.19,.31,.13,.1,hairColor)
    }
    if([7,8,9,18,19,20,21,23,24,25,29].includes(h)){
      for(let i=0;i<5;i++)b((i-2)*.083,-.12,-.17,.075,.39+(h%4)*.045,.13,hairColor,0,0,(i-2)*.035)
    }
    if([7,9,14,15,20,21].includes(h)){
      const pony=group(hair,.24,.14,-.12)
      build(pony,q=>{q(0,-.18,-.12,.15,.38,.16,hairColor);q(0,-.37,-.16,.11,.18,.12,hairColor)})
    }
    if([9,20,21].includes(h))for(const side of [-1,1]){
      const bun=group(hair,side*.19,.28,-.015)
      build(bun,q=>{q(0,0,0,.19,.19,.19,hairColor);q(0,.1,.015,.12,.1,.12,hairColor)})
    }
    if([0,5,10,11,13,15,16,22,26].includes(h)){
      const fringe=h===10||h===11||h===13||h===15||h===16
      if(fringe)for(let i=-2;i<=2;i++)b(i*.075,.115,.18,.082,.19,.12,hairColor,0,0,i*.08)
    }
    if(h===17||h===27)for(let i=-2;i<=2;i++)b(i*.075,.16,-.17,.045,.34,.08,hairColor,0,0,i*.12)
    if(h===26)for(let i=-2;i<=2;i++)b(i*.08,.22,-.13,.035,.18,.1,hairColor)
  })
  // Headwear has a dedicated empty slot. Index zero adds no geometry.
  if(style.hat>0){
    const hat=group(head)
    const c=['#493022','#75452c','#211713','#8e466d','#315b70','#b94d38','#2d675f','#9a6b45'][style.hat%8]
    build(hat,b=>{
      if([1,10,11].includes(style.hat)){
        b(0,.31,0,.49,.12,.45,c);b(0,.245,.02,.53,.055,.48,c)
        if(style.hat===10||style.hat===11)b(0,.39,0,.27,.12,.26,gold)
      }else if([2,4,8,12,13,14].includes(style.hat)){
        b(0,.3,0,.5,.08,.46,c);b(0,.37,-.04,.32,.18,.32,c)
        if(style.hat===2)b(0,.26,.18,.42,.045,.22,c)
        if(style.hat===13||style.hat===14)b(0,.47,0,.12,.13,.12,gold)
      }else{
        b(0,.29,0,.45,.08,.42,c)
        for(const side of [-1,1])b(side*.24,.12,0,.11,.24,.25,c)
      }
    })
  }
  if(style.glasses>0){
    const frame=style.glasses===2?gold:dark
    build(head,b=>{
      b(0,.02,.237,.086,.016,.018,frame)
      for(const side of [-1,1])for(const a of [-1,1]){
        b(side*.1,.02+.059*a,.236,.149,.015,.024,frame)
        b(side*.1+.069*a,.02,.236,.014,.12,.021,frame)
      }
    })
  }
  if(style.scarf>0){
    build(head,b=>{
      b(0,-.24,.215,.3,.085,.07,style.scarfColor)
      b(-.145,-.43,.22,.085,.36,.055,style.scarfColor)
      b(-.145,-.63,.24,.09,.07,.035,cream)
    })
  }
  if(style.accessory>0){
    build(root,b=>{
      const a=style.accessory
      if([1,2,18,19].includes(a)){
        b(0,1.02,.238,.16,.045,.025,a===2?'#f4dfc2':gold)
        b(0,.98,.25,.055,.07,.025,a===18?'#c52d43':cream)
      }else if([3,4,15].includes(a)){
        for(const side of [-1,1])b(side*.23,1.29,.02,.075,.11,.08,gold)
      }else if([5,6,12].includes(a)){
        b(.22,.72,.23,.06,.15,.035,gold)
      }else if([7,8,17].includes(a)){
        b(.3,.72,-.02,.19,.28,.14,a===8?'#4c526e':'#8d3446')
      }else if([10,11].includes(a)){
        b(0,1.28,.235,.2,.055,.04,a===10?'#a52a4a':'#34243a')
      }else b(0,1.02,.235,.16,.16,.035,a===13?'#b8e4ed':'#d5a4dc')
    })
  }
  const label=preview?null:nameTag(person)
  if(label)root.add(label)
  root.traverse(o=>o.raycast=()=>{})
  return {root,body,head,label,friend,look:person.look,name:person.name,mayor:!!person.mayor,limbs,phase:0,track:null}
}
function neighbor(scene,person,preview=false){
  const style=appearance(person)
  return style.legacy?legacyNeighbor(scene,person,preview):identityNeighbor(scene,person,style,preview)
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
  const controls=fields.map(([name,title,items],index)=>`<fieldset class="identity-option-group" data-group="${name}" ${index?'hidden':''}><legend>${title}</legend><div class="identity-options">${items.map((item,i)=>`<label class="identity-option"><input type="radio" name="${name}" value="${i}" ${i===current[name]?'checked':''}><em>${item}</em></label>`).join('')}</div></fieldset>`).join('')
  const tabs=fields.map(([name,title],i)=>`<button type="button" class="identity-tab ${i===0?'active':''}" data-tab="${name}">${title}</button>`).join('')
  const read=f=>encodeIdentity(Object.fromEntries(fields.map(([name])=>[name,Number(f.get(name)??current[name]??0)])))
  show('کاراکتر من',`<div id="closet" class="identity-closet"><div id="mirror" aria-label="پیش‌نمایش سه‌بعدی کاراکتر"></div><div class="identity-editor"><input id="identitySearch" type="search" placeholder="جست‌وجو در گزینه‌ها…"><nav class="identity-tabs" aria-label="دسته‌بندی‌های شخصی‌سازی">${tabs}</nav><div class="identity-controls">${controls}<p class="identity-hint">برای دیدن جزئیات، کاراکتر را با انگشت یا ماوس بچرخان.</p></div></div></div>`,'ذخیرهٔ ظاهر',f=>save(read(f)),'wardrobe')
  const box=document.querySelector('#closet')
  if(!box)return
  const form=box.closest('form'),groups=[...box.querySelectorAll('[data-group]')],tabButtons=[...box.querySelectorAll('[data-tab]')]
  function activate(name){
    groups.forEach(g=>g.hidden=g.dataset.group!==name)
    tabButtons.forEach(b=>b.classList.toggle('active',b.dataset.tab===name))
  }
  tabButtons.forEach(b=>b.addEventListener('click',()=>activate(b.dataset.tab)))
  const search=box.querySelector('#identitySearch')
  search.addEventListener('input',()=>{
    const q=search.value.trim().toLocaleLowerCase()
    if(!q){box.querySelectorAll('.identity-option').forEach(o=>o.hidden=false);activate(tabButtons.find(b=>b.classList.contains('active'))?.dataset.tab||'body');return}
    const matches=groups.map(g=>({g,items:[...g.querySelectorAll('.identity-option')].filter(o=>o.textContent.toLocaleLowerCase().includes(q))})).filter(x=>x.items.length)
    groups.forEach(g=>g.hidden=true)
    tabButtons.forEach(b=>b.classList.remove('active'))
    matches.forEach(({g,items})=>{g.hidden=false;g.querySelectorAll('.identity-option').forEach(o=>o.hidden=!items.includes(o))})
  })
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
