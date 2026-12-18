import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderCue,rate} from './sounds.js'

const cues=`packOpen pullStick flipCap flint ignite flameOff inhale ashFall snuff rustleButt rug stone snow snowThrow snowBurst sit doorOpen doorClose windowOpen windowClose
heaterOn heaterOff cat glass saucer sugar drop sip pour bowl nuts cake
orange melon seeds pick bag book pages letter stamp unwrap wrap mailbox
parcel place theme arrival star tower yalda taxiEngine campFire campStrings campDrum`.split(/\s+/)
test('every sound has a finite audible waveform with headroom',()=>{
  for(const name of cues){
    const pcm=renderCue(name)
    let peak=0
    for(const sample of pcm)peak=Math.max(peak,Math.abs(sample))
    assert.ok(peak>.005 && peak<1,name+' peak '+peak)
    assert.ok(pcm.length>rate*.04 && pcm.length<rate*2,name)
  }
})

import {tehran,ticker} from './tehran.js'
test('Tehran time, both hands, one hourly event and no catch-up',()=>{
  const read=ticker(),noon=Date.parse('2026-12-15T08:30:00Z')
  assert.equal(read(noon-1000).label,'۱۱:۵۹')
  assert.equal(read(noon).ring,true)
  assert.equal(read(noon+30).ring,false)
  assert.equal(read(noon+3600000).ring,false)
  assert.equal(tehran(noon).hour,0)
  assert.equal(tehran(noon+1800000).minute,Math.PI)
  assert.equal(tehran(noon+1800000).hour,Math.PI/12)
})
