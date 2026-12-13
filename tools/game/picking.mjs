// Static parts never need a world-wide picking scan. Trace the grid in
// distance order, testing each part at most once. Loose parts, split ends
// and moving fittings are handled separately by Site.
const key=(x,y,z)=>(x*1024+y)*1024+z
export class PickGrid{
 constructor(units,fittings){
  this.cells=new Map()
  this.seen=new Uint32Array(units.length)
  this.serial=0
  this.list=[]
  for(const u of units){
   if(fittings.has(u)||u.live)continue
   const {p,s,box:{axes:a}}=u
   // Use visible extents (colliders are inset) and allow for elastic flex.
   const extent=k=>.16+.5*(Math.abs(a[k])*s[0]+Math.abs(a[k+3])*s[1]+Math.abs(a[k+6])*s[2])
   const w=extent(0),h=extent(1),d=extent(2)
   for(let x=Math.floor(p.x-w);x<=p.x+w;x++)for(let y=Math.floor(p.y-h);y<=p.y+h;y++)for(let z=Math.floor(p.z-d);z<=p.z+d;z++){
    const k=key(x,y,z)
    let bucket=this.cells.get(k)
    if(!bucket)this.cells.set(k,bucket=[])
    bucket.push(u)
   }
  }
 }
 trace(o,r,limit){
  const {seen,list,cells}=this
  if(this.serial===0xffffffff){seen.fill(0);this.serial=0}
  const stamp=++this.serial
  list.length=0
  let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z)
  const dx=Math.abs(1/r.x),dy=Math.abs(1/r.y),dz=Math.abs(1/r.z)
  const sx=Math.sign(r.x),sy=Math.sign(r.y),sz=Math.sign(r.z)
  let tx=sx?(x+(sx>0)-o.x)/r.x:Infinity
  let ty=sy?(y+(sy>0)-o.y)/r.y:Infinity
  let tz=sz?(z+(sz>0)-o.z)/r.z:Infinity
  for(let t=0;t<=limit;){
   const bucket=cells.get(key(x,y,z))
   if(bucket)for(const u of bucket)if(!u.live&&seen[u.i]!==stamp){
    seen[u.i]=stamp;list.push(u)
   }
   if(tx<=ty&&tx<=tz){t=tx;x+=sx;tx+=dx}
   else if(ty<=tz){t=ty;y+=sy;ty+=dy}
   else{t=tz;z+=sz;tz+=dz}
  }
  return list
 }
}
