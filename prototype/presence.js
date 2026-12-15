// A short-lived snapshot, completely separate from letters and house records.
export function updatePresence(rows,player,input,now){
  const {actor,name}=player
  const {x,z,yaw,seated,leave}=input
  if(!leave&&(![x,z,yaw].every(Number.isFinite)||Math.abs(x)>1e7||z<3.35||
    z>(Math.abs(x-20)<9.36?19.39:12.24)))return
  const active=rows.filter(p=>now-p.at<12000)
  const others=active.filter(p=>p.actor!==actor)
  if(leave)return {rows:others,save:others.length!==rows.length,players:[]}
  const round=v=>Math.round(v*20)/20
  const self={actor,name,x:round(x),z:round(z),yaw:round(yaw%(2*Math.PI)),seated:!!seated,at:now}
  const old=active.find(p=>p.actor===actor)
  const save=!old||now-old.at>=6000||['x','z','yaw','seated'].some(k=>self[k]!==old[k])
  const distance=p=>Math.hypot(p.x-x,p.z-z)
  const players=others.filter(p=>distance(p)<42).sort((a,b)=>distance(a)-distance(b)).slice(0,20)
  return {rows:[...others,self],save,players}
}
