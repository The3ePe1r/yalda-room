// Stable wardrobe IDs. Uncustomized accounts keep their original coat.
export const coats=['#226779','#a23447','#385896','#278369','#854a82']
export const tones=['#edac80','#ac6347','#ffd1ae']
export function validLook(id){return Number.isInteger(id)&&id>=0&&id<45}
export function appearance({actor,look}){
  const id=validLook(look)?look:actor%5
  return {coat:coats[id%5],skin:tones[Math.floor(id/5)%3],hat:Math.floor(id/15)}
}
