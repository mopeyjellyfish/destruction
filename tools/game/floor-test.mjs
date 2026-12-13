import assert from 'node:assert/strict'
import {Job,init,line} from './physics.mjs'
import {Site} from './site.mjs'
import {assemble} from './sites.mjs'
import source from '../../assets/level.json' with {type:'json'}
await init()
const input={keys:new Set()}
const tick=(j,n)=>{for(let i=0;i<n;i++)j.step(input)}
for(const fast of [true,false]){
 const level=assemble(source,'office')
 function create(){
  const j=new Job(level)
  j.site=new Site(j)
  if(fast)j.useFast()
  return j
 }
 const job=create()
 const corner=job.bearings[0][0],slab=corner.children.find(u=>u.model==='slabTile')
 const mass=slab.mass,initial=slab.p.y
 job.release(corner);job.resolve()
 assert(job.floors.pending.has(slab)&&!slab.live)
 tick(job,12)
 assert(slab.p.y<initial-.02&&!slab.live&&slab.q.w<1)
 assert(job.bearings[0].some(p=>!p.live&&p.wear>0))
 const saved=job.floors.state()
 const copy=create()
 copy.release(copy.units[corner.i]);copy.resolve()
 for(const u of job.units)copy.units[u.i].wear=u.wear
 copy.floors.restore(saved)
 const peer=copy.units[slab.i]
 assert.equal(peer.p.y,slab.p.y)
 tick(job,1);tick(copy,1)
 assert(Math.abs(slab.p.y-peer.p.y)<1e-6)
 copy.free()
 tick(job,45)
 const split=job.site.splits.find(o=>o.id===slab.i)
 assert(split?.plane.concrete)
 const other=job.units[split.base]
 assert(slab.live&&other.live&&Math.abs(slab.mass+other.mass-mass)<.001)
 assert(slab.p.distanceTo(other.p)>.7)
 assert.equal(job.left,job.units.filter(u=>u.score&&u.height>line).length)
 const total=job.units.reduce((sum,u)=>sum+u.above,0)
 assert(Math.abs(job.above-total)<1e-6)
 assert(job.floors.pending.size)
 job.free()
 const all=create()
 for(const u of all.bearings[0])all.release(u)
 all.resolve()
 assert(!all.floors.pending.size)
 assert(all.floors.joints.size&&all.bearings[1].every(u=>!u.live))
 tick(all,1)
 const snapshot=all.floors.state(),resumed=create()
 resumed.tick=all.tick
 for(const u of all.live)resumed.release(resumed.units[u.i])
 resumed.resolve();resumed.floors.restore(snapshot)
 assert.deepEqual([...resumed.floors.joints.values()],[...all.floors.joints.values()])
 tick(all,1);tick(resumed,1)
 assert(all.bearings[1].every(u=>u.live))
 assert(resumed.bearings[1].every(u=>u.live))
 resumed.free()
 tick(all,all.bearings.length)
 assert(!all.floors.joints.size)
 assert(all.units.every(u=>u.live||u.tree||u.storey===0))
 all.free()
 console.log(fast?'Fast':'Rapier','bridging, sag, checkpoint, mass, scoring and unsupported fall passed')
}
// Match the full ten-floor browser benchmark. Do not let an entire
// building wake in one step or silently remove work from the collapse.
const tower=assemble(source,'tower',{floors:10,shape:'spire'})
const job=new Job(tower)
job.useFast()
for(const pier of job.bearings[0])job.release(pier)
tick(job,1)
assert(job.live.length<150)
assert(job.floors.joints.size>0)
const hit=job.bearings[1][0]
job.release(hit)
assert(hit.live&&!job.floors.joints.has(hit))
tick(job,299)
assert.equal(job.live.length,861)
assert(job.live.every(u=>Number.isFinite(u.p.lengthSq())))
assert(!job.floors.joints.size)
job.free()
console.log('Ten storeys, direct intervention, full release and bounded propagation passed')
