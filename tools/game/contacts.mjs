// Fixed-rate fallback for expensive WASM frames. The same oriented boxes, tool
// pins, structural graph and grading IDs stay in use. Ground-only fragments use
// a closed-form contact response. Heavy pieces also exchange normal impulses.
import {v,quat,clamp,floorHeight} from './machine.mjs'
import {dt} from './clock.mjs'
const {abs,min,max,sqrt}=Math
const up=v(0,1,0)
export function shape(s){
 const o={half:s,axes:new Float64Array(9),p:null,x:0,y:0,z:0}
 return o
}
export function pose(box,p,q){
 const {x,y,z,w}=q,a=box.axes,h=box.half
 a[0]=1-2*(y*y+z*z);a[1]=2*(x*y+z*w);a[2]=2*(x*z-y*w)
 a[3]=2*(x*y-z*w);a[4]=1-2*(x*x+z*z);a[5]=2*(y*z+x*w)
 a[6]=2*(x*z+y*w);a[7]=2*(y*z-x*w);a[8]=1-2*(x*x+y*y)
 box.p=p
 box.x=abs(a[0])*h[0]+abs(a[3])*h[1]+abs(a[6])*h[2]
 box.y=abs(a[1])*h[0]+abs(a[4])*h[1]+abs(a[7])*h[2]
 box.z=abs(a[2])*h[0]+abs(a[5])*h[1]+abs(a[8])*h[2]
 return box
}
// OBB SAT in A's local frame. Reuse the nine axis dot products for all
// 15 tests. Edge axes need normalizing only if they win minimum overlap.
const normal=v(),rot=new Float64Array(9),absolute=new Float64Array(9),offset=new Float64Array(3)
let depth
function overlap(a,b){
 const dx=a.p.x-b.p.x,dy=a.p.y-b.p.y,dz=a.p.z-b.p.z
 if(abs(dx)>=a.x+b.x||abs(dy)>=a.y+b.y||abs(dz)>=a.z+b.z)return false
 const A=a.axes,B=b.axes,ha=a.half,hb=b.half
 depth=Infinity
 for(let i=0;i<3;i++){
  const k=i*3,x=A[k],y=A[k+1],z=A[k+2],t=dx*x+dy*y+dz*z
  offset[i]=t
  for(let j=0;j<3;j++){
   const n=j*3
   absolute[k+j]=abs(rot[k+j]=x*B[n]+y*B[n+1]+z*B[n+2])
  }
  const d=ha[i]+absolute[k]*hb[0]+absolute[k+1]*hb[1]+absolute[k+2]*hb[2]-abs(t)
  if(d<=0)return false
  if(d<depth){depth=d;normal.set(x,y,z);if(t<0)normal.negate()}
 }
 for(let j=0;j<3;j++){
  const k=j*3,x=B[k],y=B[k+1],z=B[k+2],t=dx*x+dy*y+dz*z
  const d=hb[j]+absolute[j]*ha[0]+absolute[j+3]*ha[1]+absolute[j+6]*ha[2]-abs(t)
  if(d<=0)return false
  if(d<depth){depth=d;normal.set(x,y,z);if(t<0)normal.negate()}
 }
 for(let i=0;i<3;i++){
  const u=(i+1)%3,w=(i+2)%3,k=3*i
  for(let j=0;j<3;j++){
   const ax=rot[u*3+j],ay=rot[w*3+j],len2=ax*ax+ay*ay
   if(len2<1e-8)continue
   const l=(j+1)%3,m=(j+2)%3
   const t=offset[w]*ax-offset[u]*ay
   const d=ha[u]*abs(ay)+ha[w]*abs(ax)+hb[l]*absolute[k+m]+hb[m]*absolute[k+l]-abs(t)
   if(d<=0)return false
   if(d*d>=depth*depth*len2)continue
   const inv=1/sqrt(len2),q=j*3
   depth=d*inv
   normal.set(A[k+1]*B[q+2]-A[k+2]*B[q+1],A[k+2]*B[q]-A[k]*B[q+2],A[k]*B[q+1]-A[k+1]*B[q]).multiplyScalar(t<0?-inv:inv)
  }
 }
 return true
}
// A shared contact normal gives both backends the same approach test.
// The ball uses the closest point on each oriented fragment, including edges.
export function contact(a,b,r=0){
 if(!overlap(a,b))return null
 if(!r)return normal
 const off=delta.copy(b.p).sub(a.p),A=a.axes
 for(let i=0;i<9;i+=3){
  const h=a.half[i/3],k=clamp(off.x*A[i]+off.y*A[i+1]+off.z*A[i+2],-h,h)
  off.x-=A[i]*k;off.y-=A[i+1]*k;off.z-=A[i+2]*k
 }
 const d=off.length()
 if(d>r)return null
 if(d>.00001){depth=r-d;normal.copy(off).multiplyScalar(-1/d)}
 return normal
}
// The main slab has a dense core. Address its cells directly, with a
// sparse spill area for tall sites, the road and outlying debris.
function bucketAt(grid,x,z,y,create){
 if((x>>>0)<64&&((z+32)>>>0)<80&&((y+4)>>>0)<40){
  const i=(x*80+z+32)*40+y+4
  return grid.core[i]||(create?(grid.core[i]=[null,null,null,null]):null)
 }
 const id=(x*512+z)*4096+y
 let bucket=grid.cells.get(id)
 if(!bucket&&create)grid.cells.set(id,bucket=[null,null,null,null])
 return bucket
}
// One lookup per spatial cell. Keep fixed, moving and sleeping occupants
// in separate lists so only the moving list needs rebuilding each tick.
function insert(grid,u,n,active,cells){
 const {horizontal:h,vertical:v}=grid
 // Only tool queries need the lightweight moving fragments. Keep
 // them out of the candidate lists visited by every heavy body.
 if(active&&u.light)n=3
 const a=u.box,p=a.p
 for(let x=Math.floor(h*(p.x-a.x));x<=h*(p.x+a.x);x++)for(let z=Math.floor(h*(p.z-a.z));z<=h*(p.z+a.z);z++)for(let y=Math.floor(v*(p.y-a.y));y<=v*(p.y+a.y);y++){
  const bucket=bucketAt(grid,x,z,y,true)
  if(active){
   // Reuse the high-water capacity of each moving bin. Clearing an
   // array's length on every tick can discard its backing allocation.
   const list=bucket[n]??={items:[],count:0}
   if(!list.count)active.push(list)
   list.items[list.count++]=u
  }else{
   const cell=bucket[n]??=[]
   cells.push(cell);cell.push(u)
  }
 }
}
function unlink(cells,u){
 if(!cells)return
 for(const cell of cells){
  const i=cell.indexOf(u)
  if(i>=0){cell[i]=cell[cell.length-1];cell.pop()}
 }
}
class Motion{
 constructor(){
  this.velocity=v();this.spin=v();this.sleeping=false;this.rest=0;this.grounded=false;this.support=null
 }
 linvel(){return this.velocity}
 angvel(){return this.spin}
 setLinvel(p){this.velocity.copy(p)}
 setAngvel(p){this.spin.copy(p)}
 wakeUp(){this.sleeping=false;this.rest=0}
 sleep(){this.sleeping=true;this.velocity.setScalar(0);this.spin.setScalar(0)}
}
const dq=quat(),axis=v(),tangent=v(),delta=v()
function floor(u,a,b){
 const p=u.p,vel=b.velocity
 const ground=floorHeight(p.x,p.z),y=ground+a.y
 if(p.y>y+.0005)return false
 b.support=null
 p.y=y
 if(vel.y<0)vel.y=vel.y< -2?-vel.y*(u.mass>=40?.022:.083):0
 vel.x*=.885;vel.z*=.885
 b.spin.multiplyScalar(.8)
 // Damped rolling toward a stable face about the support edge. A narrow
 // vertical board tips onto its side but a broad panel can lie still.
 let k=b.shortest
 // A broad block resting squarely on a face must never roll uphill
 // merely because another dimension is shorter.
 if(u.mass>=40&&!u.flat){
  const n=a.axes
  k=abs(n[1])>abs(n[4])?0:1
  if(abs(n[7])>abs(n[k*3+1]))k=2
  if(abs(n[k*3+1])<.92)k=b.shortest
 }
 axis.set(a.axes[3*k],a.axes[3*k+1],a.axes[3*k+2])
 if(axis.y<0)axis.negate()
 const strength=u.flat?.35:.105
 dq.setFromUnitVectors(axis,up).multiply(u.q)
 if(!u.flat&&u.mass>=40){
  const tilt=axis.y
  const vertical=a.half[k]*tilt
  const other=a.y-vertical
  if(other*tilt<vertical*(1-tilt*tilt))return true
 }
 u.q.slerp(dq,strength)
 pose(a,p,u.q);p.y=ground+a.y
 return true
}
// Use the bottom edge as a pivot while a sawn post bears on a footing.
// Once its centre crosses the edge, gravity increases the lean. Damping
// every rotational component equally can freeze it mid-fall.
function supportedPost(u,b){
 const a=u.box.axes
 axis.set(a[3],a[4],a[5])
 if(axis.y<0)axis.negate()
 const lean=Math.hypot(axis.x,axis.z),h=u.s[1]
 if(lean<.001||axis.y<.12)return
 const edge=Math.hypot(u.s[0],u.s[2])*.707
 const acceleration=1.5*9.81/h*max(0,lean-axis.y*edge/h)
 tangent.crossVectors(up,axis).multiplyScalar(1/lean)
 b.spin.addScaledVector(tangent,acceleration*dt)
 // The centre travels about the support at half the length of the post.
 delta.crossVectors(b.spin,axis).multiplyScalar(h*.5)
 b.velocity.x+=(delta.x-b.velocity.x)*.24
 b.velocity.z+=(delta.z-b.velocity.z)*.24
}
export class Contacts{
 constructor(job){
  this.job=job;this.core=new Array(64*80*40);this.cells=new Map();this.occupied=[]
  // Floor plates span metres. A brick-sized grid would repeatedly
  // enumerate the same neighbours in hundreds of cells per contact.
  const large=job.bearings.some(g=>g.length>=12)
  // Rotating sheets cover hundreds of brick-sized cells. Coarser
  // bins reduce those writes while retaining the full box test.
  this.horizontal=large?.75:1.55;this.vertical=large?1:2.4

  this.serial=0;this.seen=new Uint32Array(job.units.length)
  for(const u of job.units){
   const h=u.s.map(x=>max(.009,x*.456))
   if(u.kind==='glass'){h[0]*=.61;h[1]*=.61}
   u.box=pose(shape(h),u.p,u.q)
   u.motion=new Motion()
   u.motion.shortest=h.indexOf(min(...h))
   if(!u.live)insert(this,u,0,null,u.fixedCells=[])
   else{
    const b=u.motion
    b.velocity.copy(u.body.linvel());b.spin.copy(u.body.angvel())
    // Reacquire support contacts when switching from Rapier mid-collapse.
    if(u.quiet&&!u.light&&!u.flat&&u.p.y-u.box.y>floorHeight(u.p.x,u.p.z)+.015){u.quiet=false;job.active.add(u)}
    if(u.quiet){b.sleep();this.park(u)}
    else insert(this,u,1,this.occupied)
   }
  }
 }
 section(u,created){
  if(created){
   u.body=u.motion=new Motion()
   if(u.i>=this.seen.length){
    const seen=new Uint32Array(this.seen.length*2)
    seen.set(this.seen);this.seen=seen
   }
  }
  const h=u.box.half
  u.motion.shortest=h.indexOf(min(...h))
  u.cells=null
  this.refit(u)
 }
 // Resting piles form a directed chain down to the ground. A change
 // below wakes only the fragments whose weight that surface carries.
 unseat(u){
  if(!u.restingOnTop?.size)return
  for(const piece of u.restingOnTop)this.wake(piece)
  u.restingOnTop.clear()
 }
 removeFixed(u){
  this.unseat(u)
  unlink(u.fixedCells,u)
  u.fixedCells=null
 }
 refit(u){
  // A door can move out from under a piece without crossing a grid boundary.
  this.unseat(u)
  // Only moving fixed fittings need to migrate between broad-phase cells.
  const {horizontal:h,vertical:v}=this,{p,x,z,y}=u.box
  const key=[Math.floor(h*(p.x-x)),Math.floor(h*(p.x+x)),Math.floor(h*(p.z-z)),Math.floor(h*(p.z+z)),Math.floor(v*(p.y-y)),Math.floor(v*(p.y+y))].join(',')
  if(key===u.cells)return
  u.cells=key
  this.removeFixed(u)
  insert(this,u,0,null,u.fixedCells=[])
 }
 park(u){
  if(u.flat)return
  const support=u.motion.support
  if(support)(support.restingOnTop??=new Set()).add(u)
  insert(this,u,2,null,u.parkedCells=[])
 }
 wake(u){
  if(u.quiet){
   u.motion.support?.restingOnTop?.delete(u)
   u.motion.support=null
   this.unseat(u)
   unlink(u.parkedCells,u)
   u.parkedCells=null
   u.quiet=false
  }
  u.motion.wakeUp()
  this.job.active.add(u)
 }
 visit(box,callback,mover=null,r=0){
  if(this.serial===0xffffffff){this.seen.fill(0);this.serial=0}
  const {horizontal:h,vertical:v}=this,p=box.p,seen=this.seen,id=++this.serial
  for(let x=Math.floor(h*(p.x-box.x));x<=h*(p.x+box.x);x++)for(let z=Math.floor(h*(p.z-box.z));z<=h*(p.z+box.z);z++)for(let y=Math.floor(v*(p.y-box.y));y<=v*(p.y+box.y);y++){
   const bucket=bucketAt(this,x,z,y,false)
   if(!bucket)continue
   for(let n=0;n<(mover?3:4);n++){
    const list=bucket[n]
    if(!list)continue
    const moving=n===1||n===3
    const cell=moving?list.items:list
    for(let index=0;index<(moving?list.count:cell.length);index++){
     const u=cell[index]
     if(seen[u.i]===id)continue
     seen[u.i]=id
     if(u.box===box||u.flat||(n===0&&u.live)||mover&&u.light)continue
     // Test each moving pair once, before doing the 15-axis box test.
     if(mover&&u.live&&!u.quiet&&u.i>mover.i)continue
     if(contact(u.box,box,r)){
      if(mover)this.collide(mover,u)
      else callback(u,normal)
      // A release or wake swaps the last neighbour into this slot.
      if(cell[index]!==u)index--
     }
    }
   }
  }
 }
 query(t,i,velocity,callback){
  // The first machine contact after a walk needs a full moving list,
  // including paper, siding, glazing and other ground-only fragments.
  if(this.walking){
   this.walking=false
   this.clearMoving()
   for(const u of this.job.active)if(!u.flat)insert(this,u,1,this.occupied)
  }
  this.visit(this.job.tools[i].box,(u,n)=>{
   callback(u,n)
   if(!u.live||this.job.lift?.u===u||this.job.site?.team?.lift?.u===u||velocity.lengthSq()<.000576)return
   const b=u.motion
   // Transmit the approaching normal speed. Resting tools do no work.
   const approach=velocity.dot(normal)-b.velocity.dot(normal)
   if(approach<=0)return
   this.wake(u)
   b.velocity.addScaledVector(normal,min(approach+depth*3,9))
   b.spin.addScaledVector(tangent.crossVectors(delta.copy(t.p).sub(u.p),normal),min(3,approach))
  },null,t.name==='ball'?t.w/2:0)
 }
 integrate(u){
  const b=u.motion,p=u.p,a=u.box,vel=b.velocity
  if(u.press>0){
   u.q.slerp(u.target,.23);b.spin.setScalar(0);vel.set(0,-1.1,0);u.press--
  }
  vel.y-=9.81*dt
  vel.multiplyScalar(1/(1+dt*(u.drag??.39)))
  // A high fall can exceed the former 13 m/s cap. Limit horizontal
  // motion separately so a sideways hit can't cancel gravity.
  const lateral=vel.x*vel.x+vel.z*vel.z
  if(lateral>169){const scale=13/sqrt(lateral);vel.x*=scale;vel.z*=scale}
  vel.y=clamp(vel.y,-32,13)
  p.addScaledVector(vel,dt)
  b.spin.multiplyScalar(1/(1+dt*(u.light?1.57:.88))).clampLength(0,10)
  const speed=b.spin.length()
  if(speed>.0001)u.q.premultiply(dq.setFromAxisAngle(axis.copy(b.spin).multiplyScalar(1/speed),speed*dt)).normalize()
  pose(a,p,u.q)
  if(p.x< -11+a.x||p.x>20.7-a.x){vel.x*=-.15;p.x=clamp(p.x,-11+a.x,20.7-a.x)}
  if(u.tree&&p.z-a.z< -11.3){
   // Contact the fence at the point along the trunk crossing the rail.
   const z=a.axes[5],t=(-11.3-p.z)/z
   if(Math.abs(t)<a.half[1]){
    const lift=1.79+a.half[0]-p.y-t*a.axes[4]
    if(lift>0){p.y+=lift;vel.y=Math.max(0,vel.y);b.spin.multiplyScalar(.63);vel.z*=.88;vel.x*=.88}
   }
  }else if(p.z< -11+a.z||p.z>13-a.z){vel.z*=-.15;p.z=clamp(p.z,-11+a.z,13-a.z)}
  b.support=null
  const incoming=-vel.y,hit=floor(u,a,b)
  if(hit&&incoming>1.9&&!u.light&&!u.flat)this.job.landing?.(u,incoming)
  b.grounded=hit||u.tree&&p.z-a.z< -11.3&&Math.abs(vel.y)<.01
 }
 collide(u,other){
  const job=this.job,b=u.motion
  if(other===job.lift?.u||other===job.site?.team?.lift?.u)return
  // 'normal' points from u into the neighbour.
  const impact=b.velocity.dot(normal)-(other.live?other.motion.velocity.dot(normal):0)
  if(!other.live&&u.mass>7&&b.velocity.y<-.68&&job.tick-u.since>9){
   // Compute the closing speed at the contact end, including angular
   // velocity. A rotating beam can hit harder at the tip than at its centre.
   delta.copy(other.p).sub(u.p).applyQuaternion(dq.copy(u.q).invert())
   for(let i=0;i<3;i++)delta.setComponent(i,clamp(delta.getComponent(i),-u.box.half[i],u.box.half[i]))
   tangent.crossVectors(b.spin,delta.applyQuaternion(u.q)).add(b.velocity)
   job.dropImpact(u,other,tangent.dot(normal),tangent)
  }
  if(impact<.001)return
  // Decide which masses take part *before* computing equal and
  // opposite impulses. Otherwise a newly woken brick gets no kick.
  if(other.quiet&&impact>1.15&&impact*u.mass>3)this.wake(other)
  if(!other.live&&job.tick-u.since>9&&impact*u.mass>14&&!(u.mass>7&&b.velocity.y<-.68))
   job.damage(other,min(1.16,impact*u.mass/75),b.velocity)
  const mobile=other.live&&!other.quiet
  // For a quiet stack, transmit the small gravitational impulse to
  // the support instead of repeatedly pushing its neighbour down.
  const resting=mobile&&impact<.55
  const braced=resting&&normal.y<-.92&&other.motion.grounded
  const share=!mobile||braced?1:resting&&normal.y>.92&&b.grounded?0:other.mass/(other.mass+u.mass)
  // Release already seeded a velocity for a freshly detached part.
  // Resolve only the closing speed still present after that change.
  const closing=mobile?max(0,b.velocity.dot(normal)-other.motion.velocity.dot(normal)):impact
  const correction=min(.055,max(0,depth-.0003)*.42)
  if(mobile){
   other.motion.velocity.addScaledVector(normal,closing*(1-share))
   other.p.addScaledVector(normal,correction*(1-share))
  }
  b.velocity.addScaledVector(normal,-closing*share)
  u.p.addScaledVector(normal,-correction*share)
  if(mobile&&normal.y>.68&&!other.motion.grounded){
   other.motion.grounded=true
   other.motion.support=u
  }
  if(normal.y<-.68){
   if(!b.grounded)b.support=other
   b.grounded=true
   if(u.crosscut&&Math.abs(u.box.axes[4])>.12)supportedPost(u,b)
   else{b.velocity.x*=.9;b.velocity.z*=.9;b.spin.multiplyScalar(.8)}
  }
 }
 clearMoving(){
  for(const list of this.occupied)list.count=0
  this.occupied.length=0
 }
 step(){
  const job=this.job
  this.clearMoving()
  // Fragments still integrate, bounce and score. Only machines can
  // collide with the lightweight group, so skip its grid writes on foot.
  const walking=this.walking=!!job.site?.p.foot&&!job.site.team?.vehicle
  for(const u of job.active){
   this.integrate(u)
   if(!u.flat&&!(walking&&u.light))insert(this,u,1,this.occupied)
  }
  for(const u of job.active){
   if(!u.light&&!u.flat&&job.lift?.u!==u&&job.site?.team?.lift?.u!==u){
    this.visit(u.box,null,u)
   }
  }
  // A later pair can still move the first body. Only grade and park a
  // pose after every impulse for the tick has been applied.
  for(const u of job.active){
   const b=u.motion
   if(!u.light&&!u.flat&&job.lift?.u!==u&&job.site?.team?.lift?.u!==u&&floor(u,u.box,b))b.grounded=true
   if(b.grounded&&!u.press&&job.lift?.u!==u&&job.site?.team?.lift?.u!==u&&b.velocity.lengthSq()<.008&&b.spin.lengthSq()<.019)b.rest++
   else b.rest=0
   if(b.rest>=24&&(!b.support?.live||b.support.quiet)){
    b.sleep();u.quiet=true;job.active.delete(u);this.park(u)
   }
   job.updatePose(u)
  }
  job.resolve()
 }
}
