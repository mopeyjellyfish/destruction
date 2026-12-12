import {v,quat,clamp} from './machine.mjs'
import {pose} from './contacts.mjs'
import {dt} from './clock.mjs'
const up=v(0,1,0),forward=v(0,0,1)
export class SwingDoor{
 constructor(job,leaf,state){
  this.job=job;this.leaf=leaf
  const f=leaf.fitting
  this.base=leaf.q.clone()
  this.pivot=v(f.edge-leaf.local[0],0,f.offset-leaf.local[2]).applyQuaternion(this.base).add(leaf.p)
  this.panelMotion=new Map()
  this.parts=[leaf,...leaf.children].map(u=>[u,u.p.clone().sub(this.pivot).applyQuaternion(this.base.clone().invert())])
  this.state={angle:0,speed:0,sag:0,hinges:f.hinges.map(()=>0),latch:0,...state}
  if(state)this.place()
 }
 flex(u,deflection){
  this.panelMotion.set(u,{deflection,age:0})
 }
 place(){
  const {angle,sag}=this.state
  const q=this.base.clone().multiply(quat().setFromAxisAngle(up,angle)).multiply(quat().setFromAxisAngle(forward,-sag))
  for(const [u,offset] of this.parts){
   if(u.live)continue
   u.p.copy(offset)
   const flex=this.panelMotion.get(u)
   if(flex)u.p.z+=flex.deflection*Math.sin(flex.age*.59)*Math.exp(-flex.age*.16)
   u.p.applyQuaternion(q).add(this.pivot)
   u.q.copy(q);pose(u.box,u.p,q)
   if(this.job.fast)this.job.fast.refit(u)
   else{u.body.setTranslation(u.p,true);u.body.setRotation(q,true)}
   this.job.updatePose(u)
  }
 }
 knock(hit,direction,energy,tool){
  const {leaf:u,state:d,job}=this,f=u.fitting
  const x=hit.local.x+u.local[0],y=hit.local.y+u.local[1]
  const lever=clamp((x-f.edge)/u.s[0],.04,1)
  const proximity=Math.hypot(x-f.latch[0],y-f.latch[1])
  const work=energy/100
  const before=d.latch
  // Blows transfer momentum across the leaf. Saw teeth only remove
  // hardware within the swept kerf, with small vibration at other joints.
  function near(px,py){
   if(!tool)return 0
   const a=hit.angle??0,c=Math.cos(a),s=Math.sin(a)
   const along=Math.max(0,Math.abs((px-x)*c+(py-y)*s)-(hit.reach||0))
   return Math.max(0,1-Math.hypot(along,(py-y)*c-(px-x)*s)/.093)
  }
  d.latch+=work*(tool?near(...f.latch)*1.42:.13+lever*.64+Math.max(0,1-proximity/.27)*.84)
  let torn=false
  const surviving=d.hinges.filter(damage=>damage<1).length
  for(let i=0;i<d.hinges.length;i++){
   if(d.hinges[i]>=1)continue
   const local=Math.max(0,1-Math.hypot(y-f.hinges[i],x-f.edge)/.39)
   const load=.068+Math.abs(y-f.hinges[i])*.043+(1-lever)*.13
   d.hinges[i]+=work*(tool?near(f.edge+.033,f.hinges[i])*1.4:load*d.hinges.length/surviving+local*.97)
   if(d.hinges[i]>=1)torn=true
  }
  if(torn||before<1&&d.latch>=1)job.fx.push(['hardware',...hit.point.toArray(),2.4])
  if(d.latch>=1||d.hinges.every(t=>t>=1)){
   // Angular impulse about the jamb, I = m*w*w/3.
   const normal=direction.clone().applyQuaternion(u.q.clone().invert()).z
   d.speed-=normal*energy*(tool?.12:.31)*lever*3/(u.mass*u.s[0])
  }else d.speed+=(tool?.19:.65)*work*lever
  if(d.hinges.every(t=>t>=1)){
   job.release(u,direction.clone().multiplyScalar(tool?.32:2.25))
   u.body.setAngvel(v(-direction.z*.62,d.speed,-direction.x*.64),true)
  }
 }
 step(){
  const {state:d,leaf:u,job}=this
  if(u.live)return
  const left=d.hinges.filter(t=>t<1).length
  if(left===1&&d.latch>=1){
   const last=d.hinges.findIndex(t=>t<1)
   d.hinges[last]+=dt*(.26+Math.abs(d.speed)*.12)
   if(d.hinges[last]>=1){
    job.fx.push(['hardware',...u.p.toArray(),2])
    job.release(u,v(0,-.5,0));job.resolve()
    u.body.setAngvel(v(.46,d.speed,.78),true);return
   }
  }
  const target=left===1?.061:left===2?.012:0
  if(!d.speed&&Math.abs(target-d.sag)<.0001&&!this.panelMotion.size)return
  for(const [u,spring] of this.panelMotion){
   if(u.live||++spring.age>=26)this.panelMotion.delete(u)
  }
  d.sag+=(target-d.sag)*.095
  if(d.latch<1)d.speed-=d.angle*24
  d.speed*=d.latch>=1?.987:.79
  d.angle+=d.speed*dt
  const max=d.latch>=1?1.69:.016
  if(d.angle>max||d.angle<0){
   d.angle=clamp(d.angle,0,max);d.speed*=-.21
  }
  if(Math.abs(d.speed)<.012){d.speed=0;if(d.latch<1)d.angle=0}
  this.place()
 }
}
