import assert from 'node:assert/strict'
import {Job,init} from './physics.mjs'
import {Partner,controls} from './partner.mjs'
import {publish,receiver} from './crew-wire.mjs'
import {parked,Site} from './site.mjs'
import {assemble} from './sites.mjs'
import {fresh} from './career.mjs'
import {order,ticketKit,markOrder,takeOrder,closeOrder} from './orders.mjs'
import source from '../../assets/level.json' with {type:'json'}

const input=fields=>controls(JSON.stringify({keys:[],...fields}))
assert.equal(controls('{"type":"save"}'),undefined)
assert.deepEqual(input({keys:['w','reset','pause'],dx:'Infinity',dy:600,tool:5}),
 {keys:['w'],dx:0,dy:260,wheel:0,toggle:false,enter:false,exit:false,tool:null})
const poses=Float32Array.from({length:90000},(_,i)=>Math.sin(i)).subarray(9)
let frame
const read=receiver(data=>frame=data)
const channel={send:block=>{assert(block.length<=16384);read(block.slice().buffer)}}
publish(channel,{edits:'✓'.repeat(30000)},poses)
assert.deepEqual(frame.data,poses)
assert.equal(frame.edits.length,30000)
publish(channel,{tick:35});assert.equal(frame.tick,35)
assert.throws(()=>read(Uint32Array.of(256e6,0).buffer))

await init()
function setup(seed){
 const t=order(seed),level=assemble(source,t.site,t.layout)
 markOrder(level,t)
 level.contract=ticketKit(t)
 const vehicle=level.contract.vehicles[0]||'excavator'
 const j=new Job(level,vehicle)
 j.mount(vehicle,parked(vehicle))
 const host=j.site=new Site(j,level.contract)
 host.team=new Partner(host)
 return {j,host,peer:host.team,t}
}
for(const seed of [4000,4001,4002,4003]){
 const {j,host,peer,t}=setup(seed)
 assert(j.fast)
 assert.notEqual(host.p.motor,peer.p.motor)
 assert.equal(peer.actor.cuts,host.cuts)
 assert(!peer.actor.blocked(peer.p.x,peer.p.y,peer.p.z))
 assert(peer.actor.blocked(host.p.x,host.p.y,host.p.z))
 if(t.selective){
  assert.equal(host.aim()?.u.target,true)
  assert.equal(peer.actor.aim()?.u.target,true)
  assert.notEqual(host.aim().u,peer.actor.aim().u)
  assert(host.compatible(host.aim().u))
  if(seed===4000){
   peer.receive(input({keys:['left']}))
   for(let i=0;i<220&&!j.live.length;i++)j.step({keys:new Set()})
   assert.equal(host.crewWork,2)
   assert.equal(j.live.length,1)
   peer.leave()
   const snapshot=host.frame(true)
   assert(!snapshot.partner)
   assert(snapshot.changes.length)
   host.team=new Partner(host)
   assert.equal(host.state().crewWork,2)
   for(let i=0;i<450&&!j.won;i++)j.step({keys:new Set(['left'])})
   assert(j.won&&j.score.crewWork===3)
   for(const crewWork of [1,2,3]){
    const state=fresh(),run=takeOrder(state,t)
    const invoice=closeOrder(state,t,run,j.tick,{...j.score,crewWork},1)
    assert.equal(invoice.crew,crewWork===3?555:0)
    assert.equal(invoice.pay,state.cash)
    assert(!closeOrder(state,t,run,j.tick,j.score,1))
   }
  }
 }else{
  // Isolate live site mains before climbing into the heavy machines!
  for(const v of j.utilities.shutoffs()){
   const saved={x:host.p.x,y:host.p.y,z:host.p.z}
   Object.assign(host.p,{x:v.pos.x-.5,y:.225,z:v.pos.z})
   j.utilities.interact(host.p)
   Object.assign(host.p,saved)
  }
  host.interact()
  assert.equal(host.p.foot,false)
  assert.equal(peer.p.near,'dozer')
  peer.receive(input({enter:true}))
  j.step({keys:new Set()})
  assert.equal(peer.vehicle,'dozer')
  assert.notEqual(peer.m,j.m)
  peer.receive(input({keys:['d']}))
  for(let i=0;i<18;i++)j.step({keys:new Set(seed===4003?'a':'')})
  peer.receive(input({keys:['w']}))
  for(let i=0;i<625;i++)j.step({keys:new Set('w')})
  console.log(t.name,j.m.x,peer.m.x,j.live.length,host.crewWork)
  assert(j.m.x>1&&peer.m.x>1)
  assert(j.live.length>0)
  assert.equal(j.tick,644)
  assert.equal(host.crewWork,3)
  assert(j.live.every(u=>Number.isFinite(u.p.x+u.p.y+u.p.z)))
  peer.leave()
  assert.equal(host.cars.dozer.left,0)
  assert(!host.team)
 }
 j.free()
}
// Whoever enters first keeps the seat, including the host's last vehicle.
for(const guestFirst of [true,false]){
 const {j,host,peer}=setup(4002)
 Object.assign(peer.p,{x:-1.25,z:4.8})
 if(!guestFirst)host.interact()
 peer.receive(input({enter:true}));j.step({keys:new Set()})
 if(guestFirst)host.interact()
 assert.equal(peer.p.foot,!guestFirst)
 assert.equal(host.p.foot,guestFirst)
 peer.receive(input({exit:true}));j.step({keys:new Set()})
 assert(peer.p.foot)
 j.free()
}
console.log('Two independent operators, shared damage, transport, invoices and cab locks passed')
