import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import {paintColors} from './honours.mjs'
import {sheave} from './machine.mjs'
export function crawler(scene,model,dozer,crane,only,paint,fitting,livery){
 const tint=livery?new T.Color(paintColors[livery]):null
 const shoes=[]
 const base=new T.Group(),cab=new T.Group();
 scene.add(base);base.add(cab)
 const V=(x,y,z=0)=>new T.Vector3(x,y,z), mat=()=>new T.Matrix4();
 const groups={},bins={}
 // Enamel, steel and rubber share a shader. Preserve their separate surface
 // responses as vertex data so each independent joint needs only one draw.
 const material=new T.MeshStandardMaterial({vertexColors:true})
 material.onBeforeCompile=s=>{
  s.uniforms.surfaceMap={value:paint}
  s.vertexShader='varying vec3 coat;attribute vec2 finish; varying vec2 properties;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coat=position;properties=finish;')
  s.fragmentShader='uniform sampler2D surfaceMap;varying vec3 coat;varying vec2 properties;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec2 metalUV=coat.xy+coat.z*vec2(.83,.33);
    float paintTone=texture2D(surfaceMap,metalUV*.73).r;
    float speck=texture2D(surfaceMap,metalUV*1.41).r;
    float grain=texture2D(surfaceMap,metalUV*vec2(.7,5.3)).g;
    float oxide=smoothstep(.38,.72,speck*.62+grain*.38);
    float fleck=smoothstep(.5,.68,grain+.42*(speck-.36));
    diffuseColor.rgb*=clamp((paintTone-.4)*3.45+1.,.4,1.54);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.063,.048),oxide*.48);
    diffuseColor.rgb+=vec3(.28,.23,.18)*fleck*(.28+properties.x);
    diffuseColor.rgb*=.76+.24*smoothstep(.6,1.74,coat.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.29),smoothstep(.52,.78,paintTone)*.69);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.088,.052),(.045+.27*(1.-smoothstep(.08,.71,coat.y)))*speck);
   `)
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(properties.x*1.34+fleck*.19,0.,.85);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(properties.y+.83*(speck-.41)-fleck*.23,.18,.96);')
 }
 function painted(m){
  const color=tint&&['enamel','accent','safety','yellow'].includes(m.material.name)?tint:m.material.color
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  const n=g.attributes.position.count,c=new Float32Array(n*3),f=new Float32Array(n*2)
  for(let i=0;i<n;i++){
   color.toArray(c,i*3)
   f[i*2]=m.material.metalness*.49;f[i*2+1]=m.material.roughness
  }
  g.setAttribute('color',new T.BufferAttribute(c,3))
  g.setAttribute('finish',new T.BufferAttribute(f,2))
  return g
 }
 // Parts are authored in one rest frame. Keep the rams and rocker links independent.
 const rams=[[663,1.252,1.527,2.158,4.323,'upper','boom'],[675,1.252,1.527,2.158,4.323,'upper','boom'],[692,2.34,5.281,4.985,5.914,'boom','stick'],[707,5.572,5.124,6.49,2.91,'stick','rocker'],[720,5.04,4.49,5.171,2.406,'stick','thumb']];
 model.updateMatrixWorld(true)
 model.traverse(m=>{
  if(!m.isMesh)return
  if(m.material.name==='glass')return
  const id=Number(m.name.split('_').pop())
  if(only==='crane'&&m.parent.name!=='tracks')return
  if(id>=70&&id<=277||id>=347&&id<=554){
   if(id<74)shoes.push(m)
   return
  }
  let family=m.parent.name;
  for(const [i,x,y,u,v,p,q] of rams)if(id>=i&&id<i+8)family=id===i?'rod'+i:id<i+4?'shell'+i:id<i+6?p:q;
  if(id>=715&&id<=719)family='rocker'
  if(id===736)family='connector'
  ;(bins[family]??=[]).push(painted(m))
 })
 for(const [family,geo] of Object.entries(bins)){
  const group=groups[family]=new T.Group()
  group.matrixAutoUpdate=false
  ;(family==='tracks'?base:cab).add(group)
  const mesh=new T.Mesh(mergeGeometries(geo),material)
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
 if(fitting)groups.bucket.add(fitting)
 const shoe=mergeGeometries(shoes.map(painted)).translate(1.58667,-.07,-1.1)
 const belt=new T.InstancedMesh(shoe,material,104)
 belt.receiveShadow=belt.castShadow=true;belt.frustumCulled=false;base.add(belt)
 const tread=mat()
 function track(dist,j){
  const straight=3.36,arc=Math.PI*.43,len=2*(straight+arc)
  for(let i=0;i<52;i++){
   let t=((len*(i+.5)/52-dist)%len+len)%len
   let x=0,y=.07,a=0
   if(t<straight)x=t-1.68
   else if(t<straight+arc){a=(t-straight)/.43;x=1.68+Math.sin(a)*.43;y=.5-.43*Math.cos(a)}
   else if(t<2*straight+arc){a=Math.PI;x=1.68-(t-straight-arc);y=.93}
   else {a=Math.PI+(t-2*straight-arc)/.43;x=-1.68+Math.sin(a)*.43;y=.5-.43*Math.cos(a)}
   tread.makeRotationZ(a).setPosition(x,y,j===0?-1.1:1.1)
   belt.setMatrixAt(j*52+i,tread)
  }
 }
 const tr=(x,y)=>mat().makeTranslation(x,y,0),rz=t=>mat().makeRotationZ(t)
 function hinge(name,parent,x,y,t){
  groups[name].matrix.copy(groups[parent].matrix).multiply(tr(x,y)).multiply(rz(t)).multiply(tr(-x,-y))
 }
 function segment(name,x,y,u,v,p,q,stretch=true){
  const A=V(x,y).applyMatrix4(groups[p].matrix),B=V(u,v).applyMatrix4(groups[q].matrix)
  const angle=Math.atan2(B.y-A.y,B.x-A.x),len=A.distanceTo(B)/Math.hypot(u-x,v-y)
  groups[name].matrix.copy(tr(A.x,A.y)).multiply(rz(angle)).multiply(mat().makeScale(stretch?len:1,1,1)).multiply(rz(-Math.atan2(v-y,u-x))).multiply(tr(-x,-y))
 }
 // Keep draw calls proportional to moving assemblies, including the roller banks.
 function assembly(src,parent){
  src.updateMatrixWorld(true)
  const out={}
  for(const g of src.children){
   const mesh=new T.Mesh(mergeGeometries(g.children.filter(x=>x.isMesh&&x.material.name!=='glass').map(painted)),material)
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh);out[g.name]=mesh
  }
  return out
 }
 const tractor=new T.Group(),tower=new T.Group()
 scene.add(tractor,tower)
 const D=assembly(dozer,tractor),C=assembly(crane,tower)
 const treadCount=54,shoesD=new T.InstancedMesh(D.shoe.geometry,material,2*treadCount)
 shoesD.receiveShadow=shoesD.castShadow=true;shoesD.frustumCulled=false
 tractor.add(shoesD);D.shoe.visible=false
 // Wrap a continuous track around three equal pitch circles.
 const centers=[[-2,.65],[2,.65],[-1.32,1.99]]
 const paths=[],r=.552
 let len=0
 for(let i=0;i<3;i++){
  const [x,y]=centers[i],[u,w]=centers[(i+1)%3],[a,b]=centers[(i+2)%3]
  const angle=Math.atan2(w-y,u-x),next=Math.atan2(b-w,a-u)
  const straight=Math.hypot(w-y,u-x),arc=(next-angle+Math.PI*2)%(Math.PI*2)*r
  paths.push({x,y,u,w,angle,straight,start:len,end:len+straight+arc})
  len+=straight+arc
 }
 function beltD(dist,j){
  for(let i=0;i<treadCount;i++){
   const t=((len*(i+.5)/treadCount-dist)%len+len)%len
   const p=paths.find(p=>p.end>t)||paths[0],d=t-p.start
   const angle=p.angle+Math.max(0,d-p.straight)/r
   const x=p.x+Math.min(d,p.straight)*Math.cos(p.angle)+r*Math.sin(angle)
   const y=p.y+Math.min(d,p.straight)*Math.sin(p.angle)-r*Math.cos(angle)
   shoesD.setMatrixAt(j*treadCount+i,tread.makeRotationZ(angle).setPosition(x,y,j?1.34:-1.34))
  }
  shoesD.instanceMatrix.needsUpdate=true
 }
 function link(mesh,a,b){
  const dir=b.clone().sub(a)
  mesh.position.copy(a);mesh.scale.x=dir.length()
  mesh.quaternion.setFromUnitVectors(V(1,0),dir.normalize())
 }
 function updateBlade(m){
  tractor.position.set(m.x,m.y,m.z);tractor.rotation.y=m.turn
  D.blade.position.set(4.05,m.a,0);D.blade.rotation.z=m.b
  D.blade.updateMatrix()
  for(const j of [0,1]){
   const side=j?-1:1
   link(D['push'+j],V(.15,.74,side*1.738),V(-.491,.69,side*1.738).applyMatrix4(D.blade.matrix))
   const a=V(2.22,2.57,side*.947),b=V(-.424,.606,side*.947).applyMatrix4(D.blade.matrix)
   for(const key of ['barrel','ram'])link(D[key+j],a,b)
  }
  m.tracks.forEach(beltD)
 }
 function updateCable(m){
  C.house.position.set(m.x,m.y,m.z);C.house.rotation.y=m.turn+m.swing
  const p=C.ball.position.set(m.bx,m.by,m.bz),dir=sheave(m).sub(p)
  C.cable.position.copy(p);C.cable.scale.y=dir.length()
  C.cable.quaternion.setFromUnitVectors(V(0,1),dir.normalize())
  C.ball.quaternion.copy(C.cable.quaternion)
 }
 let last
 return function update(m){
  const {x,y,z,turn,swing,a,b,c,d,tracks}=m
  if(last?.vehicle!==m.vehicle){
   tractor.visible=m.vehicle==='dozer';tower.visible=m.vehicle==='crane'
   base.visible=!tractor.visible;cab.visible=!tower.visible;last=null
  }
  const roll=!last||tracks[0]!==last.tracks[0]||tracks[1]!==last.tracks[1]
  const arm=!last||a!==last.a||b!==last.b||c!==last.c||d!==last.d
  const moved=roll||arm||m.bx!==last.bx||m.by!==last.by||m.bz!==last.bz||x!==last.x||y!==last.y||z!==last.z||turn!==last.turn||swing!==last.swing
  last=m
  if(!moved)return false
  if(tractor.visible){updateBlade(m);return true}
  base.position.set(x,y,z);base.rotation.y=turn;cab.rotation.y=swing
  if(roll){
   tracks.forEach(track)
   belt.instanceMatrix.needsUpdate=true
  }
  if(tower.visible){updateCable(m);return true}
  if(!arm)return true
  hinge('boom','upper',.5,1.57,a)
  hinge('stick','boom',5.041,5.28,b)
  hinge('bucket','stick',5.929,2.532,c)
  hinge('thumb','stick',5.929,2.532,d)
  hinge('rocker','stick',5.887,3.11,c*.79)
  for(const [id,...params] of rams){
   segment('rod'+id,...params)
   segment('shell'+id,...params,false)
  }
  segment('connector',6.49,2.91,6.43,2.29,'rocker','bucket')

  for(const g of Object.values(groups))g.matrixWorldNeedsUpdate=true
  return true
 }
}
