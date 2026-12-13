import assert from 'node:assert/strict'
import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import {v} from './machine.mjs'

await init()
const block=(mass,y,s=[1,1,1])=>({mass,kind:'timber',model:'block',s,p:[3,y,-3.5],q:[0,0,0,1],links:[]})
const idle={keys:new Set()}
function setup(fast,...blocks){
 const j=new Job({nodes:blocks.map((b,i)=>({...b,id:'block'+i})),rests:[]})
 j.mount('excavator',parked('excavator'))
 j.site=new Site(j)
 Object.assign(j.site.p,{x:2.05,z:-3.5})
 if(fast)j.useFast()
 return j
}
function drop(j,u){
 j.release(u)
 u.body.setLinvel(v(),true)
 u.body.setAngvel(v(),true)
}
for(const fast of [true,false]){
 const name=fast?'Fast':'Rapier'
 for(const mass of [16,1240]){
  const j=setup(fast,block(mass,.54))
  const [u]=j.units
  drop(j,u)
  for(let t=0;t<95;t++)j.step(idle)
  const start=u.p.clone(),input={keys:new Set(['w','shift'])}
  for(let t=0;t<65;t++)j.step(input)
  const dx=u.p.x-start.x
  console.log(name,mass,'kg shoulder displacement',dx.toFixed(3))
  if(mass>100){
   assert(Math.abs(dx)<.01&&Math.abs(u.p.y-start.y)<.01)
   assert(j.site.p.x<2.4)
  }else assert(dx>.03)
  j.free()
 }
 // Compare a spinning airborne piece after a save with an uninterrupted fall.
 const original=setup(fast,block(90,12)),copy=setup(false,block(90,12))
 const [piece]=original.units
 drop(original,piece)
 piece.body.setLinvel(v(.3,-4,.71),true)
 piece.body.setAngvel(v(.8,.6,-1.1),true)
 for(let t=0;t<24;t++)original.step(idle)
 copy.tick=original.tick
 const row=JSON.parse(JSON.stringify(original.pieceState(piece)))
 const restored=copy.restorePiece(row)
 assert.equal(restored.since,piece.since)
 if(fast)copy.useFast()
 for(let t=0;t<28;t++){original.step(idle);copy.step(idle)}
 assert(restored.p.distanceTo(piece.p)<.001)
 assert(Math.abs(restored.q.dot(piece.q))>.99999)
 assert(Math.abs(restored.body.linvel().y-piece.body.linvel().y)<.001)
 original.free();copy.free()
 const legacy=setup(false,block(90,12))
 const still=legacy.restorePiece(row.slice(0,9))
 assert.equal(still.body.linvel().y,0)
 legacy.step(idle)
 assert(still.body.linvel().y<0)
 legacy.free()
 console.log(name,'checkpoint retained fall speed and rotation')
 const j=setup(fast,block(1240,22,[2.4,.39,2.4]))
 const [u]=j.units
 drop(j,u)
 for(let t=0;t<102;t++)j.step(idle)
 const vy=u.body.linvel().y
 console.log(name,'fall speed at 1.7s',vy.toFixed(2))
 assert(vy< -15.5&&vy> -17)
 let bounce=0
 for(let t=0;t<100;t++){j.step(idle);bounce=Math.max(bounce,u.body.linvel().y)}
 console.log(name,"landing height and rebound",u.p.y.toFixed(3),bounce.toFixed(3))
 assert(u.p.y<.27&&bounce<2)
 const impacts=j.fx.filter(e=>e[0]==='land')
 assert.equal(impacts.length,1)
 assert.equal(impacts[0][2],0)
 assert.equal(impacts[0][4],1)
 assert.equal(impacts[0][5],'timber')
 j.free()
}
{
 const j=setup(true,block(120,.912,[2,2,2]),block(65,2.28),block(65,3.192))
 const [base,lower,upper]=j.units
 drop(j,lower);drop(j,upper)
 for(let t=0;t<235;t++)j.step(idle)
 assert(!base.live&&lower.quiet&&upper.quiet&&upper.p.y>3)
 const copy=setup(false,block(120,.912,[2,2,2]),block(65,2.28),block(65,3.192))
 copy.tick=j.tick
 for(const piece of j.live){
  const row=j.pieceState(piece)
  assert.equal(row.length,10)
  copy.restorePiece(row)
 }
 copy.useFast()
 for(let t=0;t<60;t++)copy.step(idle)
 assert(copy.units[1].quiet&&copy.units[2].quiet)
 drop(copy,copy.units[0]);copy.units[0].p.x=14
 for(let t=0;t<80;t++)copy.step(idle)
 assert(copy.units[2].p.y<2)
 copy.free()
 drop(j,base);base.p.x=14
 assert(j.active.has(lower)&&j.active.has(upper))
 for(let t=0;t<80;t++)j.step(idle)
 assert(upper.p.y<2)
 j.free()
 console.log('Sleeping pile woke when the supporting block was removed')
}
{
 const blocks=[1,3,5].map(y=>block(100,y))
 const j=setup(true,...blocks),copy=setup(false,...blocks)
 drop(j,j.units[0]);j.tick+=89;drop(j,j.units[1])
 assert.equal(j.chain.best,2)
 copy.tick=j.tick;copy.chain={...j.chain};copy.restoring=true
 for(const u of j.live)copy.restorePiece(j.pieceState(u))
 copy.restoring=false
 assert.deepEqual(copy.chain,j.chain)
 copy.tick+=90;drop(copy,copy.units[2])
 assert.equal(copy.chain.count,1)
 assert.equal(copy.chain.best,2)
 j.free();copy.free()
}
