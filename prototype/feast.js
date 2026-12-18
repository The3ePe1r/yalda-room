import {groceries} from './pantry.js'
import {flame} from './effects.js'
import * as T from './three.module.js'
import {servingHand,group,build,wood,dark,gold,cream,red,blue,heat} from './models.js'

function stove(scene,solid){
  const body=group(scene,-2.67,0,2.29,Math.PI)
  solid(-2.67,2.29,1.16,.77)
  body.userData.action='stove'
  const iron='#263044',enamel='#186566'
  build(body,b=>{
    for(const s of [-1,1])for(const z of [-.24,.24])b(s*.4,.14,z,.125,.25,.125,iron)
    b(0,.66,0,1.02,.92,.62,enamel)
    for(const y of [.23,1.1]){
      b(0,y,0,1.13,.089,.71,iron)
      b(0,y+.045,0,1.09,.018,.68,gold)
    }
    for(let i=-1;i<=1;i++)b(0,1.15,.036,.52,.025,.11,iron,0,i*Math.PI/3)
    for(const a of [0,.785]){
      b(.31,2.32,-.16,.155,2.39,.155,iron,0,a)
      for(const y of [1.22,1.76,2.9,3.46])b(.31,y,-.16,.184,.076,.184,wood,0,a)
    }
    b(0,.686,.321,.84,.603,.049,gold)
    b(0,.68,.35,.785,.556,.032,'#25131e')
    for(let i=-3;i<=3;i++)b(i*.098,.669,.419,.015,.54,.026,iron)
    for(const y of [.42,.918])b(0,y,.42,.8,.024,.038,iron)
    for(const s of [-1,1]){
      b(s*.456,.68,.323,.037,.66,.033,cream)
      for(let j=0;j<4;j++)b(s*.456,.44+.16*j,.35,.06,.06,.027,gold,.785)
      b(s*.32,.34,.335,.072,.072,.064,gold,.785)
    }
    for(let i=-3;i<=3;i++)b(i*.063,.332,.321,.032,.066,.028,iron)
  })
  const flames=Array.from({length:11},(_,i)=>
    flame(body,(i-5)*.064,.44,.384,.24,.046,.017))
  let on=true
  return {
    get on(){return on},
    toggle(){return on=!on},
    tick(t){
      heat.value=on?1+.055*Math.sin(t*7):0
      flames.forEach((f,i)=>{
        f.visible=on
        f.scale.y=.74+.68*Math.sin(.31*i)+.24*Math.sin(t*7+i)+.12*Math.cos(13*t-i)
      })
    }
  }
}

// Each serving is built in bite-sized sections. Hide batches from the end
// so partly eaten food keeps its scale and exposes the cut surface.
// Build the food in three sections so each bite removes a complete slice.
function grocery(name){
  return (b,j)=>{
    const x=(j-1)*.054
    if(name==='pistachio'||name==='almond'){
      const shell=name==='pistachio'
      for(let k=-1;k<=1;k++){
        const z=k*.045,y=.016+(k===0?.012:0),angle=.32*(j+k)
        b(x,y,z,.045,.027,.032,shell?'#e2bf87':'#a35525',0,angle)
        b(x,y+.012,z,.033,.012,.019,shell?'#89a538':'#d8914b',0,angle)
      }
      return
    }
    if(name==='donut'){
      for(let k=0;k<18;k++){
        const a=k*Math.PI/9,dx=.079*Math.cos(a),z=.079*Math.sin(a)
        if(Math.abs(dx)<.035?j!==1:j!==(dx<0?0:2))continue
        b(dx,.032,z,.066,.054,.04,'#de8b43',0,-a)
        b(dx,.064,z,.063,.022,.04,'#632e2b',0,-a)
        b(dx,.078,z,.022,.006,.008,[cream,'#f998ac',gold][k%3],0,k)
      }
    }else if(name==='baklava'){
      for(let i=0;i<7;i++)b(x,.009+i*.014,0,.054,.014,.124,i===3?'#698139':i%2?'#c57525':'#f3bb53')
      for(let k=-2;k<=2;k++)b(x+.009*Math.sin(k),.102,k*.02,.018,.012,.013,k%2?'#91ad4f':'#60722b',0,j+k)
    }else if(name==='grapes'){
      for(let k=0;k<3;k++)for(let i=0;i<3-k;i++)
        b(x*(1-k*.15),.03+k*.05,(i-1+k*.5)*.052,.051,.052,.052,['#633572','#944995','#522f67'][(i+k+j)%3],0,.2)
    }else{
      const pear=name==='pear',berry=name==='berry'
      const widths=pear?[3,4,4,3,2,2]:berry?[1,2,3,4,4]:[3,4,4,4,3]
      widths.forEach((w,k)=>{
        const a=w*.013
        b((j-1)*a,.018+k*.035,0,a,.036,a*(j===1?3.5:2.55),pear?(j===1?'#e2d65e':'#abc045'):berry?'#ec3545':j===1?'#e33236':'#b62137')
        if(berry)for(const side of [-1,1])b((j-1)*a,.018+k*.035,side*a*(j===1?1.75:1.28),.007,.012,.005,cream)
      })
      if(!berry&&j===1)b(0,.117,-.093,.018,.035,.005,pear?'#ffed85':'#ff8174')
    }
    if(j===1&&!['donut','baklava'].includes(name)){
      const y=name==='pear'?.21:name==='grapes'?.15:.175
      b(0,y+.016,0,.014,.047,.015,wood,-.2)
      b(.03,y+.027,0,.059,.015,.034,'#659941',.42,.32)
      b(-.025,y+.021,0,.05,.013,.032,'#31805b',-.25,-.4)
    }
  }
}
function refrigerator(scene,solid){
  const fridge=group(scene,3.72,0,2.27,Math.PI)
  fridge.userData.action='fridge'
  solid(3.72,2.27,1,.86)
  build(fridge,b=>{
    b(0,1.04,0,.98,2,.77,'#235c62')
    for(const [y,h] of [[.77,1.36],[1.77,.56]]){
      b(0,y,.4,.94,h,.095,'#a6d9c9')
      b(0,y,.45,.86,h-.08,.018,'#81c2b8')
      b(.34,y+.04,.505,.05,h*.52,.075,gold)
    }
    for(let i=-4;i<=4;i++)b(i*.08,.075,.39,.042,.065,.09,dark)
    b(0,1.77,.47,.22,.04,.02,cream)
    b(0,1.77,.47,.04,.22,.02,cream)
    for(const a of [-.785,.785])b(0,1.77,.47,.04,.22,.02,cream,a)
    b(-.12,1.12,.48,.31,.34,.02,cream,-.09)
    b(-.12,1.27,.5,.067,.063,.045,red)
    for(let i=0;i<3;i++)b(-.12,1.18-i*.065,.495,.19,.014,.01,wood,-.09)
  })
  return fridge
}
function servings(g,draw){
  const ends=[]
  let count=0
  build(g,b=>{
    for(let i=0;i<3;i++){
      draw((...args)=>{count++;b(...args)},i)
      ends.push(count)
    }
  })
  g.userData.portions=ends
}

function melon(b,part){
  for(let i=part*7-10;i<part*7-3;i++){
    const x=i*.021
    const base=.012*Math.round((.23-Math.sqrt(.23**2-x*x))/.012)
    const top=.251-.008*(Math.abs(i)===10)
    const h=top-base-.059
    b(x,base+.011,0,.021,.022,.159,i%4<2?'#135d3d':'#207847')
    b(x,base+.029,0,.021,.014,.158,'#6caa47')
    b(x,base+.0475,0,.021,.023,.155,'#ffe9b0')
    b(x,top-h/2,0,.021,h,.15,i%3?'#da213c':'#ee3141')
    b(x,top+.003,0,.021,.006,.15,'#ff7460')
    for(const s of [-1,1]){
      if(i%3===0)b(x,top-.026-h*.26,s*.076,.011,.021,.006,dark,.095*i)
      if(Math.abs(i)<6&&i%3===1)b(x,top-.119,s*.076,.012,.02,.005,dark,.25)
      b(x,top-.015-h*.08,s*.076,.009,.009,.004,'#ff8773')
    }
    if(i===-4||i===3)b(x+.011,top-h*.5,0,.002,h*.68,.094,'#ff6752')
  }
}

// The same glazed footed bowl in two sizes. Keep the rim hollow.
function bowl(g,r){
  const profile=[[0,0],[.5,0],[.5,.1],[.62,.16],[.83,.34],[1,.65],[1,.72],[.93,.72],[.77,.4],[.51,.21],[0,.21]]
  const geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x*r,y*r)),32)
  const clay=new T.Mesh(geometry,new T.MeshBasicMaterial({color:'#ffdfb4'}))
  g.add(clay)
  build(g,b=>{
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16
      const tile=(d,y,w,h,c,angle=0)=>b(r*d*Math.sin(a),r*y,r*d*Math.cos(a),r*w,r*h,r*.065,c,angle,a)
      tile(.51,.06,.11,.08,gold)
      tile(.89,.43,.183,.16,blue)
      tile(.96,.565,.2,.125,'#153e62')
      tile(1,.69,.204,.062,gold)
      tile(.955,.49,.108,.108,i%2?cream:'#42bdbc',.785)
    }
  })
}
function arils(b,n,r,y,size){
  for(let i=0;i<n;i++){
    const a=2.4*i,d=r*Math.sqrt((i+.5)/n)
    const x=d*Math.sin(a),z=d*Math.cos(a),h=y+size*(.6-i/n+.22*Math.sin(13*i))
    b(x,h,z,size*.92,size*.86,size,['#bd0529','#ec2546','#930827','#de1033'][i%4],a*.13,a)
    b(x-.004,h+size*.46,z,size*.33,size*.12,size*.37,'#ff968b',0,a)
  }
}
function pomegranate(scene){
  const dish=group(scene,.075,.78,-.083),cup=group(scene,.075,.78,.208)
  dish.userData.action=cup.userData.action='seeds'
  bowl(dish,.194)
  build(dish,b=>arils(b,102,.146,.11,.025))
  const heap=build(group(dish),b=>arils(b,104,.165,.144,.028))
  bowl(cup,.104)
  const layers=group(cup)
  servings(layers,(b,j)=>arils(b,24+j*6,.059+j*.011,.039+j*.019,.022))
  const grains=layers.children[0]
  // Cache full bounds before hiding the servings for the empty bowl.
  grains.computeBoundingSphere()
  grains.count=0
  const stream=new T.InstancedMesh(new T.SphereGeometry(.011,7,5),new T.MeshBasicMaterial({color:'#d80935'}),28)
  scene.add(stream)
  stream.frustumCulled=false
  stream.raycast=()=>{}
  stream.count=0
  const m=new T.Matrix4(),lip=new T.Vector3(),home=dish.position.clone()
  const ease=x=>T.MathUtils.smoothstep(x,0,1)
  function pour(u,still){
    const lift=still?0:ease(u/.29)*ease((1-u)/.26)
    dish.rotation.x=lift*.84
    dish.position.copy(home)
    dish.position.y+=lift*.304
    dish.position.z+=lift*.036
    lip.set(0,.14,.187).applyQuaternion(dish.quaternion).add(dish.position)
    stream.count=0
    for(let i=0;!still&&i<28;i++){
      const f=(u-.28-.32*i/28)/.16
      if(f<0||f>1)continue
      m.makeTranslation(lip.x+.026*Math.sin(i*21),T.MathUtils.lerp(lip.y,.845,f*f),
        T.MathUtils.lerp(lip.z,cup.position.z+.035*Math.cos(i*7),f))
      stream.setMatrixAt(stream.count++,m)
    }
    stream.instanceMatrix.needsUpdate=true
    const fill=ease((u-.42)/.34)
    grains.count=2*Math.round(fill*layers.userData.portions[2]/2)
    heap.position.y=-.036*fill
  }
  return {dish,cup,grains,heap,pour,portions:layers.userData.portions}
}
function fruit(b,part,orange){
  for(let j=part*4-6;j<part*4-2;j++){
    const x=(j+.5)*.018,r=.108*Math.sqrt(1-(x/.11)**2)
    for(let k=-4;k<=4;k++){
      const y=.111+k*r*.21,d=r*Math.sqrt(1-(k/4.75)**2)
      const c=orange?['#c85413','#ed7215','#ff9c20']:['#87112c','#c11836','#e02c3e']
      b(x,y,0,.018,r*.214,d*2,c[k<-1?0:k<3?1:2])
      if((j+6)%4===3 && j<5){
        b(x+.009,y,0,.001,r*.208,d*1.72,orange?'#ffe9a8':'#f9b992')
        for(let l=-1;l<=1;l++)b(x+.0096,y,l*d*.47,.001,r*.16,d*.38,orange?'#ffa41b':(k+l)%2?'#9c0823':'#ec3650')
      }
      if(k===2&&j<0&&j>-4)b(x,y,d,.015,.014,.006,orange?'#ffdb68':'#ff8681')
    }
  }
  if(part===1){
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      b(.024*Math.cos(a),.219,.024*Math.sin(a),.018,orange?.019:.043,.016,orange?'#556e28':'#871633',-.34*Math.cos(a),a)
    }
    b(-.037,.235,0,.083,.016,.042,'#478145',-.24,0,.2)
    b(-.041,.245,0,.069,.004,.006,'#9bba64',-.24)
  }
}

function sweet(b,part){
  const x=(part-1)*.067
  for(const [i,c] of ['#ad4d1f','#e89136','#8e5532','#e59737','#fff0bc'].entries())
    b(x,.016+i*.027,0,.067,.027,.154,c)
  for(let j=-1;j<=1;j++)b(x,.15,j*.04,.023,.014,.032,j?'#8aaf42':'#ce2b3c',0,j*.8)
}

function nuts(b){
  for(const [i,w] of [.18,.23,.27,.31,.33].entries())
    b(0,.015+i*.027,0,w,.028,w*.69,i===4?gold:i===2?cream:blue)
  for(let j=0;j<4;j++)for(let i=0;i<6;i++){
    const x=(i-2.5)*.047,z=(j-1.5)*.048,y=.15+.019*Math.cos(i*3+j)
    const a=2.4*(i+j*6)
    b(x,y,z,.033,.036,.062,[cream,'#b66931','#e5ac5c','#663132'][(i+j)%4],0,a)
    if((i+j)%4===0)b(x,y+.019,z,.014,.012,.046,'#92a640',0,a)
  }
}

function divan(b){
  b(0,.034,0,.296,.054,.276,'#ffdea4')
  for(const y of [.007,.069])b(0,y,0,.318,.014,.294,'#11514d')
  b(.151,.04,0,.023,.068,.29,blue)
  for(const s of [-1,1]){
    b(s*.135,.077,0,.007,.006,.255,gold)
    b(0,.077,s*.124,.273,.006,.007,gold)
    for(const t of [-1,1])b(s*.108,.079,t*.098,.031,.006,.031,gold,0,.785)
  }
  for(const [i,w] of [.131,.105,.068,.038].entries())
    b(0,.078+i*.004,0,w,.006,w,[gold,blue,red,cream][i],0,.785)
  b(-.072,.022,.16,.026,.009,.088,red)
}

export function feast(scene,camera,solid){
  const hand=servingHand(scene,camera)
  const fire=stove(scene,solid)
  const fridge=refrigerator(scene,solid)
  const meals=new Map()
  const snacks=[]
  function add(name,x,y,z,draw,angle=0){
    const g=group(scene,x,y,z,angle)
    if(name==='nuts'||name==='hafez')build(g,draw)
    else servings(g,draw)
    g.userData.action=name
    const entry={g,home:g.position.clone(),rotation:g.quaternion.clone(),until:0}
    snacks.push(entry)
    return entry
  }
  for(const z of [-.132,.13])add('orange',-.243,.778,z,(b,j)=>fruit(b,j,true),z)
  for(const s of [-1,1])add('melon',s*.706,.747,-.165,melon)
  for(const [i,name] of ['apple','grapes','pear'].entries())
    add(name,(i-1)*.254,.755,-.46,grocery(name))
  const fruitDish=pomegranate(scene),seeds=fruitDish.cup
  add('nuts',-.227,.747,.472,nuts)
  add('hafez',.204,.747,.474,divan,-.09)
  // The bowl stays on the korsi. Lift only a handful of kernels.
  const handful=group(scene,-.227,.92,.472)
  servings(handful,(b,j)=>{
    const x=(j-1)*.046
    b(x,0,0,.04,.031,.072,j===1?'#bd6837':cream,0,j*.21)
    b(x,.014,0,.019,.016,.048,j===1?'#e99e51':'#93ad3c',0,j*.21)
  })
  handful.visible=false
  handful.children[0].raycast=()=>{}
  let current,time=0
  const destination=new T.Vector3(),rotation=new T.Quaternion(),tilt=new T.Quaternion()
  return {
    fire,
    // Reuse the exact household food generators and the original eating animation.
    counter:new T.Vector3(),
    eatHeld(){
      if(!current?.waiting)return false
      current.waiting=false
      current.start=Math.max(current.start,time-4.8*.19)
      return true
    },
    serve(name,point){
      if(current||!Object.hasOwn(groceries,name))return false
      if(!meals.has(name)){
        const g=group(scene)
        servings(g,grocery(name))
        g.userData.action=name
        g.children[0].raycast=()=>{}
        meals.set(name,g)
      }
      const g=meals.get(name)
      g.visible=true
      if(point)g.position.copy(point)
      else g.position.copy(fridge.position).add(new T.Vector3(0,1.23,-.55))
      current={g,start:time,home:g.position.clone(),rotation:g.quaternion.clone(),sample:true,waiting:!!point}
      return true
    },
    addCampFood(name,x,y,z,angle=0){
      const recipes={orange:(b,j)=>fruit(b,j,true),anar:(b,j)=>fruit(b,j,false),melon,nuts,cake:sweet}
      let entry
      if(name==='seeds'){
        const g=group(scene,x,y,z,angle)
        g.userData.action='seeds'
        bowl(g,.194);build(g,b=>{arils(b,102,.146,.11,.025);arils(b,104,.165,.144,.028)})
        entry={g,home:g.position.clone(),rotation:g.quaternion.clone(),until:0}
        snacks.push(entry)
      }else if(Object.hasOwn(groceries,name))entry=add(name,x,y,z,grocery(name),angle)
      else if(recipes[name])entry=add(name,x,y,z,recipes[name],angle)
      if(entry)entry.camp=true
      return entry?.g
    },
    rebaseCamp(delta){
      for(const entry of snacks)if(entry.camp){entry.home.x+=delta;entry.g.position.x+=delta}
    },
    get pouring(){return !!current?.pour},
    get busy(){return !!current},
    take(obj){
      if(current)return false
      if(obj===seeds||obj===fruitDish.dish){
        current=fruitDish.grains.count
          ? {g:seeds,start:time,home:seeds.position.clone(),rotation:seeds.quaternion.clone()}
          : {pour:true,start:time}
        return true
      }
      const entry=snacks.find(s=>s.g===obj)
      if(!entry||entry.until>time)return false
      if(obj.userData.action==='nuts'){
        handful.position.copy(obj.position);handful.position.y+=.173
        handful.visible=true
        current={g:handful,sample:true,home:handful.position.clone(),rotation:handful.quaternion.clone()}
      }else current=entry
      current.start=time
      return true
    },
    tick(t,still){
      time=t
      fire.tick(still?0:t)
      for(const s of snacks){
        if(!s.until||t<s.until)continue
        s.g.visible=true
        s.g.scale.setScalar(still?1:Math.min(1,(t-s.until)*4))
        if(s.g.scale.x===1)s.until=0
      }
      if(!current)return
      if(current.pour){
        const u=still?1:Math.min(1,(t-current.start)/1.85)
        if(!current.poured&&u>=.33){
          current.poured=true
          if(!still)document.dispatchEvent(new CustomEvent('gameSound',{detail:'pour'}))
        }
        fruitDish.pour(u,still)
        if(u===1){
          current=null
          document.dispatchEvent(new Event('bowlReady'))
        }
        return
      }
      const {g,start,home}=current,name=g.userData.action
      const book=name==='hafez'
      const duration=book?1.05:g===handful?3.6:4.8
      // Pause a purchase after the lift, before the first bite.
      const u=Math.min(current.waiting ? .19 : 1,(t-start)/duration)
      const returning=g===seeds?T.MathUtils.smoothstep(u,.91,1):0
      const lift=still?(current.sample?1:0):(1-returning)*Math.sin(Math.PI/2*Math.min(1,u/(book?.5:.19)))**2
      const phase=Math.max(0,(u-.19)/.27)
      const bite=book||still?0:Math.sin(Math.PI*(phase%1))**4
      const portions=g===seeds?fruitDish.portions:g.userData.portions
      if(portions){
        const eaten=Math.min(3,Math.floor(phase+.44))
        const contents=g===seeds?fruitDish.grains:g.children[0]
        contents.count=portions[2-eaten]||0
        if(eaten!==current.eaten){
          const food=g===handful?'nuts':name
          if(eaten)document.dispatchEvent(new CustomEvent('bite',{detail:Object.hasOwn(groceries,food)?(['donut','baklava'].includes(food)?'cake':['almond','pistachio'].includes(food)?'nuts':'orange'):food}))
          current.eaten=eaten
        }
      }
      destination.set(book?.04:.082*(1-bite),book?-.125:(g===seeds||g===handful?-.152:-.221)+.043*bite,book?-.54:-.61+.28*bite)
        .applyQuaternion(camera.quaternion).add(camera.position)
      g.position.lerpVectors(home,destination,lift)
      tilt.setFromEuler(new T.Euler(book?1.23:g===seeds?.42+.61*bite:.25+.2*bite,book?0:-.48,book?0:.1+.12*bite))
      rotation.copy(camera.quaternion).multiply(tilt)
      g.quaternion.slerpQuaternions(current.rotation,rotation,lift)
      const left=portions?Math.min(3,Math.floor(phase+.44)):0
      hand(g,lift*Math.min(1,(1-u)*11),.6+.34*bite,g===seeds?0:-left*(name==='melon'?.065:.03))
      if(u===1){
        g.position.copy(home);g.quaternion.copy(current.rotation)
        if(g===seeds){
          document.dispatchEvent(new CustomEvent('gameSound',{detail:'bowl'}))
          fruitDish.grains.count=0
          fruitDish.heap.position.y=0
          current=null
          return
        }
        if(portions)g.children[0].count=portions[2]
        if(!book)g.visible=false
        if(!book&&!current.sample)current.until=t+12
        current=null
        if(book)document.dispatchEvent(new Event('fortune'))
      }
    }
  }
}
