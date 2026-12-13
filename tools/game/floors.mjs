// A bay which loses its pier can hang from the edges of adjacent bays for
// a short time. Only a panel on an intact pier can carry a neighbour.
// These are game-scale spring and damage parameters, not engineering data.
import {v,quat,clamp} from './machine.mjs'
import {dt} from './clock.mjs'
import {pose} from './contacts.mjs'

const cell=(p,dx=0,dz=0)=>Math.round((p.x+dx)/2.4)+32*Math.round((p.z+dz)/2.4)+1024*Math.round(p.y/3.08)
const directions=[[1,0],[-1,0],[0,1],[0,-1]]
export class Floors{
 constructor(job){
  this.job=job
  this.pending=new Map()
  this.joints=new Map()
  this.shifted=new Set()
  this.edges=new Map()
  const panels=new Map()
  for(const u of job.units)if(u.model==='slabTile')panels.set(cell(u.p),u)
  for(const slab of panels.values()){
   const edges=[]
   for(const [x,z] of directions){
    const other=panels.get(cell(slab.p,2.4*x,2.4*z))
    if(other)edges.push({x,z,other,pier:job.units[other.links[0]]})
   }
   this.edges.set(slab,edges)
  }
 }
 hang(slab){
  const edges=this.edges.get(slab)
  if(!edges||slab.detail||!edges.some(e=>!e.pier.live&&!e.other.live))return false
  if(this.pending.has(slab))return true
  // Gather only the column above this panel and the fittings it carries.
  const parts=[slab]
  for(const u of parts)for(const c of u.children)if(!c.live&&c.links.length===1)parts.push(c)
  this.pending.set(slab,{parts,edges,drop:0,speed:0,rotation:slab.q.clone()})
  return true
 }
 state(){
  if(!this.pending.size&&!this.shifted.size&&!this.joints.size)return
  const fixed=[]
  for(const u of this.shifted)if(!u.live)fixed.push([u.i,u.p.y,u.q.toArray()])
  const joints=Array.from(this.joints,([u,tick])=>[u.i,Math.max(0,tick-this.job.tick)])
  return {fixed,joints,loads:Array.from(this.pending,([u,s])=>[u.i,s.drop,s.speed])}
 }
 restore(state){
  if(!state)return
  for(const [id,wait] of state.joints||[]){
   const pier=this.job.units[id]
   if(this.joints.has(pier))this.joints.set(pier,this.job.tick+wait)
  }
  // A storey may already have settled with one below before its own
  // panel starts to give. Retain the accumulated pose, not just this sag.
  for(const [i,y,q] of state.fixed){
   const u=this.job.units[i]
   if(!u||u.live)continue
   u.p.y=y;u.q.fromArray(q)
   this.sync(u)
  }
  for(const [i,drop,speed] of state.loads){
   const s=this.pending.get(this.job.units[i])
   if(s)Object.assign(s,{drop,speed})
  }
 }
 sync(u){
  const job=this.job
  this.shifted.add(u)
  pose(u.box,u.p,u.q)
  if(job.fast)job.fast.refit(u)
  else{u.body.setTranslation(u.p,true);u.body.setRotation(u.q,true)}
  job.updatePose(u)
 }
 move(s,drop,q){
  const job=this.job,shift=drop-s.drop
  for(const u of s.parts){
   if(u.live)continue
   if(job.site?.springs.has(u)){
    const spring=job.site.springs.get(u)
    u.p.copy(spring.base);u.q.copy(spring.q)
    job.site.springs.delete(u)
   }
   if(u===s.parts[0])u.q.copy(q)
   u.p.y-=shift
   this.sync(u)
  }
  s.drop=drop
 }
 step(){
  const job=this.job
  // After a deck lets go, the joint above yields over one fixed
  // step. Release the whole row before testing its shared edge supports.
  // Direct impacts always bypass this propagation delay.
  for(const [pier,tick] of this.joints){
   if(tick>job.tick)continue
   this.joints.delete(pier)
   job.release(pier)
  }
  for(const [u,s] of this.pending){
   if(u.live){this.pending.delete(u);continue}
   let strength=0,x=0,z=0,mass=0
   for(const part of s.parts)if(!part.live)mass+=part.mass
   for(const e of s.edges){
    if(e.pier.live||e.other.live)continue
    const intact=1-Math.min(.96,Math.max(e.pier.wear,e.other.wear))
    strength+=intact;x+=e.x*intact;z+=e.z*intact
   }
   if(strength>0){
    const load=mass/(strength*3500)
    const before=u.wear
    u.wear+=dt*(.8+Math.min(5,load)*1.1)
    // A loaded edge sags more rapidly as the connection softens. Pass
    // part of that load back to the neighbours until either side fails.
    const stiffness=clamp(160/Math.max(.1,load),64,700)*(1-.86*Math.min(1,u.wear))
    s.speed+=dt*(9.81-stiffness*s.drop-11*s.speed)
    const drop=clamp(s.drop+dt*s.speed,0,.165)
    const lean=quat().setFromAxisAngle(v(-z,0,x).normalize(),drop*Math.hypot(x,z)/(strength*1.2))
    this.move(s,drop,lean.multiply(s.rotation))
    if(before<.36&&u.wear>=.36)job.fx.push(['strain',...u.p.toArray(),.9,'stone'])
    for(const e of s.edges)if(!e.pier.live&&!e.other.live)
     job.damage(e.pier,dt*Math.min(1,load*.11))
    if(u.wear<1&&drop<.164)continue
   }
   this.pending.delete(u)
   // On a flexural break, split across the loaded span. A panel with all
   // its neighbours gone falls intact. Deck collection counts whole tiles.
   let second
   if(strength&&job.site&&!job.contract?.decks&&!u.detail){
    const axis=Math.abs(x)>Math.abs(z)?0:2
    const n=v(0,(u.seed-.5)*.43,0).setComponent(axis,1).normalize()
    const fracture={n:n.toArray(),axis,d:(u.seed-.5)*.6,gap:.004,concrete:true}
    if(job.site.divide(u,{fracture}))second=job.units.at(-1)
   }
   const velocity=v(0,-Math.max(0,s.speed),0)
   job.release(u,velocity)
   if(second)job.release(second,velocity)
  }
 }
}
