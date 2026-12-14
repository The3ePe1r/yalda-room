import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderCue,rate} from './sounds.js'

const cues=`rug stone snow sit doorOpen doorClose windowOpen windowClose
heaterOn heaterOff cat glass saucer sugar drop sip pour bowl nuts cake
orange melon seeds pick bag book pages letter stamp unwrap wrap mailbox
parcel place theme arrival star yalda`.split(/\s+/)
test('every sound has a finite audible waveform with headroom',()=>{
  for(const name of cues){
    const pcm=renderCue(name)
    let peak=0
    for(const sample of pcm)peak=Math.max(peak,Math.abs(sample))
    assert.ok(peak>.005 && peak<1,name+' peak '+peak)
    assert.ok(pcm.length>rate*.04 && pcm.length<rate*2,name)
  }
})
