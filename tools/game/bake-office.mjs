import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// A single draw for the whole trailer. Projected color needs no stored
// normals or UVs. Pack positions in tenths of a millimetre and weld seams.
export async function bakeOffice(){
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync('assets/office.glb')).buffer,'')
 scene.updateMatrixWorld(true)
 const verts=[],tri=[],byPos=new Map()
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  const p=g.attributes.position,remap=[]
  for(let j=0;j<p.count;j++){
   const a=[p.getX(j),p.getY(j),p.getZ(j)].map(n=>Math.round(n*10000))
   if(a.some(x=>Math.abs(x)>32767))throw Error('Office out of bounds')
   const key=a.join(',')
   if(!byPos.has(key)){byPos.set(key,verts.length/3);verts.push(...a)}
   remap.push(byPos.get(key))
  }
  if(g.index)for(const n of g.index.array)tri.push(remap[n])
  else tri.push(...remap)
 })
 if(verts.length>=65536)throw Error('Office geometry overflow')
 return Buffer.from(new Uint16Array([verts.length,...verts,...tri]).buffer).toString('base64')
}
