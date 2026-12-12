import {v,quat,clamp} from './machine.mjs'
import {person} from './scale.mjs'

// Purely arcade damage, in the same unitless points as Job.damage.
// Snapshot the expanding effect once. Pay for each affected part only once
// even when debris moves back into a later band.
const local=v(),inv=quat(),contact=v()
function wave(job,center,large,soot,changed){
 const radius=large?3.65:2.12,bands=Array.from({length:7},()=>[])
 for(const u of job.units){
  if(u.flat||u.tree||u.kind==='anchor'||u.kind==='cup'||job.tips.has(u))continue
  const span=radius+(u.s[0]+u.s[1]+u.s[2])*.5
  if(u.p.distanceToSquared(center)>span*span)continue
  local.copy(center).sub(u.p).applyQuaternion(inv.copy(u.q).invert())
  for(let k=0;k<3;k++){
   const h=u.s[k]*.5
   contact.setComponent(k,clamp(local.getComponent(k),-h,h))
  }
  const d=contact.distanceTo(local)/radius
  if(d>=1)continue
  // Remember the nearest burn in local coordinates. A scorched board
  // keeps its mark even after the solver turns it over or drops it.
  const old=soot.get(u.i)
  if(d<.91&&(!old||old[4]>d)){
   soot.set(u.i,[...local.toArray(),radius,d])
   changed.add(u.i)
  }
  const point=contact.clone().applyQuaternion(u.q).add(u.p)
  const gain=(1-d)**1.45
  const dir=u.p.clone().lerp(point,.55).sub(center)
  dir.y+=.22
  const kick=dir.normalize().multiplyScalar((large?15:11)*Math.sqrt(gain)/(1+Math.sqrt(u.mass)*.14))
  const spin=point.sub(u.p).cross(kick).multiplyScalar(3).clampLength(0,9)
  bands[Math.floor(d*7)].push({id:u.i,hit:(large?4.9:2.95)*gain,kick:kick.toArray(),spin:spin.toArray()})
 }
 job.fx.unshift(['burst',...center.toArray(),large?2:1])
 return bands
}
function push(job,{id,hit,kick,spin}){
 const u=job.units[id]
 if(!u||u.flat||job.tips.has(u))return
 const dv=v(...kick),loose=u.live
 if(!loose)job.damage(u,hit,dv)
 if(!u.live)return
 if(job.fast)job.fast.wake(u)
 const body=u.body
 if(loose)body.setLinvel(dv.multiplyScalar(.65).add(body.linvel()).clampLength(0,10),true)
 body.setAngvel(v(...spin).add(body.angvel()).clampLength(0,12),true)
}
export class Powers{
 constructor(site,saved){
  this.site=site
  this.soot=new Map(saved?.soot||[])
  this.changed=new Set()
  this.tokens=saved?.tokens||[]
  this.waves=saved?.waves||[]
  this.ready=saved?.ready||0
 }
 frame(full){
  const soot=full?[...this.soot]:Array.from(this.changed,id=>[id,this.soot.get(id)])
  this.changed.clear()
  return {soot,tokens:this.tokens.map(t=>[t.cube,t.pos,t.born])}
 }
 state(){return {soot:[...this.soot],tokens:this.tokens,waves:this.waves,ready:this.ready}}
 play(hit,click,right){
  const {job,p}=this.site,cube=p.tool===5
  p.target=hit?.u.kind||null
  if(cube&&right){
   let delay=0
   for(const token of this.tokens)if(token.cube&&token.due==null){
    token.due=Math.max(job.tick+1,token.land)+delay
    delay+=12
   }
  }else if(click&&hit&&job.tick>=this.ready&&(!cube||p.placed<4)){
   const start=[p.x,p.y+person.eyes-.15,p.z]
   const land=job.tick+(cube?13:22)
   this.tokens.push({cube,id:hit.u.i,local:hit.local.toArray(),start,born:job.tick,land,due:cube?null:land})
   this.ready=job.tick+(cube?16:45)
   p.cast=1
   if(cube)p.placed++
  }
  p.cooldown=Math.max(0,this.ready-job.tick)
 }
 advance(){
  const {job,p}=this.site
  if(p.cast)p.cast=Math.max(0,p.cast-1/24)
  if(!this.tokens.length&&!this.waves.length){p.placed=0;return}
  const tick=job.tick
  for(let i=this.tokens.length-1;i>=0;i--){
   const token=this.tokens[i],u=job.units[token.id]
   const point=v(...token.local).applyQuaternion(u.q).add(u.p)
   const t=clamp((tick-token.born)/(token.land-token.born),0,1)
   if(t<1){
    point.lerp(v(...token.start),1-t)
    point.y+=Math.sin(t*Math.PI)*(token.cube?.22:.68)
   }
   token.pos=point.toArray()
   if(token.due!=null&&tick>=token.due){
    this.waves.push(wave(job,point,token.cube,this.soot,this.changed))
    this.tokens.splice(i,1)
   }
  }
  p.placed=this.tokens.filter(x=>x.cube).length
  for(let i=this.waves.length-1;i>=0;i--){
   const bands=this.waves[i]
   for(const effect of bands.shift())push(job,effect)
   if(!bands.length)this.waves.splice(i,1)
  }
 }
}
