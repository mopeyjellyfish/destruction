import {Job,init} from './physics.mjs'
import data from '../../assets/level.json' with {type:'json'}
import assert from 'node:assert/strict'
await init()
const job=new Job(data)
if(process.env.FAST)job.useFast()
function run(keys,t,toggle=false){
 const input={keys:new Set(keys),toggle}
 for(let i=0;i<t;i++){job.step(input);input.toggle=false}
}
run('',3600)
assert.equal(job.live.length,0)
assert.equal(job.score.progress,0)
assert.equal(job.score.won,false)
console.log('60 s idle · no releases')
run('w',120)
run('',32)
run('',38,true)
const grabbed=job.lift?.u
assert(grabbed,'Expected two-sided grip through the window')
const start=grabbed.p.clone()
run('kq',36)
assert.equal(job.lift?.u,grabbed)
const distance=grabbed.p.distanceTo(start)
assert(distance>1.5)
run('l',32)
assert(!job.lift)
assert(!job.units.find(u=>u.id==='room583').live)
console.log('Grip and release',grabbed.id,distance.toFixed(2),'m · fridge intact')
job.free()
