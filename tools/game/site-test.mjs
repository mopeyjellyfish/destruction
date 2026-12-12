import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import assert from 'node:assert/strict'
import data from '../../assets/level.json' with {type:'json'}
await init()
for(const fast of [true,false]){
 function start(){
  const j=new Job(data)
  j.mount('excavator',parked('excavator'));j.site=new Site(j)
  if(fast)j.useFast()
  return j
 }
 let job=start()
 const run=(keys,n)=>{
  if(job.site.p.foot&&typeof keys==='string'&&keys)n=Math.round(n*3.18/1.55)
  for(let i=0;i<n;i++){
   job.step({keys:new Set(keys)})
   job.fx.length=0;job.changed.clear()
  }
 }
 let p=job.site.p
 assert.equal(p.near,'excavator')
 job.site.interact()
 run('w',70)
 assert(job.m.x> -2.4)
 const exc=job.m.x
 job.site.interact()
 assert(p.foot)
 run('a',56)
 assert.equal(p.near,'dozer')
 job.site.interact()
 assert.equal(job.m.vehicle,'dozer')
 run('w',55);job.site.interact()
 assert(p.foot);assert.equal(job.site.cars.excavator.x,exc)
 run('s',116);run('d',310);run('w',61)
 console.log('walk to crane',p.x,p.z,p.near)
 assert.equal(p.near,'crane')
 job.site.interact();assert.equal(job.m.vehicle,'crane')
 run('q',24);assert(job.m.by>2)
 job.site.interact()
 assert(p.foot)
 job.free()
 job=start();p=job.site.p
 run('d',40);run('w',230)
 console.log('door',p.x,p.z,p.target)
 assert(p.x<7.8)
 p.tool=1;run(['left'],108)
 const door=[...job.site.doors.values()][0]
 assert(door.state.latch<1,'a kerf through the middle must leave the latch intact')
 p.z=5.19;p.pitch=-1.04;run(['left'],108)
 assert(door.state.latch>=1,'sawing at the latch should release it')
 p.z=4.77
 console.log('opening',job.live.map(u=>u.id).slice(0,10))
 run('w',110);console.log('inside',p.x,p.z)
 assert(p.x>8)
 job.free()
 for(const tool of [0,1,2]){
  job=start();p=job.site.p
  run('w',125);run('a',27);run('w',53)
  p.tool=tool
  console.log('tool',p.tool,p.x,p.z,p.target)
  assert.equal(p.target,'siding')
  run(['left'],25)
  assert(job.site.cuts.size)
  console.log(job.live.length,p.target,job.site.cuts.size)
  run(['left'],185)
  assert(job.live.length||job.site.cuts.size>1)
  job.free()
 }
 console.log('Site passed',fast?'Fast':'Rapier')
}
