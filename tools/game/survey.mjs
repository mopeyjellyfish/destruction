import * as T from 'three/webgpu'

// Reuse the office's WebGPU device. Instance matrices come directly from
// the interpolated site poses, including both halves of a sawn post.
export function survey(renderer,building,canvas,level){
 const overlay=renderer.domElement
 overlay.id='scan';overlay.style.pointerEvents='none';overlay.hidden=true
 canvas.after(overlay)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,140)
 scene.background=new T.Color(0x11222d)
 const light=new T.DirectionalLight(0xfff2d4,2.55)
 light.position.set(-6,11,4)
 scene.add(light,new T.HemisphereLight(0xd4ecff,0x9caac9,1.6))
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 const {nodes,buffer}=building
 const pieces=new T.InstancedMesh(geo,mat,buffer.length/8)
 pieces.frustumCulled=false
 const floor=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x223744}))
 floor.scale.set(8.55,.204,14.55);floor.position.set(11.95,.102,1.8)
 const grid=new T.GridHelper(80,80,0x48677a,0x34525f)
 grid.position.set(11.95,.206,1.8)
 const plane=new T.Box3Helper(new T.Box3(new T.Vector3(7.675,1.104,-5.475),new T.Vector3(16.225,1.104,9.075)),0x44f5f3)
 plane.material.depthTest=false;plane.renderOrder=5
 plane.visible=!level.contract?.selective&&!level.contract?.glazing&&!level.contract?.decks
 const marker=new T.Mesh(new T.ConeGeometry(.39,1.13,4),new T.MeshBasicMaterial({color:0x68fff4,depthTest:false}))
 marker.renderOrder=6
 scene.add(pieces,floor,grid,plane,marker)
 const part=new T.Object3D(),at=new T.Vector3()
 const above=new T.Color(0xff9e32),clear=new T.Color(0x378886),muted=new T.Color(0x536370)
 let w,h,lost=false
 renderer.onDeviceLost=()=>{lost=true;overlay.hidden=true;delete canvas.dataset.survey}
 return (view,stat,m)=>{
  const enabled=view.survey&&!stat.won&&!view.menu&&!lost
  if(!enabled){
   if(!overlay.hidden){overlay.hidden=true;delete canvas.dataset.survey}
   return false
  }
  if(overlay.hidden){overlay.hidden=false;canvas.dataset.survey='WebGPU'}
  if(w!==innerWidth||h!==innerHeight){
   w=innerWidth;h=innerHeight
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1700000/(w*h))))
   renderer.setSize(w,h,false)
   const r=level.preview&&level.contract?.vehicles.length===0?Math.max(6.7,9*h/w):Math.max(level.highRise?17:12,18*h/w)
   Object.assign(camera,{left:-r*w/h,right:r*w/h,top:r,bottom:-r})
   camera.updateProjectionMatrix()
  }
  const angle=.1+view.orbit*.25
  const cx=level.contract?.vehicles.length===0?11.95:10,cz=level.contract?.p.tool===3?6:1.8
  camera.position.set(cx-24*Math.cos(angle),49,cz+24*Math.sin(angle))
  camera.lookAt(cx,level.highRise?8:1.3,cz)
  const p=view.site?.p?.foot?view.site.p:m
  marker.position.set(p.x,p.y+1.8,p.z)
  marker.rotation.set(0,p.yaw??m.turn,-Math.PI/2,'YXZ')
  let n=0
  for(const u of nodes){
   if(!u||u.tree&&!u.target||!u.scored&&!u.protect&&(level.contract?.selective||u.kind!=='glass'))continue
   const o=u.i*8
   part.position.fromArray(buffer,o)
   part.quaternion.fromArray(buffer,o+4)
   part.scale.fromArray(u.s).multiplyScalar(.98)
   part.updateMatrix()
   pieces.setMatrixAt(n,part.matrix)
   pieces.setColorAt(n++,u.protect?clear:buffer[o+3]?above:muted)
  }
  pieces.count=n
  pieces.instanceMatrix.needsUpdate=true
  if(pieces.instanceColor)pieces.instanceColor.needsUpdate=true
  renderer.render(scene,camera)
  if(stat.top==null)return
  building.position(stat.top,at);at.y=stat.height;at.project(camera)
  return [T.MathUtils.clamp((at.x+1)*w/2,85,w-85),T.MathUtils.clamp((1-at.y)*h/2,118,h-95)]
 }
}
