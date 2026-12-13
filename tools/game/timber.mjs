import {v,clamp,floorHeight} from './machine.mjs'
import {headMass} from './tool-motion.mjs'

// Project surviving connections onto the grain. A sheathing nail is not
// a bearing. The two end seats have much more influence on the rebound.
export function timberMount(job,hit,direction){
 const {u,local}=hit
 const k=u.grainAxis??u.s.indexOf(Math.max(...u.s)),length=u.s[k]
 const grain=v().setComponent(k,1).applyQuaternion(u.q)
 const nearFloor=u.p.y-Math.abs(grain.y)*length*.5<floorHeight(u.p.x,u.p.z)+.06
 let low=nearFloor&&grain.y>.7,high=nearFloor&&grain.y<-.7
 function bearing(other){
  if(other.live||other.light)return
  const offset=(other.p.x-u.p.x)*grain.x+(other.p.y-u.p.y)*grain.y+(other.p.z-u.p.z)*grain.z
  if(offset<-.23*length)low=true
  if(offset>.23*length)high=true
 }
 for(const i of u.links)bearing(job.units[i])
 for(const other of u.children)bearing(other)
 const along=clamp(local.getComponent(k)/length,-.5,.5)
 const cross=direction.clone().addScaledVector(grain,-direction.dot(grain))
 const span=low&&high?1-4*along*along:low?.5+along:high?.5-along:.65
 const transverse=cross.length()
 const width=u.s[(k+1)%3],depth=u.s[(k+2)%3]
 const compliance=clamp(.14/Math.max(.04,Math.sqrt(width*depth)),.45,1.42)
 const travel=(.006+.033*span)*(low&&high?.75:1.28)*compliance*(1+1.3*u.wear)
 const pivot=low!==high?(low?-.5:.5):0
 return {span,travel,transverse,cross,grain,length,pivot,along,
  // Loads parallel to the grain already have reduced joint work.
  fatigue:1+transverse*(low&&high?.14+.22*(1-span):.08+.48*span)}
}

// Apply a contact impulse, including the rotational resistance felt at
// the struck point. A light free end can escape before taking a deep dent.
export function knockTimber(job,hit,direction,speed){
 const {u,point,side}=hit,body=u.body
 const normal=v().setComponent(Math.abs(side)-1,-Math.sign(side)).applyQuaternion(u.q)
 const arm=point.clone().sub(u.p)
 const velocity=v().crossVectors(body.angvel(),arm).add(body.linvel())
 const closing=speed*direction.dot(normal)-velocity.dot(normal)
 if(closing<=0)return 0
 const lever=arm.cross(normal)
 const spin=lever.clone().applyQuaternion(u.q.clone().invert())
 // Use the collider half extents in both engines. These are slightly
 // inset from the rendered mesh so adjacent boards do not start touching.
 const [x,y,z]=u.box.half
 spin.x*=3/(u.mass*(y*y+z*z))
 spin.y*=3/(u.mass*(x*x+z*z))
 spin.z*=3/(u.mass*(x*x+y*y))
 spin.applyQuaternion(u.q)
 const mobility=1/u.mass+spin.dot(lever)
 const share=1/(1+headMass*mobility)
 const impulse=Math.min(1.16*closing*headMass*share,u.mass*4.2,9/Math.max(.001,spin.length()))
 if(job.fast){
  job.fast.wake(u)
  u.motion.velocity.addScaledVector(normal,impulse/u.mass)
  u.motion.spin.addScaledVector(spin,impulse)
 }else body.applyImpulseAtPoint(normal.multiplyScalar(impulse),point,true)
 return share
}
