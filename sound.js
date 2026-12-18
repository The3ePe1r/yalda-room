// Each gift uses one acoustic material, in picker order.
export const materials=['wood','wood','ceramic','metal','wood','paper','paper','wax','cloth','cloth','wood','paper','glass','wood','cloth','metal','glass','ceramic','metal','wood']
const resonance={wood:[165,310,.19],ceramic:[735,1150,.42],metal:[580,1570,.65],glass:[1250,1870,.52],paper:[115,0,.09],cloth:[85,0,.12],wax:[138,0,.15]}
export function roomSound(){
 const a=new AudioContext(),master=a.createGain()
 master.gain.value=.5;master.connect(a.destination)
 const noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate),data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function voice(source,seconds,level,delay=0){
 const start=a.currentTime+delay,g=a.createGain()
 g.gain.setValueAtTime(0,start)
 g.gain.linearRampToValueAtTime(level,start+.009)
 g.gain.exponentialRampToValueAtTime(.0001,start+seconds)
 source.connect(g);g.connect(master)
 return start
 }
 function tone(hz,len,vol,delay=0,end=hz){
 const o=a.createOscillator(),start=voice(o,len,vol,delay)
 o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+len)
 o.start(start);o.stop(start+len)
 }
 function air(freq,len,level,delay=0){
 const s=a.createBufferSource(),f=a.createBiquadFilter()
 s.buffer=noise;s.loop=true;f.type='bandpass';f.frequency.value=freq;s.connect(f)
 if(!len){const g=a.createGain();f.connect(g);g.connect(master);g.gain.value=level;s.start();return g.gain}
 const start=voice(f,len,level,delay);s.start(start,Math.random());s.stop(start+len)
 }
 const wind=air(360,0,.032),fire=air(3600,0,.006)
 let j=0,outside=false,melody,crackle
 function play(){
 tone([293,349,440,523,466,440,392,349,330,392,440,349][j++%12],1.6,.049)
 melody=setTimeout(play,j%4?570:1250)
 }
 function wick(){
 if(!outside)air(1400+Math.random()*2200,.04+Math.random()*.09,.046)
 crackle=setTimeout(wick,420+Math.random()*1700)
 }
 play();wick()
 return {
 sky(value){outside=value;wind.setTargetAtTime(value?.14:.032,a.currentTime,.45);fire.setTargetAtTime(value?0:.006,a.currentTime,.3)},
 window(){air(700,.65,.08);tone(132,.48,.042,0,222);tone(214,.34,.018,.19,164);tone(94,.15,.07,.45)},
 land(kind,delay=0){
 const m=materials[kind],[low,high,len]=resonance[m]
 air(m==='paper'?2450:470,.18,m==='paper'?.14:.08,delay)
 tone(low,len,.075,delay)
 if(high)tone(high,len*.78,.035,delay+.008)
 },
 sparkle(){tone(740,.55,.04);tone(1110,.8,.034,.09)},
 paper(){air(2400,.24,.085);air(1650,.36,.065,.14)},
 close(){clearTimeout(melody);clearTimeout(crackle);a.close()}
 }
}
