import {Job,init,line} from './physics.mjs'
import {assemble} from './sites.mjs'
import {jobs,loadout,store} from './career.mjs'
import {Site,parked} from './site.mjs'
import source from '../../assets/level.json' with {type:'json'}
import assert from 'node:assert/strict'
await init()
const task=jobs.find(j=>j.id===process.env.CONTRACT)
const data=assemble(source,task?.id)
if(task)data.contract=loadout({owned:store.map(s=>s.id)},task)
const job=new Job(data,process.env.VEHICLE),times=[]
if(task){
 job.mount(job.m.vehicle,parked(job.m.vehicle))
 job.site=new Site(job,data.contract)
 job.site.p.foot=false
}
let m=job.m
if(process.env.FAST)job.useFast()
function run(k,t=1){
 const keys=new Set(k)
 for(let i=0;i<t&&!job.won;i++){
  const now=performance.now()
  job.step({keys})
  if(process.env.SWITCH_AT_WALL&&job.live.length>=10&&!job.fast)job.useFast()
  if(!job.won)times.push(performance.now()-now)
  if(job.tick%30===0){
   // Validate the incremental grade against all original IDs, including the
   // bodies that have gone to sleep since the last upload.
   const blockers=job.units.filter(u=>u.score&&u.height>line)
   assert.equal(job.score.left,blockers.length)
   assert.equal(job.score.height,Math.max(line,...blockers.map(u=>u.height)))
   assert(Math.abs(job.above-job.units.reduce((sum,u)=>sum+u.above,0))<1e-6)
  }
  job.changed.clear();job.fx.length=0
 }
}
function rotate(angle){
 for(let j=0;j<400&&!job.won;j++){
  let predicted=m.turn+(m.right*Math.abs(m.right)-m.left*Math.abs(m.left))/(2*5.4*2.55)
  const err=Math.atan2(Math.sin(angle-predicted),Math.cos(angle-predicted))
  if(Math.abs(err)<.008)break
  run(err>0?'a':'d')
 }
 run('',18)
}
function go(x,z){
 x=Math.max(-8.45,Math.min(18.95,x));z=Math.max(-9.4,Math.min(11.32,z))
 let angle=Math.atan2(m.z-z,x-m.x)
 rotate(angle)
 let n=0
 while(Math.hypot(m.x-x,m.z-z)>(m.right**2+m.left**2)/21.6+.12&&!job.won&&n++<570){
  const yaw=Math.atan2(m.z-z,x-m.x)
  let e=Math.atan2(Math.sin(yaw-m.turn),Math.cos(yaw-m.turn))
  run(Math.abs(e)<.02?'w':e>0?'wa':'wd')
 }
 run('',32)
}
run('',90)
assert.equal(job.live.length,0)
if(task)go(4.6,m.z)
else go(m.vehicle==='dozer'?4.4:1.4,0)
if(!task)assert(job.live.length>0)
console.log('First contact',job.score)
let n=0
for(const z of [-5,-2.85,-.59,1.62,3.85,6.1,8.47]){
 const side=n++%2===0
 go(side?4:18,z);go(side?18:4,z)
 console.log(m.x.toFixed(2),m.z.toFixed(2),job.score.progress,job.score.left,job.live.length,job.live.filter(u=>!u.quiet).length)
}
// Use the survey's highest ID for cleanup passes when the pile settles
// differently. Use the normal track and boom controls.
run('',290)
let prevTop
for(let sweep=0;sweep<10&&!job.won&&job.score.left;sweep++){
 // A board being carried along on a machine cannot settle until unloaded.
 // Exchange the machine at the driveway if two passes track the same board.
 if(!task&&prevTop===job.score.top&&m.vehicle==='excavator'){
  job.mount('dozer');m=job.m
  console.log('Switch to dozer for final cleanup')
  run('',240)
  if(!job.score.left)break
 }
 prevTop=job.score.top
 const {x,z}=job.units[job.score.top].p
 console.log('Survey cleanup',job.units[job.score.top].id,x,z)
 // A track pass near the boundary would push the pile into the fence.
 // Come in from the open side and lower the bucket onto the target instead.
 if(m.vehicle==='excavator'&&(x>17||z>10||z< -8)){
  const angle=Math.atan2(z-1.8,x-9.4)
  const dx=Math.cos(angle),dz=Math.sin(angle)
  go(x-7*dx,z-7*dz)
  rotate(-angle)
  run('k',15)
  go(x-5.9*dx,z-5.9*dz)
  run('i',64)
  run('s',58)
  run('',160)
  continue
 }
 const side=m.x>x?1:-1
 go(x+side*Math.min(4,side>0?18.8-x:x+8),z)
 if(!job.score.left)break
 go(x-side*2,z+.32)
 run('',150)
}
run('',540)
console.log(job.score)
const blocked=job.units.filter(u=>u.score&&u.height>1.104)
console.log(blocked.slice(0,20).map(u=>[u.id,u.live,u.p.toArray().map(n=>+n.toFixed(2)),+u.height.toFixed(2)]))
console.log('fixed',blocked.filter(u=>!u.live).length,'moving',job.live.filter(u=>!u.quiet).length)
times.sort((a,b)=>a-b)
console.log('Steps',times.length,'p95 ms',times[Math.floor(times.length*.95)],'peak ms',times.at(-1))
assert(job.won)
assert.equal(job.stable,180)
if(task)assert(job.score.progress>=task.goal)
else assert(job.units.every(u=>!u.score||u.height<=1.104))
job.free()
