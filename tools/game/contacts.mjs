// Fixed-rate fallback for expensive WASM frames. The same oriented boxes, tool
// pins, structural graph and grading IDs stay in use. Ground-only fragments use
// a closed-form contact response. Heavy pieces also exchange normal impulses.
import {v,quat,clamp} from './machine.mjs'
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
function radius(box,x,y,z){
 const a=box.axes,h=box.half
 return abs(a[0]*x+a[1]*y+a[2]*z)*h[0]+abs(a[3]*x+a[4]*y+a[5]*z)*h[1]+abs(a[6]*x+a[7]*y+a[8]*z)*h[2]
}
// Separating axis test, retaining the shallowest axis for the impulse.
const normal=v()
let depth,dx,dy,dz
function test(a,b,x,y,z){
 const dot=dx*x+dy*y+dz*z
 const d=radius(a,x,y,z)+radius(b,x,y,z)-abs(dot)
 if(d<=0)return false
 if(d<depth){depth=d;normal.set(x,y,z);if(dot<0)normal.negate()}
 return true
}
function overlap(a,b){
 dx=a.p.x-b.p.x;dy=a.p.y-b.p.y;dz=a.p.z-b.p.z
 if(abs(dx)>a.x+b.x||abs(dy)>a.y+b.y||abs(dz)>a.z+b.z)return false
 const A=a.axes,B=b.axes
 depth=Infinity
 for(let i=0;i<9;i+=3){
  if(!test(a,b,A[i],A[i+1],A[i+2])||!test(a,b,B[i],B[i+1],B[i+2]))return false
 }
 for(let i=0;i<9;i+=3)for(let j=0;j<9;j+=3){
  const x=A[i+1]*B[j+2]-A[i+2]*B[j+1],y=A[i+2]*B[j]-A[i]*B[j+2],z=A[i]*B[j+1]-A[i+1]*B[j]
  const r=x*x+y*y+z*z
  if(r<1e-8)continue
  const l=1/sqrt(r)
  if(!test(a,b,x*l,y*l,z*l))return false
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
const key=(x,z,y)=>(x*512+z)*4096+y
// Small 3D cells containing the fixed structure or sleeping debris. Moving
// bodies use a separate grid, rebuilt from active IDs only.
function insert(grid,u,active,cells){
 const {horizontal:h,vertical:v}=grid
 const a=u.box,p=a.p
 for(let x=Math.floor(h*(p.x-a.x));x<=h*(p.x+a.x);x++)for(let z=Math.floor(h*(p.z-a.z));z<=h*(p.z+a.z);z++)for(let y=Math.floor(v*(p.y-a.y));y<=v*(p.y+a.y);y++){
  const id=key(x,z,y)
  let cell=grid.get(id)
  if(!cell){cell=[];grid.set(id,cell)}
  if(!active)cells.push(cell)
  else if(!cell.length)active.push(cell)
  cell.push(u)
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
  this.velocity=v();this.spin=v();this.sleeping=false;this.rest=0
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
 const slab=p.x>7.675&&p.x<16.225&&p.z>-5.475&&p.z<9.075
 const y=(slab?.204:0)+a.y
 if(p.y>y+.0005)return false
 p.y=y
 if(vel.y<0)vel.y=vel.y< -2?-vel.y*.083:0
 vel.x*=.885;vel.z*=.885
 b.spin.multiplyScalar(.8)
 // Damped rolling toward a stable face about the support edge. A narrow
 // vertical board tips onto its side but a broad panel can lie still.
 const k=b.shortest
 axis.set(a.axes[3*k],a.axes[3*k+1],a.axes[3*k+2])
 if(axis.y<0)axis.negate()
 const strength=u.flat?.35:.105
 dq.setFromUnitVectors(axis,up).multiply(u.q)
 u.q.slerp(dq,strength)
 pose(a,p,u.q);p.y=(slab?.204:0)+a.y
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
  this.job=job;this.fixed=new Map();this.moving=new Map();this.occupied=[];this.sleepers=new Map()
  // Floor plates span metres. A brick-sized grid would repeatedly
  // enumerate the same neighbours in hundreds of cells per contact.
  const large=job.bearings.some(g=>g.length>=12)
  this.horizontal=large?.75:3;this.vertical=large?1:5
  for(const grid of [this.fixed,this.moving,this.sleepers]){
   grid.horizontal=this.horizontal;grid.vertical=this.vertical
  }
  this.serial=0;this.seen=new Uint32Array(job.units.length)
  for(const u of job.units){
   const h=u.s.map(x=>max(.009,x*.456))
   if(u.kind==='glass'){h[0]*=.61;h[1]*=.61}
   u.box=pose(shape(h),u.p,u.q)
   u.motion=new Motion()
   u.motion.shortest=h.indexOf(min(...h))
   if(!u.live)insert(this.fixed,u,null,u.fixedCells=[])
   else{
    const b=u.motion
    b.velocity.copy(u.body.linvel());b.spin.copy(u.body.angvel())
    if(u.quiet){b.sleep();this.park(u)}
    else insert(this.moving,u,this.occupied)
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
 removeFixed(u){
  unlink(u.fixedCells,u)
  u.fixedCells=null
 }
 refit(u){
  // Only moving fixed fittings need to migrate between broad-phase cells.
  const {horizontal:h,vertical:v}=this,{p,x,z,y}=u.box
  const key=[Math.floor(h*(p.x-x)),Math.floor(h*(p.x+x)),Math.floor(h*(p.z-z)),Math.floor(h*(p.z+z)),Math.floor(v*(p.y-y)),Math.floor(v*(p.y+y))].join(',')
  if(key===u.cells)return
  u.cells=key
  this.removeFixed(u)
  insert(this.fixed,u,null,u.fixedCells=[])
 }
 park(u){
  if(u.flat)return
  insert(this.sleepers,u,null,u.parkedCells=[])
 }
 wake(u){
  if(u.quiet){
   unlink(u.parkedCells,u)
   u.parkedCells=null
   u.quiet=false
  }
  u.motion.wakeUp()
  this.job.active.add(u)
 }
 visit(box,callback,mover=null,r=0){
  const {horizontal:h,vertical:v}=this,p=box.p,seen=this.seen,id=++this.serial
  for(let x=Math.floor(h*(p.x-box.x));x<=h*(p.x+box.x);x++)for(let z=Math.floor(h*(p.z-box.z));z<=h*(p.z+box.z);z++)for(let y=Math.floor(v*(p.y-box.y));y<=v*(p.y+box.y);y++){
   const k=key(x,z,y)
   for(let n=0;n<3;n++){
    const cell=(n===0?this.fixed:n===1?this.moving:this.sleepers).get(k)
    if(!cell)continue
    for(let index=0;index<cell.length;index++){
     const u=cell[index]
     if(seen[u.i]===id)continue
     seen[u.i]=id
     if(u.box===box||u.flat||(n===0&&u.live)||mover&&u.light)continue
     // Test each moving pair once, before doing the 15-axis box test.
     if(mover&&u.live&&!u.quiet&&u.i>mover.i)continue
     if(contact(u.box,box,r)){
      callback(u,normal)
      // A release or wake swaps the last neighbour into this slot.
      if(cell[index]!==u)index--
     }
    }
   }
  }
 }
 query(t,i,velocity,callback){
  this.visit(this.job.tools[i].box,(u,n)=>{
   callback(u,n)
   if(!u.live||this.job.lift?.u===u||velocity.lengthSq()<.000576)return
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
  vel.multiplyScalar(1/(1+dt*(u.kind==='batt'?2.9:.39))).clampLength(0,13)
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
  b.grounded=floor(u,a,b)||u.tree&&p.z-a.z< -11.3&&Math.abs(vel.y)<.01
 }
 step(){
  const job=this.job
  for(const cell of this.occupied)cell.length=0
  this.occupied.length=0
  for(const u of job.active){
   this.integrate(u)
   if(!u.flat)insert(this.moving,u,this.occupied)
  }
  for(const u of job.active){
   const b=u.motion
   if(!u.light&&!u.flat&&job.lift?.u!==u){
    this.visit(u.box,other=>{
     if(other===job.lift?.u)return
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
     const share=other.live&&!other.quiet?other.mass/(other.mass+u.mass):1
     const impulse=impact*share
     if(!other.live&&job.tick-u.since>9&&impulse*u.mass>14&&!(u.mass>7&&b.velocity.y<-.68))
      job.damage(other,min(1.16,impulse*u.mass/75),b.velocity)
     if(other.live&&impact>1.15&&impulse*u.mass>3&&other.quiet)this.wake(other)
     if(other.live&&!other.quiet)other.motion.velocity.addScaledVector(normal,impact*(1-share))
     b.velocity.addScaledVector(normal,-impulse)
     u.p.addScaledVector(normal,-min(.055,depth*.42)*share)
     if(normal.y<-.68){
      b.grounded=true
      if(u.crosscut&&Math.abs(u.box.axes[4])>.12)supportedPost(u,b)
      else{b.velocity.x*=.9;b.velocity.z*=.9;b.spin.multiplyScalar(.8)}
     }
    },u)
    floor(u,u.box,b)
   }
   if(b.grounded&&!u.press&&job.lift?.u!==u&&b.velocity.lengthSq()<.008&&b.spin.lengthSq()<.019)b.rest++
   else b.rest=0
   if(b.rest>=24){
    b.sleep();u.quiet=true;job.active.delete(u);this.park(u)
   }
   job.updatePose(u)
  }
  job.resolve()
 }
}
