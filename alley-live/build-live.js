import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
const files=['pocket','appearance','voice','tehran','people','street','controls','effects','feast','house','lighting','magic','models','room','sounds','ui','village','winter'].map(f=>f+'.js').concat(['app.webmanifest','index.html','logo.svg','style.css','pwa.js','icon-180.png','icon-192.png','icon-512.png','maskable.png'])
for(const file of files)copyFileSync(file,'dist/'+file)
for(const name of ['core','module'])copyFileSync('node_modules/three/build/three.'+name+'.js','dist/three.'+name+'.js')
for(const name of ['body','title'])copyFileSync('fonts/'+name+'.woff2','dist/'+(name==='body'?'font':'title')+'.woff2')
import {readFileSync,writeFileSync} from 'node:fs'
writeFileSync('dist/ui.js',readFileSync('ui.js','utf8').replace('const hosted=false','const hosted=true'))
import {createHash} from 'node:crypto'
writeFileSync('dist/index.html',readFileSync('index.html','utf8').replace('<meta charset="utf-8">','<meta charset="utf-8"><script defer src="/pwa.js"></script>'))
files.push('font.woff2','title.woff2','three.core.js','three.module.js')
const hash=createHash('sha256')
for(const file of files)hash.update(file).update(readFileSync('dist/'+file))
const paths=['/',...files.map(file=>'/'+file)]
writeFileSync('dist/sw.js',readFileSync('sw.js','utf8')
  .replace('BUILD_HASH',JSON.stringify(hash.digest('hex')))
  .replace('PUBLIC_FILES',JSON.stringify(paths)))
