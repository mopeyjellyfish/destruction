import {dt} from './clock.mjs'
import {store} from './career.mjs'
import {PickGrid} from './picking.mjs'
import {Powers} from './powers.mjs'
import {Notch,beamGuide} from './notch.mjs'
import {SawPass,framing} from './saw-pass.mjs'
import {clipSection,sectionPlane,boxSoup,sectionBounds,extraPieces} from './section.mjs'
import {person,reach} from './scale.mjs'
import {Ray} from 'three'
import {fitted,v,quat,spawn,fleet,attachments,clamp} from './machine.mjs'
import {pose,shape,contact} from './contacts.mjs'
import {capacity,axes,spansSection,cutBasis,cuttingWork,materialFor,impactWork,accumulate,perforated,restoreMark} from './materials.mjs'
import {motor,carry,swingStep,sawStep,contactResponse} from './tool-motion.mjs'
import {timberMount,knockTimber,fracturedCut} from './timber.mjs'
import {SwingDoor} from './hinges.mjs'
function ground(x,z,residential){
 if(x>7.65&&x<16.24&&z>-5.48&&z<9.09)return .225
 if(x>=-5.59&&x<=-4.11)return .028
 if(residential?Math.abs(x-3.55)<.63&&z>4:x> -4.11&&x<7.67&&Math.abs(z-4.8)<.68)return .027
 if(x>=-7.008&&x<=-6.842&&Math.abs(z)>4)return .113
 if(x>=-7.01&&x< -5.59&&Math.abs(z)<=4)return .01+.018*(x+7.01)/1.42
 return 0
}
const delta=v(),inv=quat(),dir=v(),origin=v(),ray=v(),eye=v(),testPos=v(),identity=quat()
const localRay=new Ray(origin,dir),a=v(),b=v(),c=v(),impact=v()
const player=shape([person.width/2,(person.height-person.step)/2,person.width/2])
const asBox=t=>pose(shape([t.w*.5,t.h*.5,t.d*.5]),t.p,t.q)
const hull=m=>pose(shape([m.vehicle==='loader'?1.47:m.vehicle==='dozer'?2.59:2.2,1.06,m.vehicle==='loader'?1.06:m.vehicle==='dozer'?1.65:1.44]),v(m.x,m.y+1.06,m.z),quat().setFromAxisAngle(v(0,1,0),m.turn))
export function parked(vehicle){
 const m=spawn(vehicle),x=vehicle==='loader'?-4.72:-3.2,z=[0,-6.65,7.65,4.46][fleet.indexOf(vehicle)]
 if(vehicle==='crane'){m.bx=x+6.45;m.bz=z}
 return Object.assign(m,{x,z})
}
export class Site{
 constructor(job,saved){
  this.job=job
  this.crewWork=saved?.crewWork||0
  this.p={foot:true,x:-2.64,y:0,z:2.65,yaw:0,pitch:-.043,vy:0,pace:0,move:0,tool:0,swing:0,running:false,near:null,...saved?.p}
  this.p.used??=[]
  this.tools=job.contract?.tools||[0,1,2,3,4,5]
  const vehicles=job.contract?.vehicles||fleet
  this.cars=Object.fromEntries(vehicles.map(id=>[id,saved?.cars?.[id]||parked(id)]))
  if(vehicles.includes(job.m.vehicle))this.cars[job.m.vehicle]=job.m
  for(const car of Object.values(this.cars))Object.assign(car,{siteDrive:true,head:fitted(car.vehicle,job.contract)})
  this.cuts=new Map((saved?.cuts||[]).map(([i,marks])=>[i,marks.map(restoreMark)]))
  this.updates=new Set(this.cuts.keys())
  this.springs=new Map()
  this.slips=new Map()
  this.doors=new Map()
  for(const u of job.units)if(u.fitting?.type==='swing')this.doors.set(u.i,new SwingDoor(job,u,saved?.doors?.[u.i]))
  // A static grid for tool queries. Each cell includes the object's full
  // bounding sphere and the reach of the longest tool. Moving fittings and
  // loose bodies are tested separately, so they never leave stale targets.
  this.nearby=new Map()
  this.fittings=new Set([...this.doors.values()].flatMap(d=>d.parts.map(([u])=>u)))
  for(const u of job.units){
   if(this.fittings.has(u))continue
   const r=Math.hypot(...u.s)*.5+Math.max(...reach)+.12
   for(let x=Math.floor((u.p.x-r)/2);x<=Math.floor((u.p.x+r)/2);x++){
    for(let z=Math.floor((u.p.z-r)/2);z<=Math.floor((u.p.z+r)/2);z++){
     const key=x*1024+z
     if(!this.nearby.has(key))this.nearby.set(key,[])
     this.nearby.get(key).push(u)
    }
   }
  }
  this.splits=[];this.sentSplits=0
  for(const op of saved?.splits||[])this.divide(job.units[op.id],null,op)
  for(const [i,offset] of saved?.slips||[]){
   const u=job.units[i],shift=v().fromArray(offset)
   this.slips.set(i,shift)
   u.p.add(shift)
   this.moveFixed(u)
  }
  this.notch=new Notch(this,saved?.notch)
  this.powers=new Powers(this,saved?.powers)
  this.choose(this.tools.includes(this.p.tool)?this.p.tool:this.tools[0]);this.p.vx=this.p.vz=0
  this.rebuild()
  this.nearest()
 }
 divide(u,mark,restore){
  if(this.splits.length>=extraPieces)return false
  const job=this.job,plane=restore?.plane??(mark.fracture||sectionPlane(mark))
  const source=u.detail||job.picking[u.model]||boxSoup(u.s)
  const parts=[1,-1].map(sign=>clipSection(source,plane,sign))
  if(parts.some(p=>!p.faces.length))return false
  const bounds=parts.map(sectionBounds)
  const lengths=bounds.map(b=>b.size[plane.axis])
  if(Math.min(...lengths)<.009)return false
  const op=restore||{id:u.i,base:job.units.length,plane,bounds,
   fractions:lengths.map(l=>l/(lengths[0]+lengths[1]))}
  const door=u.material==='panel'&&this.doors.get(u.links[0])
  const spring=this.springs.get(u)
  if(spring){
   this.springs.delete(u)
   u.p.copy(spring.base);u.q.copy(spring.q)
   if(!job.fast)u.body.setRotation(u.q,true)
  }
  const base=job.divide(u,parts,op)
  // Include the new end in the tool query, even after the old end moves.
  this.fittings.add(base)
  const slip=this.slips.get(u.i)
  if(slip)this.slips.set(base.i,slip.clone())
  if(door){
   const item=door.parts.find(([part])=>part===u)
   if(item){
    item[0]=base
    item[1].add(v(...op.bounds[1].offset))
   }
  }
  if(!restore){
   const list=this.cuts.get(u.i)||[]
   for(const [idx,piece] of [u,base].entries()){
    const off=op.bounds[idx].offset
    const marks=[]
    for(const m of list){
     const dist=v(...plane.n).dot(v().fromArray(m))-plane.d
     if(m===mark||m[5]===4&&Math.abs(dist)<=plane.gap+.004&&m[7]>=1)continue
     if((idx===0?dist:-dist)<0)continue
     const copy=m.slice()
     for(let k=0;k<3;k++)copy[k]-=off[k]
     marks.push(copy)
    }
    this.cuts.set(piece.i,marks);this.updates.add(piece.i)
   }
  }
  if(!restore)this.powers.split(op)
  this.splits.push(op)
  return true
 }
 state(){return {crewWork:this.crewWork,slips:Array.from(this.slips,([i,d])=>[i,d.toArray()]),powers:this.powers.state(),notch:this.notch.plan,splits:this.splits,p:this.p,cars:this.cars,cuts:[...this.cuts],doors:Object.fromEntries([...this.doors].map(([i,d])=>[i,{...d.state,speed:0}]))}}
 choose(id){
  if(!this.tools.includes(id))return
  this.stroke=null;this.pass=null;this.notch.held=false;this.notch.locked=false
  // Switching grips resets the tool, not the player's stride.
  const next=motor()
  next.gait=this.p.motor?.gait??0
  next.landing=this.p.motor?.landing??0
  Object.assign(this.p,{tool:id,draw:0,cast:0,secondary:false,swapDown:false,undoDown:false,focusMark:0,target:null,unsuitable:false,guide:null,swing:0,kick:0,running:false,motor:next,connected:false,held:false,queued:false,burst:0})
 }
 moveFixed(u){
  pose(u.box,u.p,u.q)
  if(this.job.fast)this.job.fast.refit(u)
  else{u.body.setTranslation(u.p,true);u.body.setRotation(u.q,true)}
  this.job.updatePose(u)
 }
 advance(){
  this.powers.advance()
  for(const door of this.doors.values())door.step()
  for(const [u,spring] of this.springs){
   if(u.live){this.springs.delete(u);continue}
   const t=++spring.t
   // Angular as well as linear compliance around the remaining fasteners.
   const wave=t>=28?0:Math.sin(t*spring.rate)*Math.exp(-t*spring.damping)
   u.p.copy(spring.base).addScaledVector(spring.direction,wave*spring.amount)
   u.q.copy(spring.q)
   if(spring.turn){
    spring.rotation.setFromAxisAngle(spring.axis,wave*spring.turn)
    u.q.premultiply(spring.rotation)
    if(spring.pivot)u.p.add(spring.pivot).sub(delta.copy(spring.pivot).applyQuaternion(spring.rotation))
   }
   this.moveFixed(u)
   if(t>=28)this.springs.delete(u)
  }
 }
 flex(u,point,direction,amount,mount=null){
  if(u.live||u.fitting||u.material==='panel')return
  const old=this.springs.get(u)
  const base=old?.base||u.p.clone(),q=old?.q||u.q.clone()
  if(mount){
   const {cross,grain,along,length,pivot}=mount
   const strength=amount*mount.transverse
   const axis=grain.clone().cross(cross).normalize()
   const turn=clamp((along-pivot)*strength*1.65/length,-.072,.072)
   const anchor=pivot?grain.multiplyScalar(length*pivot):null
   // Worn fasteners retain a small offset after the oscillation dies out.
   if(u.wear>.32&&strength>.001){
    const slip=this.slips.get(u.i)||v()
    base.sub(slip)
    slip.addScaledVector(cross,amount*(u.wear-.32)*.23).clampLength(0,.014)
    base.add(slip)
    this.slips.set(u.i,slip)
   }
   this.springs.set(u,{base,q,axis,turn,pivot:anchor,rotation:quat(),t:0,
    direction:cross,amount:amount*(pivot?.16:1),damping:.145+.055*u.wear,
    rate:clamp(1.5/Math.sqrt(u.mass+1),.27,.62)})
   return
  }
  const arm=point.clone().sub(base),span=Math.max(.19,...u.s)
  const axis=arm.cross(direction),leverage=axis.length()/span
  const turn=clamp(amount*leverage*3/span,0,.076)
  this.springs.set(u,{base,q,direction,amount,rotation:quat(),damping:.15,axis:axis.normalize(),turn,t:0,rate:.39+.19/(.5+u.mass*.08)})
 }
 frame(full){
  const changes=full?[...this.cuts]:Array.from(this.updates,i=>[i,this.cuts.get(i)])
  this.updates.clear()
  const splits=this.splits.slice(full?0:this.sentSplits)
  this.sentSplits=this.splits.length
  return {...this.powers.frame(full),p:this.p,partner:this.team?.p,partnerVehicle:this.team?.vehicle,crewWork:this.crewWork,splits,others:Object.values(this.cars).filter(c=>c!==this.job.m),changes}
 }
 rebuild(driving=false){
  this.boxes=[];this.blockers=[]
  if(this.job.contract?.yard){
   for(const [x,z,w,d] of [[12,-4.73,6,.18],[12,1.13,6,.18],[14.43,-1.8,1.14,5.97]]){
    this.boxes.push(pose(shape([w/2,1.8,d/2]),v(x,1.8,z),identity))
   }
   if(this.job.contract.assets.includes('stores'))for(const z of [-4.25,.65])
    this.boxes.push(pose(shape([.85,1,.36]),v(10.21,1,z),identity))
   this.blockers.push(pose(shape([3,2,3]),v(12,2,-1.8),identity))
  }
  for(const m of Object.values(this.cars)){
   if(m!==this.job.m)this.blockers.push(hull(m))
   if(!driving)for(const t of attachments(m).bodies)this.boxes.push(asBox(t))
  }
 }
 nearest(){
  const p=this.p
  let best=Infinity;p.near=null
  for(const m of Object.values(this.cars)){
   if(m.vehicle===(this.remote?this.otherCar:this.team?.vehicle))continue
   const distance=Math.hypot(m.x-p.x,m.z-p.z)
   if(distance<(m.vehicle==='dozer'?4.08:3.52)&&distance<best){p.near=m.vehicle;best=distance}
  }
  const u=this.job.utilities?.nearestInteract(p)
  p.nearUtility=u?{id:u.id,net:u.net,label:u.label}:null
 }
 footing(x,z){
  let y=ground(x,z,this.job.residential)
  // Step onto low, settled rubble rather than snagging on its tall edge.
  for(const u of this.job.live){
   if(u.light||Math.abs(x-u.p.x)>1.6||Math.abs(z-u.p.z)>1.6)continue
   if(!this.job.fast)pose(u.box,u.p,u.q)
   const top=u.p.y+u.box.y
   if(top>y&&top<=ground(u.p.x,u.p.z,this.job.residential)+person.step&&Math.abs(u.p.x-x)<u.box.x&&Math.abs(u.p.z-z)<u.box.z)y=top
  }
  return y
 }
 blocked(x,y,z,push=false){
  const other=this.remote?this.job.site.p:this.team?.p
  if(other?.foot&&Math.abs(other.y-y)<person.height&&(other.x-x)**2+(other.z-z)**2<person.width**2)return true
  if(Math.abs(x+6.62)<.36&&(Math.abs(z+8)<.36||Math.abs(z-10)<.36))return true
  if(x< -10.95||x>20.53||z< -11.06||z>12.94)return true
  pose(player,testPos.set(x,y+(person.height+person.step)/2,z),identity)
  for(const box of this.boxes)if(contact(player,box))return true
  const cell=this.nearby.get(Math.floor(x/2)*1024+Math.floor(z/2))||[]
  for(const batch of [cell,this.fittings,this.job.live])for(const u of batch){
   if(u.live&&batch!==this.job.live)continue
   if(u.flat||u.live&&(u.light||u.mass<6)||Math.abs(u.p.x-x)>2.65||Math.abs(u.p.z-z)>2.65)continue
   if(u.live)pose(u.box,u.p,u.q)
   if(u.p.y+u.box.y<=Math.max(y,u.live?ground(u.p.x,u.p.z,this.job.residential):0)+person.step)continue
   const face=contact(player,u.box)
   if(!face)continue
   const door=this.doors.get(u.i)
   if(!u.live&&door&&push&&door.state.latch>=1){
    const toward=v(x-this.p.x,0,z-this.p.z).normalize().applyQuaternion(u.q.clone().invert())
    door.state.speed=clamp(door.state.speed-toward.z*.47,-2.6,2.6)
   }
   if(u.live&&push){
    // A shoulder can push into a face but can't pull the body while
    // backing away. A diagonal step only has one force budget per tick.
    const normal=delta.set(-face.x,0,-face.z).normalize()
    if((x-this.p.x)*normal.x+(z-this.p.z)*normal.z<=0)continue
    if(this.pushTick!==this.job.tick){
     this.pushTick=this.job.tick
     this.shoulder(u,normal)
    }
   }
   return true
  }
  return false
 }
 shoulder(u,normal){
  const p=this.p,b=u.body,vel=b.linvel()
  const approach=Math.max(0,p.vx*normal.x+p.vz*normal.z)
  const relative=approach-vel.x*normal.x-vel.z*normal.z
  if(relative<=0||!approach||Math.abs(vel.y)>.48||this.job.tips.has(u))return
  // Limit sustained effort and contact momentum. Account for breakaway
  // friction before waking a resting object. Apply horizontal force at
  // the mass centre, avoiding artificial lift and a repeated spin kick.
  const load=u.mass*9.81
  const resting=u.quiet||u.p.y-u.box.y<=ground(u.p.x,u.p.z,this.job.residential)+.035
  const effort=Math.min(235,approach*205)
  if(resting&&effort<=.53*load)return
  const impulse=normal.multiplyScalar(Math.min(effort*dt,relative/(1/78+1/u.mass)))
  if(this.job.fast){
   this.job.fast.wake(u)
   u.motion.velocity.addScaledVector(impulse,1/u.mass)
  }else b.applyImpulse(impulse,true)
 }
 contribute(u,remote=this.remote){
  if(!u.live&&(!this.job.contract?.selective||u.target))this.job.site.crewWork|=remote?2:1
 }
 use(id){
  if(this.job.contract&&!this.p.used.includes(id))this.p.used.push(id)
 }
 interact(){
  const p=this.p,j=this.job
  if(p.foot){
   this.nearest()
   if(!p.near)return
   this.use(p.near)
   if(this.remote||p.near!==j.m.vehicle)j.mount(p.near,this.cars[p.near])
   this.choose(p.tool);p.vx=p.vz=0;p.foot=false;p.swing=0;p.running=false;p.target=null;p.near=null;p.move=0
  }else{
   const m=j.m
   this.rebuild()
   let pos
   for(const d of [2.28,2.85,3.5,4.4,5.6,7,9])for(let k=0;k<16&&!pos;k++){
    const theta=m.turn+Math.PI*.5+k*Math.PI/8
    const x=m.x+d*Math.cos(theta),z=m.z-d*Math.sin(theta),y=ground(x,z,this.job.residential)
    if(!this.blocked(x,y,z))pos={x,y,z}
   }
   if(!pos){p.trapped=true;return}
   m.left=m.right=0;m.ta=m.a;m.tb=m.b;m.ts=m.swing;m.td=null;m.drop=false
   if(j.lift){j.lift.u.col?.setCollisionGroups(j.lift.u.mask);j.lift=null}
   Object.assign(p,pos,{foot:true,yaw:m.turn,pitch:-.06,vy:0,trapped:false})
   this.nearest()
  }
  this.rebuild()
 }
 // Test the first solid layer along the camera ray in each part's local frame.
 aim(horizontal=0,vertical=0){
  const p=this.p
  eye.set(p.x,p.y+person.eyes,p.z)
  const {yaw,pitch}=p
  ray.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch))
  if(horizontal||vertical){
   eye.x+=horizontal*Math.sin(yaw)-vertical*Math.cos(yaw)*Math.sin(pitch)
   eye.z+=horizontal*Math.cos(yaw)+vertical*Math.sin(yaw)*Math.sin(pitch)
   eye.y+=vertical*Math.cos(pitch)
  }
  const remote=p.tool>=4
  let best=remote?42:reach[p.tool],found
  const cell=remote?(this.grid??=new PickGrid(this.job.units,this.fittings)).trace(eye,ray,best):
   this.nearby.get(Math.floor(p.x/2)*1024+Math.floor(p.z/2))||[]
  for(const batch of [cell,this.fittings,this.job.live])for(const u of batch){
   if(u.bed&&Math.abs(u.p.y-eye.y)>best+.12)continue
   if(remote){
    if(u.live&&batch!==this.job.live||u.flat||u.tree||u.kind==='anchor')continue
    const gap=delta.copy(u.p).sub(eye),d=gap.dot(ray),r=(u.s[0]+u.s[1]+u.s[2])*.5
    if(d< -r||d>best+r||gap.lengthSq()-d*d>r*r)continue
   }else if(u.flat||u.live&&(batch!==this.job.live||p.tool||u.mass<.7)||Math.abs(u.p.x-p.x)>3.6||Math.abs(u.p.z-p.z)>3.6)continue
   inv.copy(u.q).invert()
   dir.copy(ray).applyQuaternion(inv)
   origin.copy(eye).sub(u.p).applyQuaternion(inv)
   let t=0,end=best,side=3
   for(let i=0;i<3;i++){
    const a=origin.getComponent(i),b=dir.getComponent(i),h=u.s[i]*.5
    if(Math.abs(b)<1e-7){if(Math.abs(a)>h)end=-1;continue}
    const z=(-h-a)/b,w=(h-a)/b
    if(Math.min(z,w)>t){side=(i+1)*(b>0?-1:1);t=Math.min(z,w)}end=Math.min(end,Math.max(z,w))
   }
   if(t>end||t>=best)continue
   const detail=u.detail||this.job.picking[u.model],holes=this.cuts.get(u.i)
   const skipSlot=u.tree||!p.tool||p.tool===3||framing(u)
   if(detail){
    const {vertices,faces}=detail
    let first=best
    for(let k=0;k<faces.length;k+=3){
     a.fromArray(vertices,faces[k]*3);b.fromArray(vertices,faces[k+1]*3);c.fromArray(vertices,faces[k+2]*3)
     if(!localRay.intersectTriangle(a,b,c,false,impact)||perforated(holes,impact,skipSlot))continue
     const distance=origin.distanceTo(impact)
     if(distance<first){first=distance;delta.copy(impact)}
    }
    if(first>=best)continue
    t=first
   }else{
    delta.copy(origin).addScaledVector(dir,t)
    if(perforated(holes,delta,skipSlot))continue
   }
   if(materialFor(u).skin){
    const i=u.s.indexOf(Math.min(...u.s))
    side=(i+1)*(dir.getComponent(i)>0?-1:1)
   }
   best=t;found={u,side,distance:t,local:delta.clone(),point:eye.clone().addScaledVector(ray,t)}
  }
  return found
 }
 // Sample the rim only at impact, so a narrow edge can catch a glancing
 // blow. A center hit always wins and each sample respects visible holes.
 hammerRim(){
  let best
  for(const [x,y] of [[.033,0],[-.033,0],[0,.033],[0,-.033]]){
   const h=this.aim(x,y)
   if(h&&(!best||h.distance<best.distance))best=h
  }
  return best
 }
 backed(hit){
  const {u,point}=hit
  if(!materialFor(u).skin)return false
  for(const other of this.job.units){
   if(other.live||!['stud','plate','timber','rafter'].includes(other.kind)||other===u)continue
   if(other.p.distanceToSquared(point)>2.4)continue
   delta.copy(point).sub(other.p).applyQuaternion(inv.copy(other.q).invert())
   const h=other.s
   if(Math.abs(delta.x)<h[0]*.5+.019&&Math.abs(delta.y)<h[1]*.5+.021&&Math.abs(delta.z)<h[2]*.5+.078)return true
  }
  return false
 }
 spread(hit,mark){
  const {u,point}=hit,[a,b]=axes(mark[4]),k=Math.abs(mark[4])-1
  // A punched crater can straddle two authored pieces of the same layer.
  // Share its centre only across coplanar, parallel neighbours.
  for(const other of this.job.units){
   if(other===u||other.live||other.kind!==u.kind||other.q.dot(u.q)<.9999||other.p.distanceToSquared(point)>3)continue
   const q=point.clone().sub(other.p).applyQuaternion(inv.copy(other.q).invert())
   if(Math.abs(q.getComponent(k))>other.s[k]*.55+.002)continue
   const angle=mark[8],r=mark[3],w=r*Math.abs(mark[6])
   const dx=angle==null?r:r*Math.abs(Math.cos(angle))+w*Math.abs(Math.sin(angle))
   const dy=angle==null?w:r*Math.abs(Math.sin(angle))+w*Math.abs(Math.cos(angle))
   if(Math.abs(q.getComponent(a))>other.s[a]*.5+dx||Math.abs(q.getComponent(b))>other.s[b]*.5+dy)continue
   const marks=this.cuts.get(other.i)||[]
   if(marks.length>=capacity||perforated(marks,q))continue
   marks.push([...q.toArray(),...mark.slice(3)])
   this.cuts.set(other.i,marks);this.updates.add(other.i)
  }
 }
 crush(u,point,velocity,before){
  if(!u.bed&&u.kind!=='gypsum'&&u.material!=='batt'&&u.kind!=='stud'&&u.kind!=='plate'&&u.kind!=='osb')return
  const mat=materialFor(u)
  const local=point.clone().sub(u.p).applyQuaternion(inv.copy(u.q).invert())
  const incoming=dir.copy(velocity).applyQuaternion(inv)
  const normal=mat.skin?u.s.indexOf(Math.min(...u.s)):
   Math.abs(incoming.y)>Math.max(Math.abs(incoming.x),Math.abs(incoming.z))?1:Math.abs(incoming.x)>Math.abs(incoming.z)?0:2
  const side=(normal+1)*(incoming.getComponent(normal)>0?-1:1)
  for(let i=0;i<3;i++){
   const half=u.s[i]*.5
   local.setComponent(i,i===normal?Math.sign(side)*half:clamp(local.getComponent(i),-half,half))
  }
  const list=this.cuts.get(u.i)||[]
  const amount=(Math.min(u.wear,1)-(before<.22?0:.22))*(u.kind==='gypsum'?2.3:u.material==='batt'?1.14:.98)
  const mark=accumulate(list,{u,local,side},0,amount,mat)
  if(mark){
   this.cuts.set(u.i,list)
   this.updates.add(u.i)
  }
 }
 strike(hit){
  if(!hit)return
  const p=this.p,j=this.job,breaker=p.tool===3,tool=breaker?0:p.tool
  const isSlam=!p.tool&&(p.motor.slam||0)>0
  const heavySledge=j.contract?.assets?.includes('heavy_sledge')
  if(hit.utility){
   const uItem=hit.utility.item
   const dmg=isSlam?(heavySledge?1.5:1.15):breaker?.52:tool?.16:(heavySledge?.82:.62)
   const res=j.utilities.damageItem(uItem,dmg,hit.utility.point,true,isSlam?'power_slam':'tool')
   p.kick=isSlam?.42:.58
   if(res.shock&&!j.contract?.assets?.includes('hazmat_gear')){
    p.shock=18;p.kick=.85
    p.vx=(p.vx||0)-ray.x*2.4;p.vz=(p.vz||0)-ray.z*2.4
   }
   if(isSlam){
    j.fx.push(['slam',...hit.utility.point.toArray(),1.25,'metal'])
    j.utilities.powerSlams++
   }
   return
  }
  const {u,point,pass}=hit,mat=materialFor(u)
  if(pass&&!pass.tangent)return
  if(!this.compatible(u)){p.unsuitable=true;return}
  this.use(store[p.tool].id)
  this.contribute(u)
  const direction=ray.clone(),backed=!tool&&this.backed(hit)
  if(tool&&!pass){
   const roll=p.motor.roll*Math.PI/2
   const up=v(-Math.cos(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),Math.sin(p.yaw)*Math.sin(p.pitch))
   up.multiplyScalar(Math.cos(roll)).addScaledVector(v(Math.sin(p.yaw),0,Math.cos(p.yaw)),-Math.sin(roll))
   hit.angle=cutBasis(hit,direction.clone().applyQuaternion(inv.copy(u.q).invert()),up.applyQuaternion(inv))
  }
  const speedBoost=isSlam?1+(p.motor.slam*.35)+(heavySledge?.16:0):(!p.tool&&heavySledge?1.15:1)
  const hitSpeed=p.motor.hitSpeed*speedBoost
  const load=tool?cuttingWork(hit,tool,p.motor.power):impactWork(hit,dir.copy(direction).applyQuaternion(inv.copy(u.q).invert()),backed,hitSpeed)
  if(isSlam){load.local*=1.45;load.joint*=1.65;load.energy*=1.55}
  const wood=!p.tool&&framing(u)
  const mount=wood&&!u.live?timberMount(j,hit,direction):null
  if(wood&&u.live){
   const share=knockTimber(j,hit,direction,hitSpeed)
   if(!share){p.kick=0;return}
   load.local*=share
   load.energy*=share
  }else if(u.live){
   const impulse=direction.multiplyScalar(Math.min((isSlam?7.2:4)*hitSpeed,u.mass*(isSlam?6.2:3.85)))
   if(j.fast){
    j.fast.wake(u);u.motion.velocity.addScaledVector(impulse,1/u.mass)
    const torque=delta.copy(point).sub(u.p).cross(impulse).applyQuaternion(inv.copy(u.q).invert())
    const [x,y,z]=u.s
    torque.x*=12/(u.mass*(y*y+z*z))
    torque.y*=12/(u.mass*(x*x+z*z))
    torque.z*=12/(u.mass*(x*x+y*y))
    u.motion.spin.add(torque.applyQuaternion(u.q).clampLength(0,isSlam?12:8))
   }else u.body.applyImpulseAtPoint(impulse,point,true)
   j.fx.push([hit.joint?'mortar':mat.sound,...point.toArray(),isSlam?1.85:1.3,isSlam?'slam':'hit']);p.kick=isSlam?.34:.23
   if(isSlam)j.fx.push(['slam',...point.toArray(),1.1,mat.sound])
   return
  }
  const list=this.cuts.get(u.i)||[]
  if(breaker&&u.kind==='brick'){
   load.local*=1.55;load.joint*=1.28
  }
  if(mount)load.joint*=mount.fatigue
  if(pass&&!pass.advance(p,load.local))return
  const record=pass?pass.record(list,tool,load.local):accumulate(list,hit,tool,load.local,mat)
  if(record){
   this.cuts.set(u.i,list);this.updates.add(u.i)
  }
  if(tool&&record){
   const m=record.mark,normal=Math.abs(hit.side)-1
   const thickness=Math.max(.001,u.fitting?.054:u.s[normal]/2+Math.sign(hit.side)*m[normal])
   const progress=Math.min(1,m[7])
   m[11]=thickness*progress
   const distance=thickness*Math.hypot(1,m[9]||0,m[10]||0)
   p.motor.depth=Math.min(tool===1?.207:.37,(distance+.018)*progress)
   p.motor.bite=p.motor.depth
   if(record.opened&&!pass){
    p.motor.through=18;p.motor.entry=hit.distance
   }
  }
  const open=record?.opened&&mat.skin
  if(open&&!u.detail&&u.material!=='panel'&&u.material!=='batt')this.spread(hit,record.mark)
  if(!tool){
   p.kick=open?.09:Math.min(.96,mat.bounce+(backed?.22:0))
   p.kick*=Math.min(1,load.energy/80)
   if(!breaker)contactResponse(p,hit,mat,open)
   if(wood)p.kick*=u.live?.44:1-.54*Math.min(1,u.wear+load.joint)
  }
  if(!tool||j.tick%4===0||record?.opened){
   const intensity=tool?.21+.18*p.motor.load:clamp(load.energy/97,.31,1.68)
   j.fx.push([hit.joint?'mortar':mat.sound,...point.toArray(),open?1.68:intensity,open?'break':breaker?'chip':tool?'cut':wood?(record?.mark[5]===5?'grain':'bruise'):'hit',...ray.toArray()])
   if(wood&&u.live)return
  }
  // A hammer face spanning a joint damages both sides of the bond.
  if(hit.joint){
   for(const n of [...u.children,...u.links.map(i=>j.units[i]),...u.bed.units]){
    if(n===u||!n.bed||n.live)continue
    const q=delta.copy(point).sub(n.p).applyQuaternion(inv.copy(n.q).invert())
    const gap=Math.hypot(...n.s.map((s,i)=>Math.max(0,Math.abs(q.getComponent(i))-s*.5)))
    if(gap<.036)n.wear=Math.min(.94,n.wear+load.joint*.32*(1-gap/.036))
   }
  }
  if(breaker&&u.bed&&!hit.joint&&record?.opened){
   // A concentrated blow spalls the face, then opens an oblique fracture
   // through this brick. Both fragments inherit a share of its mass.
   const [a,b]=axes(hit.side),k=Math.abs(hit.side)-1
   const normal=v().setComponent(a,1).setComponent(b,(u.seed-.5)*.64).setComponent(k,(u.seed-.5)*.24)
   const fracture={n:normal.toArray(),axis:a,d:clamp(normal.dot(hit.local),-.34*u.s[a],.34*u.s[a]),gap:.0016,brick:true}
   if(this.divide(u,{fracture})){
    const other=j.units.at(-1),axis=normal.applyQuaternion(u.q).normalize()
    j.release(u,direction.clone().multiplyScalar(1.45).addScaledVector(axis,1.05))
    j.release(other,direction.clone().multiplyScalar(.93).addScaledVector(axis,-1.25))
    j.fx.push(['stone',...point.toArray(),1.42,'break',...ray.toArray()])
    j.resolve();return
   }
  }
  const weakened=u.links.length?Math.min(2,u.links.length/Math.max(1,u.left)):1
  const cracked=wood&&record?.mark[5]===5
  u.wear+=load.joint*weakened*(cracked?1.34:1)
  // Partial cuts weaken a board for subsequent blows, but accumulating
  // time in unrelated kerfs cannot consume the uncut bridge between them.
  const sliceable=mat.sound==='wood'&&!u.fitting&&
   ['stud','timber','plate','sash','trim','siding','rafter'].includes(u.kind)
  if(tool&&sliceable)u.wear=Math.min(.89,u.wear)
  const door=this.doors.get(u.i)
  if(u.material==='panel'&&!tool){
   const parent=this.doors.get(u.links[0])
   if(parent&&!parent.leaf.live){
    const local=point.clone().sub(parent.leaf.p).applyQuaternion(inv.copy(parent.leaf.q).invert())
    parent.knock({point,local},direction,load.energy*(open?.21:.54),0)
   }
  }
  if(door){
   if(tool)hit.reach=record?.mark[3]||0
   door.knock(hit,direction,load.energy,tool)
   // Do not accumulate enough door wear to inject energy into a vehicle hit.
   if(!u.live)u.wear=Math.min(u.wear,.96)
  }else{
   const snap=wood&&fracturedCut(hit,list,load)
   const sever=snap||record?.opened&&tool&&load.across>(pass?.25:.56)&&spansSection(u,list,record.mark)
   const split=record?.opened&&!tool&&!wood&&mat.sound==='wood'&&!mat.skin
   if(sever||split||u.wear>=1||mat.sound==='glass'&&load.local>=1){
    const force=Math.min(3.9,load.energy*.32/Math.max(2,u.mass))
    if(sever&&sliceable&&!this.divide(u,snap||record.mark))return
    if(sever&&pass){p.motor.through=16;p.motor.entry=hit.distance}
    j.release(u,direction.multiplyScalar(tool?.42:force))
    if(wood){
     // Release seeds generic debris motion. Replace it with the actual strike.
     u.body.setLinvel(v(),true);u.body.setAngvel(v(),true)
     knockTimber(j,hit,ray,p.motor.hitSpeed)
     if(snap){p.kick=.15;p.motor.give=.074;u.crosscut=u.kind==='stud'&&u.grainAxis===1}
    }else if(sever){
     const twist=delta.copy(point).sub(u.p).cross(ray).multiplyScalar(2.5).clampLength(0,1.4)
     // A standing post pivots about the foot that is still bearing its
     // weight. Feed pressure higher on the post provides more leverage.
     if(u.kind==='stud'&&Math.abs(hit.side)!==2){
      const h=u.s[1],lever=h*.5
      twist.crossVectors(v(0,1,0),ray).multiplyScalar(3*.54*lever/(h*h)).clampLength(0,1.5)
      u.crosscut=true
     }
     u.body.setAngvel(twist,true)
    }
    if(sever||wood){
     if(u.crosscut&&u.s[1]>Math.max(u.s[0],u.s[2])*2.4&&Math.abs(u.box.axes[4])>.96)
      j.tip(u,ray,Math.min(u.s[0],u.s[2])*.43)
     j.fx.unshift([mat.sound,...point.toArray(),isSlam?1.55:1.12,'break',...ray.toArray()])
     if(sever)j.fx.push(['snap',...point.toArray(),1.2,'wood'])
    }
    if(isSlam){
     j.fx.unshift(['slam',...point.toArray(),1.35,mat.sound])
     if(j.utilities)j.utilities.powerSlams++
     // Shockwave from a Power Slam rattles & loosens nearby panels and studs!
     const shockR=heavySledge?1.35:1.05
     for(const other of j.units){
      if(other===u||other.flat||other.tree)continue
      const dist=other.p.distanceTo(point)
      if(dist>shockR+Math.max(...other.s)*.4)continue
      if(!other.live){
       const falloff=clamp(1-dist/(shockR+.6),.15,1)
       j.damage(other,.42*falloff*(heavySledge?1.3:1),direction.clone().multiplyScalar(2.4*falloff))
       if(!other.live)this.flex(other,point,direction,.032*falloff)
      }else if(other.mass<140){
       const push=other.p.clone().sub(point).normalize().multiplyScalar(Math.min(3.5,140/Math.max(10,other.mass)))
       if(j.fast){j.fast.wake(other);other.motion.velocity.add(push)}
       else other.body.applyImpulse(push.multiplyScalar(other.mass*.65),true)
      }
     }
     // Power Slam can rupture a utility pipe hidden right behind drywall!
     for(const uit of j.utilities?.items||[]){
      if(uit.state!=='blown'&&uit.pos.distanceTo(point)<.92){
       j.utilities.damageItem(uit,.85,uit.pos,true,'power_slam')
      }
     }
    }
    if(!tool&&mat.sound==='metal'||mat.sound==='stone'||breaker||tool){
     j.utilities?.igniteNear(point.x,point.y,point.z,2.3,isSlam?.9:.36)
    }
    if(u.kind==='glass'&&u.model.includes('_pane')&&load.energy>48){
     for(const other of j.units){
      if(other.kind==='glass'&&!other.live&&other.links[0]===u.links[0]&&other.model.slice(0,-1)===u.model.slice(0,-1)){
       j.release(other,ray.clone().multiplyScalar(force*(.21+.39*other.seed)))
      }
     }
    }
    if(!wood&&!tool){
     const torque=delta.copy(point).sub(u.p).cross(ray).multiplyScalar(2.4*force).clampLength(0,4)
     u.body.setAngvel(torque,true)
    }
   }else if(!tool){
    const deflection=mount?Math.min(.087,mount.travel*Math.min(1.15,load.energy/105)):mat.travel*(backed?.42:1)*Math.min(load.energy/80,1.18)
    this.flex(u,point,direction,deflection,mount)
    if(u.material==='panel'){
     const parent=this.doors.get(u.links[0])
     if(parent)parent.flex(u,deflection*Math.sign(direction.dot(v(0,0,1).applyQuaternion(u.q))))
    }
    for(const i of u.links){
     const parent=j.units[i]
     if(!u.bed&&!parent.live&&!parent.fitting&&parent.kind!=='plate'&&parent.p.distanceToSquared(point)<1.3)
      this.flex(parent,point,direction,deflection*.17)
    }
   }else if(!pass&&j.tick%5===0&&mat.travel>.003){
    this.flex(u,point,direction,mat.travel*.11*p.motor.power)
   }
  }
  j.resolve()
 }
 compatible(u){
  const mat=materialFor(u)
  if(this.p.tool===3)return ['brick','ceramic','gypsum','osb','stud','plate','timber','siding','trim','glass'].includes(u.kind)
  return !this.p.tool||(this.p.tool===1?mat.recip:mat.chain)>0
 }
 step({keys,dx=0,dy=0,wheel=0,toggle,clicks}){
  const p=this.p,j=this.job
  let saw=p.tool===1||p.tool===2
  const down=keys.has('left')
  // Carry a deliberate quick stroke through motor spin-up. Looking away,
  // walking or changing tools cancels it immediately.
  const coast=!down&&!dx&&!dy&&!this.pass?.assisted&&this.pass?.grace>0
  const notch=this.notch,flip=keys.has('right')
  p.guide=null
  if(!down){notch.held=false;notch.locked=false}
  if(this.pass?.hit.u.live&&!p.motor.through)this.pass=null
  if(!saw||(!down&&!coast)||wheel||toggle||keys.has('w')||keys.has('a')||keys.has('s')||keys.has('d')||p.vy||p.move>.05){
   this.pass=null;notch.held=false
  }else if(!this.pass&&!notch.held&&!p.motor.through){
   const entry=this.aim()
   if(notch.target(entry))notch.begin(entry,flip)
   else if(entry&&framing(entry.u)&&this.compatible(entry.u))this.pass=new SawPass(entry,p,ray)
  }
  if(notch.held){
   if(!notch.tree.live){notch.drag(dx,dy);dx=dy=0}
  }else if(this.pass){
   const pass=this.pass
   if(!pass.hit.u.live){
    const list=this.cuts.get(pass.hit.u.i)
    if(down&&keys.has('shift')&&!flip)pass.assist(p,list)
    if(!pass.assisted)pass.drag(dx,dy,p,list,flip)
    if(pass.grace)pass.grace--
   }
   dx=dy=0
  }else{
   p.motor.slideX*=.69;p.motor.slideY*=.69
  }
  p.yaw-=dx*.00275;p.pitch=clamp(p.pitch-dy*.00275,-1.48,1.48)
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const f=axis('w','s'),s=axis('d','a')
  const speed=(keys.has('shift')?person.run:person.walk)/Math.max(1,Math.hypot(f,s))
  const cos=Math.cos(p.yaw),sin=Math.sin(p.yaw),gain=p.vy?.062:f||s?.265:.315
  p.vx+=((f*cos+s*sin)*speed-p.vx)*gain
  p.vz+=((s*cos-f*sin)*speed-p.vz)*gain
  if(Math.abs(p.vx)<.002)p.vx=0
  if(Math.abs(p.vz)<.002)p.vz=0
  const x=p.x+p.vx/60,z=p.z+p.vz/60
  const beforeX=p.x,beforeZ=p.z
  if(x!==p.x&&!this.blocked(x,p.y,p.z,true))p.x=x
  if(z!==p.z&&!this.blocked(p.x,p.y,z,true))p.z=z
  if(p.x===beforeX)p.vx=0
  if(p.z===beforeZ)p.vz=0
  const travel=Math.hypot(p.x-beforeX,p.z-beforeZ)
  p.move=travel*60
  // Steps lengthen at a run. Let the arms coast into a stop instead of
  // snapping to rest when a foot meets an obstruction.
  p.pace+=travel*(4.2-.46*Math.max(0,p.move-person.walk))
  const landingSpeed=p.vy
  const gait=p.vy?0:p.move
  p.motor.gait+=(gait-p.motor.gait)*.24
  const floor=this.footing(p.x,p.z)
  if(toggle&&p.y<=floor+.015)p.vy=person.jump
  p.vy-=9.81/60
  const y=Math.max(floor,p.y+p.vy/60)
  if(y>p.y&&this.blocked(p.x,y,p.z))p.vy=0
  else p.y=y
  if(p.y<=floor)p.vy=0
  p.motor.landing*=.78
  if(!p.vy&&landingSpeed<-.85)p.motor.landing=Math.min(.043,-landingSpeed*.012)
  this.nearest()
  if(wheel&&j.tick>=(p.scroll||0)){this.choose(this.tools[(this.tools.length+this.tools.indexOf(p.tool)+Math.sign(wheel))%this.tools.length]);p.scroll=j.tick+12;saw=p.tool===1||p.tool===2}
  p.draw=Math.min(1,p.draw+(down?.26:.074))
  carry(p,dx*.00275,dy*.00275,p.vx*sin+p.vz*cos,p.vy)
  let hit=this.pass?null:this.aim()
  const utilHit=!this.pass&&j.utilities?j.utilities.raycast(eye,ray,p.tool>=4?42:reach[p.tool]):null
  const pickUtil=utilHit&&(!hit||utilHit.distance<hit.distance+.03)
  p.utilityTarget=pickUtil?{id:utilHit.item.id,label:utilHit.item.label,net:utilHit.item.net,state:utilHit.item.state,shutoff:utilHit.item.shutoff}:null
  if(p.shock>0)p.shock--
  if(p.tool>=4){
   this.powers.play(hit,clicks??(down&&!p.held),flip&&!p.secondary,keys)
   p.held=down;p.secondary=flip
   return
  }
  if(this.pass){
   hit=this.pass.hit.u.live?null:this.pass.hit
   ray.copy(this.pass.ray)
  }
  const activeHit=pickUtil?{utility:utilHit,distance:utilHit.distance,point:utilHit.point}:hit
  const onTree=saw&&notch.target(hit)
  if(onTree){
   const plan=notch.prepare(hit,flip)
   p.guide=notch.guide(plan)
   if(notch.held)notch.align(hit)
  }else if(saw)p.guide=beamGuide(hit,this.pass,flip)
  p.motor.closing=(p.vx*ray.x+p.vz*ray.z+p.vy*ray.y)*.61
  const held=keys.has('left'),press=clicks??Number(held&&!p.held)
  p.held=held
  if(press&&p.tool)p.burst=p.tool===3?12:17
  if(this.pass||onTree)p.burst=0
  if(press&&p.swing&&!p.tool)p.queued=true
  p.running=held||press>0||p.burst>0||!!(coast&&this.pass)
  if(p.burst)p.burst--
  p.unsuitable=false
  // Keep the cut stable through small tremors. Re-evaluate moving targets
  // in their current local frame, especially a swinging panel.
  if(onTree||this.pass||!p.running||!p.tool||hit?.u!==this.stroke?.u||this.stroke&&(
   hit.side!==this.stroke.side||hit.local.distanceToSquared(this.stroke.local)>.000081||
   this.doors.has(hit.u.i)||hit.u.material==='panel'))this.stroke=null
  if(!activeHit||!p.running||(!activeHit.utility&&!this.compatible(activeHit.u)))p.motor.depth=0
  p.distance=activeHit?.distance??reach[p.tool]
  if(!p.tool){
   swingStep(p,activeHit,h=>this.strike(h),()=>this.hammerRim(),flip)
   if(press>1)p.queued=true
  }
  else if(p.tool===3){
   const m=p.motor
   m.power+=((p.running?1:0)-m.power)*.29
   m.feed+=((p.running?1:0)-m.feed)*.28
   if(activeHit||!p.running)m.extension+=(p.distance-m.extension)*.54
   const engaged=p.running&&activeHit&&(activeHit.utility||this.compatible(activeHit.u))&&m.feed>.76
   const resistance=engaged?clamp(.22+1.1*(activeHit.utility?.55:materialFor(activeHit.u).bounce),.3,1):0
   m.load+=(resistance-m.load)*.42
   m.phase=(m.phase+1)%3
   if(engaged&&m.phase===0){
    m.hitSpeed=3.45*m.power
    this.strike(activeHit)
   }
  }
  else if(sawStep(p,activeHit,activeHit&&(activeHit.utility||this.compatible(activeHit.u)),keys.has('right'),activeHit&&(activeHit.utility?{recip:1.2,chain:.9}:materialFor(activeHit.u)))){
   if(activeHit.utility)this.strike(activeHit)
   else if(onTree){if(notch.held){this.use(store[p.tool].id);notch.advance()}}
   else if(this.pass){this.stroke=null;this.strike(hit)}
   else if(!framing(hit.u)){
    // Advance past a completed kerf to the next visible layer.
    if(this.stroke&&perforated(this.cuts.get(this.stroke.u.i),this.stroke.local))this.stroke=null
    this.stroke??=hit
    this.strike(this.stroke)
   }
  }
  const target=this.stroke||hit
  p.target=target?.u.kind||null
  if(this.job.contract?.selective)p.role=target&&!target.u.live?(target.u.target?1:target.u.protect?-1:0):0
  p.unsuitable=!pickUtil&&!!target&&!this.compatible(target.u)
 }
 guard(m,old){
  const body=hull(m)
  if(this.blockers.some(q=>contact(q,body))){
   m.x=old.x;m.z=old.z;m.turn=old.turn;m.left=m.right=0
   return true
  }
 }
}
