import assert from 'node:assert/strict'
import level from '../../assets/level.json' with {type:'json'}
import {Job,init} from './physics.mjs'
import {v} from './machine.mjs'
await init()
for(const fast of [true,false]){
 const job=new Job(level)
 if(fast)job.useFast()
 const rows=[...job.masonry.rows].sort((a,b)=>a[0]-b[0]).map(([,row])=>row.units)
 assert.equal(rows.length,64)
 for(const [i,row] of rows.entries()){
  assert.equal(row.length,10)
  for(const u of row){
   assert.equal(u.links.length,i?2:0)
   for(const id of u.links)assert(rows[i-1].includes(job.units[id]))
  }
 }
 const low=rows[7]
 job.damage(low[0],2,v(1,0,0))
 for(let i=0;i<45;i++)job.simulate()
 assert.equal(job.live.length,1)
 for(const u of low.slice(1,8))job.damage(u,2,v(3,0,0))
 const times=[]
 for(let i=0;i<300;i++){
  const start=performance.now()
  job.simulate()
  times.push(performance.now()-start)
  job.changed.clear();job.fx.length=0
  if(i===1)assert(!rows.at(-1)[0].live)
  if(i%60===59)console.log(i+1,job.live.length,job.active.size,job.score.height.toFixed(2))
 }
 assert(rows.at(-1).every(u=>u.live))
 assert(rows[0].some(u=>!u.live))
 const bricks=job.live.filter(u=>u.bed)
 assert(bricks.every(u=>Number.isFinite(u.p.y)))
 assert(bricks.filter(u=>u.p.y<1.104).length>bricks.length*.6)
 times.sort((a,b)=>a-b)
 console.log(fast?'Fast':'Rapier',bricks.length,'loose bricks, ms median / p95 / max',...[150,285,299].map(i=>times[i].toFixed(2)))
 job.free()
}

// Approach at driving speed with the other vehicles parked clear of the lane.
const {Site,parked}=await import('./site.mjs')
const dozer=new Job(level,'dozer')
dozer.mount('dozer',{...parked('dozer'),z:6.05})
const site=dozer.site=new Site(dozer)
site.cars.crane.z=-6.65
site.rebuild()
site.p.foot=false
dozer.useFast()
const input={keys:new Set('w')}
let partial=false
for(let i=0;i<410;i++){
 dozer.step(input)
 if(i%10===0){
  const count=dozer.live.filter(u=>u.bed).length
  if(count>0&&count<640)partial=true
 }
 dozer.fx.length=0;dozer.changed.clear()
}
assert(partial)
assert(dozer.live.filter(u=>u.bed).length>600)
assert([...site.cuts.keys()].some(i=>dozer.units[i].bed))
dozer.free()
console.log('Dozer contact, local damage and collapse passed')
