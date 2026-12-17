// Camera-only orbit. Never feed these coordinates to movement or presence.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function photoOrbit(orbit={},change={}){
  return {yaw:((Number.isFinite(orbit.yaw)?orbit.yaw:0)+(Number.isFinite(change.yaw)?change.yaw:0))%(Math.PI*2),
    pitch:clamp((Number.isFinite(orbit.pitch)?orbit.pitch:.18)+(Number.isFinite(change.pitch)?change.pitch:0),-.18,.85),
    distance:clamp(Number.isFinite(change.distance)?change.distance:(Number.isFinite(orbit.distance)?orbit.distance:3.6),1.35,6.5)}
}
export function photoCameraPose(anchor,orbit,allowed){
  const o=photoOrbit(orbit),dx=Math.sin(o.yaw)*Math.cos(o.pitch),dy=Math.sin(o.pitch),dz=Math.cos(o.yaw)*Math.cos(o.pitch)
  const point=d=>({x:anchor.x+dx*d,y:anchor.y+dy*d,z:anchor.z+dz*d})
  let distance=0
  for(let d=.12;d<o.distance;d+=.12){if(!allowed(point(d)))break;distance=d}
  if(distance>=o.distance-.13&&allowed(point(o.distance)))distance=o.distance
  return {...point(Math.max(.12,distance)),distance}
}
export function initialPhotoOrbit(anchor,yaw,allowed){
  const first=photoOrbit({yaw:yaw+Math.PI,pitch:.16,distance:3.6})
  if(photoCameraPose(anchor,first,allowed).distance>=2.6)return first
  let best=first,score=photoCameraPose(anchor,first,allowed).distance
  for(let i=1;i<12;i++){
    const test=photoOrbit(first,{yaw:i*Math.PI/6}),d=photoCameraPose(anchor,test,allowed).distance
    if(d>score){best=test;score=d}
  }
  return best
}

// A second-person view uses only already-visible avatars in this scene.
// Keep the current observer until another is clearly closer to avoid flicker.
export function observerView(anchor,peers,floor,current,allowed){
  let best=null,score=Infinity
  for(const p of peers){
    if(!p.root.visible||p.taxi||(p.communityFloor??0)!==floor)continue
    const {x,y,z}=p.root.position,eye=y+(p.seated?1.26:1.55)
    const dx=x-anchor.x,dy=eye-anchor.y,dz=z-anchor.z
    const distance=Math.hypot(dx,dy,dz)
    const rank=distance-(p.actor===current ? .75 : 0)
    if(distance<1.45||distance>6||rank>=score||Math.abs(dy)>1.6)continue
    let clear=true
    const steps=Math.ceil(distance/.14)
    for(let i=1;i<=steps;i++){
      const t=i/steps
      if(!allowed({x:anchor.x+t*dx,y:anchor.y+t*dy,z:anchor.z+t*dz})){clear=false;break}
    }
    if(clear){best={x,y:eye,z,distance,observer:p};score=rank}
  }
  return best
}
export function playView(anchor,yaw,pitch,mode,allowed){
  const front=mode===2
  const orbit={yaw:yaw+(front?Math.PI:0),pitch:front ? .13 : clamp(.19-pitch,-.15,.84),distance:front?2.75:3.25}
  return photoCameraPose(anchor,orbit,allowed)
}
