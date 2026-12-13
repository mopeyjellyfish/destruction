import assert from 'node:assert/strict'
import {v,quat} from './machine.mjs'
import {shape,pose,contact,Contacts} from './contacts.mjs'

// Independent geometric projection onto every candidate separating axis.
let seed=1783
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32}
function vector(){return v(random()-.5,random()-.5,random()-.5)}
function rotation(){return quat().setFromAxisAngle(vector().normalize(),random()*6.28)}
function reference(a,b){
 const axes=s=>[0,3,6].map(i=>v().fromArray(s.axes,i))
 const A=axes(a),B=axes(b),diff=a.p.clone().sub(b.p)
 let min=Infinity,normal
 for(const n of [...A,...B,...A.flatMap(x=>B.map(y=>v().crossVectors(x,y)))]){
  if(n.lengthSq()<1e-8)continue
  const dir=n.clone().normalize(),offset=diff.dot(dir)
  const radius=(s,L)=>L.reduce((sum,t,i)=>sum+Math.abs(dir.dot(t))*s.half[i],0)
  const d=radius(a,A)+radius(b,B)-Math.abs(offset)
  if(d<=0)return
  if(d<min){min=d;normal=dir.multiplyScalar(offset<0?-1:1)}
 }
 return normal
}
for(let i=0;i<5000;i++){
 const q=rotation()
 const a=pose(shape([.3,.04,.48]),vector(),q)
 const b=pose(shape([.2,.34,.11]),vector(),i%5?rotation():q.clone().multiply(quat().setFromAxisAngle(vector().normalize(),1e-6)))
 const n=reference(a,b),r=contact(a,b)
 assert.equal(!!r,!!n)
 if(r)assert(n.dot(r)>.99999)
}
// A resting neighbour must receive momentum on the same tick it wakes.
const units=[0,1].map(i=>({i,kind:'brick',p:v(i*.9,4,0),q:quat(),s:[1,1,1],mass:i?3:2}))
const job={units,bearings:[],active:new Set(),resolve(){},updatePose(){}}
const solver=new Contacts(job)
for(const u of units){solver.removeFixed(u);u.live=true}
units[1].quiet=true;units[1].motion.sleep();solver.park(units[1])
units[0].motion.velocity.x=4;job.active.add(units[0])
solver.serial=0xffffffff
solver.step()
assert.equal(job.active.size,2)
const expected=4*2/5/(1+.39/60)
for(const u of units)assert(Math.abs(u.motion.velocity.x-expected)<1e-7)
console.log('5,000 box pairs, wake impulse and query rollover passed')

// A rotated box crossing the dense slab boundary must be visited just
// once even if its cells are split between both stores.
for(const position of [v(0,1,1),v(64/1.55,1,0),v(5,36/2.4,0),v(4,.1,-32/1.55),v(-5,12,4)]){
 const u={i:0,kind:'stud',p:position,q:rotation(),s:[.3,.92,.5]}
 const grid=new Contacts({units:[u],bearings:[]})
 const probe=pose(shape([.2,.2,.2]),u.p.clone(),quat())
 let hits=0
 grid.visit(probe,()=>hits++)
 assert.equal(hits,1)
 grid.removeFixed(u)
 grid.visit(probe,()=>hits++)
 assert.equal(hits,1)
}

// While walking, ground-only sheets need no moving buckets. A machine
// must still hit one immediately, even on its first query after entry.
{
 const u={i:0,kind:'siding',p:v(4,3,0),q:quat(),s:[1,.1,1],mass:4,light:true}
 const box=pose(shape([.3,.2,.3]),v(4,3,0),quat())
 const job={units:[u],bearings:[],active:new Set(),site:{p:{foot:true}},tools:[{box}],resolve(){},updatePose(){}}
 const grid=new Contacts(job)
 grid.removeFixed(u);u.live=true;job.active.add(u)
 grid.step()
 assert.equal(grid.occupied.length,0)
 job.site.p.foot=false
 let hits=0
 grid.query({name:'edge'},0,v(),()=>hits++)
 assert.equal(hits,1)
}

// Both types of moving bin retain their storage between ticks. A shrinking
// list must never report a stale occupant or drop a machine contact.
{
 const units=Array.from({length:6},(_,i)=>({i,kind:i%2?'glass':'brick',light:!!(i%2),
  p:v(4,4,1),q:quat(),s:[.2,.22,.25],mass:3}))
 const job={units,bearings:[],active:new Set(),resolve(){},updatePose(){}}
 const grid=new Contacts(job)
 for(const u of units){grid.removeFixed(u);u.live=true;job.active.add(u)}
 const box=pose(shape([.42,.45,.49]),v(4,4,1),quat())
 for(let n=units.length;n>=0;n--){
  grid.step()
  const got=[]
  grid.visit(box,u=>got.push(u.i))
  assert.deepEqual(got.sort(),units.slice(0,n).map(u=>u.i))
  if(n)units[n-1].p.x+=5
 }
}
