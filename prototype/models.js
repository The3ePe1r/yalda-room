import {surfaces} from './lighting.js'
import * as T from './three.module.js'
export const dark='#3b2030',wood='#874035',gold='#e49548',red='#aa2138',blue='#116477',cream='#ffda91',snow='#dce7ff'
export function group(p,x=0,y=0,z=0,angle=0){
  const g=new T.Group()
  p.add(g);g.position.set(x,y,z);g.rotation.y=angle
  return g
}
const cube=new T.BoxGeometry()
// Vertex lighting keeps the cost of the lamp falloff independent of screen size.
export const heat={value:1}
const stone=new T.MeshBasicMaterial()
export const plaza={value:20}
// Viewer-only accent; this coordinate is never sent to other players.
export const ownHomeX={value:-1e8}
// Three fixed-size, viewer-local camp light uniforms (two square fires and one camp).
export const campLights={value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))}
function compileSurface(shader,isAsphalt=false){
  shader.uniforms.plaza=plaza
  shader.uniforms.heat=heat
  shader.uniforms.ownHomeX=ownHomeX
  shader.uniforms.campLights=campLights
  shader.vertexShader='uniform float heat;uniform float plaza;uniform float ownHomeX;uniform vec4 campLights[3];\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
    vec3 p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    float moon=max(dot(n,normalize(vec3(-.6,.9,.42))),0.);
    vec3 light=vec3(.32,.33,.51)+vec3(.34,.38,.48)*moon;
    vec3 local=p;
    if(p.z<3.5)local.x-=10.*floor((p.x+5.)/10.);
    vec3 v=vec3(0.,2.52,0.)-local;
    light+=vec3(1.05,.58,.23)*max(.0,.48+dot(n,normalize(v)))*4.3/(2.+dot(v,v));
    vec3 l=vec3(sign(local.x)*1.48,2.52,-2.16)-local;
    light+=vec3(1.,.44,.12)*1.12/(.48+dot(l,l));
    vec3 a=vec3(plaza+sign(p.x-plaza)*2.52,2.2,13.55)-p;
    light+=vec3(1.,.53,.19)*3./(1.+dot(a,a));
    vec3 f=vec3(sign(local.x)*1.48,2.38,3.54)-local;
    light+=vec3(1.,.46,.13)*1.85/(.65+dot(f,f));
    vec3 hearth=vec3(-2.67,.52,1.93)-local;
    light+=vec3(1.,.32,.06)*.58*heat/(.44+dot(hearth,hearth));
    // Warm lantern light falls off within the player's own lot, not the
    // guest's current room. Instanced geometry uses this same local shader.
    float personal=(1.-smoothstep(3.2,4.7,abs(p.x-ownHomeX)))
      *smoothstep(2.65,3.2,p.z)*(1.-smoothstep(5.3,7.2,p.z));
    light+=vec3(.46,.25,.075)*personal*(.5+.5*max(n.z,0.));
    for(int i=0;i<3;i++){
      vec3 fireDelta=campLights[i].xyz-p;
      float r2=dot(fireDelta,fireDelta);
      float falloff=(1.-smoothstep(4.,25.,r2))/(.52+r2);
      light+=vec3(1.,.34,.075)*campLights[i].w*falloff*(.45+.55*max(0.,dot(n,normalize(fireDelta+vec3(.0001)))));
    }
    // Amber pools at the Anar entrance and the two camp gates.
    vec3 hall=p-vec3(plaza+35.,0.,0.);
    if(abs(hall.x)<18. && hall.z>11.8 && hall.z<15.86){
      vec3 gate=vec3(3.75-abs(hall.x),2.23-hall.y,15.10-hall.z);
      light+=vec3(1.,.51,.18)*1.45/(.68+dot(gate,gate));
      light+=vec3(.16,.18,.27)*max(0.,-n.z);
    }
    vec3 camp=p-vec3(plaza-60.,0.,28.);
    if(abs(camp.x)<14. && abs(camp.z)<13.){
      vec3 glow=vec3(abs(camp.x)-2.4,camp.y-3.54,camp.z+7.2);
      vec3 tea=vec3(abs(camp.x)-8.,camp.y-2.25,camp.z+2.);
      light+=vec3(1.,.56,.23)*(2.2/(1.+dot(glow,glow))+3.15/(1.9+dot(tea,tea)));
    }
    if(abs(hall.x)<18.2&&hall.z>15.5&&hall.z<29.4&&hall.y<9.8){
      float level=clamp(floor(hall.y/3.4),0.,2.);
      float ceiling=level*3.4+2.85;
      float centerX=abs(hall.x)<3.3?0.:sign(hall.x)*9.8;
      float centerZ=hall.z<22.5?19.4:25.6;
      vec3 warm=vec3(centerX,ceiling,centerZ)-hall;
      float pool=5.5/(3.5+dot(warm,warm));
      light+=vec3(.56,.43,.30)+vec3(.78,.47,.20)*pool*(.5+.5*max(0.,dot(n,normalize(warm+vec3(.001)))));
    }
    vColor.rgb*=light;
  `)
  surfaces(shader,isAsphalt)
}
stone.onBeforeCompile=shader=>compileSurface(shader)
const asphalt=new T.MeshBasicMaterial()
asphalt.onBeforeCompile=shader=>compileSurface(shader,true)
asphalt.customProgramCacheKey=()=> 'yalda-asphalt-v1'
const materials=[stone,new T.MeshBasicMaterial(),asphalt]
// Compose in local coordinates and batch repeated solids per movable object.
export function build(p,draw){
  const batches=[[],[],[]]
  const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler()
  function b(x,y,z,w,h,d,c,roll=0,yaw=0,pitch=0,isAsphalt=false){
    const glow=c.startsWith('!')
    q.setFromEuler(e.set(pitch,yaw,roll))
    m.compose(v.set(x,y,z),q,v.clone().set(w,h,d))
    batches[glow?1:isAsphalt?2:0].push([m.clone(),new T.Color(glow?c.slice(1):c)])
  }
  draw(b)
  batches.forEach((batch,j)=>{
    if(!batch.length)return
    const mesh=new T.InstancedMesh(cube,materials[j],batch.length)
    batch.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    if(j!==1)mesh.layers.enable(2)
    p.add(mesh)
  })
  return p
}
export function jewel(b,x,y,z,r,c){
  b(x,y,z,r,r,.035,c,.785)
  b(x,y,z+.022,r*.55,r*.55,.03,cream,.785)
  b(x,y,z+.04,r*.25,r*.25,.025,red,.785)
}
export function arch(b,x,y,z,width,height,c){
  for(const s of [-1,1]){
    for(let i=0;i<12;i++){
      const u=i/12, h=height*(1-Math.sqrt(1-u))+.035
      b(x+s*width*(i+.5)/24,y-h/2,z,width/24+.002,h,.23,c)
      b(x+s*width*(i+.5)/24,y-h,z+.025,width/24+.006,.06,.265,i%3?wood:gold)
    }
    const a=x+s*(width/2+.083)
    b(a,y/2,z,.17,y,.28,wood)
    b(a,y/2,z+.148,.045,y,.028,gold)
    for(const t of [.18,.29,y-height,y-height-.12])b(a,t,z,.24,.084,.34,dark)
  }
}
export function lamp(b,x,y,z,h=.6){
  b(x,y+.22+h/2,z,.026,h,.026,dark)
  b(x,y,z,.22,.38,.22,'!#ffb341')
  b(x,y,z,.23,.23,.23,'!#ffe999')
  for(const s of [-1,1]){
    for(const t of [-1,1])b(x+s*.12,y,z+t*.12,.028,.4,.028,dark)
    b(x,y+s*.2,z,.33,.06,.33,dark)
    b(x,y+s*.155,z,.29,.03,.29,gold)
    b(x,y+s*.26,z,.18,.08,.18,wood)
    b(x,y+s*.32,z,.07,.07,.07,gold)
  }
}
// Layered octagonal pottery, with a raised band of enamel.
export function vase(b,x,y,z,r,c=blue){
  const shape=[.65,.78,.94,1,1,.91,.73,.47,.39,.39,.52]
  shape.forEach((w,i)=>{
    const shade=[0,5,10].includes(i)?gold:i===6?cream:c
    for(const angle of [0,Math.PI/4])b(x,y+(i+.5)*r*.193,z,w*r*1.83,r*.197,w*r*1.83,shade,0,angle)
  })
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    b(x+Math.sin(a)*r*.98,y+r*.73,z+Math.cos(a)*r*.98,r*.26,r*.26,r*.13,i%2?gold:cream,.78,a)
  }
}
function orb(b,x,y,z,r,c){
  b(x,y,z,r*1.94,r*1.3,r*1.4,c)
  b(x,y,z,r*1.42,r*1.32,r*1.94,c)
  b(x,y,z,r*1.35,r*1.91,r*1.35,c)
}
function classic(b,n,x,y,z){
  if(n===2)return vase(b,x,y,z,.167,'#245699')
  if(n===15){
    vase(b,x,y,z,.097)
    for(let i=0;i<8;i++){
      const a=i*2.4
      b(x+.064*Math.sin(a),y+.216,z+.064*Math.cos(a),.068,.032,.144,i%2?'#579443':'#247355',0,a,-.38)
    }
    for(const i of [-1,0,1]){
      const h=i?.292:.35
      b(x+.045*i,y+.246,z,.014,h-.157,.016,'#468034',-.82*i)
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3
        orb(b,x+.092*i+.038*Math.cos(a),y+h+.029*Math.sin(a),z+.025*Math.cos(2*a),.03,j%2?'#ef3547':'#ba1938')
      }
      orb(b,x+.092*i,y+h,z+.035,.021,gold)
    }
    return
  }
  const fur='#b76a3b'
  orb(b,x,y+.12,z,.108,fur);orb(b,x,y+.262,z,.105,fur)
  orb(b,x,y+.24,z+.09,.048,cream)
  b(x,y+.26,z+.14,.034,.023,.02,dark)
  b(x,y+.179,z,.21,.031,.2,red)
  for(const s of [-1,1]){
    orb(b,x+s*.09,y+.344,z,.044,fur)
    orb(b,x+s*.12,y+.14,z,.045,fur)
    orb(b,x+s*.067,y+.05,z+.073,.049,fur)
    b(x+s*.05,y+.284,z+.102,.023,.029,.022,dark)
  }
}
export function parcel(b,x,y,z){
  b(x,y,z,.34,.29,.34,red);b(x,y+.12,z,.37,.075,.37,'#e34337')
  b(x,y,z,.054,.32,.38,gold);b(x,y,z,.38,.32,.054,gold)
  for(const s of [-1,1])b(x+s*.065,y+.189,z,.135,.045,.073,cream,s*.4)
}
export function envelope(b,c){
  b(0,0,0,.62,.4,.068,c)
  b(0,0,.04,.57,.35,.035,'#ffe7b0')
  for(const s of [-1,1])b(.142*s,.085,.064,.33,.023,.02,wood,s*.49)
  b(0,0,.08,.093,.093,.04,red,.785)
  b(0,0,.106,.045,.045,.018,gold,.785)
}
export function korsi(b){
  // Separate folded fabric layers leave a hearth opening on both sides.
  b(0,.27,0,1.52,.52,.9,dark)
  for(const s of [-1,1]){
    b(0,.16,s*.485,.46,.25,.06,'!#ff8b23')
    for(let k=-3;k<=3;k++)b(k*.064,.16,s*.52,.028,.27,.03,wood)
    for(let i=-16;i<=16;i++)for(let j=0;j<10;j++){
      if(Math.abs(i)<5 && j<5-Math.floor(Math.abs(i)*.7))continue
      const u=Math.abs(i),a=Math.abs(u%8-4)+Math.abs(j-5)
      const c=j===1?gold:a===3?cream:a===2?blue:a<2?gold:['#89182d','#bd2b38','#d0403d','#991532'][u%4]
      b(i*(.073-.0016*j),.057+j*.062,s*(.785-.021*j+.025*Math.cos(i*1.6)),.085,.069,.086,c)
    }
    for(let j=0;j<10;j++)for(let k=-10;k<=10;k++){
      const d=Math.abs(Math.abs(k)%7-3)+Math.abs(j-5)
      const c=j===1?gold:d===3?cream:d===2?blue:d<2?gold:['#89182d','#b62c36','#bf3646'][Math.abs(k)%3]
      b(s*(1.15-.021*j+.016*Math.cos(k*1.6)),.055+j*.062,k*(.074-.0017*j),.11,.069,.08,c)
    }
  }
  b(0,.671,0,2.1,.11,1.34,'#502435')
  b(0,.725,0,2.075,.04,1.32,'#995134')
  for(const s of [-1,1]){
    b(0,.705,s*.674,2.08,.014,.013,gold)
    b(s*1.052,.705,0,.013,.014,1.34,gold)
    for(let k=-9;k<=9;k++){
      b(k*.104,.658,s*.674,.032,.032,.01,k%2?wood:gold,.785)
      if(Math.abs(k)<5)continue
      b(k*.104,.748,s*.608,.055,.006,.055,cream,.0,.785)
      b(k*.104,.753,s*.608,.032,.005,.032,red,.0,.785)
    }
    b(s*.982,.747,0,.012,.007,1.205,gold)
    b(s*.951,.747,0,.012,.007,1.205,dark)
    for(let k=-6;k<=6;k++)b(s*.919,.749,k*.085,.027,.008,.027,gold,0,.785)
  }
  // Indigo termeh runner with a woven selvedge and hand-knotted fringe.
  b(0,.748,0,.908,.009,1.33,'#223652')
  for(const s of [-1,1]){
    b(0,.683,s*.679,.908,.144,.016,blue)
    for(let i=-9;i<=9;i++){
      b(i*.047,.679,s*.69,.03,.044,.014,i%2?gold:cream,.785)
      b(i*.047,.596,s*.686,.014,.056+(i%2)*.012,.013,cream)
    }
    b(s*.433,.755,0,.011,.007,1.33,gold)
    for(let j=-8;j<=8;j++)b(s*.4,.755,j*.077,.025,.008,.025,j%2?cream:red,0,.785)
  }
  b(0,.76,0,.86,.036,.61,blue)
  for(const s of [-1,1]){
    b(s*.595,.764,-.48,.407,.033,.157,'#aa6231')
    for(let i=0;i<3;i++){
      const x=s*(.48+i*.117),h=.32+i*.075
      b(x,.75+h/2,-.48,.085,h,.084,cream)
      b(x,.795,-.48,.102,.049,.107,gold)
      b(x,.755+h,-.48,.09,.024,.09,'#fff2bb')
      b(x,.745+h,-.48,.015,.082,.015,dark)
      for(let j=-1;j<=1;j++){
        const drip=.038+.045*Math.abs(Math.sin(j*2.7+i))
        b(x+j*.026,.75+h-drip/2,-.436,.021,drip,.011,'#fff0bd')
      }
    }
  }
}
export function sofa(b){
  b(0,.16,0,2.36,.3,.92,'#571832')
  b(0,.345,0,2.23,.14,.91,'#b73739')
  b(0,.686,-.334,2.28,.815,.306,red,0,0,-.1)
  for(const y of [.087,.229,.278,.383,1.025])b(0,y,y>1?-.112:.463,2.3,.019,.02,gold)
  for(let i=-9;i<=9;i++){
    const x=i*.116
    jewel(b,x,.158,.462,.072,i%2?blue:red)
    for(const z of [.33,-.025])b(x,.42,z,.044,.01,.044,i%2?gold:dark,0,.785)
  }
  for(let i=-1;i<=1;i++){
    const x=i*.552
    b(x,.723,-.146,.529,.517,.113,'#84203a',0,0,-.1)
    for(const s of [-1,1]){
      b(x+s*.242,.743,-.058,.014,.43,.015,gold)
      b(x,.743+s*.216,-.058,.495,.014,.015,gold)
      for(const t of [-1,1])b(x+s*.171,.745+t*.154,-.054,.058,.058,.019,blue,.785)
    }
    jewel(b,x,.745,-.046,.229,i?blue:gold)
  }
  for(const s of [-1,1]){
    b(s*1.026,.49,.013,.291,.354,.864,'#762036')
    b(s*1.026,.68,.013,.259,.07,.814,'#af293c')
    for(let j=-3;j<=3;j++)b(s*1.026,.716,.013+j*.114,.215,.014,.021,j%2?gold:cream)
    jewel(b,s*1.026,.53,.45,.154,blue)
    for(const y of [.456,.637])b(s*.874,y,.016,.018,.02,.858,gold)
  }
}
export const titles='ساعت|صندوقچه|گلدان|فانوس|قاب منظره|دیوان حافظ|کادو|شمع|خرگوش|گل رز|رادیو|نامه|کرهٔ زمین|کشتی|خرس|شمعدانی|گوی برفی|پرنده|ماه|خانه'.split('|')
export function present(draw,n,x,y,z,wick){
  const b=(a,h,d,...args)=>draw(x+a,y+h,z+d,...args)
  const sides=[-1,1], jade='#19a493', pink='#ff8095', navy='#20386d'
  function ring(r,h,c,count=24){
    for(let i=0;i<count;i++){
      const a=i*6.283/count
      b(r*Math.sin(a),h+r*Math.cos(a),0,.035,.038,.045,c,-a)
    }
  }
  function foot(){
    b(0,.026,0,.29,.052,.19,wood)
    b(0,.058,0,.25,.018,.17,gold)
  }
  function cottage(scale,h){
    const block=(a,t,d,w,v,l,c)=>b(a*scale,h+t*scale,d*scale,w*scale,v*scale,l*scale,c)
    block(0,.11,0,.3,.22,.24,cream)
    for(let i=0;i<6;i++)block(0,.225+i*.022,0,.364-i*.055,.024,.29,i%2?red:wood)
    block(0,.066,.127,.067,.132,.024,blue)
    for(const s of sides){
      block(.098*s,.13,.13,.077,.091,.022,wood)
      block(.098*s,.13,.145,.05,.058,.013,'!#ffb039')
      block(.098*s,.13,.154,.009,.06,.009,dark)
      block(.098*s,.076,.149,.085,.014,.025,blue)
    }
    block(0,.01,0,.33,.02,.26,wood)
    block(.019,.065,.143,.014,.014,.012,gold)
    block(.092,.285,-.062,.047,.13,.063,wood)
  }
  if(n===0){
    foot()
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12
      b(0,.197,0,.288,.091,.13,wood,a)
      b(0,.197,.07,.244,.079,.014,cream,a)
      b(.098*Math.sin(2*a),.197+.098*Math.cos(2*a),.087,.012,.024,.014,dark,-2*a)
    }
    b(-.032,.22,.1,.015,.092,.02,dark,.91);b(.02,.231,.1,.014,.078,.02,dark,-.5)
    b(0,.197,.115,.023,.023,.015,red)
  }
  if(n===1){
    b(0,.097,0,.36,.19,.236,wood)
    for(let i=0;i<6;i++)b(0,.198+i*.015,0,.36,.016,.238-.006*i*i,wood)
    for(const a of [-.132,.132])b(a,.134,0,.032,.27,.25,gold)
    b(0,.166,.127,.07,.078,.02,gold);b(0,.16,.14,.02,.031,.01,dark)
    for(let j=0;j<3;j++)b(0,.036+j*.054,.121,.34,.007,.006,dark)
  }
  if(n===3){
    foot()
    b(0,.18,0,.18,.22,.18,'!#ffbd4f')
    b(0,.163,0,.19,.133,.19,'!#fff5b4')
    for(const s of sides)for(const t of sides)b(s*.094,.18,t*.094,.024,.235,.024,dark)
    for(let i=0;i<5;i++)b(0,.296+.019*i,0,.259-i*.05,.022,.259-i*.05,i%2?wood:gold)
  }
  if(n===4){
    b(0,.16,0,.365,.29,.064,wood);b(0,.16,.036,.334,.26,.02,gold)
    b(0,.16,.05,.304,.23,.015,navy)
    b(.078,.223,.066,.055,.055,.009,cream,.32)
    for(let i=-6;i<=6;i++){
      const h=.058+.09*Math.abs(Math.sin(i*.48))
      b(i*.023,.049+h/2,.067,.024,h,.009,blue)
      b(i*.023,.048+h,.068,.024,.02,.012,'#daeeff')
    }
    b(0,.067,.08,.297,.04,.019,jade)
    b(0,.089,-.057,.05,.204,.039,wood,0,0,.42)
  }
  if(n===5){
    b(0,.17,0,.245,.324,.08,cream)
    for(const s of sides)b(0,.17,s*.047,.262,.342,.019,'#107064')
    b(-.127,.17,0,.025,.342,.12,dark)
    for(const s of sides){
      b(s*.107,.17,.061,.009,.31,.009,gold)
      b(0,.17+s*.147,.062,.22,.009,.01,gold)
      b(0,.17,.07,.029,.185,.015,gold,s*.785)
    }
    jewel(b,0,.17,.063,.078,red)
    b(.064,.029,.068,.024,.058,.018,red)
  }
  if(n===6){
    b(0,.129,0,.314,.256,.288,'#10666d')
    b(0,.25,0,.345,.068,.313,jade)
    for(const s of sides){
      b(0,.14,s*.158,.052,.28,.009,gold)
      b(s*.174,.14,0,.008,.28,.052,gold)
      b(.054*s,.32,0,.129,.05,.063,red,s*.45)
      b(.062*s,.338,.034,.064,.016,.009,cream,s*.45)
      b(0,.288,0,s===1?.342:.05,.009,s===1?.05:.308,gold)
    }
    jewel(b,0,.198,.162,.062,red)
  }
  if(n===7){
    foot()
    for(const i of [-1,0,1]){
      const h=i?.135:.218
      b(.085*i,.067+h/2,0,.071,h,.07,cream)
      b(.085*i,.073+h,0,.006,.014,.006,dark)
      wick?.(x+.085*i,y+.075+h,z)
    }
  }
  if(n===8){
    orb(b,0,.103,0,.095,cream);orb(b,0,.225,.025,.093,'#ffeece')
    for(const s of sides){
      b(s*.048,.323,.01,.054,.14,.052,cream,-s*.13)
      b(s*.048,.332,.039,.025,.101,.01,pink,-s*.13)
      b(s*.044,.234,.118,.016,.027,.012,dark)
      orb(b,.068*s,.037,.062,.037,cream)
    }
    b(0,.205,.126,.024,.016,.014,pink)
    b(0,.151,0,.173,.035,.175,jade)
  }
  if(n===9){
    vase(b,0,0,0,.085,red)
    for(let i=0;i<5;i++){
      const a=i*2.4,x=.1*Math.sin(a),z=.086*Math.cos(a),h=.25+.036*(i%3)
      b(x/2,.204,z/2,.014,.156,.016,blue,-x*6,0,z*5)
      orb(b,x,h-.049,z,.049,'#399456')
      for(let j=0;j<5;j++)orb(b,x+.031*Math.sin(j*1.257),h,z+.031*Math.cos(j*1.257),.032,j%2?red:'#f13650')
      orb(b,x,h+.023,z,.024,gold)
    }
  }
  if(n===10){
    b(0,.132,0,.36,.25,.174,wood)
    b(0,.135,.093,.316,.196,.021,dark)
    for(let i=0;i<7;i++)b(-.072,.068+i*.02,.116,.13,.009,.022,gold)
    b(.075,.178,.114,.125,.055,.017,jade)
    for(let i=0;i<7;i++)b(.028+.016*i,.182,.128,.004,i%2?.014:.023,.007,cream)
    b(.092,.17,.134,.008,.042,.008,red)
    for(const s of sides)b(.075+.038*s,.099,.125,.043,.043,.046,cream,.37)
    b(0,.3,0,.23,.024,.032,dark)
    for(const s of sides)b(.107*s,.273,0,.02,.063,.034,gold)
  }
  if(n===11)envelope((a,h,d,w,v,l,...args)=>b(a*.58,.12+h*.58,d*.58,w*.58,v*.58,l*.58,...args),red)
  if(n===12){
    foot();ring(.145,.222,gold)
    for(let j=-4;j<=4;j++){
      const w=Math.sqrt(22-j*j)*.049
      b(0,.222+j*.025,0,w,.026,w*.82,j===4||j===-4?cream:'#215ca4')
      b(0,.222+j*.025,0,w*.82,.026,w,'#2464ad')
    }
    const land=['01100110','11110111','01100100','00100010','00110011','01010010','11000110']
    land.forEach((row,j)=>[...row].forEach((cell,i)=>{
      if(cell==='0')return
      const x=(i-3.5)*.023,y=(3-j)*.023
      b(x,.222+y,Math.sqrt(.014-x*x-y*y),.025,.025,.038,j%2?jade:'#77b85a')
    }))
    b(0,.077,0,.038,.045,.03,gold)
  }
  if(n===13){
    for(let i=0;i<4;i++)b(0,.018+i*.026,0,.23+i*.047,.028,.14,i===2?gold:wood)
    b(0,.22,0,.017,.26,.017,dark)
    for(let i=0;i<8;i++)for(const s of sides){
      const w=(8-i)*.019
      b(s*(.012+w/2),.126+i*.025,0,w,.026,.032,s===1?cream:jade)
    }
    b(.046,.343,0,.092,.044,.024,red)
  }
  if(n===16){
    foot();cottage(.51,.08);ring(.153,.222,'#9eceec',32)
    b(0,.08,0,.193,.026,.148,'#e4faff')
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      b(0,.222+.15*Math.cos(a),.15*Math.sin(a),.014,.042,.014,'#75a9c1',0,0,-a)
    }
    for(let j=0;j<4;j++)b(-.078,.285+.013*j,.106,.017,.022,.014,'!#ffffff',-.36)
    for(let i=0;i<12;i++)b(.106*Math.cos(i*2.4),.219+.08*Math.sin(i),.061*Math.cos(i),.015,.015,.016,'!#ffffff')
  }
  if(n===17){
    foot();orb(b,0,.159,0,.097,jade);orb(b,.071,.26,0,.067,blue)
    for(const s of sides){
      b(.098,.272,.06*s,.031,.034,.016,cream)
      b(.103,.273,.07*s,.017,.021,.01,dark)
      b(.049*s,.082,0,.014,.058,.019,gold)
    }
    b(.047,.149,.07,.078,.099,.037,cream,.28)
    b(.155,.245,0,.052,.028,.043,gold)
    b(-.107,.162,0,.15,.043,.052,blue,-.49)
    for(const s of sides)b(-.024,.173,s*.086,.142,.077,.034,navy,.42)
  }
  if(n===18){
    foot()
    for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)
      if(i*i+j*j<=64&&(i-3)**2+(j-2)**2>51)b(i*.019,.221+j*.019,0,.02,.02,.063,gold)
    b(-.036,.081,0,.021,.062,.027,wood)
    b(.07,.304,0,.006,.119,.007,gold)
    b(.07,.245,.006,.017,.11,.015,cream)
    b(.07,.245,.006,.11,.017,.015,cream)
    jewel(b,.07,.245,.016,.055,blue)
  }
  if(n===19)cottage(1,0)
  if([2,14,15].includes(n))classic(draw,n,x,y,z)
}

// The same right hand carries the glass, food and gifts. All joint positions
// are in palm space. Connect the cuff to the heel of the palm, then extend
// the sleeve towards the lower right of the view.
const skin=new T.Color(),warm=new T.Color(),tip=new T.Color()
const indigo=new T.Color(),cuff=new T.Color()
export function dressHands(style){
  warm.set(style.skin)
  skin.copy(warm).multiplyScalar(.72)
  tip.copy(warm).lerp(new T.Color('#fff3dd'),.22)
  cuff.set(style.coat)
  indigo.copy(cuff).multiplyScalar(.65)
}
dressHands({skin:'#eb9c6a',coat:blue})
export function servingHand(scene,camera){
  const root=group(scene)
  root.visible=false
  const mesh=new T.InstancedMesh(cube,stone,40)
  mesh.frustumCulled=false
  mesh.raycast=()=>{}
  root.add(mesh)
  const thread=new T.Color(gold)
  const joint=new T.Object3D(),axis=new T.Vector3(0,0,1),delta=new T.Vector3()
  let index=0
  function bone(x,y,z,X,Y,Z,w,h,c){
    delta.set(X-x,Y-y,Z-z)
    joint.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
    joint.scale.set(w,h,delta.length()+.006)
    joint.quaternion.setFromUnitVectors(axis,delta.normalize())
    joint.updateMatrix()
    mesh.setMatrixAt(index,joint.matrix)
    mesh.setColorAt(index++,c)
  }
  const shift=new T.Vector3(),relative=new T.Quaternion()
  return (object,lift,grip=0,x=0,size=1)=>{
    root.visible=lift>.18
    if(!root.visible)return
    const glass=object.userData.action==='tea'
    const close=T.MathUtils.smoothstep(lift,.2,.9)
    root.scale.setScalar(size)
    root.quaternion.copy(camera.quaternion)
    if(glass){
      // Follow the waist, allowing the wrist to turn slightly during a sip.
      shift.set(0,.103,0).applyQuaternion(object.quaternion)
      relative.copy(object.quaternion)
      root.quaternion.slerp(relative,.72)
    }else shift.set(x,-.008,0).applyQuaternion(camera.quaternion)
    root.position.copy(object.position).add(shift)
    root.position.addScaledVector(delta.set(.13,-.32,.08).applyQuaternion(camera.quaternion),1-close)
    index=0
    const gripKind=object.userData.action
    const wrap=gripKind==='packGrip'
    const px=glass?.092:wrap?.105:.056, py=glass?-.018:-.043
    // A continuous forearm with the bands perpendicular to its axis.
    const along=(a,b,w,h,c)=>bone(px+.016+a*.56,py-.017-a*.64,.049+a,
      px+.016+b*.56,py-.017-b*.64,.049+b,w,h,c)
    along(-.018,.067,.096,.082,skin)
    along(.061,.108,.122,.109,cuff)
    along(.069,.076,.124,.111,thread)
    along(.099,.106,.124,.111,thread)
    along(.107,.2,.138,.133,indigo)
    along(.197,.49,.157,.148,indigo)
    if(glass){
      bone(.083,.002,-.044,.097,-.008,.043,.063,.117,skin)
      // Finger joints wrap behind the glass and return on its left edge.
      for(let i=0;i<4;i++){
        const y=.047-i*.032,r=[.076,.067,.071,.081][i]
        const reach=(.91-.07*i)*close
        bone(.091,y,-.025,.046,y,-r,.034,.03,skin)
        bone(.046,y,-r,.046-.069*reach,y+.004,-r-.005,.032,.029,warm)
        bone(.046-.069*reach,y+.004,-r-.005,.046-.112*reach,y+.008,-r+.031*reach,.028,.026,warm)
      }
      bone(.102,.003,.026,.067,.021,.072,.052,.045,skin)
      bone(.067,.021,.072,.012,.033,.078,.043,.038,warm)
      bone(.046,.026,.098,.022,.031,.099,.009,.023,tip)
    }else if(gripKind==='pinch'||wrap){
      // The anchor is the gap between the index and middle fingers.
      bone(px,-.046,-.036,px,-.042,.045,.086,.084,skin)
      for(let i=0;i<4;i++){
        const y=.026-.029*i,z=wrap?-.058:-.016
        const reach=wrap?-.018:i<2?-.022:.029
        bone(px,y-.014,.009,px-.013,y,z,.031,.026,skin)
        bone(px-.013,y,z,reach,y,z+.006,.026,.023,warm)
        bone(reach,y,z+.006,reach-.01,y-.002,z+.024,.022,.021,tip)
      }
      bone(px,-.028,.039,px-.025,.002,.058,.042,.042,skin)
      bone(px-.025,.002,.058,wrap?.008:.022,.005,.056,.035,.038,warm)
    }else{
      bone(.04,-.026,-.058,.04,-.025,.057,.118,.065,skin)
      for(let i=0;i<4;i++){
        const z=-.062+.038*i,L=[.085,.106,.103,.089][i]
        const curl=grip*close
        bone(-.006,-.028,z,-.052,-.026,z,.032,.034,skin)
        bone(-.052,-.026,z,-L,-.022+.018*curl,z,.03,.032,warm)
        bone(-L,-.022+.018*curl,z,-L-.009,.003+.028*curl,z,.029,.03,warm)
      }
      bone(.094,-.023,.032,.086,.023,.079,.047,.05,skin)
      bone(.086,.023,.079,.047,.044,.094,.041,.039,warm)
      bone(.071,.032,.106,.052,.043,.112,.006,.02,tip)
    }
    mesh.count=index
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
