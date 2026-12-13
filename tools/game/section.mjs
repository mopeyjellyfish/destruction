// A cut is stored as a plane in the piece's local frame, offset to each
// side by half the kerf. Physics and graphics clip the same triangle soup.
// Only the renderer passes vertex normals, finishes and colours.
import {axes,slotAngle} from './materials.mjs'
import {v} from './machine.mjs'
export const extraPieces=2048

export function sectionPlane(m){
 const [i,j]=axes(m[4]),k=Math.abs(m[4])-1
 const t=slotAngle(m),n=v()
 n.setComponent(i,-Math.sin(t)).setComponent(j,Math.cos(t))
 n.setComponent(k,-n.getComponent(i)*(m[9]||0)-n.getComponent(j)*(m[10]||0))
 const axis=m[12]===i?j:m[12]===j?i:Math.abs(n.getComponent(i))>Math.abs(n.getComponent(j))?i:j
 if(n.getComponent(axis)<0)n.negate()
 return {n:n.toArray(),d:n.dot(v().fromArray(m)),gap:m[3]*Math.abs(m[6]),axis}
}

export function clipSection(mesh,plane,sign,offset=[0,0,0]){
 const {vertices:src,faces:indices,colors,finishes,normals}=mesh
 const n=v(...plane.n),vertices=[],faces=[],out={vertices,faces}
 if(colors)Object.assign(out,{colors:[],finishes:[],normals:[]})
 const points=[],segments=[]
 const pt=i=>{
  if(points[i])return points[i]
  const pos=v().fromArray(src,i*3)
  const p={pos,h:sign*(n.dot(pos)-plane.d)-plane.gap}
  if(colors)Object.assign(p,{normal:v().fromArray(normals,i*3),rgb:v().fromArray(colors,i*3),finish:finishes[i]})
  return points[i]=p
 }
 const push=p=>{
  faces.push(vertices.length/3)
  vertices.push(p.pos.x-offset[0],p.pos.y-offset[1],p.pos.z-offset[2])
  if(colors){
   out.normals.push(...p.normal.toArray());out.colors.push(...p.rgb.toArray());out.finishes.push(p.finish)
  }
 }
 for(let k=0;k<indices.length;k+=3){
  let a=pt(indices[k+2])
  const polygon=[],edge=[]
  for(let l=0;l<3;l++){
   const b=pt(indices[k+l])
   if((a.h>=0)!==(b.h>=0)){
    const f=a.h/(a.h-b.h),p={pos:a.pos.clone().lerp(b.pos,f)}
    if(colors)Object.assign(p,{normal:a.normal.clone().lerp(b.normal,f).normalize(),rgb:a.rgb.clone().lerp(b.rgb,f),finish:a.finish})
    polygon.push(p);edge.push(p.pos)
   }
   if(b.h>=0)polygon.push(b)
   a=b
  }
  if(edge.length===2&&edge[0].distanceToSquared(edge[1])>1e-14)segments.push(edge)
  for(let l=2;l<polygon.length;l++){push(polygon[0]);push(polygon[l-1]);push(polygon[l])}
 }
 // Weld intersections by position, not by vertex ID. Sculta duplicates
 // vertices at hard edges. Cap each profile separately so gaps between
 // adjacent boards stay open.
 const key=p=>p.toArray().map(f=>Math.round(f*1e5)).join(',')
 const adjacent=new Map()
 for(const pair of segments)for(const p of pair){
  const id=key(p)
  if(!adjacent.has(id))adjacent.set(id,[])
  adjacent.get(id).push(pair)
 }
 const normal=n.clone().normalize().multiplyScalar(-sign),seen=new Set()
 const cap=pos=>({pos,normal,finish:plane.concrete?1:plane.brick?14:13,rgb:plane.concrete?v(.37,.34,.29):plane.brick?v(.48,.14,.065):v(.72,.42,.18)})
 for(const segment of segments){
  if(seen.has(segment))continue
  const group=[segment],center=v()
  seen.add(segment)
  for(const pair of group)for(const p of pair){
   center.add(p)
   for(const link of adjacent.get(key(p)))if(!seen.has(link)){seen.add(link);group.push(link)}
  }
  if(group.length<3)continue
  center.multiplyScalar(.5/group.length)
  for(const [a,b] of group){
   const flip=a.clone().sub(center).cross(b.clone().sub(center)).dot(normal)<0
   push(cap(center));push(cap(flip?b:a));push(cap(flip?a:b))
  }
 }
 return out
}

export function boxSoup(size){
 const vertices=[],faces=[]
 for(let i=0;i<8;i++)size.forEach((d,k)=>vertices.push(d*(i&(1<<k)?.5:-.5)))
 for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])faces.push(a,b,c,a,c,d)
 return {vertices,faces}
}

export function sectionBounds(part){
 const lo=v(Infinity,Infinity,Infinity),hi=v(-Infinity,-Infinity,-Infinity),p=v()
 for(let i=0;i<part.vertices.length;i+=3){
  p.fromArray(part.vertices,i);lo.min(p);hi.max(p)
 }
 const size=hi.clone().sub(lo).toArray(),offset=lo.add(hi).multiplyScalar(.5).toArray()
 for(let i=0;i<part.vertices.length;i++)part.vertices[i]-=offset[i%3]
 return {size,offset}
}
