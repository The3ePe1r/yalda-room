// Audio stays peer-to-peer. The presence channel only carries session descriptions.
export function voiceRoom(button,notify,refresh,location,show){
  const peers=new Map()
  let session=null,stream,pending=false,generation=0
  function remove(id){
    const peer=peers.get(id)
    peer.pc.close()
    peer.audio.srcObject=null
    peers.delete(id)
  }
  function stop(){
    generation++
    session=null
    for(const id of peers.keys())remove(id)
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    button.textContent='میکروفن · V'
    button.setAttribute('aria-pressed','false')
  }
  button.onclick=()=>{
    if(session){stop();refresh();return}
    if(!location()||pending)return
    const scope=location()
    show(scope==='street'?'صدای کوچه':'صدای خانه','<p>با روشن کردن میکروفن، تا چهار بازیکن نزدیک در همین محیط که صداشون روشنه صدات رو می‌شنون. اتصال مستقیمه و ممکنه نشانی اینترنتی‌ات برای اون‌ها مشخص بشه. با مکث یا تغییر خانه و کوچه تماس قطع می‌شه.</p>','روشن کردن میکروفن',()=>start(scope))
  }
  async function start(scope){
    if(!scope||location()!==scope||pending)return
    pending=true
    const request=++generation
    try{
      if(!window.RTCPeerConnection)throw Error()
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
      if(location()!==scope||request!==generation){mic.getTracks().forEach(t=>t.stop());return}
      stream=mic
      session=crypto.randomUUID()
      stream.getAudioTracks()[0].onended=stop
      button.setAttribute('aria-pressed','true')
      button.textContent='قطع صدا · V'
      notify('صدات برای همسایه‌های نزدیک با میکروفن روشن پخش می‌شه.')
      refresh()
    }catch{stop();notify('میکروفن در دسترس نیست. اجازهٔ دسترسی مرورگر رو بررسی کن.')}
    finally{pending=false}
  }
  document.addEventListener('quiet',stop)
  window.addEventListener('pagehide',stop)
  async function connect(id,p,offer){
    const {pc}=p
    try{
      if(offer)await pc.setRemoteDescription(offer)
      await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
      if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
        const timer=setTimeout(resolve,3000)
        pc.onicegatheringstatechange=()=>{
          if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}
        }
      })
      if(peers.get(id)!==p)return
      const {type,sdp}=pc.localDescription
      if(!sdp.includes('a=candidate:')){
        stop()
        notify('شبکه برای تماس صوتی در دسترس نیست.')
        return
      }
      p.signal={to:id,session:p.session,type,sdp}
      refresh()
    }catch{if(peers.get(id)===p)remove(id)}
  }
  function update(actor,players){
    if(!session)return
    const near=players.filter(p=>p.voice).slice(0,4)
    for(const [id,p] of peers)if(!near.some(q=>q.actor===id&&q.voice===p.session))remove(id)
    for(const {actor:id,voice,signal} of near){
      let p=peers.get(id)
      const caller=actor<id
      if(!caller&&signal?.type==='offer'&&p&&p.offer!==signal.sdp){remove(id);p=null}
      if(!p){
        if(!caller&&signal?.type!=='offer')continue
        const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
        const audio=new Audio()
        p={pc,audio,session:voice,offer:signal?.sdp}
        peers.set(id,p)
        pc.ontrack=e=>{
          audio.srcObject=new MediaStream([e.track])
          audio.play().catch(()=>notify('برای شنیدن صدا روی صفحه بزن.'))
        }
        pc.onconnectionstatechange=()=>{
          if(pc.connectionState==='failed'&&peers.get(id)===p){
            remove(id)
            notify('اتصال صوتی برقرار نشد.')
          }
        }
        pc.addTrack(stream.getAudioTracks()[0],stream)
        connect(id,p,caller?null:signal)
      }else if(caller&&signal?.type==='answer'&&pcReady(p)&&!p.answer){
        p.answer=true
        p.pc.setRemoteDescription(signal).catch(()=>{if(peers.get(id)===p)remove(id)})
      }
    }
  }
  function pcReady(p){return p.pc.signalingState==='have-local-offer'}
  document.addEventListener('pointerdown',()=>{
    for(const {audio} of peers.values())if(audio.srcObject&&audio.paused)audio.play().catch(()=>{})
  })
  return {stop,update,data:()=>({voice:session,signals:[...peers.values()].map(p=>p.signal).filter(Boolean)})}
}
