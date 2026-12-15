// Audio is peer-to-peer; the presence channel carries only SDP.
const iceServers=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']}]
export function voiceRoom(button,notify,refresh,location,show){
  const peers=new Map(),retry=new Map()
  let session=null,stream,pending=false,generation=0
  function status(state){
    button.dataset.state=state
    button.setAttribute('aria-pressed',String(!!session))
    button.textContent=({off:'میکروفن · V',permission:'اجازهٔ میکروفن…',waiting:'میکروفن روشن · V',connecting:'اتصال صدا… · V',connected:'قطع صدا · V',retry:'تلاش دوباره… · V'})[state]
  }
  function remove(id){
    const peer=peers.get(id)
    if(!peer)return
    peers.delete(id)
    peer.pc.onconnectionstatechange=null
    peer.pc.close()
    peer.audio.pause()
    peer.audio.srcObject=null
  }
  function stop(){
    generation++
    session=null
    for(const id of peers.keys())remove(id)
    retry.clear()
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    status('off')
  }
  button.onclick=()=>{
    if(session){stop();refresh();return}
    const scope=location()
    if(scope==null||pending)return
    show(scope==='street'?'صدای کوچه':'صدای خانه','<p>هر دو بازیکن باید میکروفن را روشن کنند و نزدیک هم، در همین خانه یا کوچه باشند. اتصال مستقیم است و ممکن است نشانی اینترنتی‌ات برای طرف مقابل مشخص شود. با مکث یا تغییر محیط تماس قطع می‌شود.</p>','روشن کردن میکروفن',()=>start(scope))
  }
  async function start(scope){
    if(scope==null||location()!==scope||pending)return
    pending=true
    const request=++generation
    document.documentElement.dataset.micPermission='pending'
    status('permission')
    try{
      if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)
        throw Object.assign(new Error(),{name:'NotSupportedError'})
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
      if(location()!==scope||request!==generation){mic.getTracks().forEach(t=>t.stop());return}
      const track=mic.getAudioTracks()[0]
      if(!track||track.readyState==='ended'){mic.getTracks().forEach(t=>t.stop());throw Object.assign(new Error(),{name:'NotFoundError'})}
      stream=mic
      session=crypto.randomUUID()
      track.onended=()=>{if(stream===mic){stop();refresh();notify('میکروفن قطع شد.')}}
      status('waiting')
      notify('میکروفن روشنه؛ منتظر بازیکن نزدیک با میکروفن روشن…')
      refresh()
    }catch(err){
      if(request!==generation)return
      stop()
      const reasons={NotAllowedError:'اجازهٔ میکروفن رد شد؛ از تنظیمات مرورگر دسترسی را فعال کن.',NotFoundError:'میکروفن پیدا نشد.',NotReadableError:'میکروفن در اختیار برنامهٔ دیگری است یا قابل خواندن نیست.',NotSupportedError:'مرورگر از تماس صوتی امن پشتیبانی نمی‌کند.'}
      notify(reasons[err.name]||'میکروفن در دسترس نیست؛ دوباره امتحان کن.')
    }finally{
      pending=false
      delete document.documentElement.dataset.micPermission
      if(!session)status('off')
    }
  }
  document.addEventListener('quiet',stop)
  window.addEventListener('pagehide',stop)
  function failed(id,p){
    if(peers.get(id)!==p)return
    remove(id)
    retry.set(id,Date.now()+4000)
    if(session){status('retry');notify('اتصال صوتی برقرار نشد؛ دوباره تلاش می‌کنیم.')}
  }
  async function connect(id,p,offer){
    const {pc}=p
    try{
      if(offer)await pc.setRemoteDescription(offer)
      await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
      if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
        const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}
        const check=()=>{if(pc.iceGatheringState==='complete')done()}
        const timer=setTimeout(done,8000)
        pc.addEventListener('icegatheringstatechange',check)
        check()
      })
      if(peers.get(id)!==p)return
      const {type,sdp}=pc.localDescription
      if(!sdp.includes('a=candidate:'))throw Error('No ICE candidates')
      p.signal={to:id,session:p.session,type,sdp}
      refresh()
    }catch{failed(id,p)}
  }
  function update(actor,players){
    if(!session||!stream)return
    const near=players.filter(p=>p.voice).slice(0,4)
    for(const [id,p] of peers)if(!near.some(q=>q.actor===id&&q.voice===p.session))remove(id)
    for(const id of retry.keys())if(!near.some(q=>q.actor===id))retry.delete(id)
    for(const {actor:id,voice,signal} of near){
      let p=peers.get(id)
      const caller=actor<id
      if(!caller&&signal?.type==='offer'&&p&&p.offer!==signal.sdp){remove(id);p=null;retry.delete(id)}
      if(p&&p.pc.connectionState!=='connected'&&Date.now()-p.created>22000){failed(id,p);continue}
      if(!p){
        if((retry.get(id)||0)>Date.now())continue
        if(!caller&&signal?.type!=='offer')continue
        try{
          const pc=new RTCPeerConnection({iceServers})
          const audio=new Audio()
          audio.autoplay=true
          audio.playsInline=true
          p={pc,audio,session:voice,offer:signal?.sdp,created:Date.now()}
          peers.set(id,p)
          pc.ontrack=e=>{
            audio.srcObject=new MediaStream([e.track])
            audio.play().catch(()=>notify('برای شنیدن صدا یک بار روی صفحه بزن.'))
          }
          pc.onconnectionstatechange=()=>{
            if(peers.get(id)!==p)return
            if(pc.connectionState==='failed')failed(id,p)
            if(pc.connectionState==='connected'){retry.delete(id);status('connected');notify('تماس صوتی وصل شد.')}
          }
          pc.addTrack(stream.getAudioTracks()[0],stream)
          connect(id,p,caller?null:signal)
        }catch{if(p)failed(id,p);else retry.set(id,Date.now()+4000)}
      }else if(caller&&signal?.type==='answer'&&p.pc.signalingState==='have-local-offer'&&!p.answer){
        p.answer=true
        p.pc.setRemoteDescription({type:signal.type,sdp:signal.sdp}).catch(()=>failed(id,p))
      }
    }
    if([...peers.values()].some(p=>p.pc.connectionState==='connected'))status('connected')
    else if(near.length)status(near.some(p=>(retry.get(p.actor)||0)>Date.now())?'retry':'connecting')
    else status('waiting')
  }
  document.addEventListener('pointerdown',()=>{
    for(const {audio} of peers.values())if(audio.srcObject&&audio.paused)audio.play().catch(()=>{})
  })
  return {stop,update,data:()=>({voice:session,signals:[...peers.values()].map(p=>p.signal).filter(Boolean)})}
}
