import {Job,init} from './physics.mjs'
import {sheave,v,ballRadius} from './machine.mjs'
import data from '../../assets/level.json' with {type:'json'}
import assert from 'node:assert/strict'
await init()
for(const fast of [true,false]){
 const start=vehicle=>{
  const j=new Job(data,vehicle)
  if(fast)j.useFast()
  return j
 }
 const run=(job,buttons,n,toggle=false)=>{
  const keys=new Set(buttons)
  let maxTies=0
  for(let i=0;i<n;i++){
   job.step({keys,toggle:toggle&&i===0})
   maxTies=Math.max(job.ties.size,maxTies)
   const m=job.m
   if(m.vehicle==='crane'){
    assert(m.by>=ballRadius-.001)
    assert(sheave(m).distanceTo(v(m.bx,m.by,m.bz))<m.a+.05,'Suspension constraint')
   }
   assert(Number.isFinite(job.score.height))
  }
  return maxTies
 }
 const j=start('crane')
 run(j,[],240)
 assert.equal(j.live.length,0)
 assert(Math.abs(j.m.by-2)<1e-6)
 run(j,['left'],160)
 assert(j.m.by>7.3)
 run(j,'w',200)
 run(j,'',100)
 assert.equal(j.live.length,0)
 const height=j.m.by
 run(j,'',28,true)
 assert(j.m.vy< -3.9&&j.m.by<height-.95)
 assert(j.m.drop)
 run(j,'',100)
 assert(j.live.some(u=>u.kind==='deck'))
 assert(j.live.length<155)
 const count=j.live.length
 const moving=j.live.find(u=>u.body.linvel().y<-.1)
 const velocity=moving?.body.linvel().y
 const tick=j.tick
 j.mount('dozer')
 assert.equal(j.live.length,count)
 assert.equal(j.tick,tick)
 if(moving)assert.equal(moving.body.linvel().y,velocity)
 run(j,['right'],65)
 assert(j.m.a>1.4)
 run(j,'e',36)
 assert(j.m.b>.2)
 run(j,[],100,true)
 assert.equal(j.m.b,0)
 assert.equal(j.m.a,0)
 const ties=run(j,'w',180)
 assert(j.live.length>count+100)
 assert(ties>0)
 assert(j.live.some(u=>u.id.startsWith('F3_'))&&j.live.some(u=>u.id.startsWith('F5_')))
 assert(!j.live.some(u=>u.id.startsWith('B5_')))
 console.log(fast?'Fast':'Rapier','roof drop',count,'released, after push',j.live.length,'peak connections',ties)
 j.mount('excavator')
 run(j,'',20)
 if(!fast)j.useFast()
 j.mount('crane')
 run(j,'z',48)
 run(j,'',35)
 assert(Math.abs(j.m.bz-sheave(j.m).z)>.4,'Pendulum lags the rotating cab')
 j.free()
}
