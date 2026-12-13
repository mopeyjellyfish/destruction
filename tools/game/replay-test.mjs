import {collapseReplay} from './replay.mjs'
import assert from 'node:assert/strict'
const tape=collapseReplay()
const pose=new Float32Array([1,2,-1,0,0,0,0,1,0,0,0,0,0,0,0,1])
const send=(tick,patch={})=>{
 const data=new Float32Array([0,0,0,0,0,0,0,1,0])
 const m={vehicle:'excavator',x:tick}
 const score={count:tick<300?0:1,chain:{count:tick<300?0:1},won:tick===400}
 pose[0]=tick/10
 tape.push({data,tick,m,score,...patch},pose)
}
const cut={id:0,base:1}
send(0,{full:true})
for(let t=1;t<=400;t++){
 const site=t===249?{changes:[[0,[[.19]]]]}:t===300?{splits:[cut],soot:[[1,[1,2,3,4]]]}:null
 send(t,{site,fx:t===300?[['land',1,2,3,4]]:[]})
}
assert(tape.ready)
tape.start()
assert.equal(tape.advance(0).duration,245)
tape.start(true)
let clip=tape.advance(0)
assert.equal(clip.duration,400)
assert.equal(clip.a.sample[0],0)
assert.equal(clip.a.sample[2],-1)
assert(!clip.edits[0].splits.length)
clip=tape.advance(297/60)
assert.deepEqual(clip.split,[cut])
assert.deepEqual(clip.edits[0].changes,[[0,[[.19]]]])
clip=tape.advance(3/60)
assert.equal(clip.a.sample[0],30)
assert.deepEqual(clip.edits[0].splits,[cut])
assert.equal(clip.edits[0].fx.length,1)
assert.equal(tape.advance(0).edits.length,0)
tape.seek(.1)
clip=tape.advance(0)
assert(clip.reset&&!clip.done&&!clip.edits[0].changes.length)
assert(Math.abs(clip.a.sample[0]-3.9)<.002)
clip=tape.advance(60)
assert(clip.done)
assert.equal(clip.a.sample[0],40)
assert.deepEqual(tape.final().splits,[cut])
assert.equal(tape.final().fx.length,0)
send(130,{full:true})
send(195,{full:true,remount:true})
send(200)
tape.start(true)
assert.equal(tape.advance(0).duration,70)
for(let n=201;n<92000;n+=3)send(n)
send(92000,{score:{count:1,chain:{count:0},won:true}})
tape.start(true)
clip=tape.advance(0)
assert.equal(clip.a.tick,130)
clip=tape.advance(2000)
assert(clip.done&&clip.a.tick===92000)
console.log('Replay timing, cuts, effects, seek, remount, resume and long session compaction passed')
