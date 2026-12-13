import {createServer} from 'node:http'
import service from './dist/server/index.js'
import {local} from './db.js'
const DB=local('preview.db')
createServer(async(req,res)=>{
 const body=[];for await(let c of req)body.push(c)
 const r=await service.fetch(new Request('http://localhost'+req.url,{method:req.method,body:body.length?Buffer.concat(body):undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(Number(process.argv[process.argv.indexOf('--port')+1] && process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port')+1] : process.env.PORT||5173),'0.0.0.0')
