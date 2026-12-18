import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['pantry','smoking','smoking-view','library-books','community','community-building','home-themes','home-layout','home-decor','home-preview','home-editor','release-update','live-connection','pair-actions','photo-orbit','chat-history','mayor','mayor-panel','pwa','voice','tehran','appearance','people','remote-motion','street','city','taxi','controls','effects','feast','house','lighting','magic','models','room','sounds','camp-music','ui','village','winter'].map(f=>f+'.js').concat(['app.webmanifest','index.html','logo.svg','style.css','sw.js','refresh.html','install.html']))copyFileSync(file,'dist/'+file)
for(const name of ['core','module'])copyFileSync('node_modules/three/build/three.'+name+'.js','dist/three.'+name+'.js')
for(const name of ['body','title'])copyFileSync('fonts/'+name+'.woff2','dist/'+(name==='body'?'font':'title')+'.woff2')
import {readFileSync,writeFileSync} from 'node:fs'
writeFileSync('dist/ui.js',readFileSync('ui.js','utf8').replace('const hosted=false','const hosted=true'))

// Keep the original SVG logo and emit standard PNG install icons.
import {createHash} from 'node:crypto'
import {readdirSync} from 'node:fs'
for(const [size,base64] of Object.entries(JSON.parse(readFileSync('pwa-icons.json','utf8'))))
  writeFileSync('dist/icon-'+size+'.png',Buffer.from(base64,'base64'))
// The installation prompt is advisory; the game always has a normal entrypoint.
const page=readFileSync('dist/index.html','utf8')
writeFileSync('dist/index.html',page.replace('<script src="/pwa.js"></script>','<script src="/pwa.js" data-hosted="true"></script>'))
const hash=createHash('sha256')
for(const name of readdirSync('dist').sort())if(name!=='sw.js')hash.update(name).update(readFileSync('dist/'+name))
hash.update(readFileSync('dist/sw.js'))
const revision=hash.digest('hex').slice(0,20)
// Give every module in the graph the same version, not only the entrypoint.
// Old tabs can finish a session; a new navigation cannot mix cached revisions.
const assets=new Set(readdirSync('dist').filter(name=>/\.(js|css|woff2)$/.test(name)&&name!=='sw.js'))
const stamp=(source,pattern)=>source.replace(pattern,(match,prefix,name,suffix)=>assets.has(name)?prefix+name+'?v='+revision+suffix:match)
for(const name of assets){
  if(!name.endsWith('.js'))continue
  const path='dist/'+name
  const source=readFileSync(path,'utf8')
  writeFileSync(path,stamp(source,/(["']\.\/)([\w.-]+\.js)(["'])/g))
}
for(const name of ['index.html','install.html']){
  const path='dist/'+name
  const source=readFileSync(path,'utf8')
  writeFileSync(path,stamp(stamp(source,/(src="\/|href="\/)([\w.-]+\.(?:js|css))(")/g),/(url\(\/)([\w.-]+\.woff2)(\))/g).replaceAll('__YALDANE_REVISION__',revision).replaceAll('__YALDANE_RELEASE__',revision.slice(0,8)))
}
writeFileSync('dist/sw.js',readFileSync('dist/sw.js','utf8').replace('__YALDANE_BUILD__',revision))
writeFileSync('dist/release.json',JSON.stringify({revision,edition:'mayor-panel',commit:process.env.VERCEL_GIT_COMMIT_SHA||null}))
if(!readFileSync('dist/index.html','utf8').includes('/ui.js?v='+revision)||!readFileSync('dist/ui.js','utf8').includes('./room.js?v='+revision))throw Error('Versioned module graph was not built')

if(process.env.VERCEL_ENV==='production'){
 const {movieLink}=await import('./api/game.js')
 const path='cinema/'+crypto.randomUUID()+'.mp4'
 const url=op=>movieLink(path,op,4).presignedUrl
 const r=await fetch(url('put')+'&part=0',{method:'PUT',body:'test',headers:{'content-type':'video/mp4'}})
 if(!r.ok)throw Error('Cinema upload '+r.status)
 const h=await fetch(url('head'),{method:'HEAD'})
 const g=await fetch(url('get'),{headers:{range:'bytes=1-2'}})
 if(!h.ok||g.status!==206||await g.text()!=='es')throw Error('Cinema read '+h.status+' '+g.status)
 console.log('Cinema upload and range verified')
}
