import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {blockPlan} from './block.mjs'
import {forest} from './trees.mjs'
export async function landscape(scene,files,environment){
 const loader=new T.TextureLoader()
 const maps={},plan=blockPlan(environment)
 await Promise.all(Object.entries(files).map(async ([id,file])=>{
  const map=maps[id]=await loader.loadAsync(file.startsWith('./')?file:'data:image/webp;base64,'+file)
  map.colorSpace=id.endsWith('_detail')||id==='plumes'?T.NoColorSpace:T.SRGBColorSpace
  if(/^(grass_ground|gravel_road|asphalt_02|brushed_concrete|weathered_plank_siding)/.test(id)){
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=id.endsWith('_detail')?2:4
  }
 }))
 const {suburban_field_02:sky,grass_ground:lawn,asphalt_02:road,gravel_road:gravel,brushed_concrete:slab,canopy:trees,garden,paint}=maps
 forest(scene,[maps.tree_small_02,maps.island_tree_02,maps.grove],plan.trees)
 // Use the field panorama for low-resolution lighting and reflections.
 sky.mapping=T.EquirectangularReflectionMapping
 scene.environment=sky;scene.environmentIntensity=.62
 scene.background=maps.daylight;scene.background.mapping=T.EquirectangularReflectionMapping;scene.backgroundIntensity=1.08
 scene.backgroundRotation.y=scene.environmentRotation.y=2.93

 let seed=578
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const groups=[]
 // Project close planting on intersecting planes. Only the remote horizon canopies
 // use one cutout each. Atlas UVs are inset to prevent neighbouring mip bleed.
 function atlas(map,rects){
  const list=[]
  groups.push({map,list})
  return (x,z,h,k,yaw=Math.atan2(6-x,1-z),base=-.12,brightness=.92)=>{
   const [x0,y0,x1,y1]=rects[k],width=h*(x1-x0)/(y1-y0)
   const geo=new T.PlaneGeometry(width,h)
   const uv=geo.attributes.uv
   for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)?x1:x0,1-(uv.getY(j)?y0:y1))
   const c=new Float32Array(12)
   for(let j=0;j<12;j++)c[j]=brightness*(j>5?.58:1)
   geo.setAttribute('color',new T.BufferAttribute(c,3))
   list.push(geo.rotateY(yaw).translate(x,h/2+base,z))
  }
 }
 const tree=atlas(trees,[[.012,.008,.491,.471],[.552,.009,.989,.481],[.014,.534,.485,.985],[.535,.521,.981,.989]])
 const bush=atlas(garden,[[0,.005,.488,.436],[.502,.008,1,.458],[0,.455,.496,.971],[.504,.526,1,.963]])
 // Keep the flat background tree line outside the developed area.
 for(const side of [-1,1])for(let i=0;i<36;i++){
  const offset=6.52*i-114,edge=side*(115+rand()*6)
  tree(edge,offset,14+rand()*11,i%4,-side*Math.PI/2,-.48,.59)
  tree(offset,edge,14+rand()*11,(i+1)%4,side>0?Math.PI:0,-.48,.59)
 }
 for(const [x,z,h] of plan.plants)bush(x,z,h,Math.floor(rand()*2),x>0?-Math.PI/2:Math.PI/2,-.03)
 if(environment!=='estate')for(const [x,z] of [[6.6,-4.65],[6.67,-3.55],[6.7,7.85],[6.85,6.88],[9,-6.3],[10,-6.3],[11,-6.3],[18,8],[18,9],[18,10]]){
  for(let a=0;a<3;a++)bush(x,z,1.07+rand()*.4,(a+Math.round(x))%2,a*1.06,-.043)
 }
 for(let i=0;environment!=='estate'&&i<225;i++){
  const x=rand()*27-6,z=rand()*24-11
  if(x< -3.93||x<7.6&&Math.abs(z)<6.55||x>7&&x<16.6&&z>-5.9&&z<9.6)continue
  const h=.11+rand()*.21
  bush(x,z,h,2+i%2,rand()*3.14,-.021)
  bush(x,z,h*.94,2+i%2,Math.atan2(8-x,1-z),-.02)
 }
 const batches=[]
 for(const {map,list} of groups){
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.55})
  const mesh=new T.Mesh(mergeGeometries(list),mat)
  mesh.castShadow=map===garden;mesh.renderOrder=4;scene.add(mesh)
  batches.push(mesh)
 }
 paint.colorSpace=T.NoColorSpace
 paint.wrapS=paint.wrapT=T.RepeatWrapping
 return {...maps,plan,lawn,gravel,slab,road,detail:low=>{batches[1].geometry.setDrawRange(0,low?6*(plan.plants.length+32):Infinity)}}
}

// A sparse second layer catches light at grazing angles near the player.
// Many tapered blades share one instance, with dark bases at soil level.
export function lawnDetail(scene,random){
 const positions=[],colors=[]
 for(let i=0;i<46;i++){
  const x=random()*.46-.23,z=random()*.46-.23,h=.039+random()*.092
  const a=random()*Math.PI*2,dx=.007*Math.cos(a),dz=.007*Math.sin(a)
  const lean=.042*random(),t=.62+random()*.61
  positions.push(x-dx,0,z-dz,x+dx,0,z+dz,x+Math.sin(a)*lean,h,z+Math.cos(a)*lean)
  colors.push(.052,.063,.02,.074,.083,.036,.23*t,.29*t,.071*t)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const grass=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),1400)
 // Grass blades point upwards for soft, diffuse transmission.
 const normals=[]
 for(let i=0;i<positions.length;i+=3)normals.push(0,1,0)
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 const matrix=new T.Matrix4()
 for(let i=0;i<grass.count;i++){
  const x=random()*24-3.8,z=random()*23.8-10.95
  if(x>7.38&&x<16.46&&z>-5.78&&z<9.39||x<7.8&&z>-4.27&&z<5.74){i--;continue}
  matrix.makeRotationY(random()*6.28);matrix.setPosition(x,-.026,z);grass.setMatrixAt(i,matrix)
 }
 grass.receiveShadow=true;grass.renderOrder=2;scene.add(grass)
 return grass
}
