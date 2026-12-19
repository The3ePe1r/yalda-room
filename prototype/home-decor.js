import {group,build,dark,wood,gold,cream,red,blue,vase} from './models.js'
import {slotById,FURNITURE} from './home-layout.js'
function draw(kind,b){
  if(kind==='rug'||kind==='indigoRug'){
    b(0,.011,0,1.25,.022,.65,'#143e55')
    b(0,.025,0,1.17,.014,.57,kind==='rug'?'#a42449':'#15757b')
    for(let x=-5;x<=5;x++)for(let z=-2;z<=2;z++)if((Math.abs(x)+Math.abs(z))%3===0)b(x*.095,.036,z*.095,.075,.01,.075,gold,.785)
    for(const s of [-1,1])for(let i=-5;i<=5;i++)b(i*.1,.012,s*.324,.04,.016,.035,cream)
  }else if(kind==='table'){
    b(0,.60,0,.68,.12,.60,wood);b(0,.54,0,.62,.04,.54,gold)
    for(const x of [-.25,.25])for(const z of [-.22,.22])b(x,.27,z,.08,.54,.08,dark)
  }else if(kind==='chair'||kind==='redChair'){
    for(const x of [-.21,.21])for(const z of [-.21,.21])b(x,.22,z,.07,.44,.07,dark)
    b(0,.46,0,.55,.11,.55,wood);b(0,.53,0,.48,.09,.47,kind==='chair'?blue:red)
    b(0,.78,-.24,.55,.50,.08,wood);b(0,.78,-.19,.46,.35,.055,kind==='chair'?blue:red)
  }else if(kind==='lamp'||kind==='copperLamp'){
    b(0,.05,0,.43,.10,.43,dark);b(0,.68,0,.065,1.32,.065,gold)
    b(0,1.32,0,.43,.31,.43,kind==='lamp'?'!#efb758':'!#e88d46');b(0,1.50,0,.25,.05,.25,gold)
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
  }else if(kind==='stool'){
    for(const x of [-.17,.17])for(const z of [-.17,.17])b(x,.19,z,.07,.38,.07,dark)
    b(0,.39,0,.48,.09,.48,wood);b(0,.46,0,.43,.07,.43,red)
    for(const x of [-.17,0,.17])for(const z of [-.17,0,.17])b(x,.501,z,.045,.009,.045,gold,0,.785)
  }else if(kind==='basket'){
    for(let i=0;i<7;i++){const w=.31+i*.023;b(0,.025+i*.042,0,w,.043,w,i%2?'#bb8a4c':'#d6a86a')}
    b(0,.33,0,.47,.045,.47,dark);b(0,.355,0,.40,.025,.40,'#8a603e')
    for(const x of [-.14,.0,.14])b(x,.38,.04,.12,.1,.13,red)
    b(-.205,.43,0,.035,.16,.035,wood);b(.205,.43,0,.035,.16,.035,wood);b(0,.51,0,.44,.035,.035,wood)
  }else if(kind==='tallVase'){
    vase(b,0,0,0,.21,'#2b8e93')
    for(let i=0;i<5;i++)b(0,.29+i*.045,0,.22-i*.02,.047,.22-i*.02,i%2?gold:blue)
    for(const x of [-.10,.10]){b(x,.62,0,.025,.55,.025,'#6e5639',x*2);b(x*1.6,.88,0,.12,.15,.1,cream,.3)}
  }else if(kind==='candle'){
    b(0,.025,0,.23,.05,.23,gold);b(0,.14,0,.12,.20,.12,cream)
    b(0,.247,0,.012,.04,.012,dark);b(0,.29,0,.04,.07,.04,'!#ffc368')
    b(0,.30,0,.019,.035,.019,'!#fff3c8')
  }else if(kind==='teaSet'){
    b(0,.025,0,.39,.05,.30,gold);b(0,.055,0,.35,.012,.26,'#754633')
    for(const x of [-.10,.10]){b(x,.075,0,.14,.02,.14,cream);b(x,.13,0,.085,.10,.085,'#bf7446');b(x,.185,0,.08,.012,.08,'#a64a2c');b(x+.052,.137,0,.03,.055,.025,gold)}
  }else if(kind==='tapestry'){
    b(0,.19,0,.62,.035,.05,wood);b(0,0,.025,.56,.34,.026,red)
    for(let x=-5;x<=5;x++)for(let y=-3;y<=3;y++)if((Math.abs(x)+Math.abs(y))%3===0)b(x*.047,y*.045,.047,.033,.033,.012,gold,.785)
    for(let x=-5;x<=5;x++)b(x*.047,-.18,.025,.019,.055,.019,cream)
  }else if(kind==='wallClock'){
    b(0,0,0,.42,.38,.06,dark);b(0,0,.04,.34,.31,.03,gold);b(0,0,.06,.29,.26,.02,cream)
    for(let i=0;i<12;i++)b(Math.sin(i*Math.PI/6)*.116,Math.cos(i*Math.PI/6)*.105,.075,.016,.018,.012,dark)
    b(0,.052,.082,.018,.105,.017,dark);b(.043,0,.083,.086,.016,.017,dark)
  }else if(kind==='frame'){
    b(0,0,0,.62,.38,.045,dark);b(0,0,.03,.56,.32,.02,gold);b(0,0,.045,.51,.27,.02,'#283957')
    b(.15,.07,.06,.10,.10,.012,'!#ffcc8a')
    for(let i=-3;i<=3;i++)b(i*.07,-.10+Math.abs(i%3)*.02,.065,.073,.08+Math.abs(i%3)*.035,.014,blue)
  }
}
export function createFurnitureModel(root,kind,x=0,y=0,z=0,angle=0){
  const p=group(root,x,y,z,angle)
  build(p,b=>draw(kind,b))
  return p
}
export function renderHomeDecor(root,items,interactive=false){
  const key=JSON.stringify(items||[])
  if(root.userData.layoutKey===key)return
  root.userData.layoutKey=key
  // build() uses shared geometry/materials: release only per-instance resources.
  for(const child of [...root.children]){child.removeFromParent();child.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
  for(const item of items||[]){
    const s=slotById(item.slot),f=FURNITURE[item.kind]
    if(!s||!f)continue
    const p=createFurnitureModel(root,item.kind,s.x,s.y,s.z,s.zone==='wall'?Math.PI:item.rotation*Math.PI/2)
    if(s.zone==='wall')p.rotation.z=item.rotation*Math.PI/2
    p.userData.itemId=item.id
    if(!interactive)p.traverse(o=>{o.raycast=()=>{}})
  }
}
