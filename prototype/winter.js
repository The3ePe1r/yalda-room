import * as T from './three.module.js'
import {group,build,wood,dark,gold,red,blue,cream,snow,lamp,jewel,vase} from './models.js'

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
    b(0,1.06,0,.49,1.22,.49,wood)
    for(let j=0;j<7;j++)for(const a of [0,.785]){
      const w=[.75,1,1.26,1.32,1.28,1.06,.7][j]
      b(0,1.42+j*.17,0,w,.18,w,j%2?'#de3842':red,0,a)
    }
    for(let i=0;i<6;i++)b(.3*Math.sin(i*1.047),2.64,.3*Math.cos(i*1.047),.2,.39,.2,gold,.28,i*1.047)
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
      for(let j=-2;j<=2;j++)b(s*6,.52,j*.18,1.98,.12,.17,wood)
      for(const x of [-.79,.79])b(s*6+x,.28,0,.14,.53,.88,dark)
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
