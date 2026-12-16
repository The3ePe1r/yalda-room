import http from 'node:http'
import {WebSocketServer} from 'ws'
import game from './game.js'

export function createLiveServer(handler=game){
const server=http.createServer((req,res)=>{res.writeHead(426,{'Cache-Control':'no-store'});res.end('WebSocket required')})
const wss=new WebSocketServer({noServer:true,maxPayload:96*1024,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
  let origin
  try{origin=new URL(req.headers.origin)}catch{}
  if(!origin||origin.protocol!=='https:'||!(origin.host===req.headers.host||['yaldane.ir','yaldane-alley.vercel.app'].includes(origin.host))){
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
})
// Every frame passes the existing authenticated, room-filtered game handler.
wss.on('connection',ws=>{
  let busy=false,last=Date.now(),key=null
  const idle=setInterval(()=>{if(Date.now()-last>25000)ws.close(1000)},5000)
  const first=setTimeout(()=>{if(!key)ws.close(1008)},5000)
  ws.on('error',()=>{})
  ws.on('close',()=>{clearInterval(idle);clearTimeout(first)})
  ws.on('message',async(raw,binary)=>{
    if(binary||busy){ws.close(1008);return}
    let frame;try{frame=JSON.parse(raw.toString())}catch{ws.close(1008);return}
    if(!frame||!Number.isSafeInteger(frame.id)||!frame.packet||typeof frame.packet!=='object'||
       typeof frame.key!=='string'||!(/^[a-f0-9-]{36}$/).test(frame.key)||key&&frame.key!==key){ws.close(1008);return}
    if(key&&Date.now()-last<400){ws.close(1008);return}
    last=Date.now();busy=true;key=frame.key;clearTimeout(first)
    let status=200,body={}
    const reply={setHeader(){},status(code){status=code;return this},json(value){body=value;return this},end(){return this}}
    try{await handler({method:'POST',headers:{authorization:'Bearer '+key},body:{...frame.packet,action:'presence'}},reply)}
    catch{status=503;body={code:'STORAGE_UNAVAILABLE',retryable:true}}
    finally{busy=false}
    if(ws.readyState===1)ws.send(JSON.stringify({id:frame.id,status,body}))
    if(status===403)ws.close(1008)
  })
})
return server
}
export default createLiveServer()
