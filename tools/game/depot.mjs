import * as T from 'three'
import {pad} from './company.mjs'

// Painted signs are generated once at load. Names and records are rendered
// as plain canvas text and are never interpreted as markup.
function sign(scene,w,h,x,y,z,label,sub,flat=false){
 const c=document.createElement('canvas')
 c.width=1024;c.height=Math.round(1024*h/w)
 const g=c.getContext('2d')
 g.fillStyle=flat?'#116658':'#192428';g.fillRect(0,0,c.width,c.height)
 g.strokeStyle=flat?'#ffd56b':'#e69c32';g.lineWidth=15;g.strokeRect(6,6,c.width-12,c.height-12)
 g.textAlign='center';g.textBaseline='middle'
 g.font='900 '+Math.round(c.height*(sub?.32:.7))+'px Title, sans-serif'
 g.fillStyle='#fff8df';g.fillText(label.toUpperCase(),512,c.height*(sub?.34:.51),950)
 if(sub){
  g.fillStyle='#ffd277';g.font='bold '+Math.round(c.height*.15)+'px monospace'
  g.fillText(sub,512,c.height*.72,942)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 plane.position.set(x,y,z)
 if(flat)plane.rotation.set(-Math.PI/2,0,Math.PI/2)
 else plane.rotation.y=-Math.PI/2
 scene.add(plane)
}
export function depot(scene,kit,contract,assets,bake,paint){
 if(contract?.recycle)sign(scene,pad.w,pad.d,pad.x,.053,pad.z,'RECOVERY',contract.plant?'TIMBER  /  METAL  /  STONE':'TIMBER  /  METAL',true)
 if(!kit)return
 kit.updateMatrixWorld(true)
 function mesh(id){
  const model=new T.Mesh(bake(kit.getObjectByName(id).children),paint)
  model.castShadow=model.receiveShadow=true
  return model
 }
 if(contract.yard){
  const c=contract.company
  const bay=mesh('bay');bay.position.set(12,.21,-1.8);scene.add(bay)
  if(c.assets.includes('stores'))bay.add(mesh('stores'))
  for(let i=0;i<Math.min(3,Math.ceil(c.tonnes/500));i++){
   const pile=mesh('stock');pile.position.set(17.9,.01,-4+i*1.5);scene.add(pile)
  }
  sign(scene,4.43,.39,8.628,3.64,-1.8,c.name+'  /  WORKS')
  sign(scene,3.85,.67,14.51,2.32,-1.8,contract.title,c.jobs+' JOBS    /    '+c.tonnes+' KG SAVED    /    '+c.best+' CHAIN')
  // A printed site photograph for every completed main contract.
  const loader=new T.TextureLoader()
  for(const [i,key] of contract.photos.entries()){
   const src=OFFICE_PHOTOS[key]
   const map=loader.load(src.startsWith('./')?src:'data:image/webp;base64,'+src)
   map.colorSpace=T.SRGBColorSpace
   const print=new T.Mesh(new T.PlaneGeometry(.96,.63),new T.MeshBasicMaterial({map}))
   print.position.set(11.36+i%3*1.08,2.39-Math.floor(i/3)*.78,-4.51)
   print.rotation.z=.025*(i%3-1)
   const frame=new T.Mesh(new T.PlaneGeometry(1.025,.721),new T.MeshBasicMaterial({color:0xffeed2}))
   frame.position.set(0,-.016,-.005);print.add(frame);scene.add(print)
  }
  const carried=['hammer','recip','chain','breaker'].filter((_,i)=>contract.tools.includes(i))
  carried.forEach((id,i)=>{
   const item=new T.Group()
   for(const part of [id,...(id==='recip'?['recipBlade']:id==='breaker'?['chisel']:[])])item.add(assets[part].clone())
   item.rotation.y=-Math.PI/2
   item.scale.setScalar(.68)
   item.position.set(14.44,1.62,-1.95+(i-(carried.length-1)/2)*1.15)
   scene.add(item)
  })
  for(const z of [-3.9,.3]){
   const light=new T.PointLight(0xffebc8,11,5.8)
   light.position.set(12,3.27,z);scene.add(light)
  }
 }
 return contract.head?mesh(contract.head):null
}
