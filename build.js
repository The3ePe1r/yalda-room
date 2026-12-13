import fs from 'node:fs'
import {build} from 'esbuild'
const assets={}
function add(path,type,data){assets[path]=[type,Buffer.from(data).toString('base64')]}
for(let file of fs.readdirSync('public'))add('/'+file,file.endsWith('woff2')?'font/woff2':'image/webp',fs.readFileSync('public/'+file))
add('/app.js','application/javascript',(await build({entryPoints:['app.jsx'],bundle:true,minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].contents)
add('/','text/html;charset=utf-8','<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>یلدونه | اتاق شب یلدا</title><style>'+fs.readFileSync('style.css')+'</style><div id="root"></div><script src="/app.js"></script></html>')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/client',{recursive:true})
for(const [url,[,body]] of Object.entries(assets)){
 const name=url==='/'?'index.html':url.slice(1)
 fs.writeFileSync('dist/client/'+name,Buffer.from(body,'base64'))
}
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker.js'))
