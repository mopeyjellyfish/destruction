// All failure values are unitless game parameters. They are not fastener capacities.
// Failure modes come from the material studies cited in fracture.md.
//                pull  hit   density (kg/m³, nominal proxy)   pull mode             impact mode
export const response={
 anchor: [Infinity,Infinity,2350,'fixed','fixed'],
 siding: [.29,.33,470,'nail withdrawal','lap split'],
 strip:  [.65,.56,460,'nail withdrawal','batten split'],
 wrap:   [.41,.34,140,'wrap tear','puncture'],
 osb:    [.91,.65,610,'head pull-through','panel edge tear'],
 batt:   [1.15,.71,18,'batt released','batt released'],
 stud:   [1.37,.88,480,'end connection','grain split'],
 plate:  [1.65,1.2,510,'plate lifted','plate split'],
 timber: [1.18,.91,480,'connection slipped','timber split'],
 gypsum: [1.1,.44,710,'paper pull-through','core crack'],
 glass:  [.35,.17,2450,'glazing released','glass fracture'],
 sash:   [1.06,.79,490,'jamb detached','sash failure'],
 rail:   [1.36,.82,1300,'rail detached','rail shear'],
 cabinet:[1.6,1.18,590,'mount released','mount released'],
 cup:    [Infinity,Infinity,300,'shelf released','shelf released'],
 rafter: [1.13,.94,510,'seat withdrawal','tail split'],
 deck:   [.79,.65,800,'deck lifted','deck fracture'],
 trim:   [.41,.39,500,'trim peeled','trim split']
}
const clamp=(t,a,b)=>Math.max(a,Math.min(b,t))
function hash(id){
 let h=32527
 for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619)
 return (h>>>0)/4294967296
}
function bounds(boxes){
 const a=[0,1,2].map(i=>Math.min(...boxes.map(q=>q[i]-q[i+3]/2)))
 const b=[0,1,2].map(i=>Math.max(...boxes.map(q=>q[i]+q[i+3]/2)))
 return [(b[0]+a[0])/2,(b[1]+a[1])/2,(b[2]+a[2])/2,b[0]-a[0],b[1]-a[1],b[2]-a[2]]
}
function distance(u,x,y){
 let nearest=Infinity
 for(const [cx,cy,,w,h] of u.boxes){
  // Wider contact along timber fibres. Reduce the influence of a far panel edge.
  const dx=Math.max(0,Math.abs(x-cx)-w*.46),dy=Math.max(0,Math.abs(y-cy)-h*.46)
  nearest=Math.min(nearest,Math.hypot(dx,dy*(u.kind==='stud'?.81:1)))
 }
 if(u.hull)nearest=Math.hypot(u.center[0]-x,u.center[1]-y)
 return nearest
}
const vec=(x,y,z)=>({x,y,z})
export class Wall {
 constructor(R,kit){
  this.R=R;this.world=new R.World(vec(0,-9.81,0))
  this.world.timestep=1/60
  this.world.maxCcdSubsteps=2
  this.events=new R.EventQueue(true)
  this.nodes={};this.pieces=[];this.lookup=new Map()
  this.tick=0;this.detached=[];this.failures=[];this.history=[];this.pulses=[]
  for(const [id,src] of Object.entries(kit.nodes)){
   const bbox=bounds(src.boxes)
   const center=src.hull?[...([0,1].map(i=>src.hull.reduce((sum,p)=>sum+p[i],0)/3)),bbox[2]]:bbox.slice(0,3)
   const u={...src,id,bbox,center,live:false,damage:0,seed:hash(id),bonds:src.links.map(parent=>({parent,wear:0,broken:false,variance:.9+.2*hash(id+'|'+parent)}))}
   this.nodes[id]=u;this.pieces.push(u)
   const [x,y,z]=center
   const body=this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x,y,z))
   u.body=body
   const soft=u.kind==='batt'||u.kind==='wrap'
   for(const [cx,cy,cz,w,h,d] of u.boxes){
    let col
    if(u.hull){
     const verts=u.hull.flatMap(([px,py])=>[px-x,py-y,-d/2,px-x,py-y,d/2])
     col=R.ColliderDesc.convexHull(new Float32Array(verts))
    }else{
     col=R.ColliderDesc.cuboid(w*.494,h*.491,d*.487).setTranslation(cx-x,cy-y,cz-z)
     if(['deck','rafter'].includes(u.kind))col.setRotation({x:Math.sin(.122173),y:0,z:0,w:Math.cos(.122173)})
    }
    // Flexible layers collide with the ground only. Otherwise the tightly stacked skins
    // of a resting wall can eject paper-thin sheets at unrealistic velocities.
    const mask=u.kind==='anchor'?0x00010007:soft?0x00040001:0x00020003
    col.setCollisionGroups(mask).setDensity(response[u.kind][2]).setFriction(soft?.9:.56).setRestitution(.04)
    col.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(120)
    const collider=this.world.createCollider(col,body)
    this.lookup.set(collider.handle,u)
   }
   u.mass=body.mass()
  }
 }
 fire(mode,x,y,power=1){
  if(!['pull','strike'].includes(mode)||![x,y,power].every(Number.isFinite))throw Error('Invalid test')
  const event={mode,x,y,power:clamp(power,.2,1.6),tick:this.tick,age:0}
  this.pulses.push(event);this.history.push({...event})
 }
 breakBond(u,bond,cause){
  if(bond.broken)return
  bond.broken=true
  this.failures.push({tick:this.tick,id:u.id,via:bond.parent,cause})
 }
 stress(u,load,mode,x,y){
  if(u.live||u.kind==='anchor'||u.kind==='cup')return
  const idx=mode==='pull'?0:1,profile=response[u.kind]
  const intact=u.bonds.filter(b=>!b.broken)
  if(!intact.length)return
  const ratio=load/profile[idx]
  for(const bond of intact){
   const parent=this.nodes[bond.parent]
   const weight=1/(1+distance(parent,x,y)*.38)
   const factor=clamp((u.bonds.length/intact.length)**.6,1,2.3)
   bond.wear+=ratio*weight*factor/bond.variance
   u.damage=Math.max(u.damage,Math.min(1,bond.wear))
   if(bond.wear>=1)this.breakBond(u,bond,profile[idx+3])
  }
 }
 pulse(p){
  const pull=p.mode==='pull'
  const radius=(pull?.48:.56)*Math.sqrt(p.power)
  const duration=pull?54:3
  for(const u of this.pieces){
   if(u.live||!u.bonds.length||u.kind==='cup')continue
   const dist=distance(u,p.x,p.y)
   if(dist>radius*1.55)continue
   // Exterior load envelope, not a measured tool force. A short strike couples deeper.
   const depth=clamp((.096-u.center[2])/.16,0,1)
   const fade=Math.exp(-2.25*(dist/radius)**2)
   const ramp=pull?(p.age+1)*2/(duration+1):[.58,.3,.12][p.age]
   const exposure=pull?(1-depth*.41):(1-depth*.11)
   const demand=p.power*fade*exposure*(pull?ramp/duration:ramp*1.25)
   this.stress(u,demand,p.mode,p.x,p.y)
   if(fade>.035)u.kick={p,fade}
  }
  p.age++
  return p.age<duration
 }
 detach(u){
  u.live=true;u.released=this.tick;this.detached.push(u)
  const B=u.body
  B.setBodyType(this.R.RigidBodyType.Dynamic,true)
  const soft=u.kind==='batt'||u.kind==='wrap'
  B.setLinearDamping(soft?2.8:.12);B.setAngularDamping(soft?3:.41)
  B.enableCcd(!soft)
  // Approximate residual tool motion at release. Unsupported dependants fall under gravity.
  // A distinct initial velocity per fragment avoids coincident debris stacks.
  if(u.kick&&u.kind!=='cup'){
   const {p,fade}=u.kick,pull=p.mode==='pull',sign=pull?1:-1
   const speed=(pull?1.65:3.85)*Math.sqrt(fade*p.power)*(.84+.32*u.seed)
   const lift=pull?.38:.12
   const v=vec((u.center[0]-p.x)*speed*.78,speed*(lift+(u.center[1]-p.y)*.5),sign*speed)
   B.applyImpulse(vec(v.x*B.mass(),v.y*B.mass(),v.z*B.mass()),true)
   B.setAngvel(vec(sign*(.54+u.seed*1.2),speed*(u.seed-.5),.7-u.seed*1.4),true)
  }
  u.mass=B.mass()
 }
 resolve(){
  let changed
  do{
   changed=false
   for(const u of this.pieces){
    if(u.live||!u.bonds.length)continue
    for(const bond of u.bonds)if(this.nodes[bond.parent].live)this.breakBond(u,bond,'support lost')
    if(u.bonds.every(b=>b.broken)){this.detach(u);changed=true}
   }
  }while(changed)
 }
 step(){
  for(const u of this.pieces)u.kick=null
  this.pulses=this.pulses.filter(p=>this.pulse(p))
  this.resolve()
  this.world.step(this.events)
  // Allow an airborne rigid fragment to cause a subsequent local failure. Ignore
  // stationary contacts and a body's first few steps while freeing from its seam.
  this.events.drainContactForceEvents(ev=>{
   let a=this.lookup.get(ev.collider1()),b=this.lookup.get(ev.collider2())
   if(!a.live)[a,b]=[b,a]
   if(!a.live||b.live||b.kind==='anchor'||this.tick-a.released<5)return
   const v=a.body.linvel()
   if(Math.hypot(v.x,v.y,v.z)<.8)return
   const J=ev.totalForceMagnitude()/60
   if(J<2.5)return
   const t=a.body.translation()
   this.stress(b,Math.min(.74,J/70),'strike',t.x,t.y)
  })
  this.resolve();this.tick++
 }
 stats(){
  const result={released:this.detached.length,broken:this.failures.length,mass:0,byKind:{},byCause:{}}
  for(const u of this.detached){
   result.byKind[u.kind]=(result.byKind[u.kind]||0)+1
   result.mass+=u.mass
  }
  for(const f of this.failures)result.byCause[f.cause]=(result.byCause[f.cause]||0)+1
  result.mass=+result.mass.toFixed(2)
  return result
 }
 free(){this.events.free();this.world.free()}
}
