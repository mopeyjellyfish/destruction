import * as T from 'three/webgpu'
import {positionWorld,texture,vec2} from 'three/tsl'
import {survey} from './survey.mjs'

const W=1344,H=756,f=940
const point=(x,y,d)=>new T.Vector3((x-W/2)*d/f,(H/2-y)*d/f,-d)
const views={
 home:[672,378,1,0,0],career:[982,275,1.56,.085,.018],
 equipment:[418,514,1.47,-.065,-.025],free:[508,521,1.4,-.042,-.021],
 settings:[1015,502,1.56,.078,-.024]
}

function trailer(map){
 const bytes=Uint8Array.from(atob(OFFICE_MESH),c=>c.charCodeAt(0))
 const n=new Uint16Array(bytes.buffer)[0],g=new T.BufferGeometry()
 const pos=Float32Array.from(new Int16Array(bytes.buffer,2,n),v=>v/10000)
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,2+n*2),1))
 // Sample in the original lens, per fragment. The player camera moves
 // independently, so the foreground and window separate with depth.
 const uv=positionWorld.xy.div(positionWorld.z.negate()).mul(vec2(f/W,f/H)).add(.5)
 const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 mat.colorNode=texture(map,uv)
 return new T.Mesh(g,mat)
}

export function office(board,backend,prefs,onReady,highlight){
 const canvas=board.querySelector('canvas'),lobby=board.querySelector('#lobby')
 const camera=new T.PerspectiveCamera(2*Math.atan(.5*H/f)*180/Math.PI,W/H,.06,12)
 const scene=new T.Scene(),goal=views.home.slice(),at=[691,462,1.23,0,-.04]
 const labels=Array.from(lobby.querySelectorAll('[data-at]'),el=>[el,point(...el.dataset.at.split(',').map(Number))])
 const projected=new T.Vector3(),abort=new AbortController()
 let room='home',renderer,ready=false,frame=0,last=0,ended=false,map,inside=false
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const motion=()=>prefs.motion&&!still.matches
 function request(){
  if(!frame&&ready&&!ended&&!document.hidden)frame=requestAnimationFrame(draw)
 }
 function go(name){
  room=name
  goal.splice(0,5,...views[name])
  request()
 }
 function size(){
  if(!ready)return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt((prefs.quality==='performance'?1000000:2200000)/(w*h))))
  renderer.setSize(w,h,false)
  request()
 }
 function draw(now){
  frame=0
  const dt=Math.min(56,now-last);last=now
  const t=motion()?1-Math.exp(-dt*(room==='home'?.009:.008)):1
  let moving=false
  for(let k=0;k<at.length;k++){
   at[k]+=(goal[k]-at[k])*t
   if(Math.abs(goal[k]-at[k])<(k<2?.08:.00012))at[k]=goal[k]
   else moving=true
  }
  const [x,y,zoom,dx,dy]=at
  const ratio=canvas.clientWidth/canvas.clientHeight
  const h=Math.min(H,W/ratio)/zoom,w=h*ratio
  // Keep all four object labels reachable on narrower laptop displays.
  const ox=T.MathUtils.clamp(x-w/2,0,W-w),oy=T.MathUtils.clamp(y-h/2,0,H-h)
  camera.setViewOffset(W,H,ox,oy,w,h)
  camera.position.set(dx,dy,zoom>1?(zoom-1)*.13:0)
  camera.lookAt(0,0,-1.96)
  try{renderer.render(scene,camera)}catch(err){failed(err);return}
  if(room==='home'){
   for(const [el,p] of labels){
    projected.copy(p).project(camera)
    el.style.left=50*(1+projected.x)+'%'
    el.style.top=50*(1-projected.y)+'%'
   }
  }
  if(!inside){
   inside=true;canvas.style.opacity='1'
   board.dataset.renderer=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'
   onReady()
  }
  if(moving)request()
 }
 function failed(err){
  if(ended)return
  console.warn('Office rendering unavailable',err)
  ready=false;canvas.style.opacity='0';board.dataset.renderer='still'
  for(const [el] of labels){el.style.left='';el.style.top=''}
  if(!inside){inside=true;onReady()}
 }
 const opts={signal:abort.signal}
 const ray=new T.Raycaster(),screen=new T.Vector2()
 function objectAt(e){
  if(!inside||!ready||room!=='home'||matchMedia('(max-aspect-ratio: 1/1)').matches)return -1
  const r=canvas.getBoundingClientRect()
  screen.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
  ray.setFromCamera(screen,camera)
  const hit=ray.intersectObject(scene.children[0])[0]
  if(!hit)return -1
  const p=hit.point,x=672-f*p.x/p.z,y=378+f*p.y/p.z
  if(x>977&&x<1314&&y>397&&y<643)return 3
  if(x>363&&x<543&&y>630&&y<718)return 2
  if(x>172&&x<509&&y>439&&y<688)return 1
  if(x>733&&x<1287&&y>43&&y<483||x>584&&x<788&&y>321&&y<603)return 0
  return -1
 }
 lobby.addEventListener('click',e=>{
  if(!e.target.closest('button'))lobby.querySelectorAll('button')[objectAt(e)]?.click()
 },opts)

 lobby.addEventListener('pointermove',e=>{
  if(room!=='home'||e.pointerType==='touch')return
  const pick=e.target.closest('button')?-1:objectAt(e)
  lobby.style.cursor=pick<0?'':'pointer'
  if(pick>=0)highlight(pick)
  if(!motion())return
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
  goal[3]=x*.041;goal[4]=-y*.022;goal[2]=1.026
  goal[0]=672+x*20;goal[1]=378+y*12
  request()
 },opts)
 lobby.addEventListener('pointerleave',()=>{if(room==='home')go('home')},opts)
 window.addEventListener('resize',size,opts)
 document.addEventListener('visibilitychange',request,opts)
 async function init(){
  let gl=backend==='webgl'||!navigator.gpu
  if(!gl&&backend!=='webgpu'){
   const a=await navigator.gpu.requestAdapter().catch(()=>null)
   gl=!a||a.info?.isFallbackAdapter||a.isFallbackAdapter
  }
  if(ended)return
  renderer=new T.WebGPURenderer({canvas,forceWebGL:!!gl,antialias:false})
  renderer.onDeviceLost=failed
  const load=new T.TextureLoader().loadAsync(board.querySelector('#plate').src)
  const [,image]=await Promise.all([renderer.init(),load])
  if(ended){image.dispose();renderer.dispose();return}
  map=image;map.colorSpace=T.SRGBColorSpace
  scene.add(trailer(map))
  ready=true;size()
 }
 init().catch(failed)
 return {go,size,dispose(){
  ended=true;abort.abort();cancelAnimationFrame(frame)
  if(!ready)return
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  map.dispose()
  if(renderer.backend.isWebGPUBackend){
   renderer.setSize(1,1,false)
   const draw=(building,canvas,level)=>survey(renderer,building,canvas,level)
   draw.device=renderer.backend.device
   return draw
  }
  renderer.dispose()
 }}
}
