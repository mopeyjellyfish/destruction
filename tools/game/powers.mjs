import {v,quat,clamp} from './machine.mjs'
import {person} from './scale.mjs'

// Purely arcade damage, in the same unitless points as Job.damage.
// Snapshot the expanding effect once. Pay for each affected part only once
// even when debris moves back into a later band.
const stride=8 // piece ID, damage, velocity xyz, rotation xyz
const local=v(),inv=quat(),contact=v(),nearest=v(),direction=v()
export function blastWave(job,center,radius,damageScale,kickScale,soot,changed){
 const bands=Array.from({length:7},()=>[])
 for(const u of job.units){
  if(u.flat||u.tree||u.kind==='anchor'||u.kind==='cup'||job.tips.has(u))continue
  const span=radius+(u.s[0]+u.s[1]+u.s[2])*.5
  if(u.p.distanceToSquared(center)>span*span)continue
  local.copy(center).sub(u.p).applyQuaternion(inv.copy(u.q).invert())
  const x=u.s[0]*.5,y=u.s[1]*.5,z=u.s[2]*.5
  contact.set(clamp(local.x,-x,x),clamp(local.y,-y,y),clamp(local.z,-z,z))
  const d=contact.distanceTo(local)/radius
  if(d>=1)continue
  // Remember the nearest burn in local coordinates. A scorched board
  // keeps its mark even after the solver turns it over or drops it.
  if(soot){
   const old=soot.get(u.i)
   if(d<.91&&(!old||old[4]>d)){
    soot.set(u.i,[local.x,local.y,local.z,radius,d])
    changed?.add(u.i)
   }
  }
  const point=nearest.copy(contact).applyQuaternion(u.q).add(u.p)
  const gain=(1-d)**1.45
  const dir=direction.copy(u.p).lerp(point,.55).sub(center)
  dir.y+=.26
  const kick=dir.normalize().multiplyScalar(kickScale*Math.sqrt(gain)/(1+Math.sqrt(u.mass)*.14))
  const spin=point.sub(u.p).cross(kick).multiplyScalar(3).clampLength(0,11)
  // One flat array per tick avoids thousands of short-lived objects.
  bands[Math.floor(d*7)].push(u.i,damageScale*gain,kick.x,kick.y,kick.z,spin.x,spin.y,spin.z)
 }
 return bands
}
function wave(job,center,large,soot,changed){
 const amp=job.contract?.assets?.includes('blast_amp')?1.28:1
 const radius=(large?3.65:2.12)*Math.sqrt(amp)
 const bands=blastWave(job,center,radius,(large?4.9:2.95)*amp,(large?15:11)*amp,soot,changed)
 job.fx.unshift(['burst',...center.toArray(),large?2:1])
 job.utilities?.onBlast(center,radius,large?2:1,false)
 return bands
}
function loadBand(band){
 // Early saves stored one object per piece.
 if(!band.length||typeof band[0]==='number')return band
 return band.flatMap(e=>[e.id,e.hit,...e.kick,...e.spin])
}
function push(job,band,i){
 const u=job.units[band[i]]
 if(!u||u.flat||job.tips.has(u))return
 const dv=direction.fromArray(band,i+2),loose=u.live
 if(!loose)job.damage(u,band[i+1],dv)
 if(!u.live)return
 if(job.fast)job.fast.wake(u)
 const body=u.body
 if(loose)body.setLinvel(dv.multiplyScalar(.65).add(body.linvel()).clampLength(0,10),true)
 const spin=nearest.fromArray(band,i+5)
 body.setAngvel(spin.add(body.angvel()).clampLength(0,12),true)
}
// Local face coordinates keep each game marker glued to its own piece.
const zAxis=v(0,0,1),axis=v(),rotation=quat(),point=v()
export class Powers{
 constructor(site,saved){
  this.site=site
  this.soot=new Map(saved?.soot||[])
  this.changed=new Set()
  this.tokens=saved?.tokens||[]
  this.waves=saved?.waves?.map(bands=>bands.map(loadBand))||[]
  this.ready=saved?.ready||0
  this.sync()
 }
 sync(){
  const p=this.site.p
  p.placed=0;p.cascading=false
  for(const token of this.tokens)if(token.cube){
   p.placed++
   if(token.due!=null)p.cascading=true
  }
 }
 split(op){
  // Existing saves already reference the final piece IDs.
  for(const t of this.tokens)if(t.id===op.id){
   const bottom=v(...op.plane.n).dot(point.fromArray(t.local))<op.plane.d
   if(bottom)t.id=op.base
   point.sub(axis.fromArray(op.bounds[+bottom].offset)).toArray(t.local)
  }
 }
 frame(full){
  const soot=full?[...this.soot]:Array.from(this.changed,id=>[id,this.soot.get(id)])
  this.changed.clear()
  return {soot,tokens:this.tokens.map(t=>[t.cube,t.pos,t.born,t.rotation,t.due!=null])}
 }
 state(){return {soot:[...this.soot],tokens:this.tokens,waves:this.waves,ready:this.ready}}
 play(hit,click,right,keys){
  const {job,p}=this.site,cube=p.tool===5
  p.target=hit?.u.kind||null
  p.focusMark=0
  // X retrieves the marker under the reticle, or undoes the latest one.
  const swap=keys.has('q'),undo=keys.has('x')
  if(cube&&!p.cascading){
   let selected=-1,last=-1,n=0
   for(const [i,t] of this.tokens.entries())if(t.cube){
    last=i;n++
    if(hit&&hit.u.i===t.id&&hit.local.distanceToSquared(point.fromArray(t.local))<.035){
     selected=i;p.focusMark=n
    }
   }
   if(swap&&!p.swapDown)p.together=!p.together
   if(undo&&!p.undoDown&&last>=0){
    this.tokens.splice(selected<0?last:selected,1)
    this.ready=job.tick;p.focusMark=0
    this.sync()
   }else if(right&&p.placed){
    // Include the most recently clicked marker even if its animation
    // hasn't landed. Both modes begin on a simulation tick.
    let due=job.tick+1
    for(const t of this.tokens)if(t.cube)due=Math.max(due,t.land)
    for(const t of this.tokens)if(t.cube){
     t.due=due
     if(!p.together)due+=12
    }
    p.cascading=true;p.focusMark=0
   }else if(click&&hit&&selected<0&&p.placed<4&&job.tick>=this.ready)this.add(hit,true)
  }else if(!cube&&click&&hit&&job.tick>=this.ready)this.add(hit,false)
  p.swapDown=swap;p.undoDown=undo
  p.cooldown=Math.max(0,this.ready-job.tick)
 }
 add(hit,cube){
  const {job,p}=this.site,start=[p.x,p.y+person.eyes-.15,p.z]
  const land=job.tick+(cube?13:22)
  const token={cube,id:hit.u.i,local:hit.local.toArray(),side:hit.side,start,born:job.tick,land,due:cube?null:land}
  this.tokens.push(token)
  this.ready=job.tick+(cube?16:45)
  p.cast=1
  if(cube)p.placed++
 }
 advance(){
  const {job,p}=this.site
  if(p.cast)p.cast=Math.max(0,p.cast-1/24)
  if(!this.tokens.length&&!this.waves.length)return
  const tick=job.tick
  for(let i=this.tokens.length-1;i>=0;i--){
   const token=this.tokens[i],u=job.units[token.id]
   point.fromArray(token.local).applyQuaternion(u.q).add(u.p)
   if(token.due!=null&&tick>=token.due){
    this.site.use(token.cube?'tnt':'pulse')
    this.waves.push(wave(job,point.clone(),token.cube,this.soot,this.changed))
    this.tokens.splice(i,1)
    continue
   }
   if(token.cube&&token.side){
    axis.setScalar(0).setComponent(Math.abs(token.side)-1,Math.sign(token.side))
    rotation.setFromUnitVectors(zAxis,axis).premultiply(u.q).toArray(token.rotation??=[])
    point.addScaledVector(axis.applyQuaternion(u.q),.105)
   }
   if(tick<token.land){
    const t=(tick-token.born)/(token.land-token.born)
    point.lerp(axis.fromArray(token.start),1-t)
    point.y+=Math.sin(t*Math.PI)*(token.cube?.22:.68)
   }
   point.toArray(token.pos??=[])
  }
  this.sync()
  for(let i=this.waves.length-1;i>=0;i--){
   const bands=this.waves[i]
   const band=bands.shift()
   for(let at=0;at<band.length;at+=stride)push(job,band,at)
   if(!bands.length)this.waves.splice(i,1)
  }
 }
}
