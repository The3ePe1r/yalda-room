// Alternate left and right from the first lot, without moving existing homes.
export function lot(index){
  return index===0?0:Math.ceil(index/2)*(index%2?-1:1)
}
export function street(data){
  const homes=new Map(),plates=new Map()
  // Keep the square accessible before the first homes opposite it are built.
  let left=0,right=3
  const home=Number(data.home??data.actor)
  Object.entries(data.homes).forEach(([id,name],index)=>{
    const at=lot(data.live?Number(id)-101:index)
    homes.set(at,{id,name,index,theme:data.themes[id]||0,own:Number(id)===data.actor,inside:Number(id)===home,open:!!data.doors?.[id]})
    plates.set(id,at)
    left=Math.min(left,at)
    right=Math.max(right,at)
  })
  return {homes,plates,left,right,origin:plates.get(String(data.actor)),home,homeAt:plates.get(String(home))}
}
// Rebase the active room without changing the player's world position.
export function rebaseX(x,oldOffset,newOffset){return x+oldOffset-newOffset}
export function nearDoor(x,z,offset,lot){return Math.abs(x+offset-lot*10)<.7&&z>=3.3&&z<=4.3}
export function nearby({left,right},center){
  const slots=[]
  for(let i=Math.max(left,center-8);i<=Math.min(right,center+8);i++)slots.push(i)
  return slots
}
