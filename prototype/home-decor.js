import {group,build,dark,wood,gold,cream,red,blue,vase} from './models.js'
import {slotById,FURNITURE} from './home-layout.js'
function draw(kind,b){
  if(kind==='rug'){
    b(0,.011,0,1.25,.022,.65,'#143e55')
    b(0,.025,0,1.17,.014,.57,'#a42449')
    for(let x=-5;x<=5;x++)for(let z=-2;z<=2;z++)if((Math.abs(x)+Math.abs(z))%3===0)b(x*.095,.036,z*.095,.075,.01,.075,gold,.785)
    for(const s of [-1,1])for(let i=-5;i<=5;i++)b(i*.1,.012,s*.324,.04,.016,.035,cream)
  }else if(kind==='table'){
    b(0,.60,0,.68,.12,.60,wood);b(0,.54,0,.62,.04,.54,gold)
    for(const x of [-.25,.25])for(const z of [-.22,.22])b(x,.27,z,.08,.54,.08,dark)
  }else if(kind==='chair'){
    for(const x of [-.21,.21])for(const z of [-.21,.21])b(x,.22,z,.07,.44,.07,dark)
    b(0,.46,0,.55,.11,.55,wood);b(0,.53,0,.48,.09,.47,blue)
    b(0,.78,-.24,.55,.50,.08,wood);b(0,.78,-.19,.46,.35,.055,blue)
  }else if(kind==='lamp'){
    b(0,.05,0,.43,.10,.43,dark);b(0,.68,0,.065,1.32,.065,gold)
    b(0,1.32,0,.43,.31,.43,'!#efb758');b(0,1.50,0,.25,.05,.25,gold)
    for(const x of [-.21,.21])for(const z of [-.21,.21])b(x,1.32,z,.025,.35,.025,dark)
  }else if(kind==='plant'){
    vase(b,0,0,0,.19,'#276d70')
    b(0,.53,0,.045,.45,.045,'#477e43')
    for(let i=0;i<6;i++)b(Math.sin(i*2.4)*.105,.54+i*.039,Math.cos(i*2.4)*.09,.15,.09,.08,i%2?'#81a957':'#3e8a58',.5,i)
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
    build(p,b=>draw(item.kind,b))
    p.traverse(o=>{o.raycast=()=>{}})
  }
}
