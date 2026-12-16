// Network snapshots remain in world coordinates, independently of scene rebasing.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function remotePosition(track,now){
  const t=track.duration?clamp((now-track.start)/track.duration,0,1):1
  return {x:track.fromX+(track.x-track.fromX)*t,z:track.fromZ+(track.z-track.fromZ)*t}
}
export function remoteSnapshot(track,sample,now){
  const {x,z,at}=sample,home=sample.home??null
  if(![x,z,at,now].every(Number.isFinite))return track
  const fresh=!track||track.home!==home
  if(!fresh&&at<=track.at)return track
  const dt=fresh?0:at-track.at,dist=fresh?0:Math.hypot(x-track.x,z-track.z)
  // Only an implausibly large displacement indicates a real teleport.
  // Normal movement, including mayor sprint, never snaps due to render lag.
  const teleport=!fresh&&dist>Math.max(28,dt*.016+4)
  const from=fresh||teleport?{x,z}:remotePosition(track,now)
  return {x,z,at,home,fromX:from.x,fromZ:from.z,start:now,
    duration:fresh||teleport?0:clamp(dt*.85,250,1600)}
}
export function remoteYaw(angle,target,dt){
  return angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-dt*10))
}
