export const PAIR_KINDS=Object.freeze({handshake:'دست دادن',hug:'بغل کردن'})
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)
const available=p=>p&&!p.invisible&&!p.seated&&!p.taxi&&!p.elevation
export function pairNearby(a,b){return available(a)&&available(b)&&a.actor!==b.actor&&(a.home??null)===(b.home??null)&&a.communityFloor===b.communityFloor&&Math.hypot(a.x-b.x,a.z-b.z)<=2.8}
export function updatePair(self,old,others,input,now,allowed){
  const find=id=>others.find(p=>p.actor===id&&(!allowed||allowed.has(id))&&pairNearby(self,p))
  let changed=false,ack
  if(old&&available(self)&&available(old)&&old.home===self.home&&old.communityFloor===self.communityFloor){
    const pair=old.pair,offer=old.pairInvite
    if(pair&&now-pair.at<2800&&find(pair.with))self.pair=pair
    if(offer&&now-offer.at<10000&&find(offer.to))self.pairInvite=offer
  }
  const offer=input.pairInvite
  if(offer&&validId(offer.id)){
    const target=find(offer.to)
    if(self.pairInvite?.id===offer.id)ack={id:offer.id,ok:true}
    else if(target&&Object.hasOwn(PAIR_KINDS,offer.kind)&&!self.pair&&!self.pairInvite&&!(target.pair&&now-target.pair.at<2800)){
      self.pairInvite={id:offer.id,to:target.actor,kind:offer.kind,at:now};ack={id:offer.id,ok:true}
    }else ack={id:offer.id,ok:false}
  }
  const reply=input.pairReply
  if(reply&&validId(reply.id)&&typeof reply.accept==='boolean'){
    const sender=find(reply.from),invite=sender?.pairInvite
    if(self.pair?.id===reply.id)ack={id:reply.id,ok:true,accepted:true}
    else if(invite&&invite.to===self.actor&&invite.id===reply.id&&now-invite.at<10000&&Object.hasOwn(PAIR_KINDS,invite.kind)){
      if(reply.accept&&(self.pair||sender.pair&&now-sender.pair.at<2800))ack={id:reply.id,ok:false}
      else{
        delete sender.pairInvite;delete self.pairInvite;changed=true
        if(reply.accept){
          self.pair={id:invite.id,kind:invite.kind,with:sender.actor,at:now}
          sender.pair={id:invite.id,kind:invite.kind,with:self.actor,at:now}
        }
        ack={id:reply.id,ok:true,accepted:reply.accept}
      }
    }else ack={id:reply.id,ok:false}
  }
  return {changed:changed||JSON.stringify(old?.pair)!==JSON.stringify(self.pair)||JSON.stringify(old?.pairInvite)!==JSON.stringify(self.pairInvite),ack}
}
