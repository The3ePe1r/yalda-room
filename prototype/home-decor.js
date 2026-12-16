import {flame} from './effects.js'
import {group,build,dark,wood,gold,cream,red,blue,vase} from './models.js'
import {slotById,FURNITURE} from './home-layout.js'
export function drawFurniture(kind,b){
  if(kind==='rug'||kind==='rug-teal'){
    b(0,.011,0,1.25,.022,.65,'#143e55')
    b(0,.025,0,1.17,.014,.57,kind==='rug-teal'?'#20767b':'#a42449')
    for(let x=-5;x<=5;x++)for(let z=-2;z<=2;z++)if((Math.abs(x)+Math.abs(z))%3===0)b(x*.095,.036,z*.095,.075,.01,.075,gold,.785)
    for(const s of [-1,1])for(let i=-5;i<=5;i++)b(i*.1,.012,s*.324,.04,.016,.035,cream)
  }else if(kind==='table'){
    b(0,.60,0,.68,.12,.60,wood);b(0,.54,0,.62,.04,.54,gold)
    for(const x of [-.25,.25])for(const z of [-.22,.22])b(x,.27,z,.08,.54,.08,dark)
  }else if(kind==='chair'||kind==='chair-rose'){
    for(const x of [-.21,.21])for(const z of [-.21,.21])b(x,.22,z,.07,.44,.07,dark)
    b(0,.46,0,.55,.11,.55,wood);b(0,.53,0,.48,.09,.47,kind==='chair-rose'?'#b44863':blue)
    b(0,.78,-.24,.55,.50,.08,wood);b(0,.78,-.19,.46,.35,.055,kind==='chair-rose'?'#b44863':blue)
  }else if(kind==='lamp'||kind==='lamp-blue'){
    b(0,.05,0,.43,.10,.43,dark);b(0,.68,0,.065,1.32,.065,gold)
    b(0,1.32,0,.43,.31,.43,kind==='lamp-blue'?'!#97c9e6':'!#efb758');b(0,1.50,0,.25,.05,.25,gold)
    for(const x of [-.21,.21])for(const z of [-.21,.21])b(x,1.32,z,.025,.35,.025,dark)
  }else if(kind==='plant'||kind==='plant-flower'){
    vase(b,0,0,0,.19,'#276d70')
    b(0,.53,0,.045,.45,.045,'#477e43')
    for(let i=0;i<6;i++)b(Math.sin(i*2.4)*.105,.54+i*.039,Math.cos(i*2.4)*.09,.15,.09,.08,i%2?'#81a957':'#3e8a58',.5,i)
    if(kind==='plant-flower')for(let i=0;i<5;i++){const x=Math.sin(i*2.4)*.11,z=Math.cos(i*2.4)*.10,y=.67+i*.035;b(x,y,z,.105,.07,.105,'#cf5279');b(x,y+.045,z,.044,.025,.044,gold)}
  }else if(kind==='basket'){
    b(0,.06,0,.44,.12,.44,dark)
    for(let i=0;i<5;i++)for(const s of [-1,1]){b(s*.21,.13+i*.043,0,.045,.039,.43,i%2?gold:wood);b(0,.13+i*.043,s*.21,.43,.039,.045,i%2?wood:gold)}
    for(const s of [-1,1]){b(s*.18,.36,0,.045,.18,.045,wood);b(s*.12,.45,0,.12,.043,.045,gold)}b(0,.47,0,.13,.04,.045,gold)
    for(let i=0;i<5;i++)b(Math.sin(i*2.4)*.12,.28,Math.cos(i*2.4)*.11,.12,.13,.12,i%2?red:'#8e2444')
  }else if(kind==='books'){
    for(let i=0;i<4;i++){const y=.027+i*.052;b(0,y,0,.31-i*.013,.048,.22,[blue,red,wood,'#795b92'][i],0,i*.09);b(0,y,.102,.26-i*.012,.029,.018,cream,0,i*.09)}
  }else if(kind==='candle'){
    b(0,.02,0,.22,.04,.22,gold);b(0,.13,0,.12,.20,.12,'#f1ccac');b(0,.24,0,.019,.035,.019,dark)

  }else if(kind==='cushion'){
    b(0,.07,0,.49,.14,.49,wood);b(0,.22,0,.54,.23,.54,'#8e5688');b(0,.35,0,.49,.045,.49,'#c287b3')
    for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if((x+z)%2===0)b(x*.09,.379,z*.09,.025,.014,.025,gold)
  }else if(kind==='frame-flower'||kind==='clock'){
    b(0,0,0,.60,.36,.045,dark);b(0,0,.03,.54,.30,.02,gold);b(0,0,.045,.49,.25,.02,kind==='clock'?'#e1bd87':'#285857')
    if(kind==='clock'){for(let i=0;i<12;i++){const a=i*Math.PI/6;b(Math.sin(a)*.10,Math.cos(a)*.10,.063,.017,.017,.012,dark)}b(0,.037,.075,.016,.085,.012,dark);b(.04,0,.076,.085,.016,.012,dark)}
    else{for(const x of [-.14,0,.14]){b(x,-.035,.068,.018,.13,.012,'#8dba73');b(x,.045,.073,.085,.085,.012,red,.785);b(x,.045,.082,.035,.035,.01,gold)}}
  }else if(kind==='pomegranate'){
    for(let i=0;i<5;i++){const w=[.14,.22,.25,.22,.14][i];b(0,.026+i*.038,0,w,.04,w,i%2?'#a9213e':'#c53945')}
    b(0,.218,0,.09,.05,.09,gold)
  }else if(kind==='lantern'){
    b(0,.025,0,.24,.05,.24,dark);b(0,.14,0,.18,.20,.18,'!#f5c16b');b(0,.265,0,.24,.05,.24,gold)
    for(const x of [-.10,.10])for(const z of [-.10,.10])b(x,.14,z,.025,.23,.025,wood)
  }else if(kind==='frame'){
    b(0,0,0,.62,.38,.045,dark);b(0,0,.03,.56,.32,.02,gold);b(0,0,.045,.51,.27,.02,'#283957')
    b(.15,.07,.06,.10,.10,.012,'!#ffcc8a')
    for(let i=-3;i<=3;i++)b(i*.07,-.10+Math.abs(i%3)*.02,.065,.073,.08+Math.abs(i%3)*.035,.014,blue)
  }
}
export function renderHomeDecor(root,items){
  const key=JSON.stringify(items||[])
  if(root.userData.layoutKey===key)return
  root.userData.layoutKey=key
  // build() uses shared geometry/materials: release only per-instance resources.
  for(const child of [...root.children]){child.removeFromParent();child.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
  for(const item of items||[]){
    const s=slotById(item.slot),f=FURNITURE[item.kind]
    if(!s||!f)continue
    const p=group(root,s.x,s.y,s.z,s.zone==='wall'?Math.PI:item.rotation*Math.PI/2)
    if(s.zone==='wall')p.rotation.z=item.rotation*Math.PI/2
    build(p,b=>drawFurniture(item.kind,b))
    if(item.kind==='candle')flame(p,0,.247,0,.109,.024)
    p.traverse(o=>{o.raycast=()=>{}})
  }
}
