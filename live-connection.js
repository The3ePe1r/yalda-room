// One in-flight presence frame; HTTP remains the fallback. No identity in the URL.
export function connectionQuality(ms){return ms<220?'good':ms<650?'fair':'poor'}
export function presenceTransport({url,Socket=globalThis.WebSocket,now=()=>performance.now(),onStatus=()=>{}}){
  let socket=null,retryAt=0,delay=1000,seq=0,pending=null
  function report(kind,ms){onStatus({kind,ms,quality:Number.isFinite(ms)?connectionQuality(ms):null})}
  function lose(s){
    if(socket!==s)return
    socket=null;retryAt=now()+delay;delay=Math.min(30000,delay*2)
    if(pending){clearTimeout(pending.timer);pending.reject(Error('ارتباط زنده قطع شد.'));pending=null}
    try{s.close()}catch{}
    report('reconnecting')
  }
  function connect(){
    if(!Socket||socket||now()<retryAt)return
    let s
    try{s=new Socket(url)}catch{retryAt=now()+delay;delay=Math.min(delay*2,30000);return}
    socket=s
    const openTimer=setTimeout(()=>{if(s.readyState!==1)lose(s)},4000)
    s.onopen=()=>{clearTimeout(openTimer);if(socket===s)report('connecting')}
    s.onclose=s.onerror=()=>{clearTimeout(openTimer);lose(s)}
    s.onmessage=e=>{
      if(socket!==s||!pending)return
      let msg;try{msg=JSON.parse(e.data)}catch{return lose(s)}
      if(msg.id!==pending.id||!Number.isInteger(msg.status))return
      const request=pending;pending=null;clearTimeout(request.timer)
      delay=1000;report('socket',Math.round(now()-request.start));request.resolve(msg)
    }
  }
  function request(packet,key){
    connect()
    if(socket?.readyState!==1||pending)return null
    const s=socket,id=++seq
    return new Promise((resolve,reject)=>{
      pending={id,resolve,reject,start:now(),timer:setTimeout(()=>lose(s),6500)}
      try{s.send(JSON.stringify({id,key,packet}))}catch{lose(s)}
    })
  }
  function close(){if(socket)lose(socket);retryAt=now()+1000}
  return {request,close,ready:()=>socket?.readyState===1,http(ms){report('http',Math.round(ms))},offline(){report('offline')},reconnecting(){report('reconnecting')}}
}
