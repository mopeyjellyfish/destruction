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
 assert(all.units.every(u=>u.live||u.tree||u.storey===0))
 all.free()
 console.log(fast?'Fast':'Rapier','bridging, sag, checkpoint, mass, scoring and unsupported fall passed')
}
