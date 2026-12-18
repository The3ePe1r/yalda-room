// The original 45 IDs stay stable. IDs 100+ also encode scarf, glasses and pet.
export const coats=['#226779','#a23447','#385896','#278369','#854a82']
export const tones=['#edac80','#ac6347','#ffd1ae']
export const scarves=['#f3953a','#ef4658','#48c9b0','#ffe2ab','#ad80e1']
export function validLook(id){return Number.isInteger(id)&&((id>=0&&id<45)||(id>=100&&id<2800)||(id>=10000&&id<10000+limit))}
export function appearance({actor,look}){
  look=identityParts(look).classic
  const legacy=!validLook(look)||look<100
  const id=validLook(look)?legacy?look:look-100:actor%5
  return {coat:coats[id%5],skin:tones[Math.floor(id/5)%3],hat:Math.floor(id/15)%3,
    scarf:legacy?(actor%2?0:1):Math.floor(id/45)%5,glasses:Math.floor(id/225)%3,pet:Math.floor(id/675)}
}

export const wardrobe={
  base:['کلاسیک','زنانه','مردانه'],
  hair:['کچل','پیکسی','باب','دم‌اسبی','بافته','گوجه‌ای','نامتقارن','موج‌دار','افرو','موهاک','تیغی','فر کوتاه','فر بلند','دو گوجه','نیمه‌باز','دم‌اسبی بلند','دم‌اسبی کنار','دو بافت بلند','بافت تاجی','بافت تکی','باب زاویه‌دار','چتری صاف','چتری کج','فرق وسط','فرق کنار','شینیون','آبشاری','پیکسی لایه‌ای','خامه‌ای','خرگوشی'],
  dye:['#382832','#704539','#c09165','#e6d3bc','#7e537f','#33616a'],
  outer:['بدون لباس رویی','پافر','کت رسمی','بارانی','شنل'],
  bottom:['بدون پایین‌تنه','جین','بگ','دامن پلیسه'],
  shoes:['پابرهنه','بوت','کتانی','نیم‌بوت'],
  detail:['ساده','کک‌ومک','ابروی کمانی','سبیل','لبخند'],
  back:['بدون','کوله','کیف دوشی'],
  headwear:['بدون','با کلاه'],neckwear:['بدون','با شال']
}
const fields=Object.entries(wardrobe)
const limit=fields.reduce((n,[,items])=>n*items.length,2700)
export function identityParts(id){
  const extended=Number.isSafeInteger(id)&&id>=10000&&id<10000+limit
  const classic=extended?100+(id-10000)%2700:id
  let n=extended?Math.floor((id-10000)/2700):0
  const parts={classic}
  for(const [key,items] of fields){parts[key]=n%items.length;n=Math.floor(n/items.length)}
  return parts
}
export function encodeIdentity(classic,parts){
  let n=0
  for(const [key,items] of [...fields].reverse())n=n*items.length+(parts[key]||0)
  return n?10000+classic-100+2700*n:classic
}
