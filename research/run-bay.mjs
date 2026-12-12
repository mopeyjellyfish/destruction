import R from '@dimforge/rapier3d-compat'
import {Wall} from './bay.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const kit=JSON.parse(fs.readFileSync(new URL('../assets/bay.json',import.meta.url)))
await R.init()
const tests=[['rest',0,0,0],['pull',2.845,1.66,1],['strike',2.845,1.66,1],['strike',.75,1.24,1],['strike',3.46,1.63,1],['strike',2.845,2.1,1.2],['strike',2.845,2.1,1.55],['pull',2.845,1.66,1.55],['strike',2.845,1.66,1]]
// Transform each mug centre back to the moving cabinet's rest coordinates.
function offsets(w){
 const cabinet=w.nodes.cabinet
 const {x,y,z}=cabinet.body.translation()
 const {x:a,y:b,z:c,w:q}=cabinet.body.rotation()
 return Array.from({length:6},(_,i)=>{
  const mug=w.nodes['cup'+i],v=mug.body.translation()
  const X=v.x-x,Y=v.y-y,Z=v.z-z
  const dx=2*(c*Y-b*Z),dy=2*(a*Z-c*X),dz=2*(b*X-a*Y)
  const local=[X+q*dx+c*dy-b*dz,Y+q*dy+a*dz-c*dx,Z+q*dz+b*dx-a*dy]
  return +Math.hypot(...local.map((value,i)=>value+cabinet.center[i]-mug.center[i])).toFixed(3)
 })
}
const runs=[],poses={}
const frames={1:['peel',55],2:['punch',20],3:['shatter',14],5:['spill',21]}
for(const [mode,x,y,power] of tests){
 const w=new Wall(R,kit)
 if(mode!=='rest')w.fire(mode,x,y,power)
 let first=null,peak=0
 const steps=mode==='rest'?3600:240
 const history=[],mugOffset={}
 for(let i=0;i<steps;i++){
  w.step()
  if(w.nodes.cabinet.live&&[21,240].includes(i+1))mugOffset[i+1]=offsets(w)
  if(frames[runs.length]?.[1]===i+1){
   poses[frames[runs.length][0]]=Object.fromEntries(w.detached.map(u=>{
    const {x,y,z}=u.body.translation(),q=u.body.rotation()
    return [u.id,[u.center,[x,y,z],[q.x,q.y,q.z,q.w]]]
   }))
  }
  if(first===null&&w.detached.length)first=i+1
  if(i%30===29&&mode!=='rest')history.push(w.detached.length)
  for(const u of w.detached){
   const t=u.body.translation(),v=u.body.linvel()
   assert(Number.isFinite(t.x+t.y+t.z+v.x+v.y+v.z)&&t.y>-.6,'invalid position '+u.id+' '+JSON.stringify(t))
   peak=Math.max(peak,Math.hypot(v.x,v.y,v.z))
   assert(u.mass>0)
  }
 }
 const result={mode,x,y,power,steps,first,history,mugOffset,peak:+peak.toFixed(2),...w.stats()}
 console.log(JSON.stringify(result))
 runs.push(result);w.free()
}
assert.equal(runs[0].released,0)
assert(runs[1].first>runs[2].first)
assert.deepEqual(runs[2],runs.at(-1))
assert.equal(runs[1].byKind.stud,undefined)
assert(runs[2].byKind.stud>0)
assert.equal(runs[5].byKind.cup,6)
assert(runs[5].mugOffset[21].every(x=>x>.05))
assert.equal(runs[5].byKind.cabinet,1)
assert(runs[3].byKind.glass>=10)
assert.notDeepEqual(runs[2].byKind,runs[4].byKind)
assert.equal(Object.values(kit.nodes).filter(u=>u.kind==='cup').length,6)
for(const u of Object.values(kit.nodes))assert(u.links.every(id=>id in kit.nodes))
fs.writeFileSync(new URL('poses.json',import.meta.url),JSON.stringify(poses)+'\n')
fs.writeFileSync(new URL('bay-results.json',import.meta.url),JSON.stringify(runs,null,2)+'\n')
