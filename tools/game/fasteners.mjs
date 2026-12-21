import {v,quat,clamp} from './machine.mjs'
import {dt} from './clock.mjs'

// A liberated section may retain a nail line between adjacent members.
// Each pair has a pivot on the seam, free rotation, limited slip and pull-out.
// Values are gameplay approximations for a surviving group of fasteners.
const slip={deck:.115,osb:.105,gypsum:.036,siding:.065,wrap:.083,rafter:.15,timber:.127,stud:.125,plate:.122,trim:.045}
const local=(u,p)=>p.clone().sub(u.p).applyQuaternion(u.q.clone().invert())
function closest(u,p){
 const offset=local(u,p),s=u.s
 offset.x=clamp(offset.x,-s[0]/2,s[0]/2)
 offset.y=clamp(offset.y,-s[1]/2,s[1]/2)
 offset.z=clamp(offset.z,-s[2]/2,s[2]/2)
 return offset.applyQuaternion(u.q).add(u.p)
}
export function tie(job,u){
 if(!slip[u.kind]||job.restoring)return
 for(const i of u.links){
  const p=job.units[i]
  if(!p.live||p.flat||job.tick-p.since>5||!slip[p.kind])continue
  const a=closest(p,u.p),b=closest(u,a)
  if(a.distanceToSquared(b)>.0144)continue
  a.lerp(b,.5)
  job.ties.add({p,u,r:local(p,a),s:local(u,a),limit:slip[u.kind]*(.84+.36*u.seed),wear:0})
  break
 }
}
const r=v(),s=v(),rel=v(),dv=v(),impulse=v(),spin=v(),torque=v(),point=v(),inverse=quat()
function apply(job,u,arm,direction){
 if(!job.fast){
  u.body.applyImpulseAtPoint(point.copy(impulse).multiplyScalar(direction),torque.copy(u.p).add(arm),true)
  return
 }
 u.motion.velocity.addScaledVector(impulse,direction/u.mass)
 torque.crossVectors(arm,impulse).applyQuaternion(inverse.copy(u.q).invert())
 const [x,y,z]=u.s
 torque.x*=12/(u.mass*(y*y+z*z))
 torque.y*=12/(u.mass*(x*x+z*z))
 torque.z*=12/(u.mass*(x*x+y*y))
 u.motion.spin.addScaledVector(torque.applyQuaternion(u.q),direction)
}
export function constrain(job){
 for(const bond of job.ties){
  const {p,u,limit}=bond
  if(p.flat||u.flat||p.quiet||u.quiet){job.ties.delete(bond);continue}
  r.copy(bond.r).applyQuaternion(p.q);s.copy(bond.s).applyQuaternion(u.q)
  rel.copy(u.p).add(s).sub(p.p).sub(r)
  const strain=rel.length()/limit
  bond.wear+=Math.max(0,strain-.18)*dt*3.4
  if(strain+bond.wear>=1){
   if(job.fx.length<22){
    const mx=(p.p.x+r.x+u.p.x+s.x)*.5,my=(p.p.y+r.y+u.p.y+s.y)*.5,mz=(p.p.z+r.z+u.p.z+s.z)*.5
    job.fx.push(['snap',mx,my,mz,clamp(strain,.5,1.4),u.kind==='brick'||u.kind==='ceramic'?'stone':'wood'])
   }
   job.ties.delete(bond);continue
  }
  dv.copy(u.body.linvel()).sub(p.body.linvel())
  dv.add(spin.copy(u.body.angvel()).cross(s)).sub(spin.copy(p.body.angvel()).cross(r))
  // One compliant impulse per 60 Hz tick. Limit the kick at a torn panel.
  const mass=p.mass*u.mass/(p.mass+u.mass)
  impulse.copy(rel).multiplyScalar(4.6).addScaledVector(dv,.145).multiplyScalar(mass).clampLength(0,8)
  apply(job,p,r,1);apply(job,u,s,-1)
 }
}
