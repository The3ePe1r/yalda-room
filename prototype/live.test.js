import test from 'node:test'
import assert from 'node:assert/strict'
import {change} from './api/game.js'
test('private homes, locked letter, immediate gift and unique delivery',()=>{
  const world=[]
  const run=(actor,action,input={},ready=false)=>change(world,actor,action,input,ready)?.data
  const a=run('a','join'),b=run('b','join')
  assert.equal(run('a','join').actor,a.actor)
  assert.equal(run('other','state'),undefined)
  const id=crypto.randomUUID(),draft={id,body:'hidden',gift:3,design:0}
  run('a','prepare',draft)
  assert.ok(run('a','post',{id,to:b.actor}))
  const state=run('b','state')
  assert.ok(!JSON.stringify(state).includes('hidden'))
  const item=state.inbox[0]
  assert.ok(run('b','collect',item)&&run('b','open',item)&&run('b','place',{...item,slot:0}))
  assert.equal(run('b','read',item),undefined)
  assert.equal(run('a','read',item,true),undefined)
  assert.equal(run('b','read',item,true).body,'hidden')
  run('a','prepare',draft)
  assert.equal(run('a','post',{id,to:b.actor}),undefined)
})
