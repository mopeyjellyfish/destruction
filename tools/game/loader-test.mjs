import assert from 'node:assert/strict'
import {attachments,drive,fleet,spawn} from './machine.mjs'
import {Job,init} from './physics.mjs'
import {parked,Site} from './site.mjs'
import {assemble} from './sites.mjs'
import {fresh,buy,backup,restore,loadout} from './career.mjs'
import {invest} from './company.mjs'
import source from '../../assets/level.json' with {type:'json'}
await init()
const state=fresh()
state.cash=45000
assert(buy(state,'loader')&&invest(state,'forks')&&invest(state,'grab'))
const restored=restore(backup(state))
assert(restored.company.forks&&restored.company.head==='grab')
assert.deepEqual(loadout(restored,{}).vehicles,['loader'])
for(const fast of [false,true])for(const forks of [false,true]){
 const data=assemble(source,'warehouse')
 data.contract={goal:90,vehicles:fleet,p:{x:-1.25,z:4.11,yaw:0},forks,head:'grab'}
 const job=new Job(data,'loader')
 job.mount('loader',parked('loader'))
 const s=job.site=new Site(job,data.contract)
 if(fast)job.useFast()
 assert.equal(job.m.head,forks?'forks':'')
 assert.equal(s.cars.excavator.head,'grab')
 assert.equal(s.p.near,'loader')
 for(const [x,z,id] of [[-2.64,2.65,'excavator'],[-1.25,2.32,'excavator'],[-1.25,-4.15,'dozer'],[-1.25,9.95,'crane'],[-1.25,4.11,'loader']]){
  Object.assign(s.p,{x,z});s.nearest()
  assert.equal(s.p.near,id)
  assert(!s.blocked(x,0,z))
 }
 assert(!s.blocked(s.p.x,0,s.p.z))
 // Isolate live warehouse utilities before climbing into the loader!
 for(const v of job.utilities.shutoffs()){
  const saved={x:s.p.x,y:s.p.y,z:s.p.z}
  Object.assign(s.p,{x:v.pos.x-.5,y:.225,z:v.pos.z})
  job.utilities.interact(s.p)
  Object.assign(s.p,saved)
 }
 s.interact()
 assert(!s.p.foot)
 function run(input,n){
  const keys=new Set(input)
  for(let i=0;i<n;i++){
   job.step({keys})
   job.fx.length=0;job.changed.clear()
  }
 }
 run('',40)
 assert.equal(job.live.length,0)
 run('w',380)
 console.log(fast?'Fast':'Rapier',job.m.head||'scoop',job.live.length,'released at',job.m.x.toFixed(2))
 assert(job.live.length>0)
 run('s',60)
 run('k',148)
 assert(job.rig.wrist.y>2.9)
 run(['right'],70)
 assert(job.m.b<-.6)
 s.interact();assert(s.p.foot)
 job.free()
}
for(const forks of [false,true]){
 const m=spawn('loader')
 m.head=forks?'forks':''
 for(const cmd of ['right','left','right']){
  for(let i=0;i<140;i++){
   const rig=drive(m,{keys:new Set([cmd,'i'])})
   assert(rig.tip.y>=-.02)
   assert.equal(rig.bodies.filter(t=>t.name==='edge').length,forks?2:1)
  }
 }
 for(let i=0;i<130;i++)drive(m,{keys:new Set(),toggle:true})
 assert.equal(m.b,0)
 assert(attachments(m).tip.y<.09)
}
console.log('Compact lift, tilt, ground clearance, parking, collision, fork swap and save passed')
