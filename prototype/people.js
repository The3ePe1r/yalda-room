import {taxiPassengerPose} from './city.js'
import {extraEmotePose,normalizeAvatar,AVATAR_OPTIONS} from './street.js'
import * as T from './three.module.js'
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

function neighbor(scene,person){
  const root=group(scene),body=group(root),head=group(body,0,1.42,0)
  const avatar=normalizeAvatar(person.avatar,person.actor)
  const {coat,scarf,skin,hair}=Object.fromEntries(['coat','scarf','skin','hair'].map(k=>[k,AVATAR_OPTIONS[k][avatar[k]]]))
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
    b(0,.08,-.075,.46,.39,.31,hair)
    for(const s of [-1,1]){
      b(s*.099,.018,.2,.044,.055,.022,dark)
      b(s*.15,-.025,.2,.059,.028,.018,'#dc795e')
      b(s*.22,.027,.02,.055,.145,.31,hair)
    }
    b(0,-.074,.2,.078,.018,.018,dark)
    if(avatar.hat===0){
      b(0,.22,0,.47,.21,.435,coat)
      b(0,.15,0,.51,.084,.47,cream)
      b(0,.34,0,.31,.06,.33,coat)
      b(0,.408,0,.115,.115,.12,cream)
      for(let i=-2;i<=2;i++)b(.085*i,.255,.221,.044,.044,.011,gold,.785)
    }else if(avatar.hat===4){
      // Original ear geometry recovered from the archived Vercel deployment.
      b(0,.22,0,.47,.21,.435,coat)
      b(0,.15,0,.51,.084,.47,cream)
      for(const s of [-1,1]){
        b(s*.166,.35,0,.115,.135,.17,coat)
        b(s*.175,.43,0,.075,.05,.12,coat)
        b(s*.166,.355,.09,.06,.072,.02,scarf)
      }
    }else if(avatar.hat===1){
      b(0,.235,0,.48,.18,.44,coat);b(0,.34,0,.35,.06,.34,coat);b(0,.15,.13,.50,.045,.58,dark)
    }else{
      b(0,.214,-.015,.45,.11,.41,hair)
      for(let i=-2;i<=2;i++)b(i*.085,.15,.185,.082,.08+Math.abs(i)*.02,.08,hair)
      if(avatar.hat===2){b(0,.29,0,.48,.065,.22,scarf);for(const s of [-1,1]){b(s*.25,.09,0,.11,.32,.13,scarf);b(s*.26,.025,0,.13,.22,.22,cream)}}
    }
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
  const label=nameTag(person)
  root.add(label)
  root.traverse(o=>o.raycast=()=>{})
  return {root,body,head,label,avatarKey:JSON.stringify(avatar),name:person.name,mayor:!!person.mayor,limbs,goal:new T.Vector3(),phase:0}
}

export function crowd(scene,camera,discard,taxiPose=()=>null,currentOffset=()=>0){
  const peers=new Map()
  function update(players,offset){
    for(const [id,p] of peers)if(!players.some(a=>a.actor===id)){
      disposeTag(p.label)
      discard(p.root)
      peers.delete(id)
    }
    for(const info of players){
      const fresh=!peers.has(info.actor)
      if(fresh)peers.set(info.actor,neighbor(scene,info))
      let p=peers.get(info.actor)
      if(p.avatarKey!==JSON.stringify(normalizeAvatar(info.avatar,info.actor))){
        const next=neighbor(scene,info)
        next.root.position.copy(p.root.position)
        next.root.rotation.copy(p.root.rotation)
        disposeTag(p.label);discard(p.root)
        p={...p,...next,phase:p.phase,goal:p.goal}
        peers.set(info.actor,p)
      }
      if(p.name!==info.name||p.mayor!==!!info.mayor){
        disposeTag(p.label)
        p.label=nameTag(info)
        p.root.add(p.label)
        p.name=info.name;p.mayor=!!info.mayor
      }
      p.home=info.home??null
      p.goal.set(p.home==null?info.x-offset:info.x,0,info.z)
      if(fresh||p.goal.distanceTo(p.root.position)>12)p.root.position.copy(p.goal)
      if(!fresh&&info.jump&&info.jump!==p.jump)p.air=.66
      p.jump=info.jump
      p.angle=info.yaw+Math.PI
      p.seated=info.seated
      p.actor=info.actor;p.taxi=info.taxi??null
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
    for(const p of peers.values()){
      const {root,goal,body,head,limbs,label}=p
      const passenger=p.taxi&&taxiPassengerPose(p.taxi,taxiPose(p.actor,p.taxi.id))
      const gap=root.position.distanceTo(goal)
      if(passenger)root.position.set(passenger.x-currentOffset(),0,passenger.z)
      else root.position.lerp(goal,still?1:1-Math.exp(-dt*2.7))
      p.air=Math.max(0,(p.air||0)-dt)
      root.position.y=passenger?0:p.seated?0:(p.elevation||0)+6*p.air*(.66-p.air)
      const dist=root.position.distanceTo(camera.position)
      root.visible=p.home==null
        ?camera.position.z>=3.35&&dist>1.65
        :camera.position.z<3.35&&dist>1.2
      label.visible=dist<15
      label.position.y=p.seated?1.99:2.14
      label.material.opacity=dist>12?Math.max(0,(15-dist)/3):1
      body.rotation.y=passenger?passenger.yaw:p.angle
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
      const walk=still||sit?0:passenger?.inside>0?.45:Math.min(1,gap*3)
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
        if(p.throwTime>0&&arm&&s===1){limb.rotation.x=-1.9*Math.sin(Math.PI*p.throwTime/.65);limb.rotation.z=.25;continue}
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
  }
  return {tick,update}
}
