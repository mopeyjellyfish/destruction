// The two ends of each brick overlap separate beds. A single end can
// bridge a missing neighbour. A row borne by too few ends cracks under
// the weight of the stack above it. Only damaged rows need reevaluation.
export class Masonry{
 constructor(job){
  this.job=job
  this.rows=new Map();this.top=0
  this.damaged=new Set()
  for(const u of job.units){
   if(u.material!=='masonry')continue
   const key=Math.round(u.p.y*1000)+(u.panel??0)*10000
   let row=this.rows.get(key)
   if(!row)this.rows.set(key,row={units:[],lost:0,y:u.p.y})
   row.units.push(u);u.bed=row;this.top=Math.max(this.top,u.p.y)
  }
 }
 remove(u){
  u.bed.lost++
  this.damaged.add(u.bed)
  for(const child of u.children)if(child.bed)this.damaged.add(child.bed)
 }
 step(){
  if(!this.damaged.size)return
  for(const row of [...this.damaged]){
   const left=row.units.length-row.lost
   if(!left){this.damaged.delete(row);continue}
   // Allow a few ticks for the fracture to propagate up the shaft.
   // Partial bearing is stronger when there is little weight overhead.
   let bearing=0
   for(const u of row.units)if(!u.live)bearing+=u.links.length?u.left/u.links.length:1
   const overburden=Math.min(1,Math.max(0,(this.top-row.y)/3))
   // Thin walls have less reserve than the four interlocked faces of a stack.
   const reserve=row.units[0].panel===undefined?.24+.19*overburden:.42+.32*overburden
   const overloaded=bearing<row.units.length*reserve
   let pending=false
   for(const u of row.units){
    if(u.live)continue
    if(u.links.length&&!u.left||overloaded){
     pending=true
     u.sag=(u.sag||0)+1
     if(u.sag>=(u.left||!u.links.length?5:1)+Math.floor(2*u.seed))
      this.job.release(u)
    }
   }
   if(!pending)this.damaged.delete(row)
  }
 }
}
