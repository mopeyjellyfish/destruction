import {survey} from './survey.mjs'
import * as T from 'three/webgpu'
import {district,plots} from './district.mjs'

export function table(board,pick,backend){
 const canvas=board.querySelector('canvas'),pins=board.querySelector('#jobs')
 let renderer
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,230),scene=new T.Scene()
 const target=new T.Vector3(),v=new T.Vector3(),hit=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0))
 const abort=new AbortController(),options={signal:abort.signal}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let active=0,focus=false,ready=false,shop=false,frame=0,drag,marker,last=0,offset=0
 let state=[0,0,0,.38,.95,48],goal=[]
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!ready)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2100000/(w*h))))
  renderer.setSize(w,h,false)
  direct()
 }
 function direct(){
  const [x,z,h,angle,height]=plots[active]
  const narrow=canvas.clientWidth<800||innerHeight<=570,aspect=canvas.clientWidth/canvas.clientHeight
  const azimuth=.28+x*.006+offset
  goal=focus?[x,h*.4,z,angle+offset,.49,Math.max(height,height*.95/aspect)]:
   [x*.10,1,z*.09,azimuth,.79+.005*z,Math.max(41, (narrow?47:71)/aspect)]
  if(marker)marker.position.set(x,0,z)
  if(ready&&!shop&&!frame)frame=requestAnimationFrame(draw)
 }
 function draw(now){
  frame=0
  if(shop)return
  const t=reduced.matches||drag?1:1-Math.exp(-Math.min(52,now-last)*.009)
  last=now
  let moving=false
  for(let i=0;i<6;i++){
   state[i]+=(goal[i]-state[i])*t
   if(Math.abs(goal[i]-state[i])<.0008)state[i]=goal[i]
   else moving=true
  }
  const [x,y,z,a,e,height]=state,w=canvas.clientWidth,h=canvas.clientHeight
  const half=height/2,side=half*w/h,shift=w<800||innerHeight<=570?0:side*.317
  Object.assign(camera,{left:-side-shift,right:side-shift,top:half,bottom:-half})
  camera.updateProjectionMatrix()
  target.set(x,y,z)
  camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(85).add(target)
  camera.lookAt(target)
  renderer.render(scene,camera)
  plots.forEach(([x,z,y],i)=>{
   const pin=pins.children[i]
   if(!pin)return
   v.set(x,y+1.1,z).project(camera)
   pin.style.left=(1+v.x)*50+'%'
   pin.style.top=(1-v.y)*50+'%'
   pin.hidden=focus&&i!==active
  })
  if(moving)frame=requestAnimationFrame(draw)
 }
 function inspect(value){
  focus=value;offset=0
  board.classList.toggle('closeup',focus)
  board.querySelector('#inspect').textContent=focus?'District view':'Inspect site'
  direct()
 }
 function plot(e,precise=false){
  const r=canvas.getBoundingClientRect()
  hit.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  if(precise&&ready){
   const face=hit.intersectObjects(scene.children,false)[0]
   if(face)v.copy(face.point)
   else return -1
  }else hit.ray.intersectPlane(ground,v)
  return plots.findIndex(([x,z])=>Math.abs(x-v.x)<5.7&&Math.abs(z-v.z)<5.2)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  drag={x:e.clientX,y:e.clientY,start:offset}
  canvas.setPointerCapture(e.pointerId)
 },options)
 canvas.addEventListener('pointermove',e=>{
  if(!drag){canvas.style.cursor=plot(e)>=0?'pointer':'grab';return}
  if(Math.abs(e.clientX-drag.x)>5||drag.moved){
   drag.moved=true;offset=drag.start-(e.clientX-drag.x)*.005
   direct()
  }
 },options)
 canvas.addEventListener('pointerup',e=>{
  if(drag&&!drag.moved&&Math.abs(e.clientY-drag.y)<6){
   const i=plot(e,true)
   if(focus||i===active)inspect(!focus)
   else if(i>=0)pick(i)
  }
  drag=null
 },options)
 canvas.addEventListener('pointercancel',()=>drag=null,options)
 canvas.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>3)inspect(e.deltaY<0)},options)
 async function init(){
  // Software adapters can be much slower than hardware WebGL2.
  let webgl=backend==='webgl'||!navigator.gpu
  if(!webgl&&backend!=='webgpu'){
   const adapter=await navigator.gpu.requestAdapter().catch(()=>null)
   webgl=!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter
  }
  if(abort.signal.aborted)return
  renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:!!webgl})
  renderer.onDeviceLost=()=>{
   if(abort.signal.aborted)return
   cancelAnimationFrame(frame);ready=false
   board.dataset.renderer='list'
   for(const pin of pins.children){pin.hidden=false;pin.removeAttribute('style')}
  }
  await renderer.init()
  if(abort.signal.aborted){renderer.dispose();return}
  const sun=new T.DirectionalLight(0xffe9c7,2.48)
  sun.position.set(-21,34,14)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:.5,far:80})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.032
  sun.shadow.bias=-.00028
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  scene.background=new T.Color(0x152636)
  scene.add(new T.HemisphereLight(0xe0efff,0xcbb79d,1.79),sun)
  marker=district(scene)
  board.dataset.renderer=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'
  ready=true;size()
  if(reduced.matches||canvas.clientWidth<800)state=goal.slice()
  else state[5]=goal[5]*1.1
  window.addEventListener('resize',size,options)
 }
 init().catch(err=>{console.warn('District unavailable',err);board.dataset.renderer='list'})
 return {
  update(i,paused){
   if(active!==i)offset=0
   active=i;shop=paused;direct()
  },
  inspect(value=!focus){inspect(value)},
  dispose(){
   abort.abort();cancelAnimationFrame(frame)
   if(!ready)return
   scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.dispose?.()})
   if(renderer.backend.isWebGPUBackend){
    renderer.shadowMap.enabled=false
    renderer.setSize(1,1,false)
    return (building,canvas,level)=>survey(renderer,building,canvas,level)
   }
   renderer.dispose()
  }
 }
}
