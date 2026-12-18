import {flame,mist} from './effects.js'
import * as T from './three.module.js'
import {servingHand,group,build,wood,dark,gold,red,blue,cream,snow,lamp,jewel,vase} from './models.js'

import {SQUARE_BENCH_SEATS} from './city.js'
import {HOME_THEMES,homeTheme} from './home-themes.js'
export const colors=HOME_THEMES.map(t=>t.palette)
export function paint(root,theme){
  const palette=homeTheme(theme).palette
  const source=[[red,'#861830','#b73739','#bd2b38'],[blue,'#24478a','#207967'],['#974839','#975044','#bf7660','#ae695c','#d49a71','#905169','#d28a59'],[wood,'#6e3235']]
  root.traverse(o=>{
    if(!o.isInstancedMesh||!o.instanceColor)return
    const base=o.userData.base??=o.instanceColor.array.slice()
    const c=new T.Color()
    for(let i=0;i<o.count;i++){
      const code='#'+c.fromArray(base,i*3).getHexString()
      const idx=source.findIndex(a=>a.includes(code))
      if(idx>=0)o.setColorAt(i,c.set(palette[idx]))
    }
    o.instanceColor.needsUpdate=true
  })
}
export function courtyard(p){
  build(p,b=>{
    for(let i=-9;i<=9;i++)for(let j=-3;j<=6;j++){
      const r=Math.hypot(i,j)
      b(i,.0005,j,.99,.085,.99,r<4.4?'#6a566e':(i+j)%2?'#a9969b':'#988a9b')
    }
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20
      for(const r of [2.4,3.32])b(Math.sin(a)*r,.05,Math.cos(a)*r,.156*r,.019,.19,i%2?blue:gold,0,a)
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      b(1.63*Math.sin(a),.31,1.63*Math.cos(a),1.39,.53,.27,blue,0,a)
      b(1.63*Math.sin(a),.59,1.63*Math.cos(a),1.47,.1,.36,cream,0,a)
      for(let j=0;j<3;j++){
        const d=a+(j-1)*.233
        b(Math.sin(d)*1.78,.31,Math.cos(d)*1.78,.18,.18,.066,gold,.785,d)
      }
    }
    // Clip each water strip to the inside of the eight stone walls.
    for(let i=-15;i<=15;i++){
      const z=i*.1
      const half=Math.min(1.55,1.55*Math.SQRT2-Math.abs(z)-.05)
      b(0,.45,z,half*2,.08,.1,i%4?'#61b4c8':'#72bfd2')
    }
    for(const [j,w] of [.96,.79,.69,.59,.51,.51,.51,.61,.8,.98].entries())
      for(const a of [0,.785])b(0,.545+.086*j,0,w,.087,w,[1,4,8].includes(j)?gold:j%2?blue:'#136577',0,a)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      for(const j of [0,1]){
        const r=j?3.69:2.87
        b(Math.sin(a)*r,.052,Math.cos(a)*r,.31,.021,.31,j?'#8f4954':gold,0,a+.785)
        b(Math.sin(a)*r,.068,Math.cos(a)*r,.206,.014,.206,j?gold:blue,0,a+.785)
      }
      if(i%2===0)continue
      for(const y of [.172,.467])
        b(Math.sin(a)*1.856,y,Math.cos(a)*1.856,.12,.08,.134,cream,0,a)
    }
    // Faceted, graduated ruby skin with a bronze calyx.
    for(let j=0;j<13;j++){
      const r=[.34,.46,.54,.603,.65,.681,.69,.688,.659,.613,.545,.462,.33][j]
      const tint=['#8b193a','#a31939','#b82039','#cf263d','#df303e','#ec423d','#fd5945'][Math.floor(j/2)]
      for(let k=-6;k<=6;k++){
        const w=2*r*Math.sqrt(1-(k/6.62)**2)
        b(k*r/6.5,1.41+j*.089,0,r/6.5,.09,w,k===-3&&j>=7&&j<=9?'#ff8b67':tint)
      }
    }
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7
      b(.254*Math.sin(a),2.64,.254*Math.cos(a),.18,.356,.16,gold,0,a,.42)
      b(.336*Math.sin(a),2.807,.336*Math.cos(a),.106,.102,.127,cream,0,a,.42)
    }
    for(const s of [-1,1]){
      for(const x of [-7,7]){
        b(x,2.26,s*4,.19,4.5,.19,wood)
        b(x,4.5,s*4,.39,.15,.39,gold)
      }
      for(let i=-20;i<=20;i++){
        const y=3.55+i*i*.0023
        b(i*.35,y,s*4,.37,.036,.034,dark,i*.013)
        if(s<0 && Math.abs(i+12)<=3)continue
        if(i%4===0)lamp(b,i*.35,y-.39,s*4,.17)
        else b(i*.35,y-.14,s*4,.19,.26,.055,i%2?red:blue)
      }
      // One original-style wooden bench: continuous boards and two logical seats.
      const slots=SQUARE_BENCH_SEATS.filter(q=>Math.sign(q.x-20)===s)
      const bench=group(p,s*6,0,0)
      bench.userData.action='campSeat:'+slots[0].id
      bench.userData.seatIds=slots.map(q=>q.id)
      build(bench,board=>{
        for(const z of [-.454,.454]){
          board(0,.448,z,1.95,.072,.061,blue)
          for(let j=-6;j<=6;j++)board(.149*j,.453,z*1.07,.041,.041,.018,gold,.785)
        }
        for(const t of [-1,1]){
          board(t*.879,.591,0,.215,.035,.92,snow)
          board(t*.797,.154,0,.211,.091,.866,wood)
        }
        for(let j=-2;j<=2;j++)board(0,.52,j*.18,1.98,.12,.17,wood)
        for(const x of [-.79,.79])board(x,.28,0,.14,.53,.88,dark)
      })
      vase(b,s*5.2,.07,2,.4)
    }
  })
}
export function boutique(p){
  p.userData.action='theme'
  build(p,b=>{
    b(0,1.53,-.84,4.57,3.06,.22,wood)
    b(0,.57,.73,4.48,1.1,.66,blue)
    b(0,1.14,.73,4.6,.1,.75,gold)
    for(let i=-7;i<=7;i++){
      b(i*.32,3.05,.08,.32,.28,2.6,i%2?blue:cream,0,0,.13)
      b(i*.32,3.22,.08,.32,.095,2.6,snow,0,0,.13)
      jewel(b,i*.3,.56,1.08,.18,i%2?gold:red)
    }
    // Compact 4 by 4 display fits the original shop footprint.
    colors.forEach(([a,c,wall,timber],i)=>{
      const x=(i%4-1.5)*.93,y=2.62-Math.floor(i/4)*.43
      b(x,y,-.55,.86,.38,.16,timber)
      for(let j=0;j<3;j++)b(x+(j-1)*.25,y,-.44,.225,.30,.055,[a,c,wall][j])
      jewel(b,x,y,-.398,.12,gold)
    })
    for(let i=0;i<4;i++){const [a,c]=colors[i];const x=(i-1.5)*.93;for(let j=0;j<3;j++)b(x,1.25+j*.13,.68,.77,.115,.45,j%2?a:c)}
    for(const s of [-1,1]){
      b(s*2.15,1.53,1,.17,3.06,.17,dark)
      lamp(b,s*1.93,2.16,1,.42)
    }
  })
}
export function details(scene){
  const cat=group(scene,-1.8,.058,-.71,.32)
  cat.userData.action='cat'
  const fur='#d58746',stripe='#7e3929'
  build(cat,b=>{
    b(0,.024,0,1.1,.06,.71,dark)
    b(0,.07,0,1,.09,.63,blue)
    b(-.09,.255,0,.65,.31,.43,fur)
    b(-.1,.4,0,.52,.082,.35,fur)
    for(let i=0;i<3;i++)b(-.31+i*.13,.43,0,.047,.046,.33,stripe)
    for(const x of [.09,.29])b(x,.17,.23,.139,.11,.21,cream)
    for(let j=0;j<9;j++)b(-.451+.056*j,.16,.22+.092*Math.sin(j*.39),.093,.101,.108,j%3?fur:stripe)
  })
  const head=group(cat,.236,.34,.11)
  const eyes=group(head,0,0,.177)
  const ears=[]
  build(head,b=>{
    b(0,0,0,.39,.32,.34,fur)
    b(0,-.076,.164,.215,.132,.065,cream)
    b(0,-.035,.206,.055,.039,.037,'#9b4c42')
    b(0,-.065,.205,.012,.044,.013,stripe)
    for(const s of [-1,1]){
      b(s*.021,-.085,.205,.042,.01,.015,stripe,.27*s)
      for(let i=0;i<2;i++)b(s*.167,.066-i*.055,.172,.055,.019,.016,stripe,s*.25)
      b(s*.165,.012,.01,.071,.22,.33,fur)
    }
    for(const s of [-1,1]){
      for(let i=0;i<2;i++)b(s*.15,-.068-i*.042,.205,.157,.012,.014,cream,.13*s*(1-i*2))
      b(s*.058,.135,.17,.036,.063,.016,stripe)
    }
  })
  for(const s of [-1,1]){
    const ear=group(head,s*.13,.148,0)
    ears.push(ear)
    build(ear,b=>{
      for(let i=0;i<4;i++)b(0,i*.035,0,.141-i*.034,.04,.12,fur)
      b(0,.038,.063,.06,.069,.015,'#ee9081')
    })
    build(eyes,b=>b(s*.09,.03,0,.067,.077,.023,dark))
  }
  let wake=-10
  const fire=[]
  for(const s of [-1,1])for(let i=0;i<3;i++){
    fire.push(flame(scene,s*(.48+i*.117),1.07+i*.075,-.48,.14,.029))
  }
  const chute=group(scene,1.41,1.22,2.54,Math.PI)
  chute.userData.action='box'
  build(chute,b=>{
    b(0,0,0,.84,.69,.34,red)
    b(0,.36,0,.94,.096,.46,gold)
    b(0,.183,.182,.64,.119,.052,dark)
    b(0,.258,.224,.68,.046,.14,gold)
    b(0,-.06,.193,.44,.227,.03,cream)
    for(const s of [-1,1])b(s*.11,-.03,.22,.26,.018,.02,wood,.52*s)
    jewel(b,0,-.079,.229,.077,red)
  })
  const lid=group(chute,0,-.33,.16)
  build(lid,b=>b(0,0,0,.84,.094,.36,gold))
  let since=-5,clock=0
  return {wake(){wake=clock},release(){since=clock},tick(t,still){
    clock=t
    const age=t-wake
    const a=age<4?Math.min(1,age*4,(4-age)*2):0
    head.position.y=.324+.16*a+(still?0:.008*Math.sin(t*3))
    eyes.scale.y=.18+.82*a
    ears[0].rotation.z=still?0:a*.38*Math.sin(age*15)*Math.exp(-((age-1.5)**2)*4)
    lid.rotation.x=still?0:Math.max(0,1-(t-since))*1.12
    fire.forEach((f,i)=>{
      f.rotation.z=still?0:.17*Math.sin(7*t+i)+.1*Math.sin(14*t-i)
      f.scale.y=still?1:1+.17*Math.sin(t*9+i)+.12*Math.cos(17*t+i*3)
    })
  }}
}

// Faceted spun glass. Radii are measured from the axis, heights from the foot.
const profile=[[.058,.019],[.068,.032],[.072,.053],[.068,.075],[.058,.097],
  [.055,.119],[.058,.141],[.069,.17],[.078,.202],[.079,.217]]
const sides=24
function turned(points){
  return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides)
}
function china(parent){
  const dish=turned([[0,0],[.077,0],[.125,.012],[.153,.026],[.157,.034],[.15,.038],
    [.144,.035],[.139,.034],[.116,.024],[.108,.021],[.099,.02],[.08,.017],[0,.017]])
  const colors=[]
  for(let i=0;i<dish.attributes.position.count;i++){
    const j=i%13
    const tone=[4,7,10].includes(j)?'#ca8a39':[3,8,9].includes(j)?'#12558b':'#fbe7c0'
    colors.push(...new T.Color(tone).toArray())
  }
  dish.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const porcelain=new T.Mesh(dish,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  parent.add(porcelain)
  build(parent,b=>{
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      b(.128*Math.sin(a),.031,.128*Math.cos(a),.014,.004,.014,i%2?blue:red,0,a+.785)
    }
  })
}

function teaGlass(scene,side,at=null){
  const x=at?.x??side*.7,y=at?.y??.763,z=at?.z??.27
  const plate=group(scene,x,y-.017,z)
  china(plate)
  const cup=group(scene,x,y,z)
  cup.userData.plate=plate
  cup.userData.home=cup.position.clone()
  cup.userData.action='tea'
  const shell=turned([[0,0],[.066,0],[.072,.006],[.07,.014],...profile,
    [.078,.22],[.074,.22],...profile.slice().reverse().map(([r,y])=>[r-.005,y]),[0,.019]])
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 n,v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=-p.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n,v;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        float edge=pow(1.-abs(dot(N,V)),3.);
        vec3 r=reflect(-V,N);
        float light=smoothstep(.966,.998,dot(normalize(r.xz),normalize(vec2(-.83,.56))))*
                    (1.-smoothstep(.45,.87,abs(r.y)));
        float glint=smoothstep(.966,.999,dot(r,normalize(vec3(.72,.41,.58))));
        vec3 color=mix(vec3(.57,.74,.85),vec3(1.,.86,.57),light);
        gl_FragColor=vec4(color,(.004+.34*edge+.37*light+.71*glint)*(gl_FrontFacing?1.:.14));
        #include <colorspace_fragment>
      }`
  })
  const wall=new T.Mesh(shell,glass)
  wall.renderOrder=3
  cup.add(wall)
  const goldTrim=new T.MeshBasicMaterial({color:'#eaa84d',side:T.DoubleSide})
  cup.add(new T.Mesh(turned([[.0788,.208],[.0797,.213]]),goldTrim))
  const foot=new T.Mesh(turned([[.071,.006],[.072,.011],[.07,.014]]),
    new T.MeshBasicMaterial({color:'#ffe5bd',transparent:true,opacity:.65}))
  cup.add(foot)
  // Follow the walls of the glass, then turn eight concentric rings inward
  // to make the free surface. The rim and the tea share their outer vertices.
  const rings=8
  const shape=turned([[0,.02],...profile.map(([r,y])=>[r-.006,y]),
    ...Array.from({length:rings},(_,i)=>[.073*(1-(i+1)/rings),.217])])
  const pos=shape.attributes.position,bands=1+profile.length+rings
  const tints=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
  shape.setAttribute('color',tints)
  shape.computeBoundingSphere()
  const tea=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  cup.add(tea)
  const amber=new T.Color(),darkTea=new T.Color('#480601'),lightTea=new T.Color('#c53603')
  let swing=0,speed=0,previous=0
  cup.userData.fill=(level,tilt,time=0,dt=0,drive=0,impact=10,still=false)=>{
    cup.userData.level=level
    // A damped response to the changing pour angle, integrated in small steps.
    if(still){swing=speed=0}
    else{
      speed+=3.8*(tilt-previous)
      for(let left=dt;left>0;left-=1/120){
        const h=Math.min(left,1/120)
        speed+=(-175*swing-5.3*speed+drive)*h
        swing+=speed*h
      }
    }
    previous=tilt
    const slope=Math.tan(tilt)+swing
    const wobble=still?0:.013*Math.sin(3*time)+.55*swing
    const splash=still||impact<0?0:Math.exp(-2.2*impact)
    for(let j=0;j<=sides;j++){
      const angle=j*Math.PI*2/sides,x=Math.sin(angle),z=Math.cos(angle)
      const rise=T.MathUtils.clamp(z*slope+x*wobble,-.8,(.214-level)/.073)
      let radius=0,top=level,cut=false
      for(let k=0;k<profile.length;k++){
        const [r,h]=profile[k]
        const i=j*bands+k+1
        if(!cut && h<=level+(r-.006)*rise){
          radius=r-.006
          top=h
        }else if(!cut){
          const dr=r-.006-radius,dh=h-top
          const t=(level+radius*rise-top)/(dh-dr*rise)
          radius+=dr*t
          top+=dh*t
          cut=true
        }
        pos.setXYZ(i,radius*x,top,radius*z)
        amber.copy(darkTea).lerp(lightTea,.09+.48*top/.217+.26*x*x)
        tints.setXYZ(i,amber.r,amber.g,amber.b)
      }
      for(let k=0;k<=rings;k++){
        const p=1-k/rings,u=x*p,v=z*p
        const i=j*bands+profile.length+k
        const ripple=Math.sin(18*p-23*impact)
        const swell=still?0:Math.sin(9*u+7*v-8*time)
        const wave=still?0:(1-p*p)*(.013*splash*ripple+.028*swing*swell)
        const h=level+(top-level)*p+wave+(k===0?.0015:0)
        pos.setXYZ(i,radius*u,h,radius*v)
        const sheen=Math.max(0,1-7*Math.abs(v+.41-.19*u-.09*swell-.24*swing-.16*splash*ripple))
        const flash=sheen*sheen*Math.max(0,.92-1.6*Math.abs(u+.27))
        const rim=k===0?.36:0
        tints.setXYZ(i,.14+.23*p*p+rim+.69*flash,.012+.028*p+rim*.39+.5*flash,.001+rim*.08+.21*flash)
      }
    }
    pos.needsUpdate=tints.needsUpdate=true
  }
  cup.userData.fill(.173,0)
  const sugar=group(scene,x+side*.111,y+.051,z+.05,.4*side)
  sugar.userData.action='sugar'
  sugar.userData.home=sugar.position.clone()
  build(sugar,b=>{
    b(0,0,0,.048,.045,.045,'#fffbea')
    b(.011,.024,-.008,.021,.005,.021,'#ffecdb')
    b(-.017,.02,.012,.013,.012,.014,'#fffefe')
  })
  cup.userData.sugar=sugar
  return cup
}
// Two cups share a single batch of translucent, rising voxels with cold breath.
export function teaTime(scene,camera){
  const hand=servingHand(scene,camera)
  const cups=[-1,1].map(s=>teaGlass(scene,s))
  const yaw=new T.Quaternion(),up=new T.Vector3(0,1,0),pivot=new T.Vector3()
  const smooth=x=>T.MathUtils.smoothstep(x,0,1)
  let active,start,initial,dropping,dropStart,time=0
  const vapor=mist(scene,32,'#fff6ea',.19)
  const puff=new T.Object3D(),mouth=new T.Vector3()
  return {
    addCampCup(x,y,z,side=1){
      const cup=teaGlass(scene,side,{x,y,z})
      cup.userData.camp=true
      cups.push(cup)
      return cup
    },
    rebaseCamp(delta){
      for(const cup of cups)if(cup.userData.camp){
        cup.position.x+=delta;cup.userData.home.x+=delta
        cup.userData.plate.position.x+=delta
        cup.userData.sugar.position.x+=delta;cup.userData.sugar.userData.home.x+=delta
      }
    },
    get busy(){return !!(active||dropping)},
    sweeten(cube){
      if(active||dropping||!cube.visible)return false
      dropping=cube
      dropStart=time
      return true
    },
    drink(cup){
      if(active||dropping)return false
      active=cup;active.userData.sipped=false;start=time;initial=cup.userData.level;delete cup.userData.refill
      return true
    },
    tick(t,still){
      const dt=Math.min(.12,Math.max(0,t-time))
      time=t
      if(dropping){
        const cube=dropping,cup=cups.find(c=>c.userData.sugar===cube)
        const u=still?1:Math.min(1,(t-dropStart)/.92)
        cube.position.copy(cube.userData.home).lerp(cup.position,smooth(u*1.6))
        cube.position.y=cup.position.y+.051+.09*u+.23*Math.sin(Math.PI*u)
        cube.rotation.z=still?0:u*2.7
        cube.scale.setScalar(1-smooth((u-.9)*10))
        if(u===1){
          cube.visible=false;dropping=null
          cup.userData.impact=t
          document.dispatchEvent(new Event('teaDrop'))
        }
      }
      for(const cup of cups){
        const age=t-cup.userData.refill
        if(cup===active)continue
        const data=cup.userData
        const level=age>=0?T.MathUtils.lerp(data.low,.173,smooth(age/2)):data.level
        if(age>=2){
          delete data.refill
          const sugar=data.sugar
          if(!sugar.visible){
            sugar.position.copy(sugar.userData.home);sugar.rotation.z=0
            sugar.scale.setScalar(1);sugar.visible=true
          }
        }
        if(dt && (camera.position.distanceToSquared(cup.position)<25 || age>=0))
          data.fill(level,0,t,dt,0,t-(data.impact??-10),still)
      }
      if(active){
        const u=Math.min(1,(t-start)/3.65)
        const lift=still?0:smooth(u/.38)*smooth((1-u)/.34)
        const sip=still?0:smooth((u-.34)/.17)*smooth((.73-u)/.16)
        // Aim the centre of the glass, keeping the lip in view on both
        // seated and standing cameras. Gravity remains in world space.
        const tilt=lift*T.MathUtils.clamp(camera.rotation.x+.16+.49*sip,-.53,.54)
        yaw.setFromAxisAngle(up,camera.rotation.y)
        active.quaternion.identity().slerp(yaw,lift)
        active.rotateX(tilt)
        pivot.set(0,.11,0).applyQuaternion(active.quaternion)
        mouth.set(.083-.06*sip,-.102-.021*sip,-.5+.155*sip).applyQuaternion(camera.quaternion).add(camera.position).sub(pivot)
        active.position.copy(active.userData.home).lerp(mouth,lift)
        active.position.y+=.105*Math.sin(Math.PI*lift)
        const remaining=Math.max(.083,initial-.049)
        const acceleration=lift*Math.sin(u*19)*15+Math.sin(u*31)*7
        active.userData.fill(initial+(remaining-initial)*smooth((u-.4)/.24),tilt,t,dt,acceleration,t-(active.userData.impact??-10),still)
        hand(active,lift,lift,.006)
        if(u>=.4&&!active.userData.sipped){
          active.userData.sipped=true
          document.dispatchEvent(new CustomEvent('gameSound',{detail:'sip'}))
        }
        if(u===1){
          if(!still)document.dispatchEvent(new CustomEvent('gameSound',{detail:'saucer'}))
          active.userData.impact=t;active.userData.low=remaining;active.userData.refill=t+9;active=null}
      }
      let n=0
      const out=camera.position.z>3.35
      vapor.visible=!still && (out||camera.position.distanceToSquared(cups[0].position)<40)
      if(!vapor.visible)return
      for(let i=0;i<32;i++){
        const f=i/32
        let scale,u
        if(out){
          u=(t%3.8-f*.76)/1.58
          if(u<0||u>1)continue
          puff.position.set(.085*u*Math.sin(i*12),-.155+u*(.21+.11*Math.cos(i*5)),-.36-u*.93)
          puff.position.applyQuaternion(camera.quaternion).add(camera.position)
          scale=(.036+.095*u)*Math.sin(Math.PI*u)
        }else{
          const cup=cups[i%2]
          if(cup===active && t-start>1.45 && t-start<2.5)continue
          u=(t*.52+Math.floor(i/2)/16)%1
          puff.position.set(.023*Math.sin(9*u-2*t+i%2)+.025*u,.215+.335*u,.016*Math.cos(7*u+t))
          puff.position.add(cup.position)
          if(cup===active)puff.position.z+=.2*Math.sin(cup.rotation.x)
          scale=(cup===active?.019:.028)*(.65+.85*u)*Math.sin(Math.PI*u)**.52
        }
        vapor.geometry.attributes.density.setX(n,(out?.76:1)*(1-smooth((u-.34)/.72)))
        puff.scale.set(scale,scale*1.85,scale)
        puff.updateMatrix()
        vapor.setMatrixAt(n++,puff.matrix)
      }
      vapor.geometry.attributes.density.needsUpdate=true
      vapor.count=n
      vapor.instanceMatrix.needsUpdate=true
    }
  }
}
