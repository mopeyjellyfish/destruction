import {pad,handoff} from './company.mjs'
import {makeTip,tickTip,impactWorkOn,freeCrown} from './fall.mjs'
import {Floors} from './floors.mjs'
import {Masonry} from './masonry.mjs'
import {Utilities,generateUtilities} from './utilities.mjs'
import {Contacts,shape,pose,contact} from './contacts.mjs'
import {tie,constrain} from './fasteners.mjs'
import {dt,hz,settleTicks} from './clock.mjs'
import R from '@dimforge/rapier3d-compat'
import {response} from './resistance.mjs'
import {fitted,spawn,attachments,drive,v,quat,clamp,floorHeight,ballMass,ballRadius} from './machine.mjs'
export const init=()=>R.init()
export const line=1.104
const profiles={...response,brick:[1.8,1.35],appliance:[1.3,1.2],chair:[.58,.49],ceramic:[.64,.45],loose:[.15,.12]}
// Tuned resistance (kN) and travel to failure (m). Not engineering ratings.
// The material profiles scale these lengths for tearing versus crushing.
const resistance={
 glass:[.42,.029],siding:[1.65,.074],wrap:[.68,.091],batt:[.31,.144],
 gypsum:[1.9,.077],osb:[6,.166],stud:[10,.163],plate:[15,.177],
 timber:[10,.163],sash:[4.6,.119],rafter:[11,.181],deck:[7,.128],
 brick:[17,.115],trim:[1.75,.098],appliance:[6,.106],loose:[.31,.052]
}
const mortar=[3.6,.053]
const backup=[3.5,.115]
const cutting=new Set(['teeth','tine','thumb','heel','sole','back'])
const bladeParts=new Set(['edge','blade','lip','wing'])
const thin=new Set(['glass','loose','wrap','batt','siding','gypsum','trim'])
const softMask=0x00040019,heavyMask=0x0002001b,flatMask=0x00040011,treeMask=0x0002002b
const mag=p=>Math.hypot(p.x,p.y,p.z)
const range=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
const seed=i=>Math.abs(Math.sin(173.7*i+.567)*4317)%1
// Vertical half extent of a rotated bounding box. Use the visible bounds for grading.
function radius(s,q){
 return (Math.abs(q.x*q.y+q.z*q.w)*s[0]+Math.abs(.5-q.x*q.x-q.z*q.z)*s[1]+Math.abs(q.y*q.z-q.x*q.w)*s[2])
}
export class Job {
 constructor(level,vehicle){
  const world=this.world=new R.World(v(0,-9.81,0))
  world.timestep=dt;world.numSolverIterations=4
  this.events=new R.EventQueue(true);this.index=new Map();this.tick=0;this.stable=0
  this.chain={count:0,best:0,until:0}
  this.ties=new Set();this.hanging=new Set();this.live=[];this.queue=[];this.fx=[]
  this.active=new Set();this.tips=new Map();this.crowns=new Map()
  this.changed=new Set()
  this.awake=body=>{if(body.userData)this.active.add(body.userData)}
  this.above=0;this.left=0;this.top=null
  this.total=0;this.won=false;this.failed=null;this.lastBreak=-100;this.lift=null
  const wall=(x,y,z,w,h,d,mask=0x00010006)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setCollisionGroups(mask).setFriction(.77))
  wall(0,-.25,0,100,.5,100);wall(11.95,.101,1.8,8.55,.206,14.55)
  for(const z of [-11.38,13.22]){
   wall(5,3,z,36,6,.146,0x00100006)
   // Leave space above the timber fence for a falling crown.
   wall(5,.89,z,36,1.78,.146,0x00200002)
  }
  for(const x of [-11.35,20.96])wall(x,3,1, .12,6,25)
  this.residential=level.residential
  this.contract=level.contract
  this.picking=level.picking||{}
  this.units=level.nodes.map((n,i)=>{
   const p=v(...n.p),q=quat().fromArray(n.q).normalize()
   const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...n.p).setRotation(q))
   const s=n.s.map(d=>Math.max(.009,d*.456))
   if(n.kind==='glass'){s[0]*=.61;s[1]*=.61}
   const mask=thin.has(n.kind)?softMask:heavyMask
   const desc=R.ColliderDesc.cuboid(...s).setMass(n.mass).setFriction(.63).setRestitution(.065).setCollisionGroups(mask)
   if(mask===heavyMask)desc.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(720)
   const col=world.createCollider(desc,body)
   this.index.set(col.handle,i)
   const score=this.contract?.selective?!!n.target:this.contract?.decks?n.model==='slabTile':this.contract?.glazing?n.kind==='glass':!n.tree&&!['glass','loose','wrap','batt'].includes(n.kind)
   // Lightweight surface sheets shed speed quickly. Dense masonry and
   // large structural sections keep their downward momentum on long falls.
   const drag=n.kind==='batt'?2.9:mask===heavyMask&&n.mass>=40?.035:.39
   // Keep frequently accessed fields in the same order on every material.
   // Reserving the optional slots also avoids changing the object layout as
   // whole floors go to sleep, wake, or switch collision solvers together.
   const u={i,p,q,box:pose(shape(s),p,q),motion:null,body,col,drag,light:mask===softMask,
    live:false,quiet:false,flat:false,press:0,wear:0,since:-1,mask,score,height:0,above:0,
    seed:seed(i),children:[],left:n.links.length,fixedCells:null,parkedCells:null,restingOnTop:null,
    bearing:false,bed:null,post:false,tree:false,material:undefined,grainAxis:undefined,
    fitting:undefined,storey:undefined,target:false,protect:false,...n}
   u.p=p;u.q=q
   body.userData=u
   u.height=p.y+radius(u.s,q);u.above=this.weight(u)
   this.total+=u.above
   if(score&&(this.contract?.selective||u.height>line)){
    this.left++
    if(!this.top||this.top.height<u.height)this.top=u
   }
   return u
  })
  this.above=this.total
  this.lost=0;this.reclaimed=0
  for(const u of this.units)for(const i of u.links)this.units[i].children.push(u)
  this.bearings=(level.bearings||[]).map(group=>group.map(i=>this.units[i]))
  this.masonry=new Masonry(this)
  this.floors=new Floors(this)
  this.utilities=new Utilities(this,level.utilities||[])
  this.seats=level.rests.map(i=>this.units[i])
  for(const u of this.seats)u.bearing=true
  this.mount(vehicle)
  world.step(this.events)
  this.grade()
 }
 mount(vehicle,state){
  if(this.lift){const u=this.lift.u;u.col?.setCollisionGroups(u.mask);this.lift=null}
  for(const t of this.tools||[])if(t.body)this.world.removeRigidBody(t.body)
  this.m=state||spawn(vehicle)
  this.m.head=fitted(this.m.vehicle,this.contract)
  this.rig=attachments(this.m)
  this.tools=this.rig.bodies.map(({name,p,q,w,h,d},i)=>{
   const box=shape([w*.525,h*.525,d*.525])
   if(this.fast)return {i,box}
   const world=this.world
   const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z).setRotation(q))
   const ball=name==='ball'
   const probe=ball?new R.Ball(ballRadius):new R.Cuboid(w*.525,h*.525,d*.525)
   const desc=ball?R.ColliderDesc.ball(ballRadius):R.ColliderDesc.cuboid(w*.459,h*.459,d*.459)
   world.createCollider(desc.setFriction(.78).setCollisionGroups(0x00080006),body)
   return {body,shape:probe,i,box}
  })
 }
 useFast(){
  if(this.fast)return
  // Only switch between steps. Copy live velocities before releasing WASM.
  this.fast=new Contacts(this)
  this.free()
  for(const u of this.units){u.body=u.motion;u.col=null}
  this.tools=this.tools.map(({i,box})=>({i,box}))
  this.index.clear()
 }
 weight(u){
  if(this.contract?.selective)return u.score?1:0
  return u.score?u.mass*clamp((u.height-line)/Math.max(.001,2*(u.height-u.p.y)),0,1):0
 }
 // Resize both collision proxies at the cut. The original ID follows
 // the free end. The new fixed end inherits the surviving attachments.
 divide(u,parts,op){
  const p=u.p.clone(),mass=u.mass,normal=v(...op.plane.n)
  const base={...u,restingOnTop:null,fixedCells:null,id:u.id+'_'+op.base,i:op.base,p:p.clone(),q:u.q.clone(),
   links:u.links.slice(),children:[],wear:0,height:0,above:0}
  if(this.contract?.selective){base.score=false;base.target=false}
  if(u.tree)base.tree=false
  this.units.push(base)
  if(op.plane.brick){
   // Only the original ID accounts for lost bearing in this course.
   base.bed=null;base.links=[];base.left=0
  }else{
   for(const id of base.links){
    const list=this.units[id].children
    const k=list.indexOf(u)
    if(k!==-1)list[k]=base
   }
   u.links=[];u.left=0
   u.children=u.children.filter(child=>{
    const local=child.p.clone().sub(p).applyQuaternion(u.q.clone().invert())
    if(normal.dot(local)>=op.plane.d)return true
    child.links=child.links.map(id=>id===u.i?base.i:id)
    base.children.push(child)
    return false
   })
  }
  for(const [i,piece] of [u,base].entries()){
   const {size,offset}=op.bounds[i]
   piece.s=size;piece.detail=parts[i]
   piece.grainAxis=op.plane.axis
   piece.p.copy(p).add(v(...offset).applyQuaternion(u.q))
   piece.mass=mass*op.fractions[i]
   const h=size.map(d=>Math.max(.003,d*.456))
   piece.box=pose(shape(h),piece.p,piece.q)
   if(this.fast)this.fast.section(piece,i===1)
   else{
    if(i===0){
     piece.body.setTranslation(piece.p,true)
     piece.col.setShape(new R.Cuboid(...h))
     piece.col.setMass(piece.mass)
    }else{
     piece.body=this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...piece.p.toArray()).setRotation(piece.q))
     piece.body.userData=piece
     const desc=R.ColliderDesc.cuboid(...h).setMass(piece.mass).setCollisionGroups(piece.mask).setFriction(.63).setRestitution(.065)
     if(piece.mask===heavyMask)desc.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(720)
     piece.col=this.world.createCollider(desc,piece.body)
     this.index.set(piece.col.handle,piece.i)
    }
   }
   this.updatePose(piece)
  }
  return base
 }
 tip(u,dir,edge,saved){
  const state=makeTip(u,dir,edge,saved)
  this.tips.set(u,state)
  this.active.delete(u)
  if(!this.fast)u.body.setBodyType(R.RigidBodyType.Fixed,true)
 }
 falling(){
  for(const [u,t] of this.crowns){
   if(u.quiet||this.tick>=t.until)this.crowns.delete(u)
   else freeCrown(this,u,t)
  }
  for(const [u,t] of this.tips){
   const detach=tickTip(this,u,t)
   if(!this.fast){
    u.body.setTranslation(u.p,true);u.body.setRotation(u.q,true)
   }
   if(!detach)continue
   this.tips.delete(u)
   if(u.tree){t.until=this.tick+94;this.crowns.set(u,t)}
   const spin=t.axis.clone().multiplyScalar(t.speed)
   const velocity=v().crossVectors(spin,u.p.clone().sub(t.pivot))
   if(!this.fast)u.body.setBodyType(R.RigidBodyType.Dynamic,true)
   u.body.setLinvel(velocity,true);u.body.setAngvel(spin,true)
   this.active.add(u)
  }
 }
 dropImpact(source,target,speed,velocity){
  if(speed<.78)return
  if(source.energyTick!==this.tick){
   source.energyTick=this.tick
   source.remaining=.5*source.mass*velocity.lengthSq()
  }
  source.remaining-=impactWorkOn(this,target,Math.min(source.remaining,.5*source.mass*speed*speed),velocity)
 }
 // A connection that is still carrying load gives a warning as its
 // fasteners yield. Bound feedback across a whole failing storey.
 strain(u,before){
  const high=before<.78&&u.wear>=.78
  const mid=before<.46&&u.wear>=.46
  if((!mid&&!high)||u.wear>=1||this.tick<(this.nextCreak||0)||!this.site)return
  if(!u.post&&!u.bearing&&!['timber','stud','plate','rafter','osb','brick'].includes(u.kind))return
  this.nextCreak=this.tick+(high?5:8)
  const child=u.children.find(c=>!c.live&&!c.bed&&!c.fitting)
  const joint=child||u
  const mat=u.mass>200||u.kind==='brick'?'stone':'wood'
  this.fx.push(['strain',...joint.p.toArray(),Math.min(1.3,(high?.75:.4)+joint.mass/150),mat])
  if(child)this.site.flex(child,u.p,v(0,-1,0),high?.034:.021)
 }
 damage(u,work,velocity,pull=false){
  if(u.live)return
  const before=u.wear
  const threshold=profiles[u.kind][pull?0:1]*(.81+.38*u.seed)
  u.wear+=work/threshold*(u.links.length?Math.min(2,u.links.length/Math.max(1,u.left)):1)
  this.strain(u,before)
  if(u.wear>=1)this.release(u,velocity)
 }
 // Keep the original nine pose fields so existing checkpoints remain valid.
 // Settled pieces omit the velocity tail to keep large piles cheap to save.
 pieceState(u){
  const row=[u.i,...u.p.toArray(),...u.q.toArray(),u.flat,u.since]
  if(!u.quiet){
   const a=u.body.linvel(),b=u.body.angvel()
   for(const n of [a.x,a.y,a.z,b.x,b.y,b.z])row.push(Math.round(n*10000)/10000)
   if(u.press)row.push(u.press)
  }
  return row
 }
 restorePiece(row){
  const u=this.units[row[0]],b=u.body
  this.release(u)
  u.since=row[9]??this.tick
  u.p.fromArray(row,1);u.q.fromArray(row,4)
  b.setTranslation(u.p,true);b.setRotation(u.q,true)
  pose(u.box,u.p,u.q)
  if(row[8]){
   this.press(u)
   u.press=row[16]??0
  }
  const moving=row.length>=16
  b.setLinvel(moving?v().fromArray(row,10):v(),true)
  b.setAngvel(moving?v().fromArray(row,13):v(),true)
  // Airborne or stacked pieces must reacquire their supports on resume.
  if(row.length===10&&u.p.y-u.box.y<=floorHeight(u.p.x,u.p.z)+.015){
   b.sleep();u.quiet=true;this.active.delete(u)
  }
  this.updatePose(u)
  return u
 }
 release(u,velocity){
  if(u.live)return
  if(u.model==='pier')this.floors.joints.delete(u)
  if(this.floors.shifted.size)this.floors.shifted.delete(u)
  if(u.bed)this.masonry.remove(u)
  if(this.fast)this.fast.removeFixed(u)
  this.hanging.delete(u)
  this.lastBreak=this.tick;u.live=true;u.since=this.tick
  const b=u.body
  if(!this.fast){
   if(u.tree)u.col.setCollisionGroups(treeMask)
   b.setBodyType(R.RigidBodyType.Dynamic,true)
   b.setLinearDamping(u.drag)
   b.setAngularDamping(u.mask===softMask?1.57:.88)
   b.enableCcd(u.mask===heavyMask&&!u.bed)
  }
  const drift=seed(u.i+121),jitter=Math.min(1,18/u.mass)
  const speed=v((u.seed-.5)*.19,0,(drift-.5)*.21).multiplyScalar(jitter)
  if(u.bed&&!velocity){speed.x*=4;speed.z*=4}
  if(velocity)speed.addScaledVector(velocity,.51+u.seed*.32).clampLength(0,7)
  b.setLinvel(speed,true)
  b.setAngvel(v((drift-.5)*1.6,u.seed-.5,(u.seed-.5)*2).multiplyScalar((u.bed?4:1)*jitter),true)
  tie(this,u)
  if(u.protect)this.lost++
  if((this.contract?.selective||this.contract?.glazing||this.contract?.decks)&&u.score){
   this.left--;this.above-=u.above;u.score=false;u.above=0
   if(this.top===u)this.top=null
  }
  this.live.push(u);this.active.add(u)
  if(!this.restoring)this.utilities?.onNodeRelease(u)
  // Count on the physics clock. A slow display may skip several packets.
  if(!this.restoring){
   const chain=this.chain
   chain.count=this.tick<chain.until?chain.count+1:1
   chain.best=Math.max(chain.best,chain.count)
   chain.until=this.tick+90
  }
  if(this.fx.length<18)this.fx.push([u.kind,u.p.x,u.p.y,u.p.z,velocity?Math.min(mag(velocity),6):1])
  // Queue rather than recurse, since two parents may fail on the same solver tick.
  for(const child of u.children){
   if(child.live)continue
   child.left--
   if(child.bed){this.masonry.damaged.add(child.bed);continue}
   if(!child.left){
    if(child.model==='pier'&&u.model==='slabTile'){
     this.floors.joints.set(child,this.tick+1)
    }else if(child.kind==='stud'&&child.children.some(n=>!n.live&&(n.kind==='osb'||n.kind==='plate'))){
     // Studs can hang briefly from a still-nailed sheet or cap.
     this.hanging.add(child)
    }else this.queue.push(child)
   }
  }
 }
 resolve(){
  for(const u of this.queue){
   if(u.live)continue
   if(u.model==='slabTile'&&this.floors.hang(u))continue
   this.release(u)
  }
  this.queue.length=0
 }
 gravity(){
  this.masonry.step()
  if(this.floors.pending.size||this.floors.joints.size)this.floors.step()
  // Transfer load progressively after a floor loses its bearing area.
  // Use a short yielding interval so failure can travel between floors.
  for(const group of this.bearings){
   let intact=0
   for(const u of group)if(!u.live)intact++
   if(!intact||intact>group.length*(group.length===4?.5:.42))continue
   for(const u of group)if(!u.live){
    const before=u.wear
    u.wear+=.016+.025*u.seed
    this.strain(u,before)
    if(u.wear>=1)this.release(u)
   }
  }
  // A seat can bridge a missing cap briefly. Transfer its share to any intact adjacent caps.
  for(const u of this.hanging){
   const ties=u.children.filter(n=>!n.live&&(n.kind==='osb'||n.kind==='plate'))
   if(!ties.length)this.release(u)
   else{
    this.damage(u,.032/ties.length)
    for(const panel of ties)this.damage(panel,.002/ties.length)
   }
  }
  const extra=new Map()
  for(const seat of this.seats){
   if(seat.live)continue
   const [local,...next]=seat.links.map(i=>this.units[i])
   if(!local.live)continue
   const remaining=next.filter(n=>!n.live)
   for(const cap of remaining)extra.set(cap,(extra.get(cap)||0)+1/remaining.length)
   this.damage(seat,remaining.length===2?.012:.035)
  }
  for(const seat of this.seats){
   const cap=this.units[seat.links[0]]
   if(cap.live)continue
   const load=(seat.live?.17:1)+(extra.get(cap)||0)
   const capacity=cap.left/cap.links.length*1.68
   if(load>capacity)this.damage(cap,(load-capacity)*.051)
  }
  this.resolve()
 }
 contacts(rig){
  const m=this.m, hits=new Map(), pressed=new Set(), grasp=new Map()
  const gap=.65+m.c-m.d
  const excavator=m.vehicle==='excavator',dozer=m.vehicle==='dozer'
  const closing=excavator&&gap<.37&&gap<.65+m.previousC-m.previousD
  const push=v(1,0,0).applyQuaternion(rig.cab)
  const ballVelocity=v(m.vx,m.vy,m.vz)
  let force=0,rubble=0,drag=0
  const forward=v(Math.cos(m.turn),0,-Math.sin(m.turn)),travel=(m.left+m.right)*.5
  for(const {body,shape,i,box} of this.tools){
   const t=rig.bodies[i],old=this.rig.bodies[i]
   const isBall=t.name==='ball',bucket=cutting.has(t.name),belt=t.name==='belt'
   if(body){body.setNextKinematicTranslation(t.p);body.setNextKinematicRotation(t.q)}
   const velocity=t.p.clone().sub(old.p).multiplyScalar(hz),speed=velocity.length()
   if(speed<.024&&!(closing&&bucket))continue
   pose(box,t.p,t.q)
   const hit=(u,n)=>{
    if(!u||!n)return true
    if(excavator&&(i===0||i===4))grasp.set(u,(grasp.get(u)||0)|(i<4?1:2))
    if(speed<.024)return true
    if(u.live){
     if(u.flat||this.lift?.u===u||this.site?.team?.lift?.u===u)return true
     if(this.tick-u.since>8&&(belt||(bucket&&velocity.y<-.45&&t.p.y<1.02)))pressed.add(u)
     if(bladeParts.has(t.name)||belt)rubble+=u.mass*.004
     if(isBall){
      const relative=ballVelocity.dot(n)-v().copy(u.body.linvel()).dot(n)
      if(relative>0)ballVelocity.addScaledVector(n,-relative*u.mass/(ballMass+u.mass))
     }
     return true
    }
    // Integrate only closing motion. A tangential scrape cannot break a wall.
    const closingSpeed=velocity.dot(n)
    if(closingSpeed<.023)return true
    const [kn,length]=u.bed?mortar:resistance[u.kind]||backup
    const pull=bucket&&velocity.dot(push)<-.18
    const work=dt*closingSpeed*t.factor/length
    if(!hits.has(u)||hits.get(u).work<work)
     hits.set(u,{point:t.p,velocity,work,pull,kn,length,n:isBall?n.clone():null,
      opposing:bucket||isBall?0:Math.max(0,n.dot(forward)*Math.sign(travel))})
    return true
   }
   if(this.fast)this.fast.query(t,i,velocity,hit)
   else this.world.intersectionsWithShape(t.p,t.q,shape,col=>{
    const u=this.units[this.index.get(col.handle)]
    if(!u)return true
    if(u.live)pose(u.box,u.p,u.q)
    return hit(u,contact(u.box,box,isBall?ballRadius:0))
   })
  }
  for(const u of pressed)this.press(u)
  for(const h of hits.values())if(!h.n){force+=h.kn;drag+=h.kn*h.opposing}
  // Contact impulse on the undercarriage, in kN and tonnes. Shedding
  // forward momentum leaves the steering differential and reverse intact.
  const tonnes=m.vehicle==='loader'?5.1:dozer?70.256:excavator?22.6:35
  const loss=clamp(travel,-dt*(drag+rubble)/tonnes,dt*(drag+rubble)/tonnes)
  m.left-=loss;m.right-=loss
  const limit=m.vehicle==='loader'?62:dozer?390:excavator?124:89
  const share=Math.min(1,limit/Math.max(force,1))
  for(const [u,{point,work,velocity,pull,kn,length,n}] of hits){
   const before=u.wear
   if(work>0||n)this.site?.contribute(u,this.secondDriver)
   if(n){
    // Remove the work of fracture from the normal component of ball energy.
    const speed=ballVelocity.dot(n)
    if(speed<=0)continue
    const kinetic=.5*ballMass*speed*speed
    const before=u.wear
  const threshold=profiles[u.kind][1]*(.81+.38*u.seed)
    const joules=1000*kn*length
    const used=Math.min(kinetic,(1-u.wear)*threshold*joules)
    this.damage(u,used/joules+1e-9,ballVelocity)
    const after=u.live?Math.sqrt(Math.max(0,2*(kinetic-used)/ballMass)):-.16*speed
    ballVelocity.addScaledVector(n,after-speed)
    if(!u.live){
     rig.tip.addScaledVector(n,-speed*dt)
     rig.bodies[0].p.copy(rig.tip)
     this.tools[0].body?.setNextKinematicTranslation(rig.tip)
    }
   }else this.damage(u,work*share,velocity,pull)
   // Record the initial crush and the later fracture only. Skipping
   // intermediate contact ticks keeps a broad blade within the upload budget.
   if(this.site&&((before<.22&&u.wear>=.22)||(before<.74&&u.wear>=.74)))
    this.site.crush(u,point,velocity,before)
  }
  if(m.vehicle==='crane'){
   Object.assign(m,{vx:ballVelocity.x,vy:ballVelocity.y,vz:ballVelocity.z,bx:rig.tip.x,by:rig.tip.y,bz:rig.tip.z})
  }
  m.load=clamp(Math.max((force+rubble)/limit,m.load*.91),0,1)
  if(!this.lift&&closing){
   const both=[...grasp].filter(([u,mask])=>mask===3&&!u.flat&&u.mass<(m.head==='grab'?220:93))
   both.sort(([a],[b])=>range(a.p,rig.grip)-range(b.p,rig.grip))
   if(both.length){
    const u=both[0][0]
    this.lift={u,offset:v().copy(u.p).sub(rig.grip).applyQuaternion(rig.cab.clone().invert())}
   }
  }
  if(this.lift){
   const {u,offset}=this.lift
   const error=offset.clone().applyQuaternion(rig.cab).add(rig.grip).sub(u.p)
   if(gap>.39||error.length()>1.26){
    u.col?.setCollisionGroups(u.mask);this.lift=null
   }else{
    if(!u.live)this.damage(u,error.length()*.85, error.clone().multiplyScalar(8),true)
    if(u.live){
     // Compliant, force-limited grip. The part can rotate, lag and slip out.
     u.col?.setCollisionGroups(0x00020003)
     const impulse=error.multiplyScalar(19).add(v(0,.25,0)).sub(u.body.linvel()).multiplyScalar(.66*u.mass).clampLength(0,m.head==='grab'?180:85)
     if(this.fast){
      this.fast.wake(u)
      u.motion.velocity.addScaledVector(impulse,1/u.mass)
     }else u.body.applyImpulse(impulse,true)
    }
   }
  }
  this.resolve()
  this.utilities?.checkMachine(rig)
 }
 press(u){
  // A second pass under the treads lays the fragment on its broad face.
  // Crushed debris retains its ID, dimensions and mass, and no longer props up neighbours.
  u.flat=true;u.col?.setCollisionGroups(flatMask)
  const axis=u.s.indexOf(Math.min(...u.s))
  const normal=v(+(axis===0),+(axis===1),+(axis===2)).applyQuaternion(u.q)
  u.target=quat().setFromUnitVectors(normal,v(0,normal.y<0?-1:1,0)).multiply(u.q)
  u.press=24
  if(this.fast)this.fast.wake(u)
  else u.body.wakeUp()
 }
 // Keep the strongest floor strike in each short window. A whole roof
 // coming down should sound like a succession of impacts, even on slow frames.
 landing(u,speed){
  const energy=.5*u.mass*speed*speed
  if(energy<55||energy<=(this.strike?.energy||0))return
  const {x,z}=u.p
  this.strike={x,z,energy,kind:u.kind}
 }
 debris(){
  this.events.drainContactForceEvents(e=>{
   let a=this.units[this.index.get(e.collider1())],b=this.units[this.index.get(e.collider2())]
   if(!a||!b)return
   if(!a.live)[a,b]=[b,a]
   if(!a.live||b.live||this.tick-a.since<9)return
   const vel=a.body.linvel(),j=e.totalForceMagnitude()/60
   if(a.beforeFall?.y<-.8&&j>9)this.dropImpact(a,b,Math.min(-a.beforeFall.y,1.35*j/a.mass),a.beforeFall)
   else if(mag(vel)>.65&&j>14)this.damage(b,Math.min(1.16,j/75),vel)
  })
  this.resolve()
  // Keep last tick's awake bodies for one final pose when they fall asleep.
  // The island manager adds previously sleeping objects that woke on contact.
  this.world.forEachActiveRigidBody(this.awake)
  for(const u of this.active){
   const b=u.body
   const asleep=b.isSleeping()
   if(asleep)this.active.delete(u)
   if(asleep&&u.quiet)continue
   u.quiet=asleep
   if(u.press>0){
    const q=quat().copy(b.rotation()).slerp(u.target,.23)
    b.setRotation(q,true);b.setAngvel(v(),true)
    b.setLinvel(v(0,-1.1,0),true);u.press--
   }
   u.p.copy(b.translation());u.q.copy(b.rotation())
   if(!u.light&&!u.flat&&u.beforeFall?.y< -1.9&&b.linvel().y>u.beforeFall.y*.55){
    const y=floorHeight(u.p.x,u.p.z)
    if(u.p.y-radius(u.s,u.q)*.912<y+.045)this.landing(u,-u.beforeFall.y)
   }
   if(u.p.y<-.1||u.p.x< -11.5||u.p.x>21.3||u.p.z<(u.tree?-18:-11.65)||u.p.z>13.5){
    u.p.set(clamp(u.p.x,-8.45,18.7),1.78,clamp(u.p.z,-9.4,10.96))
    b.setTranslation(u.p,true);b.setLinvel(v(),true)
   }
   // Thin layers can rock forever in a tight stack. Sleep only after a
   // sustained near-rest pose, leaving Rapier free to wake them on impact.
   if(!asleep&&this.tick-this.lastBreak>120&&Math.abs(this.m.left)+Math.abs(this.m.right)<.01&&this.tick-u.since>85&&!u.press&&u!==this.lift?.u){
    if(!u.rest||range(u.rest,u.p)>.012||Math.abs(u.restQ.dot(u.q))<.9997){
     u.rest=u.p.clone();u.restQ=u.q.clone();u.restTick=this.tick
    }else if(this.tick-u.restTick>65&&mag(b.linvel())<.075&&mag(b.angvel())<.46){
     b.sleep();u.restTick=this.tick
    }
   }
   this.updatePose(u)
  }
 }
 updatePose(u){
   this.changed.add(u)
   // A piece only pays while it rests on the marked recovery pad.
   // Update its contribution incrementally, including on checkpoint load.
   if(this.contract?.recycle&&u.live&&!u.tree){
    const inert=u.kind==='brick'||u.model==='slabTile'||u.model==='pier'
    const inside=Math.abs(u.p.x-pad.x)<pad.w*.5&&Math.abs(u.p.z-pad.z)<pad.d*.5
    const kg=inside&&u.p.y<2.2&&this.lift?.u!==u&&this.site?.team?.lift?.u!==u&&(!inert||this.contract.plant)&&mag(u.body.linvel())<.55?u.mass:0
    this.reclaimed+=kg-(u.kg||0);u.kg=kg
   }
   const height=u.p.y+radius(u.s,u.q)
   if(u.score&&!this.contract?.selective){
    this.left+=Number(height>line)-Number(u.height>line)
    if(this.top===u&&height<u.height)this.top=null
    this.above-=u.above
    u.height=height;u.above=this.weight(u)
    this.above+=u.above
    if(this.top&&height>this.top.height)this.top=u
   }else u.height=height
 }
 handoff(){
  const c=this.contract
  if(!c?.crewEligible||this.won||this.score.progress<handoff(c.goal,c.assets).min)return false
  this.won=this.score.won=this.score.handoff=true
  return true
 }
 grade(){
  // Sleeping and attached bodies retain their last contribution. Only search
  // again when the current highest point went down or a new pile appeared.
  const {left,above}=this
  if(!left)this.top=null
  else if(!this.top){
   for(const u of this.units)if(u.score&&(this.contract?.selective||u.height>line)&&(!this.top||u.height>this.top.height))this.top=u
  }
  const top=this.top
  let moving=false
  if(!left){
   for(const u of this.active){
    if(u.score&&(mag(u.body.linvel())>.1||mag(u.body.angvel())>.15)){moving=true;break}
   }
  }
  const cleared=left?clamp(Math.floor(100*(1-above/this.total)),0,99):100
  const unisolated=!!this.utilities?.unisolatedRequired()
  if(this.utilities?.failed)this.failed=this.utilities.failed
  const pending=!!this.failed||unisolated||this.floors.pending.size||this.floors.joints.size||(this.contract?cleared<this.contract.goal||this.contract.treeJob&&(this.tips.size||this.crowns.size):left||moving)
  this.stable=pending||this.lift||this.site?.team?.lift||this.lastBreak===this.tick?0:this.stable+1
  if(this.stable>=settleTicks)this.won=true
  let posts
  if(this.bearings.length){
   posts=0
   for(const u of this.bearings[0])if(!u.live)posts++
  }
  const preserved=this.contract?.selective?!this.lost:this.contract?.glazing&&this.bearings.every(group=>group.every(u=>!u.live))
  this.score={crewWork:this.site?.crewWork,kg:Math.max(0,Math.floor(this.reclaimed)),lost:this.lost,chain:this.chain,left,posts,preserved,kind:top?.kind,top:top?.i,height:top?.height??line,progress:this.contract?cleared:this.won?100:Math.min(99,cleared),stable:this.stable,won:this.won,failed:this.failed,held:this.lift?.u.kind,count:this.live.length,utilities:this.utilities?.summary()}
 }
 step(input){
  if(this.won||this.failed)return
  const m=this.m
  this.site?.advance()
  this.site?.team?.advance()
  this.utilities?.step()
  if(this.site?.p.foot){
   this.site.step(input)
   if(!this.live.length){this.grade();this.tick++;return}
   this.simulate()
   return
  }
  // There can be no new contacts or lost supports before the first input.
  if(m.vehicle!=='crane'&&!this.live.length&&!m.left&&!m.right&&!input.keys.size&&!input.dx&&!input.dy&&!input.wheel&&!input.toggle&&m.td===null&&m.ta===m.a&&m.tb===m.b&&m.ts===m.swing){
   this.tick++
   return
  }
  this.operate(input)
  this.simulate()
 }
 operate(input){
  const m=this.m
  this.m.previousC=this.m.c;this.m.previousD=this.m.d
  const old=this.site&&{x:m.x,z:m.z,turn:m.turn}
  let rig=drive(m,input)
  const operator=this.secondDriver?this.site.team.actor:this.site
  if(operator?.guard(m,old))rig=attachments(m)
  this.contacts(rig);this.rig=rig
 }
 simulate(){
  if(this.tips.size||this.crowns.size)this.falling()
  if(this.live.length)this.gravity()
  if(this.ties.size)constrain(this)
  if(this.fast)this.fast.step()
  else{
   // The contact solver can bring a falling object to rest before the
   // event is drained. Preserve its incoming velocity for fracture work.
   for(const u of this.active)if(u.mass>7&&!u.flat)(u.beforeFall??=v()).copy(u.body.linvel())
   this.world.step(this.events);this.debris()
  }
  if(this.strike&&this.tick%3===0){
   const {x,z,energy,kind}=this.strike
   this.fx.push(['land',x,floorHeight(x,z),z,clamp(Math.log2(energy/32)/7,.15,1),kind])
   this.strike=null
  }
  this.grade()
  this.tick++
 }
 free(){this.events?.free();this.world?.free();this.events=null;this.world=null}
}
