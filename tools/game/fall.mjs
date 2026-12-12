import {v,quat,clamp} from './machine.mjs'
import {dt} from './clock.mjs'
import {pose} from './contacts.mjs'

// Effective fracture work per building section, in game joules. A falling
// object can spend only its closing kinetic energy, even across many layers.
const fracture={glass:22,wrap:18,batt:36,gypsum:77,siding:155,osb:246,deck:361,
 sash:226,trim:101,stud:418,plate:638,rafter:572,timber:492,brick:990}
export function impactWorkOn(job,target,energy,velocity){
 const cost=target.bed?141:fracture[target.kind]??285
 if(target.live||energy<6)return 0
 const used=Math.min(cost*(1-target.wear),energy)
 target.wear+=used/cost
 if(target.wear>=.99999)job.release(target,velocity)
 return used
}

const up=v(0,1,0)
export function makeTip(u,direction,edge,saved){
 const dir=v(direction.x,0,direction.z).normalize()
 if(!dir.lengthSq())dir.set(1,0,0)
 const axis=v().crossVectors(up,dir)
 const center=u.s[1]*.5,h=u.s[1]
 const pivot=u.p.clone().addScaledVector(up,-center).addScaledVector(dir,edge)
 const offset=u.p.clone().sub(pivot)
 const angle=saved?.angle??0,rotation=quat().setFromAxisAngle(axis,-angle)
 if(saved)pivot.copy(u.p).sub(offset.clone().applyQuaternion(quat().setFromAxisAngle(axis,angle)))
 return {dir,axis,edge,center,pivot,offset,angle,base:rotation.multiply(u.q),
  speed:saved?.speed??(u.tree?.145:clamp(.73/h,.35,1.45)),
  inertia:u.mass*(h*h/3+edge*edge),touched:new Set()}
}
export function tickTip(job,u,t){
 const {axis,center,inertia}=t
 // Gravity about the last supporting edge. The crown leans into the
 // opening as the remaining fibres bend. A cut post tips from the push.
 const arm=center*Math.sin(t.angle)+(u.tree?.11:-t.edge)*Math.cos(t.angle)
 const torque=u.mass*9.81*arm
 t.speed=Math.max(.12,t.speed+(torque/inertia-.058*t.speed)*dt)
 t.angle+=t.speed*dt
 const q=quat().setFromAxisAngle(axis,t.angle)
 u.p.copy(t.offset).applyQuaternion(q).add(t.pivot)
 u.q.copy(q).multiply(t.base)
 pose(u.box,u.p,u.q)
 if(u.tree)strikeCrown(job,u,t)
 job.updatePose(u)
 return t.angle>=(u.tree?.64:.54)
}

// Approximate the bole and first forks with contact samples. At 60 Hz
// their spacing and diameter overlap between adjacent angular positions.
const point=v(),vel=v(),arm=v(),local=v(),inverse=quat()
export function freeCrown(job,u,t){
 // The hinge has torn. Follow the rigid body's actual spin and velocity.
 const lin=v().copy(u.body.linvel()),spin=v().copy(u.body.angvel())
 if(lin.lengthSq()+spin.lengthSq()<.45)return
 const fraction=strikeCrown(job,u,t,lin,spin)
 if(fraction<1){
  u.body.setLinvel(lin.multiplyScalar(fraction),true)
  u.body.setAngvel(spin.multiplyScalar(fraction),true)
 }
}
function strikeCrown(job,u,t,lin,spin){
 const h=u.s[1],dir=t.dir
 let energy=lin?.5*u.mass*lin.lengthSq()+.125*t.inertia*spin.lengthSq():.5*t.inertia*t.speed*t.speed
 if(energy<55)return 1
 const before=energy
 // Broad phase along the fall corridor. No need to retest the street or
 // every brick in the chimney for each of the individual limb samples.
 if(!t.targets)t.targets=job.units.filter(o=>!o.live&&o.model!=='maple'&&
  Math.abs((o.p.x-t.pivot.x)*dir.z-(o.p.z-t.pivot.z)*dir.x)<2.5+o.box.x+o.box.z&&
  o.p.distanceToSquared(t.pivot)<(h+3)**2)
 const contact=(along,across,forward,r,massFraction)=>{
  point.set(dir.z*across+dir.x*forward,along-h/2,-dir.x*across+dir.z*forward).applyQuaternion(u.q).add(u.p)
  arm.copy(point).sub(lin?u.p:t.pivot)
  if(lin)vel.crossVectors(spin,arm).add(lin)
  else vel.crossVectors(t.axis,arm).multiplyScalar(t.speed)
  const localEnergy=.5*u.mass*massFraction*vel.lengthSq()
  if(localEnergy<8)return
  for(const other of t.targets){
   if(other.live)continue
   if(Math.abs(point.x-other.p.x)>other.box.x+r||Math.abs(point.z-other.p.z)>other.box.z+r||Math.abs(point.y-other.p.y)>other.box.y+r)continue
   if(t.touched.has(other.i))continue
   local.copy(point).sub(other.p).applyQuaternion(inverse.copy(other.q).invert())
   const s=other.s
   const dx=Math.max(0,Math.abs(local.x)-s[0]/2),dy=Math.max(0,Math.abs(local.y)-s[1]/2),dz=Math.max(0,Math.abs(local.z)-s[2]/2)
   if(dx*dx+dy*dy+dz*dz>r*r)continue
   t.touched.add(other.i)
   energy-=impactWorkOn(job,other,Math.min(localEnergy,energy*.42),vel)
  }
 }
 for(let y=.35;y<h+.15;y+=.24)contact(y,0,0,.156,.18)
 for(const sign of [-1,1]){
  for(let i=1;i<=5;i++)contact(h*.48+.38*i,sign*i*.28,.28*i,.245,.034)
  for(let i=1;i<=4;i++)contact(h*.79+.32*i,sign*i*.32,.16*i,.24,.022)
 }
 if(energy<before){
  if(!lin)t.speed*=Math.sqrt(energy/before)
  job.resolve()
 }
 return Math.sqrt(energy/before)
}
