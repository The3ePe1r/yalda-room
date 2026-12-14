import * as T from './three.module.js'
import {servingHand,group,build,wood,dark,gold,red,blue,cream,snow,lamp,jewel,vase} from './models.js'

export const colors=[
  ['#ac223c','#246b72','#974839','#80392e'],
  ['#0c898d','#d8963f','#36636b','#4a383c'],
  ['#525097','#24a79e','#614061','#432e51'],
  ['#b95626','#46745b','#be7041','#834330']
]
export function paint(root,theme){
  const palette=colors[theme]||colors[0]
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
        if(i%4===0)lamp(b,i*.35,y-.39,s*4,.17)
        else b(i*.35,y-.14,s*4,.19,.26,.055,i%2?red:blue)
      }
      const bench=group(p,s*6,0,0)
      bench.userData.action='sit'
      bench.userData.facing=-s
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
    colors.forEach(([a,c],i)=>{
      const x=i*.89-1.335
      b(x,1.76,-.55,.84,1.81,.16,a)
      for(let j=0;j<5;j++)jewel(b,x,1.1+j*.31,-.45,.21,c)
      for(let j=0;j<3;j++)b(x,1.31+j*.2,.68,.77,.17,.45,j%2?a:c)
    })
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
    const flame=group(scene,s*(.48+i*.117),1.07+i*.075,-.48)
    build(flame,b=>{
      b(0,.05,0,.052,.098,.05,'!#ff8b23')
      b(.007,.112,0,.028,.049,.027,'!#ffbc45')
      b(0,.035,.01,.039,.057,.055,'!#fff8c0')
    })
    fire.push(flame)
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

function teaGlass(scene,side){
  const plate=group(scene,side*.7,.746,.27)
  china(plate)
  const cup=group(scene,side*.7,.763,.27)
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
  // Fit each column of liquid to the plane perpendicular to gravity.
  const shape=turned([[0,.02],...profile.map(([r,y])=>[r-.006,y]),[0,.217]])
  const pos=shape.attributes.position, bands=profile.length+2
  const tints=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
  shape.setAttribute('color',tints)
  const tea=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  cup.add(tea)
  const amber=new T.Color(),darkTea=new T.Color('#480601'),lightTea=new T.Color('#c53603')
  cup.userData.fill=(level,tilt)=>{
    cup.userData.level=level
    const slope=Math.tan(tilt)
    for(let j=0;j<=sides;j++){
      const angle=j*Math.PI*2/sides,x=Math.sin(angle),z=Math.cos(angle)
      let radius=0,top=level
      for(let k=0;k<profile.length;k++){
        const [r,h]=profile[k]
        const i=j*bands+k+1
        const rise=z*slope
        if(h<=level+(r-.006)*rise){
          radius=r-.006
          top=h
        }else if(k>0 && top===profile[k-1][1]){
          const dr=r-.006-radius,dh=h-top
          const t=(level+radius*rise-top)/(dh-dr*rise)
          radius+=dr*t
          top+=dh*t
        }
        pos.setXYZ(i,radius*x,top,radius*z)
        amber.copy(darkTea).lerp(lightTea,.09+.48*top/.217+.26*x*x)
        if(k===profile.length-1)amber.set((j===20||j===21)?'#ffbb5a':'#d96513')
        tints.setXYZ(i,amber.r,amber.g,amber.b)
      }
      const center=(j+1)*bands-1
      pos.setY(center,level)
      tints.setXYZ(center,.105,.009,.001)
    }
    pos.needsUpdate=tints.needsUpdate=true
  }
  cup.userData.fill(.173,0)
  return cup
}

// Two cups share a single batch of translucent, rising voxels with cold breath.
export function teaTime(scene,camera){
  const hand=servingHand(scene,camera)
  const cups=[-1,1].map(s=>teaGlass(scene,s))
  const yaw=new T.Quaternion(),up=new T.Vector3(0,1,0),pivot=new T.Vector3()
  const smooth=x=>T.MathUtils.smoothstep(x,0,1)
  let active,start,initial,time=0
  const vapor=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
    color:0xfff5e1,transparent:true,opacity:.18,depthWrite:false
  }),32)
  vapor.raycast=()=>{}
  vapor.frustumCulled=false
  scene.add(vapor)
  const puff=new T.Object3D(),mouth=new T.Vector3()
  return {
    get busy(){return !!active},
    drink(cup){
      if(active)return false
      active=cup;start=time;initial=cup.userData.level;delete cup.userData.refill
      return true
    },
    tick(t,still){
      time=t
      for(const cup of cups){
        const age=t-cup.userData.refill
        if(cup!==active && age>=0){
          cup.userData.fill(T.MathUtils.lerp(cup.userData.low,.173,smooth(age/2)),0)
          if(age>=2)delete cup.userData.refill
        }
      }
      if(active){
        const u=Math.min(1,(t-start)/2.85)
        const lift=still?0:smooth(u/.38)*smooth((1-u)/.34)
        const sip=still?0:smooth((u-.34)/.19)*smooth((.76-u)/.15)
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
        active.userData.fill(initial+(remaining-initial)*smooth((u-.4)/.24),tilt)
        hand(active,lift,lift,.006)
        if(u===1){active.userData.low=remaining;active.userData.refill=t+9;active=null}
      }
      let n=0
      const out=camera.position.z>3.35
      vapor.visible=!still && (out||camera.position.distanceToSquared(cups[0].position)<40)
      if(!vapor.visible)return
      for(let i=0;i<32;i++){
        const f=i/32
        let scale
        if(out){
          const u=(t%3.8-f*.76)/1.58
          if(u<0||u>1)continue
          puff.position.set(.085*u*Math.sin(i*12),-.155+u*(.21+.11*Math.cos(i*5)),-.36-u*.93)
          puff.position.applyQuaternion(camera.quaternion).add(camera.position)
          scale=.048*Math.sin(Math.PI*u)
        }else{
          const cup=cups[i%2]
          if(cup===active && t-start>1 && t-start<2.1)continue
          const u=(t*.52+Math.floor(i/2)/16)%1
          puff.position.set(.023*Math.sin(9*u-2*t+i%2)+.025*u,.215+.335*u,.016*Math.cos(7*u+t))
          puff.position.add(cup.position)
          scale=(cup===active?.008:.015)*Math.sin(Math.PI*u)
        }
        puff.scale.set(scale,scale*1.5,scale)
        puff.updateMatrix()
        vapor.setMatrixAt(n++,puff.matrix)
      }
      vapor.count=n
      vapor.instanceMatrix.needsUpdate=true
    }
  }
}
