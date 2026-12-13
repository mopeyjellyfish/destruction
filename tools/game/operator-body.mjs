import * as T from 'three'
import {v,clamp} from './machine.mjs'
import {handTools} from './swing.mjs'
import {person} from './scale.mjs'

const vertical=v(0,1,0)
function segment(mesh,start,end,length,dir){
 dir.subVectors(end,start)
 mesh.position.copy(start)
 mesh.scale.y=dir.length()/length
 mesh.quaternion.setFromUnitVectors(vertical,dir.normalize())
}
function attach(parent,mesh){
 const clone=mesh.clone()
 parent.add(clone)
 return clone
}

// Hips and shoes are anchored independently. Solve the knee on the
// forward side of the leg, accounting for strafing, lift and landing.
export function stride(p,side,hip,knee,ankle){
 const run=clamp((p.move-person.walk)/(person.run-person.walk),0,1)
 const pace=p.pace+(side>0?Math.PI:0),amount=Math.min(1,p.motor.gait/person.walk)
 const dx=Math.cos(p.yaw),dz=-Math.sin(p.yaw)
 const speed=Math.max(.1,Math.hypot(p.vx,p.vz))
 const along=(dx*p.vx+dz*p.vz)/speed,across=(dx*p.vz-dz*p.vx)/speed
 const air=p.vy!==0?Math.min(1,.45+Math.abs(p.vy)*.28):0
 const swing=Math.max(0,Math.cos(pace))*amount
 const step=Math.sin(pace)*amount*(.284+run*.117)
 hip.set(-.077,.909-p.motor.landing*.6-.039*run+.013*amount*Math.sin(2*pace),.099*side+.022*amount*Math.sin(p.pace))
 ankle.set(-.06+along*step+side*(.053+.136*air),.116+swing*(.091+.109*run)+air*(.136-.056*side),
  side*.125+across*step*.51)
 knee.lerpVectors(hip,ankle,.51)
 const reach=hip.distanceTo(ankle)
 const offset=Math.sqrt(Math.max(.0004,.417**2-reach**2*.25))
 knee.x+=offset*(hip.y-ankle.y)/reach
 knee.y+=offset*(ankle.x-hip.x)/reach
 knee.z+=side*.023
 return swing
}
function lowerBody(base,assets){
 const hip=v(),ankle=v(),knee=v(),dir=v()
 const legs=[-1,1].map(s=>({s,boot:attach(base,assets.boot),shin:attach(base,assets.shin),thigh:attach(base,assets.thigh)}))
 return p=>{
  for(const {s,boot,shin,thigh} of legs){
   const lift=stride(p,s,hip,knee,ankle)
   segment(shin,ankle,knee,.4,dir);segment(thigh,knee,hip,.414,dir)
   boot.position.copy(ankle);boot.position.y-=.116
   boot.rotation.set(0,-s*.069,.23*lift*Math.sin(p.pace),'YXZ')
  }
  return hip.y
 }
}

export function operatorBody(scene,assets,local=false){
 const root=new T.Group()
 scene.add(root)
 const walk=lowerBody(root,assets)
 const torso=attach(root,assets.jacket),head=attach(root,assets.helmet)
 const waist=local?attach(root,assets.waist):null
 const axis=new T.Group(),wrist=new T.Group()
 axis.add(wrist);root.add(axis)
 const gear=['hammer','recip','chain','breaker','recipBlade','chisel']
 const tools=Object.fromEntries([...gear,'lead','rear','sleeve','bicep','chainLink'].map(id=>[id,assets[id].clone()]))
 for(const id of gear)wrist.add(tools[id])
 const swing=handTools(axis,wrist,tools,true)
 return (p,first,clean,time,alpha)=>{
  root.visible=!!p?.foot&&!(first&&clean)
  if(!root.visible)return
  root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw
  const height=walk(p)
  const m=p.motor,reach=p.tool?m.feed:Math.min(1,p.swing/11)
  const bob=height-.909
  torso.position.set(-.119,height,0)
  torso.rotation.set(.018*Math.sin(p.pace)*Math.min(1,m.gait),.09*reach+.021*Math.sin(p.pace),-.037-.095*reach+.14*Math.min(.4,p.pitch),'YXZ')
  head.position.set(-.054,1.615+bob,0)
  head.rotation.z=p.pitch*.72
  head.visible=torso.visible=axis.visible=!first
  if(waist){
   waist.visible=first
   waist.position.set(-.138,height-.052,0)
  }
  if(first)return
  axis.position.set(0,person.eyes+bob,0)
  axis.rotation.set(p.pitch,-Math.PI/2,0,'YXZ')
  const tool=Math.min(3,p.tool)
  for(let i=0;i<gear.length;i++)tools[gear[i]].visible=p.tool<4&&(i===tool||i===4&&tool===1||i===5&&tool===3)
  swing(p,time,.006*Math.sin(p.pace),.006*Math.sin(p.pace*2),alpha)
 }
}

// The lever pivots are in seat space. Each glove is parented to its stick
// and the forearm terminates at its cuff throughout the stick's travel.
export function cabOperator(cab,assets){
 const body=new T.Group()
 cab.add(body)
 const jacket=attach(body,assets.jacket),head=attach(body,assets.helmet)
 jacket.position.set(-.093,-.76,0)
 head.position.set(-.04,-.03,0)
 const controls=[-1,1].map(s=>{
  const stick=new T.Group()
  cab.add(stick)
  stick.position.set(.209,-.323,s*.33)
  const lever=attach(stick,assets['lever'+s])
  lever.position.copy(stick.position).negate()
  const glove=attach(stick,s>0?assets.rear:assets.lead)
  glove.position.set(.047,.134,0);glove.rotation.z=-.323
  const thigh=attach(cab,assets.thigh),shin=attach(cab,assets.shin),shoe=attach(cab,assets.boot)
  const upper=attach(cab,assets.bicep),fore=attach(cab,assets.sleeve)
  const dir=v(),knee=v(.328,-.713,.157*s),hip=v(-.061,-.712,.132*s),ankle=v(.366,-1.052,.158*s)
  segment(thigh,knee,hip,.414,dir);segment(shin,ankle,knee,.4,dir)
  shoe.position.copy(ankle);shoe.position.y-=.116
  return {stick,glove,upper,fore,s,elbow:v(),shoulder:v(-.088,-.225,.202*s),cuff:v(),dir,thigh,shin,shoe}
 })
 return (m,inside,occupied)=>{
  body.visible=occupied&&!inside
  for(const c of controls){
   const {stick,glove,upper,fore,shoulder,elbow,cuff,s,dir}=c
   for(const mesh of [glove,upper,fore,c.thigh,c.shin,c.shoe])mesh.visible=occupied
   const push=s<0?(m.left+m.right)*.066:(m.ta-m.a)*1.9
   stick.rotation.z=clamp(-push,-.27,.27)
   stick.rotation.x=clamp(s<0?(m.left-m.right)*.085:(m.tb-m.b)*1.38,-.19,.19)
   if(!occupied)continue
   cuff.set(-.057,.136,s*.051).applyQuaternion(stick.quaternion).add(stick.position)
   elbow.set(-.132,-.52,.308*s)
   segment(upper,shoulder,elbow,.338,dir);segment(fore,elbow,cuff,.317,dir)
  }
 }
}
