import * as T from 'three'
import {loaderPivot,loaderLength} from './machine.mjs'
import {paintColors} from './honours.mjs'

// The pads follow the two straights and both sprockets, with independent
// belt travel under steering. All four rams follow their actual pin pairs.
export function loader(rig,source,bake,paint){
 source.updateMatrixWorld(true)
 const body=new T.Group()
 rig.add(body)
 const models={}
 for(const part of source.children){
  const meshes=part.children.filter(o=>o.isMesh&&o.material.name!=='glass')
  if(!meshes.length)continue
  const geometry=bake(meshes)
  if(paintColors[paint]){
   const c=new T.Color(paintColors[paint]),rgb=geometry.attributes.color
   for(let k=0;k<rgb.count;k++)if(rgb.getX(k)>.8&&rgb.getZ(k)<.05)rgb.setXYZ(k,c.r,c.g,c.b)
  }
  models[part.name]=geometry
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.57})
 function mesh(name,parent=body){
  const item=new T.Mesh(models[name],mat)
  item.castShadow=item.receiveShadow=true;parent.add(item)
  return item
 }
 mesh('frame')
 const arms=mesh('arms'),carriage=mesh('coupler')
 const bucket=mesh('scoop',carriage),forks=mesh('forks',carriage)
 arms.position.set(loaderPivot.x,loaderPivot.y,0)
 const cylinders=[]
 for(const side of [-1,1]){
  for(const tilt of [false,true]){
   const pair=new T.Group()
   body.add(pair)
   const cylinder=mesh('tube',pair),rod=mesh('ram',pair),gland=mesh('gland',pair)
   const chrome=rod.material=mat.clone()
   chrome.metalness=.87;chrome.roughness=.21
   const anchor=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(1,0,0)
   cylinders.push(()=>{
    if(tilt){
     anchor.set(1.702,.125,side*.843).applyQuaternion(arms.quaternion).add(arms.position)
     end.set(.04,.463,side*.64).applyQuaternion(carriage.quaternion).add(carriage.position)
    }else{
     anchor.set(-.924,.56,side*.877)
     end.set(.982,.024,side*.877).applyQuaternion(arms.quaternion).add(arms.position)
    }
    pair.position.copy(anchor)
    const d=end.sub(anchor),len=d.length(),sleeve=Math.min(len*.94,tilt?.54:.75)
    pair.quaternion.setFromUnitVectors(axis,d.normalize())
    cylinder.scale.x=sleeve
    gland.position.x=sleeve-.04;gland.scale.x=.06
    rod.position.x=sleeve;rod.scale.x=len-sleeve
   })
  }
 }
 const count=42,r=.365,l=1.62,total=2*l+Math.PI*r*2
 const pads=new T.InstancedMesh(models.pad,mat,count*2)
 pads.castShadow=pads.receiveShadow=true
 body.add(pads)
 const matrix=new T.Matrix4()
 function belt(index,travel){
  for(let i=0;i<count;i++){
   const t=((i/count*total+travel)%total+total)%total
   let a=0,x,h
   if(t<l){x=t-.93;h=r}
   else if(t<l+Math.PI*r){a=-(t-l)/r;x=.69-r*Math.sin(a);h=r*Math.cos(a)}
   else if(t<2*l+Math.PI*r){a=-Math.PI;x=.69-(t-l-Math.PI*r);h=-r}
   else{a=-Math.PI-(t-2*l-Math.PI*r)/r;x=-.93-r*Math.sin(a);h=r*Math.cos(a)}
   pads.setMatrixAt(i+index*count,matrix.makeRotationZ(a).setPosition(x,.421+h,(index?1:-1)*.836))
  }
  pads.instanceMatrix.needsUpdate=true
 }
 let last
 return m=>{
  if(last&&last.x===m.x&&last.z===m.z&&last.y===m.y&&last.a===m.a&&last.b===m.b&&last.turn===m.turn&&last.head===m.head)return false
  last=m
  body.position.set(m.x,m.y,m.z);body.rotation.y=m.turn
  arms.rotation.z=m.a
  carriage.position.set(loaderLength,0,0).applyQuaternion(arms.quaternion).add(arms.position)
  carriage.rotation.z=m.b
  forks.visible=m.head==='forks';bucket.visible=!forks.visible
  for(const update of cylinders)update()
  belt(0,m.tracks[0]);belt(1,m.tracks[1])
  return true
 }
}
