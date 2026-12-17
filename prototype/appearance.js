// The original 45 IDs stay stable. IDs 100+ also encode scarf, glasses and pet.
import {decodeIdentity,defaultIdentity,IDENTITY_BASE,palettes,hairColors,scarves as scarfNames} from './identity-catalog.js'
export {decodeIdentity,defaultIdentity,IDENTITY_BASE}
export const coats=['#226779','#a23447','#385896','#278369','#854a82']
export const tones=['#edac80','#ac6347','#ffd1ae']
export const scarves=['#f3953a','#ef4658','#48c9b0','#ffe2ab','#ad80e1']
export function validLook(id){
 return Number.isSafeInteger(id)&&((id>=0&&id<45)||(id>=100&&id<2800)||!!decodeIdentity(id))
}
export function appearance({actor=0,look}={}){
 if(decodeIdentity(look)){
  const s=decodeIdentity(look)
  return {...s,coat:palettes.top[s.top%palettes.top.length],skin:tones[s.skin],hairColor:hairColors[s.hairColor],
   scarfColor:['#00000000','#f3953a','#ef4658','#48c9b0','#ffe2ab','#ad80e1','#287b61','#8d3446','#31516f','#b4a07d','#d66b80','#b52d43'][s.scarf],
   glasses:s.glasses,hat:s.hat,pet:s.pet,legacy:false}
 }
 const legacy=!validLook(look)||look<100
 const id=validLook(look)?legacy?look:look-100:actor%5
 return {coat:coats[id%5],skin:tones[Math.floor(id/5)%3],hat:Math.floor(id/15)%3,
  scarf:legacy?(actor%2?0:1):Math.floor(id/45)%5,glasses:Math.floor(id/225)%3,pet:Math.floor(id/675),
  legacy:true,body:0,hair:0,hairColor:0,top:0,bottom:0,outerwear:0,shoes:0,accessory:0,expression:1}
}
