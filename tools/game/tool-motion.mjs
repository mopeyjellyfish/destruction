import {clamp,v} from './machine.mjs'
import {dt} from './clock.mjs'

// Angles, angular velocity and engine run-up live on the fixed clock. The
// renderer only interpolates state. Releasing the mouse cannot cancel inertia.
export const windTicks=9,strokeAngle=.98
export const headMass=4
export function motor(){
 return {gait:0,landing:0,glanceX:0,glanceY:0,give:0,slideX:0,slideY:0,yaw:0,pitch:0,turn:0,lift:0,lean:0,heave:0,speed:0,angle:-strokeAngle,old:-strokeAngle,
  age:-1,roll:0,rollSpeed:0,autoRoll:0,holdRoll:0,bite:0,phase:0,power:0,feed:0,load:0,travel:0,stroke:0,closing:0,extension:1,through:0,entry:1,depth:0,hitSpeed:0,
  charge:0,slam:0}
}
export function carry(p,dx,dy,strafe,vertical){
 const m=p.motor
 const spring=p.tool?25:19
 // Yaw and pitch are relative to the eye. An abrupt turn leaves the tool
 // behind until the damped grip catches up. Bound lag for rapid mouse flicks.
 for(const [pos,vel,turn] of [['yaw','turn',dx],['pitch','lift',dy]]){
  m[pos]=clamp(m[pos]+turn,-.31,.31)
  m[vel]-=(spring*spring*m[pos]+1.48*spring*m[vel])*dt
  m[pos]+=m[vel]*dt
 }
 m.lean+=(clamp(strafe*.022+m.turn*.041,-.185,.185)-m.lean)*.21
 m.heave+=(clamp(vertical*.013,-.041,.041)-m.heave)*.22
}
// The normal points out of the face. Project it onto the screen so a
// glancing blow skates along that face. Never move the point of impact.
const normal=v()
export function contactResponse(p,hit,mat,opened){
 const {u,side}=hit,m=p.motor
 const strength=clamp(m.hitSpeed/7,0,1)
 const travel=opened?.102:u.live?.053:mat.travel*(hit.backed?.45:1)
 m.give=travel*strength
 normal.setScalar(0).setComponent(Math.abs(side)-1,Math.sign(side)).applyQuaternion(u.q)
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const drag=strength*(opened?.009:.028+.078*mat.bounce)
 m.glanceX=drag*(normal.x*s+normal.z*c)
 m.glanceY=drag*(normal.y*Math.cos(p.pitch)+(normal.z*s-normal.x*c)*Math.sin(p.pitch))
}
export function swingStep(p,hit,strike,rim,powerKey=false){
 const m=p.motor
 m.old=m.angle
 if(!p.swing){
  if(powerKey){
   m.charge=Math.min(1,(m.charge||0)+dt*1.95)
   m.angle=m.old=-strokeAngle*(1+m.charge*.48)
   return
  }
  const releaseSlam=(m.charge||0)>=.14
  if(!releaseSlam&&!p.running&&!p.queued){
   m.charge=0
   return
  }
  p.queued=false
  p.kick=0;p.connected=false
  m.glanceX=m.glanceY=m.give=0
  m.slam=releaseSlam?.45+m.charge*.95:0
  m.charge=0
  m.age=-1;m.angle=m.old=-strokeAngle*(m.slam?1.32:1);m.speed=0
 }
 p.swing++
 if(m.age<0){
  // Settle reach during wind-up, then track the actual surface through
  // the accelerating stroke. A last-moment miss continues past the target.
  if(p.swing===1)p.contact=p.distance
  else p.contact+=(p.distance-p.contact)*(m.angle>-.25?1:.55)
  const wind=m.slam?4:windTicks
  if(p.swing<=wind)return
  // Effective two-hand pivot. Integrate torque and gravity at two substeps
  // per tick. A shortened stroke has less leverage against a nearby wall.
  const r=clamp(.46+.3*p.contact,.52,.85)
  const inertia=headMass*r*r+.13
  const step=dt*.5
  const driveTorque=m.slam?122*(1+m.slam*.88):122
  for(let i=0;i<2;i++){
   const torque=driveTorque+headMass*9.81*r*Math.cos(m.angle+.37)-.87*m.speed
   const a=torque/inertia
   const next=m.angle+m.speed*step+.5*a*step*step
   if(next<0){m.angle=next;m.speed+=a*step;continue}
   // Resolve the exact crossing of the contact plane, not a frame number.
   m.speed=Math.sqrt(m.speed*m.speed-2*a*m.angle)
   const speedCap=m.slam?15.2:10.2
   m.hitSpeed=clamp(m.speed*r*clamp(.52+.48*p.contact,.61,1)+m.closing,0,speedCap)
   if(!hit&&rim){
    hit=rim()
    if(hit){p.distance=hit.distance;m.hitSpeed*=.8}
   }
   m.angle=0;m.age=0;p.connected=!!hit;p.contact=p.distance
   strike(hit)
   m.recover=hit?(m.slam?32:28)-Math.round(p.kick*5):29
   // Residual speed drives follow-through. Hard contact reverses it.
   m.speed*=hit?.23+2.7*m.give-p.kick*1.13:.88
   return
  }
 }else{
  m.age++
  const follow=p.connected?.068+1.9*m.give-p.kick*.23:.73
  const a=95*(follow-m.angle)-14.4*m.speed
  m.speed+=a*dt
  m.angle+=m.speed*dt
  if(m.age>=(m.recover??29)){p.swing=0;m.slam=0;m.old=m.angle=-strokeAngle;m.age=-1;m.speed=0}
 }
}
// Only switch planes on the side of an upright member. Sheets and
// horizontal courses keep the upright blade. The door's narrow inserts
// follow their long grain, while the main leaf keeps manual control.
const width=v()
function uprightRoll(p,hit){
 const {u,side}=hit
 if(u.fitting||!['stud','timber','sash','trim'].includes(u.kind)||
    (u.grainAxis!==1&&u.s[1]<1.6*Math.max(u.s[0],u.s[2]))||Math.abs(side)===2)return 0
 // Project the face's width into the camera plane. A horizontal cut in
 // the timber can look slightly sloped when viewed from above and aside.
 width.setScalar(0).setComponent(Math.abs(side)===1?2:0,1).applyQuaternion(u.q)
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const right=width.x*s+width.z*c
 const up=width.y*Math.cos(p.pitch)+(width.z*s-width.x*c)*Math.sin(p.pitch)
 return 1+Math.atan2(up*Math.sign(right),Math.abs(right))/(Math.PI*.5)
}
export function sawStep(p,hit,compatible,override,material){
 const m=p.motor,chain=p.tool===2
 // Once the far face clears, do not chase the background with the arm.
 // Keep the entry fixed until the blade has backed out of the slot.
 const feed=m.through>0?1:p.running?(hit?1:.28):0
 m.feed+=(feed-m.feed)*(feed>m.feed?.23:.16)
 // Ease into the cut with both wrists. Lift out before changing planes.
 // Keep the last alignment over a small gap or through a completed slot.
 if(m.through>0){
  m.through--
  m.extension=m.entry
  if(m.through<12)m.bite*=.71
  m.load*=.75
 }
 if(hit&&!m.through){
  m.autoRoll=compatible&&hit.u?uprightRoll(p,hit):0
  m.holdRoll=9
 }else if(m.holdRoll>0){if(!p.running)m.holdRoll--}
 else m.autoRoll=0
 const desired=hit?.roll??(override?(m.autoRoll?0:1):m.autoRoll)
 const rate=chain?24:31
 m.rollSpeed+=(rate*rate*(desired-m.roll)-1.68*rate*m.rollSpeed)*dt
 m.roll=clamp(m.roll+m.rollSpeed*dt,0,2)
 const engaged=Math.abs(desired-m.roll)<.035
 if(engaged){m.roll=desired;m.rollSpeed=0}
 else if(p.burst&&hit&&compatible)p.burst=Math.max(p.burst,8)
 const contact=hit&&p.running&&m.feed>.74&&engaged&&!m.through
 if(hit?.pass&&!hit.pass.tangent)m.depth=0
 if(!m.through)m.bite+=((contact&&compatible?m.depth:0)-m.bite)*(engaged?.21:.52)
 // The same work rates that drive the kerf govern motor bog and hand
 // vibration. A deep cut loads more teeth than the first touch.
 const rateInMaterial=chain?material?.chain:material?.recip
 const resistance=rateInMaterial?clamp((chain?1.30:.74)/rateInMaterial,.27,.91):.69
 const load=clamp(resistance+.12*clamp(m.bite/.14,0,1),0,1)
 m.load+=((contact?(compatible?load:1):0)-m.load)*.24
 const target=p.running?1-m.load*(chain?.28:.205):0
 m.power+=(target-m.power)*(p.running?(chain?.134:.26):chain?.086:.15)
 if(m.power<.001)m.power=0
 // Chain travels in metres, crank phase in radians.
 m.travel=(m.travel+dt*m.power*13.2)%128
 m.stroke=(m.stroke+dt*m.power*2*Math.PI*27)%(Math.PI*2)
 if(!m.through){
  const target=hit?p.distance:Math.min(p.distance,m.extension+.024)
  m.extension+=(target-m.extension)*(contact?.68:.31)
 }
 m.phase=(m.phase+dt*m.power*(chain?5.34:7.6))%(Math.PI*2)
 return contact&&m.power>.38
}

// Only sample continuous pose channels. Keep mouse aim, contacts, player
// commands and the queued swing on the current simulation tick.
const bodyFields=['x','y','z','pace','draw']
const handFields=['slideX','slideY','lean','heave','gait','landing','yaw','pitch','roll','rollSpeed','extension','load','power','feed','bite','charge']
function cycle(a,b,t,period){
 return a+(b-a+(b<a?period:0))*t
}
export function poseSampler(){
 const pose={},motion={}
 return (a,b,t)=>{
  if(!a?.foot||!b?.foot||a.tool!==b.tool||t>=1||b.tool>=4)return b
  Object.assign(pose,b)
  pose.motor=Object.assign(motion,b.motor)
  for(const k of bodyFields)pose[k]=a[k]+(b[k]-a[k])*t
  const x=a.motor,y=b.motor
  for(const k of handFields)motion[k]=x[k]+(y[k]-x[k])*t
  motion.phase=cycle(x.phase,y.phase,t,b.tool===3?3:Math.PI*2)
  motion.travel=cycle(x.travel,y.travel,t,128)
  motion.stroke=cycle(x.stroke,y.stroke,t,Math.PI*2)
  return pose
 }
}
