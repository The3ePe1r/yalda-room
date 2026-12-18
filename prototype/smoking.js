export const canSmoke=actor=>actor===101||actor===111
// One kit per account. Time advances on read, without timers or background writes.
export const capacity=20, burnTime=120000
export const durations={pack:520,open:480,take:1500,stow:650,lighter:520,light:1900,cancel:550,puff:3050,ash:650,out:900,discard:1100}
export function kit(saved){
  return saved??{count:capacity,lighter:true,rev:0,action:null,at:0,lit:0}
}
export function stage(s,now){
  const age=now-s.at
  const burning=s.lit&&now>=s.lit+burnTime?'finished':'lit'
  switch(s.action){
    case 'pack':return 'pack'
    case 'open':return 'open'
    case 'take':return 'unlit'
    case 'lighter':case 'cancel':return 'lighter'
    case 'light':return age<1150?'lighting':burning
    case 'puff':return burning==='finished'?burning:age<1500?'puffing':age<3050?'exhaling':burning
    case 'ash':return burning
    case 'out':return 'extinguished'
    default:return 'idle'
  }
}
export function choices(s,now){
  if(now-s.at<durations[s.action])return s.action==='light'&&now-s.at<1150?['cancel']:[]
  switch(stage(s,now)){
    case 'idle':return ['pack']
    case 'pack':return ['open','stow']
    case 'open':return s.count?['take','stow']:['stow']
    case 'unlit':return s.lighter?['lighter','discard']:['discard']
    case 'lighter':return s.lighter?['light','discard']:['discard']
    case 'lit':return ['puff','ash','out','discard']
    default:return ['discard']
  }
}
export function changeKit(saved,{move,rev},now){
  const s=kit(saved)
  if(rev!==s.rev||!choices(s,now).includes(move))return
  const {action,at,lit,ended,opened,from,ashAt}=s
  const history=[...(s.history||[]),{action,at,lit,ended,opened,from,ashAt,rev}]
    .filter(e=>e.action&&now-e.at<8000).slice(-6)
  return {count:s.count-Number(move==='take'),lighter:s.lighter,rev:rev+1,action:move,at:now,
    opened:action==='open',from:stage(s,now),history,
    lit:move==='light'?now+1150:['pack','take','cancel'].includes(move)?0:lit,
    ashAt:move==='ash'?now+295:move==='light'?now+1150:ashAt,
    ended:move==='out'?now:move==='discard'?ended||now:0}
}
// Explicit allowlist. Peers reconstruct effects locally, including missed short gestures.
export function publicKit(s,now){
  if(!s||stage(s,now)==='idle'&&now-s.at>8000)return null
  const {action,at,lit,ended,opened,from,ashAt,rev,history}=s
  return {action,at,lit,ended,opened,from,ashAt,rev,history:history.filter(e=>now-e.at<8000),now}
}
