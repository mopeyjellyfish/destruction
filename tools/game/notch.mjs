import {v,clamp} from './machine.mjs'
import {person,reach} from './scale.mjs'
import {capacity,axes} from './materials.mjs'
import {framing} from './saw-pass.mjs'

// All the guides are generated in workpiece space. Project them through
// the playing camera only when drawing the frame.
export function beamGuide(hit,pass,flip){
 if(!hit||hit.u.live||!framing(hit.u))return
 const {u,side}=hit,[i,j]=axes(side)
 const grain=u.grainAxis??u.s.indexOf(Math.max(...u.s))
 const horizontal=(grain===j)!==flip
 const tangent=pass?.tangent||v().setComponent(horizontal?i:j,1)
 const origin=pass?.origin||hit.local
 let start=-Infinity,end=Infinity
 for(const k of [i,j]){
  const d=tangent.getComponent(k)
  if(Math.abs(d)<1e-5)continue
  const half=Math.sign(d)*u.s[k]/2,at=origin.getComponent(k)
  start=Math.max(start,(-half-at)/d)
  end=Math.min(end,(half-at)/d)
 }
 const point=t=>origin.clone().addScaledVector(tangent,t).applyQuaternion(u.q).add(u.p).toArray()
 const cut=pass?.mark?[point(Math.max(start,pass.low)),point(Math.min(end,pass.high))]:null
 return {lines:[[point(start),point(end)]],cut,deep:pass?.mark?.[7]>=1,assisted:!!pass?.assisted}
}

// The two meeting cuts open a notch. The final cut leaves a narrow
// hinge. A single stroke cannot run into the next one while held.
export class Notch{
 constructor(site,saved){
  this.site=site
  this.tree=site.job.units.find(u=>u.tree)
  this.plan=saved
  this.locked=false
 }
 target(hit){
  if(!hit||this.tree?.live)return false
  return hit.u===this.tree||hit.u.i===this.plan?.stump&&Math.abs(hit.point.y-this.plan.y)<.35
 }
 prepare(hit,flip){
  const tree=this.tree,p=this.site.p
  const i=Math.abs(Math.cos(p.yaw))>.707?2:0
  const y=clamp(hit.point.y,.33,1.81)
  // Choose the side nearest the house by default. Both directions can
  // be selected before starting the first stroke.
  const sign=(i===2?1:-1)*(flip?-1:1)
  const plan=this.plan||{i,sign,y,r:.196-y*.13/6.84,stage:0,progress:0}
  this.preview=plan
  return plan
 }
 point(plan,stage,t,front=true){
  const {i,sign,r,y}=plan,k=2-i,tree=this.tree
  const a=stage===2?-.99:.99,b=stage===2?.11:.26
  const d=r*(a+(b-a)*t)
  const out=tree.p.clone().setY(y+(stage===0?(d-r*.26)*.93:stage===2?.023:0))
  out.setComponent(i,out.getComponent(i)+d*sign)
  if(front){
   const p=this.site.p,near=Math.sign((k?p.z:p.x)-tree.p.getComponent(k))
   out.setComponent(k,out.getComponent(k)+near*Math.sqrt(Math.max(.0001,r*r-d*d)))
  }
  return out
 }
 guide(plan){
  const lines=[]
  for(let i=plan.stage;i<3;i++){
   const points=[]
   for(let k=0;k<=12;k++)points.push(this.point(plan,i,k/12).toArray())
   lines.push(points)
  }
  return {lines,stage:plan.stage,progress:plan.progress,wait:this.locked}
 }
 begin(hit,flip){
  this.plan=this.prepare(hit,flip)
  this.goal=this.plan.progress
  this.held=true
 }
 drag(dx,dy){
  const plan=this.plan
  if(!plan||this.locked)return
  const length=plan.r*(plan.stage===2?1.1:plan.stage===0?1:.73)
  const motion=Math.hypot(dx,plan.stage===0?dy:0)
  this.goal=Math.min(1,this.goal+motion*.00155/length)
 }
 align(hit){
  const plan=this.plan,p=this.site.p,m=p.motor
  if(!plan||this.locked)return
  const right=v(Math.sin(p.yaw),0,Math.cos(p.yaw))
  const up=v(-Math.cos(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),Math.sin(p.yaw)*Math.sin(p.pitch))
  const forward=v(Math.cos(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.sin(p.yaw)*Math.cos(p.pitch))
  const pos=this.point(plan,plan.stage,plan.progress)
  const rel=pos.clone().sub(v(p.x,p.y+person.eyes,p.z))
  const along=this.point(plan,plan.stage,1).sub(this.point(plan,plan.stage,0))
  hit.roll=(3+Math.atan2(along.dot(up),along.dot(right))/(Math.PI*.5))%2
  hit.distance=rel.dot(forward)
  m.slideX=rel.dot(right);m.slideY=rel.dot(up)
  this.pos=pos
  this.inReach=rel.length()<=reach[p.tool]+.08
 }
 advance(){
  const plan=this.plan,{site,tree:u}=this,{p,job}=site,m=p.motor
  if(this.locked||!this.inReach||plan.progress>=this.goal)return
  const {i,r,stage,sign}=plan,k=2-i
  plan.progress=Math.min(this.goal,plan.progress+m.power*(p.tool===2?.032:.021)*(stage===2?.72:1))
  const start=this.point(plan,stage,0,false),end=this.point(plan,stage,plan.progress,false)
  const length=start.distanceTo(end)
  const local=end.clone().lerp(start,.5).sub(u.p)
  const side=(k+1)*Math.sign((k?p.z:p.x)-u.p.getComponent(k))
  local.setComponent(k,Math.sign(side)*r)
  const width=p.tool===2?.006:.0032,half=Math.max(.004,length*.5)
  const angle=stage===0?(sign>0?Math.atan(.93):Math.PI-Math.atan(.93)):0
  const list=site.cuts.get(u.i)||[]
  if(plan.index==null){
   if(list.length>=capacity)return
   plan.index=list.length
  }
  list[plan.index]=[...local.toArray(),half,side,4,width/half,1,angle,0,0,2*r]
  site.cuts.set(u.i,list);site.updates.add(u.i)
  m.depth=m.bite=Math.min(p.tool===2?.353:.207,2*r*Math.sqrt(1-Math.pow((end.getComponent(i)-u.p.getComponent(i))/r,2))+.01)
  if(job.tick%3===0)job.fx.push(['wood',...this.pos.toArray(),.56,'cut'])
  if(plan.progress<1)return
  this.locked=true
  plan.progress=0;plan.index=null;plan.stage++
  m.entry=m.extension;m.through=10
  if(stage===0)return
  site.cuts.set(u.i,[]);site.updates.add(u.i)
  const dir=v().setComponent(i,sign)
  if(stage===1){
   const flat={n:[0,1,0],d:plan.y-u.p.y,gap:0,axis:1}
   if(!site.divide(u,{fracture:flat}))return
   plan.stump=job.units.length-1
   const n=v(0,1,0).addScaledVector(dir,-.93)
   const slope={n:n.toArray(),d:plan.y-u.p.y-.26*r*.93,gap:.0015,axis:1}
   if(!site.divide(u,{fracture:slope}))return
   const wedge=job.units.at(-1)
   job.release(wedge,dir.clone().multiplyScalar(1.18).setY(.53))
   wedge.body.setAngvel(dir.clone().cross(v(0,1,0)).multiplyScalar(4),true)
   job.fx.push(['wood',...this.pos.toArray(),1.08,'break'])
  }else{
   job.release(u)
   job.tip(u,dir,.26*r)
   job.fx.push(['wood',...this.pos.toArray(),1.52,'break'])
  }
 }
}
