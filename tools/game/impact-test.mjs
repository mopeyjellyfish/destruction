import assert from 'node:assert/strict'
import data from '../../assets/level.json' with {type:'json'}
import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import {v} from './machine.mjs'
import {materialFor,perforated,accumulate,impactWork} from './materials.mjs'
import {motor,carry,swingStep,sawStep,contactResponse,poseSampler} from './tool-motion.mjs'
await init()
function start(fast){
 const j=new Job(data)
 j.mount('excavator',parked('excavator'));j.site=new Site(j)
 if(fast)j.useFast()
 return j
}
function advance(job,n,keys=[]){
 for(let i=0;i<n;i++)job.step({keys:new Set(keys)})
}
function punch(job){
 advance(job,1,['left'])
 for(let t=0;t<75&&job.site.p.swing;t++)advance(job,1)
 assert(!job.site.p.swing)
}
for(const u of data.nodes)assert(materialFor(u))
const sample={u:{kind:'stud',s:[.038,.81,.099],model:'solid_s11',seed:.49},distance:1,side:3,local:v()}
const straight=impactWork(sample,v(0,0,-1),false,7)
assert(impactWork(sample,v(.98,0,-.2),false,7).local<straight.local*.2)
assert.equal(impactWork(sample,v(0,0,-1),false,3.5).local,straight.local/4)
const marks=[]
for(let i=0;i<4;i++)accumulate(marks,sample,0,straight.local,materialFor(sample.u))
assert.equal(marks.length,1);assert.equal(marks[0][5],5)
assert(!perforated(marks,v()))
for(const vertical of [true,false]){
 const slots=[]
 accumulate(slots,{...sample,vertical},1,1,materialFor(sample.u))
 assert.equal(perforated(slots,v(.085,0,0)),!vertical)
 assert.equal(perforated(slots,v(0,.085,0)),vertical)
}
function swing(distance,closing,contact){
 const p={motor:motor(),distance,running:true,swing:0}
 p.motor.closing=closing
 let hits=0,speed
 for(let i=0;i<56;i++){
  swingStep(p,contact,()=>{hits++;p.kick=contact?.65:0;speed=p.motor.speed})
  p.running=false
  if(p.motor.age===0){
   assert(speed>0)
   assert.equal(p.motor.speed<0,contact)
  }
 }
 assert.equal(hits,1)
 return p.motor.hitSpeed
}
assert(swing(1,.68,true)>swing(1,-.68,true))
assert(swing(.39,0,true)<swing(1.1,0,false))
// Glancing strikes deflect in opposite directions on mirrored faces.
// Opening a sheet permits more follow-through than striking a fixed stud.
{
 const p={motor:motor(),yaw:.5,pitch:0}
 p.motor.hitSpeed=7
 const hit={...sample,side:-1,u:{...sample.u,q:{x:0,y:0,z:0,w:1}}}
 contactResponse(p,hit,materialFor(hit.u),false)
 const {glanceX,give}=p.motor
 assert(glanceX<0&&p.motor.glanceY===0)
 p.yaw=-.5
 contactResponse(p,hit,materialFor(hit.u),false)
 assert.equal(p.motor.glanceX,-glanceX)
 contactResponse(p,hit,materialFor({kind:'gypsum'}),true)
 assert(p.motor.give>give&&p.motor.glanceX<-glanceX)
}
{
 const sample=poseSampler()
 const a={foot:true,tool:1,x:2,y:0,z:0,pace:0,draw:1,yaw:0,motor:motor()}
 a.motor.stroke=2*Math.PI-.1
 const b={...a,x:3,yaw:.4,motor:{...motor(),stroke:.1,feed:1}}
 const halfway=sample(a,b,.5)
 assert.equal(halfway.x,2.5)
 assert.equal(halfway.yaw,b.yaw)
 assert.equal(halfway.motor.feed,.5)
 assert(Math.abs(halfway.motor.stroke-2*Math.PI)<1e-6)
 assert.equal(a.motor.feed,0)
 assert.equal(b.motor.feed,1)
 b.tool=2
 assert.equal(sample(a,b,.5),b)
}
function underLoad(kind,tool){
 const p={motor:motor(),tool,running:true,distance:1}
 for(let i=0;i<64;i++)sawStep(p,true,true,false,materialFor({kind}))
 return p.motor
}
for(const tool of [1,2]){
 const stud=underLoad('stud',tool),siding=underLoad('siding',tool)
 assert(stud.load>siding.load&&stud.power<siding.power)
}
const operator={motor:motor(),tool:2,running:true,distance:1}
carry(operator,.19,0,0,0)
assert(operator.motor.yaw>.08)
for(let i=0;i<40;i++){carry(operator,0,0,0,0);sawStep(operator,true,true,true)}
assert(Math.abs(operator.motor.yaw)<.0002)
const running=operator.motor.power
operator.running=false;sawStep(operator,false,false,false)
assert(operator.motor.power>0&&operator.motor.power<running)
for(const fast of [true,false]){
 const job=start(fast),site=job.site,p=site.p
 const at=(x,y,z,yaw,pitch)=>Object.assign(p,{x,y,z,yaw,pitch})
 at(8.97,.225,1.2,Math.PI,-.25)
 const face=site.aim()
 assert.equal(face.u.kind,'gypsum')
 punch(job)
 assert(!face.u.live)
 assert(perforated(site.cuts.get(face.u.i),face.local))
 assert.equal(site.aim().u.kind,'batt')
 // Test an identical blow directly over a stud. The lap board flexes,
 // acquires a local scar and settles without leaving its nails.
 at(6.68,0,1.4,0,-.25)
 const board=site.aim()
 assert(site.backed(board))
 const initial=board.u.p.clone()
 advance(job,1,['left'])
 for(let i=0;i<40&&p.motor.age<0;i++)advance(job,1)
 advance(job,2)
 assert(board.u.p.distanceTo(initial)>.001)
 advance(job,36)
 assert(board.u.p.distanceTo(initial)<.0001&&!board.u.live)
 assert.equal(site.aim().u.i,board.u.i)
 assert(!perforated(site.cuts.get(board.u.i),board.local))
 // Remove the outer layers until an actual framing member is exposed.
 for(let i=0;i<10&&site.aim()?.u.kind!=='stud';i++)punch(job)
 const wood=site.aim()
 assert.equal(wood?.u.kind,'stud')
 punch(job);assert(!wood.u.live)
 assert.equal(site.cuts.get(wood.u.i)[0][5],1)
 for(let i=0;i<6&&!wood.u.live;i++)punch(job)
 assert(wood.u.live)
 job.free()
 const doors=start(fast),door=[...doors.site.doors.values()][0],leaf=door.leaf
 Object.assign(doors.site.p,{x:6.69,z:5.19,pitch:-.45})
 punch(doors)
 assert(door.state.angle>.25&&!leaf.live)
 assert.equal(door.state.hinges.length,3)
 const ref=door.pivot.clone()
 const hingePoint=v(leaf.fitting.edge-leaf.local[0],0,leaf.fitting.offset-leaf.local[2])
 assert(hingePoint.applyQuaternion(leaf.q).add(leaf.p).distanceTo(ref)<.001)
 // Apply calibrated impulses in the leaf's current frame. Two failed
 // attachments leave one supporting the weight until it pulls loose.
 for(const i of [2,1]){
  const offset=v(-.49,leaf.fitting.hinges[i]-leaf.local[1],.027)
  door.knock({local:offset,point:offset.clone().applyQuaternion(leaf.q).add(leaf.p)},v(0,0,-1).applyQuaternion(leaf.q),106,0)
 }
 assert(!leaf.live&&door.state.hinges.filter(n=>n>=1).length===2)
 advance(doors,8);assert(door.state.sag>.009)
 advance(doors,265)
 assert(leaf.live&&door.state.hinges.every(n=>n>=1))
 assert(leaf.p.toArray().every(Number.isFinite))
 doors.free()
 console.log(fast?'Fast':'Rapier','impact, rebound, backing, wood, hinge pivot and release passed')
}

// One-tick presses, turn-and-hit, queued double taps, tool swaps and bursts.
const clicks=start(true),site=clicks.site,p=site.p
Object.assign(p,{x:6.67,z:1.2,pitch:-.25})
clicks.step({keys:new Set(),clicks:2})
advance(clicks,111)
assert.equal(clicks.fx.filter(f=>f[5]==='break'||f[5]==='hit').length,2)
assert(!p.queued&&!p.swing)
site.choose(1)
clicks.step({keys:new Set(),clicks:1})
advance(clicks,20)
assert(clicks.fx.some(f=>f[5]==='cut'))
site.choose(0)
advance(clicks,1,['left'])
advance(clicks,2);advance(clicks,1,['left'])
assert(p.queued)
site.choose(2)
assert(!p.queued&&!p.swing&&!p.burst)
clicks.free()
console.log('Click buffer, single saw tap and cancellation passed')

// Completed kerfs on a pitched face must break through along the ray,
// even when the back of a moulded panel has its own picking triangles.
const {cutBasis,cuttingWork,spansSection}=await import('./materials.mjs')
const diagonal={...sample,local:v(0,0,.05)}
const oblique=v(.35,.54,-1).normalize()
diagonal.angle=cutBasis(diagonal,oblique,v(0,1,0))
const slots=[]
accumulate(slots,diagonal,1,1,materialFor(sample.u))
assert(perforated(slots,v(.035,.054,-.05)))
assert(!perforated(slots,v(0,0,-.05)))
const rip=cuttingWork({...sample,angle:Math.PI/2},1,1)
const across=cuttingWork({...sample,angle:0},1,1)
assert(rip.joint<across.joint)
const member={s:[.33,.92,.038]}
const cuts=[[-.08,0,0,.103,3,4,.03,1,0],[.087,.065,0,.103,3,4,.03,1,0]]
assert(!spansSection(member,cuts,cuts[0]))
cuts[1][1]=0
assert(spansSection(member,cuts,cuts[0]))
for(const fast of [true,false]){
 for(const [tool,horizontal,detaches] of [[1,true,false],[1,false,false],[2,false,false],[2,true,true]]){
  const j=start(fast),site=j.site
  Object.assign(site.p,{x:6.94,z:4.575,pitch:-.63})
  site.choose(tool)
  const {u}=site.aim()
  assert.equal(u.material,'panel')
  const door=site.doors.get(u.links[0])
  const original=u.p.clone()
  advance(j,80,horizontal?['left']:['left','right'])
  const saved=site.cuts.get(u.i)
  if(detaches){
   assert.equal(site.splits.length,1)
   const op=site.splits[0],remnant=j.units[op.base]
   assert.equal(op.id,u.i)
   assert.equal(op.plane.axis,1)
   assert.equal(remnant.links[0],door.leaf.i)
   assert(!remnant.live)
   assert.equal(saved.length,0)
  }else{
   assert.equal(saved.length,1)
   assert.equal(saved[0][5],4)
   assert.equal(Math.abs(Math.cos(saved[0][8]))>.999,horizontal)
   assert(saved[0][7]>=1&&saved[0][7]<1.1)
  }
  assert.equal(u.live,detaches)
  assert.equal(door.state.latch,0)
  assert(!door.leaf.live)
  if(detaches)assert(u.p.distanceTo(original)>.06)
  j.free()
 }
 console.log(fast?'Fast':'Rapier','rip, oblique penetration and door panel release passed')
}

// The porch posts are exposed from the start. Exercise real side faces,
// oblique views, initial motor run-up, then a drag and reversal.
function drag(j,dx,dy=0,ticks=70){
 j.step({keys:new Set(['left']),dx,dy})
 advance(j,ticks-1,['left'])
}
for(const fast of [true,false]){
 for(const [tool,yaw,x,z] of [[1,0,5.18,3.6],[2,Math.PI/2,6.193,4.62],[1,.34,5.24,3.94]]){
  const j=start(fast),site=j.site
  Object.assign(site.p,{x,z,yaw,pitch:-.28})
  site.choose(tool)
  const {u}=site.aim()
  assert.equal(u.model,'pillar')
  advance(j,120,['left'])
  assert(!site.cuts.has(u.i)&&!u.live)
  drag(j,110,0,8)
  const marks=site.cuts.get(u.i)
  assert.equal(marks?.length,1)
  assert(Math.abs(Math.sin(marks[0][8]))<.001,'blade must cut across the post in face space')
  assert(!u.live)
  assert(marks[0][11]>0&&marks[0][11]<u.s[2])
  assert.equal(site.splits.length,0)
  const pre=u.s[1],weight=u.mass,bottom=u.p.y-pre/2
  const entryY=u.p.y+marks[0][1]
  advance(j,80,['left'])
  assert(!u.live,'a half-width stroke must leave support')
  drag(j,-195,0,115)
  assert(u.live,'a completed crosscut should release the porch post')
  const op=site.splits[0],base=j.units[op.base]
  assert(!base.live&&base.links.length)
  assert(Math.abs(base.p.y-base.s[1]/2-bottom)<.002)
  assert(Math.abs(u.mass+base.mass-weight)<.001)
  assert(Math.abs(base.p.y+base.s[1]/2-entryY+op.plane.gap)<.003)
  if(yaw===0){
   advance(j,135)
   assert(u.p.y<1.25,'the detached post should tip off its footing')
  }
  j.free()
 }
 console.log(fast?'Fast':'Rapier','dragged crosscuts from the front, side and oblique views passed')
}

// Pause a cut, finish it and then cut the remaining fixed portion lower down.
// The second operation is relative to the first remnant, not the initial mesh.
for(const fast of [true,false]){
 const j=start(fast),s=j.site
 Object.assign(s.p,{x:5.33,z:3.6,pitch:-.13})
 s.choose(2)
 const initial=s.aim(),root=initial.u
 drag(j,90,0,21)
 advance(j,25)
 const firstDepth=s.cuts.get(root.i)[0][11]
 assert(firstDepth>0&&firstDepth<.157&&!root.live)
 drag(j,90,0,17)
 assert(s.cuts.get(root.i)[0][11]>firstDepth)
 advance(j,58,['left'])
 drag(j,-190,0,105)
 assert.equal(s.splits.length,1)
 const low=j.units[s.splits[0].base]
 assert(!low.live&&low.s[1]>.68)
 s.p.pitch=-.5
 advance(j,25)
 assert.equal(s.aim()?.u.i,low.i)
 drag(j,-110)
 drag(j,205,0,108)
 assert.equal(s.splits.length,2)
 const foot=j.units[s.splits[1].base]
 assert(!foot.live&&low.live&&foot.s[1]<.46)
 assert(j.units[foot.links[0]].children.includes(foot))
 assert(!j.units[foot.links[0]].children.includes(low))
 const save=JSON.parse(JSON.stringify(s.state()))
 const copy=new Job(data)
 copy.mount('excavator',parked('excavator'));copy.site=new Site(copy,save)
 assert.equal(copy.units.length,j.units.length)
 assert.deepEqual(copy.units[foot.i].s,foot.s)
 assert(copy.units[foot.i].p.distanceTo(foot.p)<.001)
 copy.free();j.free()
 console.log(fast?'Fast':'Rapier','interrupted, resumed and repeated cuts passed')
}

// Strike through the actual interior face into one cavity. The adjacent
// batts must remain in place, and the hit can never reach a hidden layer.
for(const fast of [true,false]){
 const job=start(fast),s=job.site
 Object.assign(s.p,{x:8.97,y:.225,z:1.2,yaw:Math.PI,pitch:-.25})
 const first=s.aim()
 assert.equal(first.u.kind,'gypsum')
 punch(job)
 const insulation=s.aim()
 assert.equal(insulation.u.material,'batt')
 assert.equal(insulation.u.links.length,2)
 punch(job)
 assert.equal(s.aim().u,insulation.u)
 assert.equal(s.cuts.get(insulation.u.i)[0][5],6)
 punch(job)
 assert.equal(s.cuts.get(insulation.u.i)[0][5],3)
 assert.equal(s.aim().u.kind,'osb')
 assert.equal([...s.cuts.keys()].filter(i=>job.units[i].material==='batt').length,1)
 assert(!insulation.u.live)
 Object.assign(s.p,{x:9.45,y:.225,z:6.04,yaw:0,pitch:-.228})
 const hit=s.aim()
 assert(hit.u.bed)
 for(const tool of [1,2]){s.choose(tool);assert(!s.compatible(hit.u))}
 s.choose(0)
 const face=impactWork(hit,v(0,0,-1),false,7)
 const joint=impactWork({...hit,local:hit.local.clone().setY(.036)},v(0,0,-1),false,7)
 assert(joint.joint>face.joint)
 punch(job)
 assert(!hit.u.live)
 assert.equal(s.cuts.get(hit.u.i)[0][5],7)
 for(let n=0;n<4&&!hit.u.live;n++)punch(job)
 advance(job,45)
 assert(hit.u.live)
 assert.equal(job.live.filter(u=>u.bed).length,1)
 job.free()
 console.log(fast?'Fast':'Rapier','plaster, compression, tear, mortar and individual release passed')
}

// Test both diagonals with both motors, including a reversal and a short
// partial cut. Moving the mouse while engaged must leave camera aim stable.
for(const fast of [true,false]){
 for(const tool of [1,2]){
  const j=start(fast),s=j.site
  Object.assign(s.p,{x:5.18,z:3.6,pitch:-.23})
  s.choose(tool)
  const {u}=s.aim(),sign=tool===1?-1:1
  drag(j,sign*75,-36,100)
  const m=s.cuts.get(u.i)[0]
  assert(m[7]===1&&!u.live)
  assert(Math.abs(Math.sin(m[8]))>.28&&Math.abs(Math.sin(m[8]))<.6)
  assert.equal(s.p.yaw,0)
  assert(Math.abs(s.p.motor.slideX)>.05)
  assert.equal(s.p.pitch,-.23)
  drag(j,sign*-160,72,110)
  assert(u.live)
  const op=s.splits[0]
  assert.equal(Math.sign(op.plane.n[0]),-sign)
  j.free()
 }
 const j=start(fast),s=j.site
 Object.assign(s.p,{x:9.45,y:.225,z:6.04,pitch:-.228})
 s.choose(3)
 const {u}=s.aim(),row=u.bed,mass=u.mass
 advance(j,12,['left'])
 assert(!u.live&&s.cuts.get(u.i)[0][5]===7)
 advance(j,52,['left'])
 const op=s.splits[0]
 assert(op?.plane.brick&&j.units[op.base].live&&u.live)
 assert.equal(row.lost,1)
 assert(Math.abs(u.mass+j.units[op.base].mass-mass)<.001)
 assert.equal(j.live.length,2)
 j.free()
 console.log(fast?'Fast':'Rapier','angled drags and SDS brick fracture passed')
}

for(const fast of [true,false]){
 const j=start(fast),s=j.site
 Object.assign(s.p,{x:9.45,y:.225,z:6.04,pitch:-.193})
 s.choose(3)
 const joint=s.aim()
 assert(joint.u.bed&&Math.abs(joint.local.y)>.028)
 advance(j,50,['left'])
 assert(joint.u.live)
 assert.equal(s.splits.length,0)
 assert.equal(j.live.length,1)
 j.free()
 const beam=start(fast)
 Object.assign(beam.site.p,{x:5.18,z:3.54,pitch:-.23})
 beam.site.choose(2)
 drag(beam,110,-140,140)
 assert.equal(beam.site.splits.length,1)
 const {plane}=beam.site.splits[0]
 assert.equal(plane.axis,1)
 assert(Math.abs(plane.n[0])>Math.abs(plane.n[1]))
 beam.free()
 console.log(fast?'Fast':'Rapier','SDS mortar release and steep crosscut passed')
}

for(const fast of [true,false]){
 for(const [tool,yaw,x,z] of [[1,0,5.18,3.6],[2,Math.PI/2,6.193,4.62]]){
  const j=start(fast),s=j.site
  Object.assign(s.p,{x,z,yaw,pitch:-.28})
  s.choose(tool)
  advance(j,18,['left','shift'])
  assert(s.p.guide?.assisted&&s.p.guide.cut)
  advance(j,115,['left','shift'])
  assert.equal(s.splits.length,1)
  j.free()
 }
 const j=start(fast),s=j.site
 Object.assign(s.p,{x:5.18,z:3.6,pitch:-.28})
 s.choose(2)
 const post=s.aim().u
 drag(j,88,0,1)
 advance(j,20,[])
 assert(s.cuts.get(post.i)?.[0][11]>0&&!post.live&&!s.pass)
 j.free()
}
console.log('Guided crosscuts and short swipes passed')

// Leave an actual saw pass unfinished. A blow at the groove should only
// tear through the remaining fibres when the cut is deep and wide enough.
for(const fast of [true,false]){
 for(const [travel,away,snap] of [[0,false,false],[75,true,false],[75,false,true]]){
  const job=start(fast),site=job.site
  Object.assign(site.p,{x:5.18,z:3.60,yaw:0,pitch:-.28})
  site.choose(2)
  const {u}=site.aim(),mass=u.mass
  advance(job,10,['left'])
  drag(job,110,0,52)
  drag(job,-travel,0,43)
  const kerf=site.cuts.get(u.i)[0]
  assert(!u.live&&kerf[5]===4&&kerf[7]>=1)
  const cutY=u.p.y+kerf[1]
  site.choose(0)
  if(away)site.p.pitch=.28
  advance(job,16)
  assert.equal(site.aim()?.u.i,u.i)
  punch(job)
  assert.equal(u.live,snap)
  assert.equal(site.splits.length,Number(snap))
  if(snap){
   const op=site.splits[0],base=job.units[op.base]
   assert(!base.live&&base.links.length)
   assert(Math.abs(u.mass+base.mass-mass)<.001)
   assert(Math.abs(base.p.y+base.s[1]/2-cutY+op.plane.gap)<.003)
   advance(job,160)
   assert(u.p.y<1.25)
  }
  job.free()
 }
 console.log(fast?'Fast':'Rapier','shallow, off-target and deep crosscut follow-up hits passed')
}
