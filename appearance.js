// The original 45 IDs stay stable. IDs 100+ also encode scarf, glasses and pet.
export const coats=['#226779','#a23447','#385896','#278369','#854a82']
export const tones=['#edac80','#ac6347','#ffd1ae']
export const scarves=['#f3953a','#ef4658','#48c9b0','#ffe2ab','#ad80e1']
export function validLook(id){return Number.isInteger(id)&&((id>=0&&id<45)||(id>=100&&id<2800))}
export function appearance({actor,look}){
  const legacy=!validLook(look)||look<100
  const id=validLook(look)?legacy?look:look-100:actor%5
  return {coat:coats[id%5],skin:tones[Math.floor(id/5)%3],hat:Math.floor(id/15)%3,
    scarf:legacy?(actor%2?0:1):Math.floor(id/45)%5,glasses:Math.floor(id/225)%3,pet:Math.floor(id/675)}
}
