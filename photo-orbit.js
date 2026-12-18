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
