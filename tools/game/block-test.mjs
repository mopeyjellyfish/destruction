import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {blockPlan,roads} from './block.mjs'
const widths=JSON.parse(fs.readFileSync('assets/web/trees.json'))
const kit=(await new GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('assets/neighbors.glb')).buffer,'')).scene
for(const seed of [undefined,...Array.from({length:24},(_,i)=>Math.imul(i,2654435761)>>>0)]){
for(const residential of seed===undefined?[false]:[true,false]){
const {homes,curbs,trees,cars}=blockPlan('suburb',seed,residential)
assert.equal(homes.filter(h=>h.owner).length,Number(residential))
const approaches=[]
const bounds=[new Box3(new Vector3(6,0,-5.9),new Vector3(17,6,9.8))]
let min=100
for(const {front,z,s,r,variant,path,garage} of homes){
 const home=kit.getObjectByName('home'+variant).clone()
 home.position.set(front,0,z);home.rotation.y=s===1?0:Math.PI
 const b=new Box3().setFromObject(home,true)
 for(const a of bounds){
  const dx=Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x)
  const dz=Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z)
  const gap=Math.hypot(dx,dz)
  assert(gap>3,'Roof clearance '+gap)
  min=Math.min(min,gap)

 }
 for(const road of roads)assert(road+6.1<b.min.x||road-6.1>b.max.x)
 assert(b.min.x> -115&&b.max.x<115&&b.min.z> -115&&b.max.z<115)
 for(const [p,w] of [[garage,2.53],[path,.67]]){
  const pad=new Box3().setFromPoints([new Vector3(r+s*3.5,0,p-w),new Vector3(front,1,p+w)])
  for(const prev of approaches)assert(!prev.pad.intersectsBox(pad))
  approaches.push({owner:b,pad})
 }
 bounds.push(b)
}
for(const {owner,pad} of approaches)for(const b of bounds)if(b!==owner)assert(!b.intersectsBox(pad))
for(const {cuts} of curbs)for(let i=1;i<cuts.length;i++)assert(cuts[i][0]-cuts[i][1]>cuts[i-1][0]+cuts[i-1][1])
for(const [x,z,h,k] of trees)for(const b of bounds){
 const clearance=b.distanceToPoint(new Vector3(x,1,z))
 assert(clearance>h*widths[k]*.5,'Tree clearance '+[x,z,clearance,h,k])
}
for(const [x,z,s] of cars){
 const model=kit.getObjectByName('wagon').clone()
 model.position.set(x,0,z);model.rotation.y=s>0?0:Math.PI
 const car=new Box3().setFromObject(model,true)
 assert(bounds.every(b=>!b.intersectsBox(car)))
 assert(homes.some(h=>Math.abs(z-h.garage)<1.3&&s*(x-h.r)>8.8&&s*(h.front-x)>4.96))
}
if(seed===undefined)console.log(cars.length,'parked cars,',bounds.length,'buildings, minimum roof clearance',min.toFixed(2),'m,',trees.length,'trees checked')

for(const kind of ['estate','town','farm']){
 if(residential&&kind!=='farm')continue
 const plan=blockPlan(kind,seed,residential),occupied=[bounds[0]]
 assert.equal(plan.homes.filter(h=>h.owner).length,Number(residential))
 for(const {model,front,z,s,width,variant} of plan.homes){
  const shell=kit.getObjectByName(model??'home'+variant).clone()
  shell.position.set(front,0,z)
  if(s<0)shell.rotation.y=Math.PI
  const box=new Box3().setFromObject(shell,true)
  assert(occupied.every(previous=>!previous.intersectsBox(box)))
  for(const road of roads)assert(road+6.1<box.min.x||road-6.1>box.max.x)
  for(const [x,z,h,k] of plan.trees)assert(box.distanceToPoint(new Vector3(x,1,z))>h*widths[k]*.5)
  for(const [x,z] of plan.cars)assert(box.distanceToPoint(new Vector3(x,1,z))>2.9)
  assert(variant!==undefined||width>2)
  occupied.push(box)
 }
 for(const {cuts} of plan.curbs)for(let i=1;i<cuts.length;i++)assert(cuts[i][0]-cuts[i][1]>cuts[i-1][0]+cuts[i-1][1])
 if(seed===undefined)console.log(kind,occupied.length-1,'buildings,',plan.trees.length,'trees checked')
}
}
}
console.log('144 generated neighbourhoods checked, including 48 shared properties')
