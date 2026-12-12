import level from '../../assets/level.json' with {type:'json'}
import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import assert from 'node:assert/strict'
import {v} from './machine.mjs'
await init()
for(const fast of [true,false])for(const flip of [false,true]){
 const j=new Job(level)
 j.mount('excavator',parked('excavator'))
 const s=j.site=new Site(j)
 if(fast)j.useFast()
 const p=s.p
 Object.assign(p,{x:12.02,y:0,z:-8.46,yaw:0,pitch:-.495})
 s.choose(2)
 const tree=s.notch.tree,originalMass=tree.mass,initialZ=tree.p.z
 const step=(left=false,dx=0)=>j.step({keys:new Set(left?(flip?['left','right']:['left']):[]),dx})
 step()
 assert.equal(p.guide.stage,0)
 assert.equal(p.guide.lines.length,3)
 for(let a=0;a<3;a++){
  for(let t=0;t<115;t++)step(true,t>=8&&t<40?6:0)
  assert.equal(s.notch.plan.stage,a+1)
  if(a===0)assert.equal(j.live.length,0)
  if(a===1){
   assert.equal(s.splits.length,2)
   assert.equal(j.live.length,1)
   assert(!tree.live)
   const pieces=j.units.filter(u=>u.model==='maple')
   assert.equal(pieces.length,3)
   assert(Math.abs(pieces.reduce((m,u)=>m+u.mass,0)-originalMass)<.001)
  }
  if(a===2)assert(tree.live)
  for(let k=0;k<25;k++)step()
 }
 for(let a=0;a<270;a++)step()
 assert(!j.tips.has(tree))
 assert(tree.p.toArray().every(Number.isFinite))
 assert((tree.p.z-initialZ)*(flip?-1:1)>1)
 const damage=j.live.filter(u=>u.model!=='maple')
 if(flip)assert.equal(damage.length,0)
 else assert(damage.some(u=>u.kind==='deck'||u.kind==='rafter'))
 console.log(fast?'Fast':'Rapier',flip?'fence':'house',damage.length,'building pieces released')
 j.free()
}

// Same support and footprint. Only a sufficiently heavy, fast impact breaks it.
for(const fast of [true,false])for(const [mass,h] of [[9,3.5],[65,.94],[65,3.5]]){
 const piece=(y,s,mass,kind)=>({p:[5,y,8],s,mass,kind,links:[],q:[0,0,0,1]})
 const j=new Job({nodes:[piece(.6,[1.3,.16,1.3],22,'stud'),piece(h,[.26,.26,.26],mass,'timber')],rests:[]})
 if(fast)j.useFast()
 const [target,u]=j.units
 j.release(u)
 u.body.setLinvel(v(),true)
 u.body.setAngvel(v(),true)
 for(let i=0;i<90;i++)j.simulate()
 assert.equal(Boolean(target.live),mass===65&&h===3.5)
 j.free()
}
console.log('Drop tests passed')
