import {documents} from './pages.js'
import fs from 'node:fs'
import {build} from 'esbuild'
const assets={}
function add(path,type,data){assets[path]=[type,Buffer.from(data).toString('base64')]}
for(let file of fs.readdirSync('public'))add('/'+file,({woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg',png:'image/png'})[file.split('.').pop()],fs.readFileSync('public/'+file))
add('/app.js','application/javascript',(await build({entryPoints:['app.jsx'],bundle:true,minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].contents)
for(const [url,body] of Object.entries(documents(fs.readFileSync('style.css','utf8')))){
 const type=url.endsWith('.txt')?'text/plain':url.endsWith('.xml')?'application/xml':'text/html'
 add(url,type+';charset=utf-8',body)
}
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/client',{recursive:true})
for(const [url,[,body]] of Object.entries(assets)){
 const name=url==='/'?'index.html':url.slice(1)
 fs.writeFileSync('dist/client/'+name,Buffer.from(body,'base64'))
}
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker.js'))
