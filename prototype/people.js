import * as T from './three.module.js'
import {build,group,cream,gold,dark} from './models.js'

function neighbor(scene,person,sign){
  const root=group(scene),body=group(root),head=group(body,0,1.42,0)
  const coat=['#226779','#a23447','#385896','#278369','#854a82'][person.actor%5]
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
    b(0,.025,0,.43,.39,.39,'#edac80')
    b(0,.08,-.075,.46,.39,.31,dark)
    for(const s of [-1,1]){
      b(s*.099,.018,.2,.044,.055,.022,dark)
      b(s*.15,-.025,.2,.059,.028,.018,'#dc795e')
      b(s*.22,.027,.02,.055,.145,.31,dark)
    }
    b(0,-.074,.2,.078,.018,.018,dark)
    b(0,.22,0,.47,.21,.435,coat)
    b(0,.15,0,.51,.084,.47,cream)
    b(0,.34,0,.31,.06,.33,coat)
    b(0,.408,0,.115,.115,.12,cream)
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
  const label=sign(0,2.1,0,person.name,root,person.actor)
  label.scale.setScalar(.73)
  root.traverse(o=>o.raycast=()=>{})
  return {root,body,label,limbs,goal:new T.Vector3(),phase:0}
}

export function crowd(scene,camera,sign,discard){
  const peers=new Map()
  function update(players,offset){
    for(const [id,p] of peers)if(!players.some(a=>a.actor===id)){
      discard(p.root)
      peers.delete(id)
    }
    for(const info of players){
      const fresh=!peers.has(info.actor)
      if(fresh)peers.set(info.actor,neighbor(scene,info,sign))
      const p=peers.get(info.actor)
      p.home=info.home??null
      p.goal.set(p.home==null?info.x-offset:info.x,0,info.z)
      if(fresh||p.goal.distanceTo(p.root.position)>12)p.root.position.copy(p.goal)
      if(!fresh&&info.jump&&info.jump!==p.jump)p.air=.66
      p.jump=info.jump
      p.angle=info.yaw+Math.PI
      p.seated=info.seated
    }
  }
  function tick(dt,still){
    for(const p of peers.values()){
      const {root,goal,body,limbs,label}=p
      const gap=root.position.distanceTo(goal)
      root.position.lerp(goal,still?1:1-Math.exp(-dt*2.7))
      p.air=Math.max(0,(p.air||0)-dt)
      root.position.y=p.seated?0:6*p.air*(.66-p.air)
      const dist=root.position.distanceTo(camera.position)
      root.visible=p.home==null
        ?camera.position.z>=3.35&&dist>1.65
        :camera.position.z<3.35&&dist>1.2
      label.visible=dist<15
      label.quaternion.copy(camera.quaternion)
      body.rotation.y=p.angle
      body.position.y=p.seated?-.15:0
      const walk=still||p.seated?0:Math.min(1,gap*3)
      p.phase+=dt*9
      for(const {limb,arm,s} of limbs)limb.rotation.x=p.seated?(arm?-.31:-1.35):s*(arm?1:-1)*.52*walk*Math.sin(p.phase)
    }
  }
  return {tick,update}
}
