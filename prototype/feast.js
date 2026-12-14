import * as T from './three.module.js'
import {group,build,wood,dark,gold,cream,red,blue,heat} from './models.js'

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
  const flames=Array.from({length:11},(_,i)=>{
    const flame=group(body,(i-5)*.064,.44,.384)
    return build(flame,b=>{
      b(0,.12,0,.065,.24,.022,'!#ee4920')
      b(0,.068,.015,.054,.136,.013,'!#ffa638')
      b(0,.028,.024,.039,.056,.009,'!#fff29a')
    })
  })
  let on=true
  return {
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

function melon(b){
  for(let i=-5;i<=5;i++){
    const x=i*.042,h=.216-Math.abs(i)*.033
    b(x,.036,0,.043,.07,.155,i%2?'#217449':'#28583b')
    b(x,.084,0,.043,.027,.154,cream)
    b(x,.097+h/2,0,.043,h,.148,'#e73642')
    if(i%2===0)for(const s of [-1,1])b(x,.105+h*.44,s*.075,.016,.026,.008,dark,.24*i)
  }
}

function fruit(b,orange){
  for(let i=-3;i<=3;i++){
    const w=[.122,.179,.213,.222,.21,.176,.117][i+3]
    const c=orange?i<0?'#da6120':'#ff9226':i<0?'#ab112d':'#d61937'
    for(const a of [0,.785])b(0,.115+i*.032,0,w*.94,.033,w*.94,c,0,a)
  }
  for(const s of [-1,1])b(s*.023,.235,0,.031,.047,.034,orange?'#556e28':red,-s*.44)
  b(-.043,.246,0,.094,.023,.048,'#538040',-.3)
  b(-.054,.155,.106,.038,.034,.022,orange?'#ffc654':'#ff7161')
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
  const fire=stove(scene,solid)
  const snacks=[]
  function add(name,x,y,z,draw,angle=0){
    const g=build(group(scene,x,y,z,angle),draw)
    g.userData.action=name
    snacks.push({g,home:g.position.clone(),rotation:g.quaternion.clone(),until:0})
  }
  for(let i=0;i<6;i++)add(i%3?'anar':'orange',(i%3-1)*.243,.778,i<3?-.132:.13,b=>fruit(b,i%3===0))
  for(const s of [-1,1])add('melon',s*.706,.747,-.165,melon)
  add('nuts',-.227,.747,.472,nuts)
  add('hafez',.204,.747,.474,divan,-.09)
  // The bowl stays on the korsi. Lift only a handful of kernels.
  const handful=build(group(scene,-.227,.92,.472),b=>{
    for(let i=-1;i<=1;i++)b(i*.032,0,.015*i,.027,.035,.057,i?cream:'#9eb541',0,i*.7)
  })
  handful.userData.action='nuts'
  handful.visible=false
  let current,time=0
  const destination=new T.Vector3(),rotation=new T.Quaternion(),tilt=new T.Quaternion()
  return {
    fire,
    get busy(){return !!current},
    take(obj){
      const entry=snacks.find(s=>s.g===obj)
      if(!entry||current||entry.until>time)return false
      if(obj.userData.action==='nuts'){
        handful.visible=true
        current={g:handful,home:handful.position.clone(),rotation:handful.quaternion.clone()}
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
      const {g,start,home}=current,name=g.userData.action
      const book=name==='hafez',back=book||name==='nuts'
      const u=Math.min(1,(t-start)/(book?1.05:1.26))
      const lift=still?0:Math.sin(Math.PI/2*Math.min(1,u*2))**2
      const shrink=still?0:Math.max(0,(u-.57)/.43)
      destination.set(.04,-.125,book?-.54:-.35).applyQuaternion(camera.quaternion).add(camera.position)
      g.position.lerpVectors(home,destination,lift)
      tilt.setFromAxisAngle(new T.Vector3(1,0,0),book?1.23:.25)
      rotation.copy(camera.quaternion).multiply(tilt)
      g.quaternion.slerpQuaternions(current.rotation,rotation,lift)
      if(!book)g.scale.setScalar(1-shrink)
      if(u===1){
        g.position.copy(home);g.quaternion.copy(current.rotation);g.scale.setScalar(1)
        if(name==='nuts')handful.visible=false
        if(!back){g.visible=false;current.until=t+12}
        current=null
        if(book)document.dispatchEvent(new Event('fortune'))
      }
    }
  }
}
