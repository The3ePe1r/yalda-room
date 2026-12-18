// Audio is peer-to-peer; the presence channel carries only SDP.
const fallbackIce=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:global.stun.twilio.com:3478']}]
export function voiceRoom(button,notify,refresh,location,show,loadIce=async()=>({}),meter=null){
  const peers=new Map(),retry=new Map()
  let session=null,stream,pending=false,generation=0,iceServers=fallbackIce,relay=false,meterContext,meterTimer,icePending=false,iceExpires=0
  function status(state){
    button.dataset.state=state
    button.setAttribute('aria-pressed',String(!!stream))
    button.textContent=({off:'میکروفن خاموش · V',permission:'اجازهٔ میکروفن…',waiting:'میکروفن روشن · V',connecting:'اتصال صدا… · V',connected:'خاموش کردن میکروفن · V',retry:'تلاش دوباره… · V'})[state]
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
  function resetPeers(){
    for(const id of peers.keys())remove(id)
    retry.clear()
  }
  function listen(){
    if(!session&&location()!=null&&!document.hidden&&window.isSecureContext&&window.RTCPeerConnection){
      session=crypto.randomUUID()
    }
  }
  function mute(){
    generation++
    resetPeers()
    // Rotate the signaling session so old offers cannot reconnect a stopped microphone.
    session=null
    clearInterval(meterTimer)
    if(meterContext){meterContext.close().catch(()=>{});meterContext=null}
    if(meter){meter.hidden=true;meter.value=0}
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    status('off')
  }
  function stop(){mute()}
  function muteAndListen(){mute();listen();refresh()}
  button.onclick=()=>{
    if(stream){muteAndListen();return}
    const scope=location()
    if(scope==null||pending)return
    show(scope==='street'?'صدای کوچه':'صدای خانه','<p>فقط برای حرف زدن میکروفن را روشن کن. بازیکنان نزدیک در همین خانه یا کوچه حتی با میکروفن خاموش صدایت را می‌شنوند. برای شنیدن نیازی به مجوز میکروفن نیست. اتصال مستقیم ممکن است نشانی اینترنتی‌ات را برای طرف مقابل مشخص کند.</p>','روشن کردن میکروفن',()=>start(scope))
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
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
      if(location()!==scope||request!==generation){mic.getTracks().forEach(t=>t.stop());return}
      const track=mic.getAudioTracks()[0]
      if(!track||track.readyState==='ended'){mic.getTracks().forEach(t=>t.stop());throw Object.assign(new Error(),{name:'NotFoundError'})}
      stream=mic
      resetPeers()
      session=crypto.randomUUID()
      if(meter){
        try{
          const AC=window.AudioContext||window.webkitAudioContext
          if(AC){
            meterContext=new AC()
            const analyser=meterContext.createAnalyser()
            analyser.fftSize=256
            meterContext.createMediaStreamSource(mic).connect(analyser)
            const samples=new Uint8Array(analyser.fftSize)
            meter.hidden=false
            meterContext.resume().catch(()=>{})
            meterTimer=setInterval(()=>{
              analyser.getByteTimeDomainData(samples)
              meter.value=Math.min(1,Math.sqrt(samples.reduce((n,x)=>n+((x-128)/128)**2,0)/samples.length)*5)
            },120)
          }
        }catch{}
      }
      ensureIce()
      track.onended=()=>{if(stream===mic){muteAndListen();notify('میکروفن قطع شد.')}}
      status('waiting')
      notify('میکروفن روشنه؛ بازیکنان نزدیک می‌تونن صدات رو بشنون.')
      refresh()
    }catch(err){
      if(request!==generation)return
      // Permission denial must not disable receiving audio.
      if(!session)listen()
      status('off')
      const reasons={NotAllowedError:'اجازهٔ میکروفن رد شد؛ از تنظیمات مرورگر دسترسی را فعال کن.',NotFoundError:'میکروفن پیدا نشد.',NotReadableError:'میکروفن در اختیار برنامهٔ دیگری است یا قابل خواندن نیست.',NotSupportedError:'مرورگر از تماس صوتی امن پشتیبانی نمی‌کند.'}
      notify(reasons[err.name]||'میکروفن در دسترس نیست؛ دوباره امتحان کن.')
    }finally{
      pending=false
      delete document.documentElement.dataset.micPermission
      if(!stream)status('off')
    }
  }
  document.addEventListener('quiet',()=>{if(!pending)stop()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!pending)stop()})
  window.addEventListener('pagehide',stop)
  function ensureIce(){
    if(icePending||Date.now()<iceExpires)return
    icePending=true
    // Both listeners and speakers may require short-lived TURN credentials.
    Promise.resolve().then(loadIce).then(data=>{
      if(Array.isArray(data?.iceServers)&&data.iceServers.some(s=>[s.urls].flat().some(u=>typeof u==='string'&&/^turns?:/.test(u)))){
        iceServers=[...fallbackIce,...data.iceServers];relay=true
        iceExpires=Date.now()+720000
        for(const [id,p] of peers)if(p.pc.connectionState!=='connected')remove(id)
        retry.clear();if(session)refresh()
      }else iceExpires=Date.now()+30000
    }).catch(()=>{iceExpires=Date.now()+15000}).finally(()=>{icePending=false})
  }
  function failed(id,p){
    if(peers.get(id)!==p)return
    remove(id)
    retry.set(id,Date.now()+4000)
    if(session){if(stream)status('retry');notify(relay?'اتصال صوتی برقرار نشد؛ دوباره تلاش می‌کنیم.':'اتصال مستقیم ناموفق بود؛ ممکن است شبکه به سرور TURN نیاز داشته باشد.')}
  }
  async function connect(id,p,offer){
    const {pc}=p
    try{
      if(offer){
        await pc.setRemoteDescription({type:offer.type,sdp:offer.sdp})
        if(peers.get(id)!==p)return
        if(stream)pc.addTrack(stream.getAudioTracks()[0],stream)
      }else if(stream)pc.addTrack(stream.getAudioTracks()[0],stream)
      else pc.addTransceiver('audio',{direction:'recvonly'})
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
      p.signal={to:id,session:p.session,type,sdp,exchange:p.exchange}
      refresh()
    }catch{failed(id,p)}
  }
  function update(actor,players){
    if(!session)return
    const near=players.filter(p=>p.voice&&(stream||p.voiceMic!==false)).slice(0,4)
    if(near.length)ensureIce()
    for(const [id,p] of peers)if(!near.some(q=>q.actor===id&&q.voice===p.session))remove(id)
    for(const id of retry.keys())if(!near.some(q=>q.actor===id))retry.delete(id)
    for(const {actor:id,voice,signal} of near){
      let p=peers.get(id)
      const caller=Number(actor)<Number(id)
      if(!caller&&signal?.type==='offer'&&p&&(p.offer!==signal.sdp||p.exchange!==signal.exchange)){remove(id);p=null;retry.delete(id)}
      if(p&&p.pc.connectionState!=='connected'&&Date.now()-p.created>22000){failed(id,p);continue}
      if(!p){
        if((retry.get(id)||0)>Date.now())continue
        if(!caller&&signal?.type!=='offer')continue
        try{
          const pc=new RTCPeerConnection({iceServers})
          const audio=new Audio()
          audio.autoplay=true
          audio.volume=1
          audio.playsInline=true
          p={pc,audio,session:voice,offer:signal?.sdp,exchange:caller?crypto.randomUUID():signal?.exchange,created:Date.now()}
          peers.set(id,p)
          pc.ontrack=e=>{
            audio.srcObject=new MediaStream([e.track])
            audio.play().catch(()=>notify('برای شنیدن صدا یک بار روی صفحه بزن.'))
          }
          pc.onconnectionstatechange=()=>{
            if(peers.get(id)!==p)return
            if(pc.connectionState==='failed')failed(id,p)
            if(pc.connectionState==='connected'){retry.delete(id);if(stream)status('connected');notify('ارتباط صوتی وصل شد.')}
          }
          connect(id,p,caller?null:signal)
        }catch{if(p)failed(id,p);else retry.set(id,Date.now()+4000)}
      }else if(caller&&signal?.type==='answer'&&signal.exchange===p.exchange&&p.pc.signalingState==='have-local-offer'&&!p.answer){
        p.answer=true
        p.pc.setRemoteDescription({type:signal.type,sdp:signal.sdp}).catch(()=>failed(id,p))
      }
    }
    if(pending)return
    if(!stream){status('off');return}
    if([...peers.values()].some(p=>p.pc.connectionState==='connected'))status('connected')
    else if(near.length)status(near.some(p=>(retry.get(p.actor)||0)>Date.now())?'retry':'connecting')
    else status('waiting')
  }
  document.addEventListener('pointerdown',()=>{
    meterContext?.resume().catch(()=>{})
    for(const {audio} of peers.values())if(audio.srcObject&&audio.paused)audio.play().catch(()=>{})
  })
  return {stop,listen,update,get pending(){return pending},data:()=>({voice:session,voiceMic:!!stream,signals:[...peers.values()].map(p=>p.signal).filter(Boolean)})}
}
