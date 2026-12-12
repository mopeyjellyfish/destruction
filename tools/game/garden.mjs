import * as T from 'three'
import tips from '../../assets/twigs.json' with {type:'json'}

// Branch endpoints come from the same Sculta source as the crown. One
// instanced mesh carries all of the leaves, even during the fall.
export function gardenTree(scene,level,models,bake,mat,maps,building){
 const tree=level.nodes.find(n=>n.tree)
 const roots=new T.Mesh(bake(models.rootFlare),mat)
 roots.position.set(tree.p[0],0,tree.p[2])
 const boughs=new T.Mesh(bake(models.leaders),mat)
 for(const mesh of [roots,boughs]){
  scene.add(mesh);mesh.castShadow=mesh.receiveShadow=true
 }
 const leaf=new T.PlaneGeometry(1,1,1,2)
 const uv=leaf.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,.186+uv.getX(i)*.188,.56+.43*uv.getY(i))
 const material=new T.MeshLambertMaterial({map:maps.maple_leaves,alphaTest:.43,side:T.DoubleSide})
 const foliage=new T.InstancedMesh(leaf,material,tips.length*49)
 foliage.receiveShadow=foliage.castShadow=true
 let seed=721,index=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const temp=new T.Object3D(),color=new T.Color()
 for(const [a,b] of tips){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  for(let j=0;j<49;j++){
   const theta=j*2.4,spread=.08+.34*rand(),size=.16+rand()*.193
   temp.position.lerpVectors(start,end,rand()*1.1)
   temp.position.x+=Math.cos(theta)*spread
   temp.position.z+=Math.sin(theta)*spread
   temp.position.y+=(rand()-.5)*.59
   temp.rotation.set(rand()*2.43-.21,theta,rand()*3.14,'YXZ')
   temp.scale.set(size*.51,size,1);temp.updateMatrix()
   foliage.setMatrixAt(index,temp.matrix)
   color.setRGB(.68+rand()*.67,.83+rand()*.57,.59+rand()*.35).multiplyScalar(.66+temp.position.y*.108)
   foliage.setColorAt(index++,color)
  }
 }
 boughs.add(foliage)
 const offset=new T.Vector3()
 return ()=>{
  const height=building.transform(tree.i,boughs)
  boughs.position.add(offset.set(0,height/2-tree.s[1],0).applyQuaternion(boughs.quaternion))
 }
}
