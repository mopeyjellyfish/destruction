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
 drop(j,base);base.p.x=14
 assert(j.active.has(lower)&&j.active.has(upper))
 for(let t=0;t<80;t++)j.step(idle)
 assert(upper.p.y<2)
 j.free()
 console.log('Sleeping pile woke when the supporting block was removed')
}
