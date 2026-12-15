import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['voice','tehran','people','street','controls','effects','feast','house','lighting','magic','models','room','sounds','ui','village','winter'].map(f=>f+'.js').concat(['app.webmanifest','index.html','logo.svg','style.css','sw.js','refresh.html']))copyFileSync(file,'dist/'+file)
for(const name of ['core','module'])copyFileSync('node_modules/three/build/three.'+name+'.js','dist/three.'+name+'.js')
for(const name of ['body','title'])copyFileSync('fonts/'+name+'.woff2','dist/'+(name==='body'?'font':'title')+'.woff2')
import {readFileSync,writeFileSync} from 'node:fs'
writeFileSync('dist/ui.js',readFileSync('ui.js','utf8').replace('const hosted=false','const hosted=true'))
