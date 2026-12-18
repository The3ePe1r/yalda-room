// Short, locally synthesized foley. Cache mono PCM, vary speed on repeated actions.
export const rate=24000
export function renderCue(name){
  const samples=new Float32Array(rate*2)
  let end=0
  const rand=()=>Math.random()*2-1
  function layer(start,len,level,attack,decay,signal){
    const from=Math.round(start*rate),n=Math.round(len*rate)
    end=Math.max(end,from+n)
    for(let i=0;i<n;i++){
      const t=i/rate,u=i/n
      const env=Math.min(1,t/attack)*(1-u)**decay
      samples[from+i]+=level*env*signal(t,u)
    }
  }
  function strike(t,hz,vol,len=.16,to=hz){
    let phase=0
    layer(t,len,vol,.0018,3,(_,u)=>{
      phase+=Math.PI*2*(hz+(to-hz)*u)/rate
      return Math.sin(phase)
    })
  }
  // Difference of two single-pole low passes for cloth, air and rough surfaces.
  function rustle(t,len,vol,lo=380,hi=4800,attack=.006){
    const a=1-Math.exp(-6.283*lo/rate),b=1-Math.exp(-6.283*hi/rate)
    let low=0,high=0
    layer(t,len,vol,attack,1.45,()=>{
      const v=rand()
      low+=a*(v-low);high+=b*(v-high)
      return high-low
    })
  }
  function knock(t,f,v){
    strike(t,f,v,.19,f*.74);strike(t,f*2.7,v*.4,.088)
    rustle(t,.056,v,240,2400,.001)
  }
  function ring(t,f,v){
    for(const [i,m] of [1,1.483,2.38,3.05].entries())
      strike(t,f*m,v/(1+i),.63/(1+i*.7))
    rustle(t,.034,v,1200,8500,.001)
  }
  function crackle(t,count,span,v,base){
    for(let i=0;i<count;i++){
      const at=t+span*Math.random()**1.4
      rustle(at,.012+.03*Math.random(),v,base,7800,.0007)
      strike(at,base*(.55+.45*rand()),v*.58,.033)
    }
  }
  function pages(t,n){
    for(let i=0;i<n;i++){
      rustle(t+i*.075,.155,.19,1100,6600,.044)
      rustle(t+i*.075+.063,.082,.24,270,2400)
    }
  }
  function bubble(t,f,v){strike(t,f,v,.086,f*2.7);rustle(t,.048,v)}
  switch(name){
    case 'packOpen':rustle(0,.19,.16,900,5200);knock(.145,344,.067);break
    case 'pullStick':rustle(0,.48,.12,1800,6800,.11);break
    case 'flipCap':ring(0,1930,.079);strike(.025,780,.06);break
    case 'flint':crackle(0,7,.074,.115,2250);strike(.04,1140,.06);break
    case 'ignite':rustle(0,.58,.21,180,1580,.047);break
    case 'flameOff':rustle(0,.13,.115,250,2400);break
    case 'inhale':rustle(0,1.14,.135,950,5000,.32);crackle(.31,6,.49,.032,2400);break
    case 'ashFall':rustle(0,.135,.056,1700,6900);break
    case 'snuff':rustle(0,.42,.15,750,4500);crackle(.02,6,.18,.045,1430);break
    case 'rustleButt':rustle(0,.25,.085,350,2700);break
    case 'taxiEngine': {
      layer(0,.86,.075,.05,.6,(t,u)=>Math.sin(2*Math.PI*(58*t+5*t*t))+.32*Math.sin(2*Math.PI*117*t))
      rustle(.01,.84,.13,80,480,.045)
      break
    }
    case 'campStrings':
      for(const [i,f] of [220,293.66,329.63,293.66,246.94].entries()){strike(i*.22,f,.12,.37);strike(i*.22,f*2,.045,.22);rustle(i*.22,.025,.04,1400,4500)}break
    case 'campDrum': knock(0,102,.14);knock(.22,196,.11);knock(.42,196,.09);knock(.65,103,.15);break
    case 'campFire': crackle(0,19,.78,.038,490);rustle(0,.88,.075,150,1800,.035);break
    case 'rug': rustle(0,.22,.21,100,960,.022);knock(.023,81,.08);break
    case 'snowThrow': rustle(.06,.22,.21,480,3700,.095);rustle(.135,.16,.13,100,860,.046);break
    case 'snowBurst': knock(0,121,.12);rustle(.006,.21,.24,270,2850,.01);crackle(.022,14,.18,.037,2550);break
    case 'snow': rustle(0,.28,.21,130,2200,.036);crackle(.017,19,.15,.043,1940);knock(.02,92,.07);break
    case 'stone': knock(0,115,.135);knock(.085,169,.079);rustle(.06,.17,.097);break
    case 'sit': rustle(0,.41,.29,170,1350,.048);knock(.13,83,.19);break
    case 'doorOpen': case 'windowOpen': case 'doorClose': case 'windowClose': {
      const door=name.startsWith('door'),open=name.endsWith('Open'),f=door?127:236
      const latch=open?0:.32
      knock(latch,f,open?.15:.26);knock(latch+.046,f*2,.09)
      ring(latch+.018,door?870:1640,.038)
      rustle(.03,.38,.16,220,2100,.053)
      let phase=0
      layer(.042,.32,.067,.067,1.2,(t,u)=>{
        phase+=6.283*f*(1.9+(open?u:1-u)*.75+.051*Math.sin(t*90)+.04*rand())/rate
        return (Math.sin(phase)+.29*Math.sin(phase*3))*(.74+.26*Math.sin(t*182))
      })
      break
    }
    case 'heaterOn': case 'heaterOff':
      knock(0,342,.18);strike(.025,780,.08,.066)
      if(name==='heaterOn'){rustle(.058,.66,.5,90,830,.09);crackle(.12,12,.51,.04,930)}
      else rustle(.034,.21,.21,320,2200)
      break
    case 'cat': {
      let phase=0
      layer(0,.62,.135,.117,.88,(t,u)=>{
        phase+=6.283*(322+184*Math.sin(Math.PI*u**.66)-66*u+7*Math.sin(39*t))/rate
        return Math.sin(phase)+.56*Math.sin(phase*2)+.32*Math.sin(phase*3)+.12*Math.sin(phase*5)
      })
      rustle(.02,.42,.055,900,5200,.1)
      break
    }
    case 'glass': ring(0,1360,.104);ring(.048,2070,.043);break
    case 'saucer': knock(0,372,.099);ring(.012,1180,.128);ring(.058,1510,.061);break
    case 'sugar': rustle(0,.11,.14);strike(.012,1970,.05,.077);break
    case 'drop': bubble(0,426,.17);bubble(.052,717,.082);ring(.025,1830,.046);break
    case 'sip':
      rustle(0,.51,.175,920,3900,.122)
      for(let i=0;i<8;i++)bubble(.11+i*.031,320+rand()*120,.038)
      strike(.446,232,.086,.18,78);rustle(.42,.21,.18,130,810,.043);break
    case 'pour':
      for(let i=0;i<29;i++){
        const at=i*.028
        knock(at,620+rand()*320,.056)
        if(i%6===0)ring(at,1260+rand()*45,.033)
      }
      break
    case 'bowl': ring(0,894,.081);knock(.006,245,.14);break
    case 'nuts':case 'cake':
      crackle(0,name==='nuts'?18:10,.17,.121,name==='nuts'?2100:1250)
      knock(.018,247,.094);rustle(.036,.235,.14,420,2200);break
    case 'orange':case 'melon':case 'seeds':
      crackle(0,name==='melon'?17:9,.133,.085,1160)
      rustle(.016,.23,.21,210,3100,.019)
      for(let i=0;i<5;i++)bubble(.018+i*.033,410+rand()*245,name==='seeds'?.071:.043)
      break
    case 'pick':rustle(0,.166,.18,280,2100);break
    case 'bag': rustle(0,.3,.28,290,2100,.041);ring(.087,1590,.035);break
    case 'book': knock(.016,144,.139);pages(.05,2);break
    case 'pages':pages(0,5);knock(.4,176,.104);break
    case 'letter': pages(0,2);rustle(.14,.28,.18,880,3600);break
    case 'stamp':pages(0,1);knock(.21,117,.29);knock(.246,256,.102);break
    case 'unwrap':pages(0,4);crackle(.12,28,.32,.106,3100);rustle(.24,.38,.22,720,6200);break
    case 'wrap': rustle(0,.37,.23,830,5200,.07);pages(.2,2);knock(.398,165,.16);break
    case 'mailbox':knock(0,183,.2);ring(.021,792,.086);pages(.135,1);break
    case 'parcel':knock(0,150,.2);rustle(.05,.25,.2);knock(.18,112,.16);knock(.265,149,.075);break
    case 'place':knock(0,216,.165);rustle(.025,.155,.133,250,1950);break
    case 'theme':rustle(0,.34,.23,750,4500,.09);rustle(.222,.32,.19,420,3300,.084);break
    case 'arrival':knock(0,167,.199);ring(.064,957,.112);ring(.17,961,.073);break
    case 'star':ring(0,1460,.066);ring(.091,2190,.041);break
    case 'tower':
      for(const at of [0,.71]){
        strike(at,293.66,.14,1.26)
        strike(at,588,.078,1.1)
        strike(at,707,.052,.84)
        strike(at,1177,.034,.43)
        knock(at,180,.055)
      }
      break
    case 'yalda':ring(0,524,.133);ring(.18,785,.105);ring(.46,1049,.091);pages(.59,3);break
    default:throw Error('Unknown sound '+name)
  }
  return samples.slice(0,end)
}

export function createPlayer(enabled){
  const cache=new Map(),voices=new Set()
  let ctx
  function unlock(){
    if(!enabled()||!window.AudioContext)return
    ctx??=new AudioContext()
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function stop(){
    for(const source of voices)source.stop()
    voices.clear()
  }
  function play(name,spatial=null){
    if(!ctx||ctx.state!=='running'||!enabled())return
    if(!cache.has(name)){
      const pcm=renderCue(name),buffer=ctx.createBuffer(1,pcm.length,rate)
      buffer.copyToChannel(pcm,0)
      cache.set(name,buffer)
    }
    const source=ctx.createBufferSource()
    source.buffer=cache.get(name)
    source.playbackRate.value=.957+.086*Math.random()
    let gain,pan
    if(spatial){gain=ctx.createGain();gain.gain.value=Math.max(0,Math.min(.4,spatial.volume||0));source.connect(gain);if(ctx.createStereoPanner){pan=ctx.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,spatial.pan||0));gain.connect(pan);pan.connect(ctx.destination)}else gain.connect(ctx.destination)}else source.connect(ctx.destination)
    source.onended=()=>{voices.delete(source);source.disconnect();gain?.disconnect();pan?.disconnect()}
    if(voices.size>=8){
      const oldest=voices.values().next().value
      oldest.stop();voices.delete(oldest)
    }
    voices.add(source)
    source.start()
  }
  return {unlock,stop,play}
}
