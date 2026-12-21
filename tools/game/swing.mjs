import * as T from 'three'
import {v,clamp} from './machine.mjs'
import {windTicks,strokeAngle} from './tool-motion.mjs'
const mix=T.MathUtils.lerp,curve=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const axis=v(0,1,0),forward=v(0,0,1),face=v(.129,.526,0)
const horizontal=v(1,0,0),direction=v(),cuff=v(),shoulder=v(),d=v(),pole=v(),elbow=v()
function bone(mesh,root,tip,length){
 const dir=direction.subVectors(tip,root)
 mesh.position.copy(root)
 mesh.scale.y=dir.length()/length
 mesh.quaternion.setFromUnitVectors(axis,dir.normalize())
}
// Elbow lies on the intersection of two spheres. Bend away from the ribcage.
// At full reach the shoulder follows the grip before the fabric stretches.
function sleeve(arm,wrist,extension){
 const {sign:s,hand,fore,upper}=arm
 cuff.set(-.095,-.013,s*.055).applyQuaternion(hand.quaternion).add(hand.position).applyQuaternion(wrist.quaternion).add(wrist.position)
 shoulder.set(s*(.206+.017*extension),-.226+extension*.037,.073-extension*(s<0?.126:.081))
 if(arm.external)shoulder.applyAxisAngle(horizontal,-arm.holder.rotation.x)
 d.subVectors(cuff,shoulder)
 const len=Math.max(.001,d.length())
 d.multiplyScalar(1/len)
 if(len>.661)shoulder.addScaledVector(d,(len-.661)*.78)
 const distance=Math.max(.001,shoulder.distanceTo(cuff))
 const along=(.34**2-.321**2+distance**2)/(2*distance)
 // Allow the elbow to follow wrist pronation on the wrap handle.
 pole.set(s*(.79+.25*extension),-1,.14).addScaledVector(direction.set(0,0,s).applyQuaternion(hand.quaternion).applyQuaternion(wrist.quaternion),.32)
 pole.addScaledVector(d,-d.dot(pole)).normalize()
 elbow.copy(shoulder).addScaledVector(d,along).addScaledVector(pole,Math.sqrt(Math.max(.0006,.34**2-along**2)))
 bone(upper,shoulder,elbow,.338);bone(fore,elbow,cuff,.317)
}
export function handTools(holder,wrist,assets,external=false){
 const arms=[-1,1].map(sign=>{
  const hand=sign<0?assets.lead:assets.rear,fore=assets.sleeve.clone(),upper=assets.bicep.clone()
  holder.add(fore,upper);wrist.add(hand)
  return {hand,fore,upper,sign,external,holder}
 })
 const euler=new T.Euler(),right=v(1,0,0),contact=v(),q=new T.Quaternion(),rot=new T.Quaternion()
 const links=new T.InstancedMesh(assets.chainLink.geometry,assets.chainLink.material,65)
 wrist.add(links)
 const matrix=new T.Matrix4(),plane=new T.Quaternion(),tip=v(),tipOffset=v(),rollAxis=v(0,0,1)
 // Guide bar is a racetrack, with links returning on the underside.
 const run=.444,r=.058,arc=Math.PI*r,path=2*(run+arc)
 let lastTravel=-1
 function chain(distance){
  for(let i=0;i<links.count;i++){
   const at=(i/links.count*path+distance)%path
   const x=at<run?.234+at:at<run+arc?.678:at<2*run+arc?.678-(at-run-arc):.234
   const a=at<run?0:at<run+arc?(at-run)/r:at<2*run+arc?Math.PI:Math.PI+(at-2*run-arc)/r
   links.setMatrixAt(i,matrix.makeRotationZ(-a).setPosition(x+r*Math.sin(a),.033+r*Math.cos(a),0))
  }
  links.instanceMatrix.needsUpdate=true
 }
 return (p,t,sway,bob,alpha)=>{
  const m=p.motor
  links.visible=p.tool===2
  const remote=p.tool>=4
  arms[0].hand.visible=arms[0].fore.visible=arms[0].upper.visible=!remote
  if(remote){
   const kick=Math.sin((p.cast||0)*Math.PI)
   wrist.position.set(.242+sway,-.261+bob-.022*kick,-.51+.044*kick)
   wrist.rotation.set(-.26-.13*kick,-.32,-.095+.034*kick,'YXZ')
   arms[1].hand.position.set(0,-.017,0)
   arms[1].hand.rotation.set(0,1.37,0)
   sleeve(arms[1],wrist,.12)
   return
  }
  if(p.tool===3){
   const f=curve(m.feed,0,1),strike=Math.cos(m.phase*2*Math.PI/3)
   const pulse=strike*m.load,depth=mix(1.07,m.extension,f)
   const tilt=Math.max(.36-.09*f,Math.acos(clamp((depth-.17)/.71,0,1)))
   wrist.quaternion.setFromEuler(euler.set(0,Math.PI/2+.46-.2*f,tilt+.004*pulse,'YXZ'))
   tip.set((.09+sway)*(1-f)+.0017*pulse,(-.126+bob)*(1-f)+.002*pulse,-depth+.006*pulse)
   assets.chisel.position.x=.012*pulse
   tipOffset.set(.71,.034,0)
   wrist.position.copy(tip).sub(tipOffset.applyQuaternion(wrist.quaternion))
   arms[1].hand.position.set(-.166,-.04,0)
   arms[1].hand.rotation.set(0,0,-.15)
   arms[0].hand.position.set(.26,.034,-.146)
   arms[0].hand.rotation.set(-Math.PI/2,0,0)
   for(const arm of arms)sleeve(arm,wrist,f)
   return
  }
  if(p.tool){
   const recip=p.tool===1,f=curve(m.feed,0,1),grip=Math.min(1,m.roll),roll=m.roll*Math.PI*.5
   const strain=m.power*m.load,rock=Math.sin(m.phase)*strain
   const crank=Math.sin(m.stroke),vibration=recip?crank:Math.sin(m.travel*68)
   const shake=m.power*(.0009+.0023*m.load)*vibration
   // Form the blade plane about the sight line. Pitch the guide bar WITHIN
   // that plane so the cutting edge, not the side of the motor, bears down.
   const lifted=clamp(Math.abs(m.rollSpeed)*.13,0,1)
   const press=clamp(m.bite/(recip?.14:.21),0,1)
   const tipX=recip?.62:.735
   const carry=tipX+.414
   const depth=mix(carry,m.extension,f)
   // Swing the rear handle outward in tight quarters. The moving tooth
   // meets the picked entry point at any reach, including near a wall.
   const clearance=Math.acos(clamp((depth-.19)/tipX,0,1))
   const tilt=Math.max(clearance,(recip?.17:.206)+f*(recip?.24:.28)+.115*press+.046*rock+.06*lifted)+shake
   const inset=clamp(m.bite/Math.max(.45,Math.cos(tilt)),0,recip?.207:.39)
   plane.setFromAxisAngle(rollAxis,roll)
   q.setFromEuler(euler.set(0,Math.PI/2,tilt,'YXZ'))
   wrist.quaternion.copy(plane.multiply(q))
   // Yaw the whole carry pose in camera space after rolling. This keeps
   // the handle below the sight line even with the bar turned sideways.
   rot.setFromAxisAngle(axis,(recip?.39:.48)*(1-f)*(1-.76*grip))
   wrist.quaternion.premultiply(rot)
   // Drop the rear housing below the cut as the blade turns broadside.
   // Rotate around the engaged tooth so the kerf stays under the sight.
   rot.setFromAxisAngle(right,grip*(.054+.097*f)+.017*m.load)
   wrist.quaternion.premultiply(rot)
   tip.set((.009+sway)*(1-f)+m.slideX*f,(-.089-.038*grip+bob)*(1-f)+shake+m.slideY*f,-depth+.038*lifted)
   tipOffset.set(tipX-inset,recip?.026:.033-Math.min(.057,inset*.81),0)
   wrist.position.copy(tip).sub(tipOffset.applyQuaternion(wrist.quaternion))
   wrist.position.z+=shake-(recip?.003:0)*crank*m.power
   assets.recipBlade.position.x=.0152*crank
   if(!recip&&m.travel!==lastTravel){chain(m.travel);lastTravel=m.travel}
   arms[1].hand.position.set(-.154,-.046,0)
   arms[1].hand.rotation.set(0,0,-.22)
   // The leading palm slides into the load on the rubber boot and
   // turns around the wrap handle as the chain rolls onto its side.
   const wrap=curve(grip,.06,.98),corner=curve(wrap,.27,.66)
   const up=curve(wrap,0,.4),across=curve(wrap,.48,1)
   if(recip)arms[0].hand.position.set(.253+.017*f,.042,-.009)
   else arms[0].hand.position.set(.105-.015*up-.02*corner,.088+.086*up+.027*corner,-.138+.025*corner+.086*across)
   arms[0].hand.rotation.set(recip?0:-Math.PI*.5*corner,recip?.19-.44*grip:0,recip?Math.PI/2:-.174*(1-corner))
   for(const arm of arms)sleeve(arm,wrist,f)
   return
  }
  const charge=m.charge||0
  const w=p.swing?Math.max(0,p.swing-1+alpha):0
  const back=charge>0?curve(charge,0,.28):curve(w,0,m.slam?4:windTicks)
  const angle=charge>0?-strokeAngle*(1+charge*.12):mix(m.old,m.angle,m.age===0?1:alpha)
  const progress=clamp(1+angle/strokeAngle,0,1)
  const recovery=charge>0?0:curve(m.age-1+alpha,6,(m.recover??29)-1)
  const stroke=back*(1-recovery),wind=stroke*(1-progress),swing=stroke*progress
  const relax=1-stroke
  const depth=Math.max(.68,p.contact??1)
  const sine=Math.sin(angle)
  const forwardTravel=clamp((depth-.655)/Math.sin(strokeAngle),.04,.99)
  const quiver=charge>.2?Math.sin(t*.058)*charge*.0045:0
  // A moving grip and rotating haft trace an arc. Keep the Power Slam wind-up
  // cocked wide & high to the right so the sleeve never crowds the camera!
  const restX=.374+sway
  const restY=.059+bob
  const restZ=-.845+bob*.4
  const age=Math.max(0,m.age-1+alpha)
  const spring=p.kick*Math.sin(age*1.29)*Math.exp(-age*.31)
  const deflect=curve(age,0,6)*stroke
  const scoop=Math.sin(recovery*Math.PI)
  contact.set(restX*relax-.376*sine*stroke+.084*scoop+.014*spring+m.glanceX*deflect+.11*charge+quiver,
   restY*relax+(-.24*sine+.062*(1-Math.cos(angle)))*stroke-.084*scoop+m.glanceY*deflect+.04*charge+quiver*.6,
   restZ*relax-(depth+forwardTravel*sine)*stroke+.092*scoop+.025*spring-m.give*deflect-.06*charge)
  const pitch=-.59*relax-(.014+.14*charge)*wind-swing*clamp(.13+.69*(depth-.36),.1,.87)-Math.max(0,angle)*.45*stroke+.09*scoop
  const yaw=.84*relax+(1.16+.08*charge)*wind+1.57*swing+.22*scoop-.86*m.glanceX*deflect
  const roll=.315*relax+(.144-.08*charge)*wind+.45*swing+m.lean*relax+.085*spring-.17*scoop
  q.setFromEuler(euler.set(0,yaw,pitch,'YXZ'))
  rot.setFromAxisAngle(forward,roll)
  wrist.quaternion.copy(rot.multiply(q))
  wrist.position.copy(contact).sub(tipOffset.copy(face).applyQuaternion(wrist.quaternion))
  // Choke up on a short blow. The lead hand slides down the shaft
  // through acceleration, then returns after the head clears the work.
  const slide=curve(progress,.1,.96)*stroke
  arms[0].hand.position.set(0,.252+.025*wind-slide*clamp(.036+.38*(depth-.61),.044,.291),0)
  arms[1].hand.position.set(0,-.122-.109*wind-.058*swing,0)
  for(const arm of arms){
   arm.hand.rotation.set(0,arm.sign*(.26*relax+.29*wind-.16*swing+.21*scoop-.052*spring),0)
   sleeve(arm,wrist,swing)
  }
 }
}
