import {v,clamp} from './machine.mjs'
import {axes,capacity,cutBasis,materialFor,slotAngle} from './materials.mjs'
import {reach} from './scale.mjs'

// Framing holds the bar in a single plane until the operator lifts it.
// Sheet goods and fittings still accept the tip for starting an opening.
export function framing(u){
 return ['stud','plate','timber','rafter','sash','trim'].includes(u.kind)&&
  !u.tree&&!u.fitting&&u.material!=='panel'&&u.model!=='floor'&&materialFor(u).sound==='wood'
}
const halfPi=Math.PI/2
export class SawPass{
 constructor(hit,p,ray){
  this.hit={...hit,local:hit.local.clone(),point:hit.point.clone(),pass:this}
  this.origin=hit.local.clone()
  this.distance=hit.distance
  this.eye=hit.point.clone().addScaledVector(ray,-hit.distance)
  this.ray=ray.clone()
  this.up=v(-Math.cos(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),Math.sin(p.yaw)*Math.sin(p.pitch))
  this.right=v(Math.sin(p.yaw),0,Math.cos(p.yaw))
  this.x=this.y=this.at=this.target=0
  this.mark=null
  this.pending=[]
 }
 assist(p,list){
  if(this.tangent)return
  const u=this.hit.u,grain=u.grainAxis??u.s.indexOf(Math.max(...u.s))
  if(!axes(this.hit.side).includes(grain))return
  this.assisted=true
  this.drag(10,0,p,list,false)
  // The same motor and cutting resistance drive both strokes.
  this.pending.length=0
  const left=-this.min<this.max
  this.pending.push(left?this.min:this.max)
  this.target=left?this.max:this.min
 }
 drag(dx,dy,p,list,override){
  const {hit,up,right,ray,origin}=this,{u,side}=hit
  const [a,b]=axes(side)
  // Pick the direction from the first deliberate stroke, filtering a
  // few pixels of tremor. Reversals run back through the same groove.
  if(!this.tangent){
   this.x+=dx;this.y-=dy
   const span=Math.hypot(this.x,this.y)
   if(span<4)return
   let x=this.x/span,y=this.y/span
   if(Math.abs(y)<.115){x=Math.sign(x);y=0}
   if(Math.abs(x)<.115){x=0;y=Math.sign(y)}
   const inv=u.q.clone().invert(),localRay=ray.clone().applyQuaternion(inv)
   const screen=right.clone().multiplyScalar(x).addScaledVector(up,y)
   let angle=cutBasis(hit,localRay,screen.applyQuaternion(inv))
   const grain=u.grainAxis??u.s.indexOf(Math.max(...u.s))
   const cross=grain===b?0:halfPi
   this.widthAxis=grain===b?a:grain===a?b:undefined
   if(this.assisted)angle=cross
   else if(override)angle=cross===0?halfPi:0
   else if((y===0&&grain===b&&Math.abs(up.y)>.55)||Math.abs(Math.sin(angle-cross))<.12)angle=cross
   // Snap a fresh pass to a nearby, parallel groove, including across saves.
   for(const m of list||[]){
    if(m[4]!==side||m[5]!==4||Math.abs(Math.sin(slotAngle(m)-angle))>.14)continue
    const c=Math.cos(slotAngle(m)),s=Math.sin(slotAngle(m))
    const h=origin.getComponent(a)-m[a],v=origin.getComponent(b)-m[b]
    const gap=v*c-h*s
    if(Math.abs(gap)>.009||Math.abs(h*c+v*s)>m[3]+.012)continue
    origin.setComponent(a,origin.getComponent(a)+s*gap)
    origin.setComponent(b,origin.getComponent(b)-c*gap)
    this.mark=m;angle=slotAngle(m);hit.sx=m[9];hit.sy=m[10]
    break
   }
   hit.angle=angle
   this.tangent=v().setComponent(a,Math.cos(angle)).setComponent(b,Math.sin(angle))
   this.world=this.tangent.clone().applyQuaternion(u.q)
   const rx=this.world.dot(right),ry=this.world.dot(up)
   this.projection=Math.max(.2,Math.hypot(rx,ry))
   this.rx=rx/this.projection;this.ry=ry/this.projection
   hit.roll=(1+Math.atan2(ry,rx)/halfPi+2)%2
   this.min=-Infinity;this.max=Infinity
   for(const i of [a,b]){
    const t=this.tangent.getComponent(i),o=origin.getComponent(i),h=u.s[i]/2
    if(Math.abs(t)<1e-6)continue
    this.min=Math.max(this.min,(-Math.sign(t)*h-o)/t)
    this.max=Math.min(this.max,(Math.sign(t)*h-o)/t)
   }
   const along=this.distance*this.world.dot(ray)
   const spanReach=Math.sqrt(Math.max(0,reach[p.tool]**2-this.distance**2+along**2))
   this.min=Math.max(this.min,-along-spanReach)
   this.max=Math.min(this.max,-along+spanReach)
   const pad=p.tool===1?.006:.011
   // Allow a little leeway when starting on the bevel at either edge.
   const across=this.widthAxis==null?1:Math.abs(this.tangent.getComponent(this.widthAxis))
   const edge=Math.min(.024/Math.max(.45,across),.18*(this.max-this.min))
   this.low=-this.min<=edge?this.min:-pad
   this.high=this.max<=edge?this.max:pad
   if(this.mark){
    const mid=v().fromArray(this.mark).sub(origin).dot(this.tangent)
    this.low=mid-this.mark[3];this.high=mid+this.mark[3]
   }
   dx=this.x;dy=-this.y
  }
  const movement=(dx*this.rx-dy*this.ry)*.00165*this.distance/this.projection
  const target=clamp(this.target+movement,this.min,this.max)
  if(Math.abs(target-this.target)<.00001)return
  this.grace=14
  const from=this.pending.at(-1)??this.at
  if((target-this.target)*(this.target-from)<0&&Math.abs(this.target-from)>.008&&this.pending.length<3)
   this.pending.push(this.target)
  this.target=target
 }
 advance(p,work){
  if(!this.tangent)return false
  const dest=this.pending[0]??this.target
  const depth=this.mark?.[7]||0
  if(Math.abs(dest-this.at)<.0001&&depth>=1){
   if(this.pending.length)this.pending.shift()
   return false
  }
  const step=Math.min(.013,work*.32)*(.17+.83*depth)
  this.at+=clamp(dest-this.at,-step,step)
  if(Math.abs(dest-this.at)<.0001)this.pending.shift()
  const h=this.hit
  h.local.copy(this.origin).addScaledVector(this.tangent,this.at)
  h.point.copy(h.local).applyQuaternion(h.u.q).add(h.u.p)
  const offset=h.point.clone().sub(this.eye),m=p.motor
  m.slideX=offset.dot(this.right);m.slideY=offset.dot(this.up)
  m.extension=h.distance=offset.dot(this.ray)
  return true
 }
 record(list,tool,work){
  const h=this.hit
  if(!this.mark){
   if(list.length>=capacity)return null
   this.mark=[...this.origin.toArray(),0,h.side,4,0,0,h.angle,h.sx,h.sy]
   list.push(this.mark)
  }
  const m=this.mark,old=m[7],r=m[3],pad=tool===1?.006:.011
  this.low=Math.min(this.low,this.at-pad)
  this.high=Math.max(this.high,this.at+pad)
  const mid=(this.low+this.high)*.5
  for(let i=0;i<3;i++)m[i]=this.origin.getComponent(i)+mid*this.tangent.getComponent(i)
  m[3]=(this.high-this.low)*.5
  m[6]=(tool===1?.0032:.006)/m[3]
  m[7]=Math.min(1,old+work*3.1)
  m[12]=this.widthAxis
  return {mark:m,opened:m[7]>=1&&(old<1||m[3]>r)}
 }
}
