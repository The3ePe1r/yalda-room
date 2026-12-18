// Three original, self-contained instrumental compositions for the Yalda camp.
// No external streams, copyrighted recordings, or synthesized sound effects.
export const TRACKS=Object.freeze([
  {id:'anar',title:'شب انار',detail:'آرام • پیانو و سازهای زهی',bpm:72,root:57,
    chords:[[0,3,7],[8,12,15],[3,7,10],[10,14,17],[0,3,7],[5,8,12],[8,12,15],[7,11,14]],
    melody:[[0,3,7,10],[12,10,7,3],[7,10,12,15],[14,12,10,7],[0,3,7,12],[10,8,5,8],[12,15,12,8],[11,7,5,2]]},
  {id:'snow',title:'برف پشت پنجره',detail:'ملایم • پیانو و پد گرم',bpm:80,root:60,
    chords:[[0,4,7],[7,11,14],[9,12,16],[5,9,12],[0,4,7],[4,7,11],[5,9,12],[7,11,14]],
    melody:[[7,12,16,14],[14,11,7,9],[12,16,19,16],[12,9,7,4],[4,7,12,11],[7,11,16,14],[12,9,5,9],[11,14,12,7]]},
  {id:'dawn',title:'تا سپیده',detail:'دلنشین • زخمه‌ای و ریتم نرم',bpm:88,root:55,
    chords:[[0,3,7],[5,8,12],[10,14,17],[3,7,10],[8,12,15],[5,8,12],[7,11,14],[0,3,7]],
    melody:[[0,7,3,10],[8,12,10,5],[10,14,17,14],[15,10,7,10],[12,15,19,15],[12,8,5,8],[11,14,17,11],[7,3,0,3]]}
])
export const MUSIC_RATE=22050
export function renderTrack(id,rate=MUSIC_RATE){
  const track=TRACKS.find(t=>t.id===id)
  if(!track||!Number.isInteger(rate)||rate<4000||rate>48000)throw new RangeError('track')
  const beat=60/track.bpm,seconds=64*beat,n=Math.ceil(seconds*rate),pcm=new Float32Array(n)
  const hz=m=>440*2**((m-69)/12),tau=2*Math.PI
  function note(at,midi,len,level,kind){
    const from=Math.round(at*rate),count=Math.min(n-from,Math.ceil(len*rate)),f=hz(midi)
    if(count<=0)return
    for(let j=0;j<count;j++){
      const t=j/rate,u=t/len
      const attack=Math.min(1,t/(kind==='pad'?.22:.012))
      const release=Math.min(1,(1-u)/(kind==='pad'?.22:.14))
      const phase=tau*f*t
      let sample
      if(kind==='pad')sample=(Math.sin(phase)+.21*Math.sin(phase*2+.22*Math.sin(t*3))+.1*Math.sin(phase*.997))*.6
      else if(kind==='bass')sample=(Math.sin(phase)+.18*Math.sin(2*phase))*Math.exp(-2.2*t)
      else sample=(Math.sin(phase)+.26*Math.sin(2*phase)*Math.exp(-3.4*t)+.12*Math.sin(3*phase)*Math.exp(-6*t))*Math.exp(-(kind==='pluck'?3.3:1.55)*t)
      pcm[from+j]+=level*attack*Math.max(0,release)*sample
    }
  }
  for(let bar=0;bar<16;bar++){
    const i=bar%8,chord=track.chords[i],base=track.root,at=bar*4*beat
    for(const m of chord)note(at,base+m-12,4*beat,.028,'pad')
    for(const k of [0,2])note(at+k*beat,base+chord[k===0?0:2]-24,1.7*beat,.11,'bass')
    const seq=bar<8?track.melody[i]:track.melody[i].map((m,j)=>j===2?m+12:m)
    for(let j=0;j<4;j++)note(at+(j+.04)*beat,base+seq[j],1.28*beat,.115,id==='dawn'?'pluck':'piano')
    for(let j=0;j<8;j++)note(at+(j*.5+.08)*beat,base+chord[j%3]+(j%4===3?12:0),.7*beat,.042,'pluck')
  }
  // Gentle short room echo and boundary fades keep looping comfortable.
  const delay=Math.round(rate*.19)
  for(let i=delay;i<n;i++)pcm[i]+=.13*pcm[i-delay]
  const fade=Math.round(rate*.24)
  for(let i=0;i<n;i++)pcm[i]=Math.tanh(pcm[i]*1.3)*Math.min(1,i/fade,(n-1-i)/fade)
  pcm[0]=pcm[n-1]=0
  return pcm
}
export function createCampMusic(){
  let ctx,gain,source,current=null,volume=.55,serial=0
  function stop(){
    serial++
    if(source){try{source.stop()}catch{}source.disconnect();source=null}
    current=null
  }
  async function play(id){
    if(!TRACKS.some(t=>t.id===id))return false
    stop();const token=serial
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return false
    ctx??=new Audio()
    gain??=ctx.createGain()
    gain.disconnect();gain.connect(ctx.destination);gain.gain.value=volume*.6
    try{await ctx.resume()}catch{return false}
    if(token!==serial)return false
    const pcm=renderTrack(id)
    const buffer=ctx.createBuffer(1,pcm.length,MUSIC_RATE)
    buffer.copyToChannel(pcm,0)
    source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start()
    current=id
    return true
  }
  return {play,stop,get current(){return current},get volume(){return volume},setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));if(gain)gain.gain.value=volume*.6}}
}
