import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['pwa','voice','tehran','people','street','city','taxi','controls','effects','feast','house','lighting','magic','models','room','sounds','ui','village','winter'].map(f=>f+'.js').concat(['app.webmanifest','index.html','logo.svg','style.css','sw.js','refresh.html','install.html']))copyFileSync(file,'dist/'+file)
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
writeFileSync('dist/sw.js',readFileSync('dist/sw.js','utf8').replace('__YALDANE_BUILD__',hash.digest('hex').slice(0,20)))
