import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const host=document.getElementById('lab'),start=document.getElementById('start'),note=document.getElementById('note')
start.onclick=async()=>{
 start.disabled=true;
 try{
 const r=new T.WebGLRenderer({alpha:true,antialias:true});
 const raw=Uint8Array.from(atob('GLB_DATA'),x=>x.charCodeAt(0))
 const model=(await new GLTFLoader().parseAsync(raw.buffer,'')).scene;
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.1,110);
 const base=new T.Group(),cab=new T.Group();
 scene.add(base);base.add(cab)
 const V=(x,y,z=0)=>new T.Vector3(x,y,z), mat=()=>new T.Matrix4();
 const light=new T.DirectionalLight(0xfff4de,2.52);
 light.position.set(5,12,-7)
 scene.add(new T.HemisphereLight(0xffffff,0xc5c8da,1.97),light);
 const rim=new T.DirectionalLight(0xcceaff,1.5);rim.position.set(-7,5,5);scene.add(rim)
 const grid=new T.GridHelper(60,60,0x85837c,0xbebfb7);scene.add(grid)
 const groups={},bins={};let pieces=0;
 // Parts are authored in one rest frame. Keep the rams and rocker links independent.
 const rams=[[663,1.252,1.527,2.158,4.323,'upper','boom'],[675,1.252,1.527,2.158,4.323,'upper','boom'],[692,2.34,5.281,4.985,5.914,'boom','stick'],[707,5.572,5.124,6.49,2.91,'stick','rocker'],[720,5.04,4.49,5.171,2.406,'stick','thumb']];
 model.updateMatrixWorld(true)
 model.traverse(m=>{
  if(!m.isMesh)return
  pieces++
  const id=Number(m.name.split('_').pop())
  let family=m.parent.name;
  for(const [i,x,y,u,v,p,q] of rams)if(id>=i&&id<i+8)family=id===i?'rod'+i:id<i+4?'shell'+i:id<i+6?p:q;
  if(id>=715&&id<=719)family='rocker'
  if(id===736)family='connector'
  const key=family+'/'+m.material.name
  ;(bins[key]??={family,material:m.material,geo:[]}).geo.push(m.geometry.clone().applyMatrix4(m.matrixWorld))
 })
 for(const {family,material,geo} of Object.values(bins)){
  if(!groups[family]){
   const g=groups[family]=new T.Group();g.matrixAutoUpdate=false;
   (family==='tracks'?base:cab).add(g);
  }
  material.metalness*=.49
  groups[family].add(new T.Mesh(mergeGeometries(geo),material))
 }
 host.append(r.domElement);host.classList.add('live');host.tabIndex=0;host.focus({preventScroll:true})
 const orbit=new OrbitControls(camera,r.domElement);orbit.enablePan=false;orbit.minDistance=4;orbit.maxDistance=36;orbit.maxPolarAngle=1.54
 r.setPixelRatio(Math.min(2,devicePixelRatio))
 function draw(){r.render(scene,camera)}
 orbit.addEventListener('change',draw)
 new ResizeObserver(()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();r.setSize(host.clientWidth,host.clientHeight);draw()}).observe(host)
 const keys=new Set();let a,b,c,d,prev,raf
 const tr=(x,y)=>mat().makeTranslation(x,y,0),rz=t=>mat().makeRotationZ(t)
 function hinge(name,parent,x,y,t){
  groups[name].matrix.copy(groups[parent].matrix).multiply(tr(x,y)).multiply(rz(t)).multiply(tr(-x,-y))
 }
 function segment(name,x,y,u,v,p,q,stretch=true){
  const A=V(x,y).applyMatrix4(groups[p].matrix),B=V(u,v).applyMatrix4(groups[q].matrix)
  const angle=Math.atan2(B.y-A.y,B.x-A.x),len=A.distanceTo(B)/Math.hypot(u-x,v-y)
  groups[name].matrix.copy(tr(A.x,A.y)).multiply(rz(angle)).multiply(mat().makeScale(stretch?len:1,1,1)).multiply(rz(-Math.atan2(v-y,u-x))).multiply(tr(-x,-y))
 }
 function pose(){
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
  draw()
 }
 const byId=id=>document.getElementById(id)
 const canvas=r.domElement, engage=byId('engage'), hud=byId('motionHud')
 const clamp=T.MathUtils.clamp, axis=(pos,neg)=>Number(keys.has(pos))-Number(keys.has(neg))
 const degrees=t=>Math.round(T.MathUtils.radToDeg(t))+'°'
 // Bucket and thumb share a pin. Keep the tooth tips on their own sides of contact.
 const restGap=.65, thumbOpen=-.715, maxDump=1.12, maxCurl=-.87
 const gap=()=>Math.max(0,restGap+c-d)
 const curlStop=()=>Math.max(maxCurl,d-restGap)
 const thumbStop=()=>Math.min(restGap,c+restGap)
 const bucketInput=()=>clamp(axis('l','j')+axis('right','left'),-1,1)
 const jaw=byId('jaw')
 const locked=()=>document.pointerLockElement===canvas
 let thumb=null,boomTarget,stickTarget,yawTarget,hover=false
 const active=()=>locked()||hover
 const precision=()=>keys.has('shift') ? .35 : 1
 const orbiting=()=>keys.has('c')||keys.has('middle')
 function status(){
  const mode=active()?(orbiting()?'Orbit':hover?'Pointer in view':'Operating'):'Inspection'
  host.dataset.mode=mode
  const input=bucketInput()
  const state=gap()<1e-6?'Closed':c===maxDump?'Full dump':c===maxCurl?'Full curl':input<0?'Curling in':input>0?'Dumping out':'Open'
  jaw.textContent=state+' · '+degrees(gap())+' gap'
  jaw.dataset.state=state
  note.textContent=active()?mode+' · C to look · Esc to release':'Drag to orbit or take mouse control'
  engage.textContent=active()?'Release mouse':'Take mouse control'
  hud.textContent=(keys.has('shift')?'Fine  ·  ':'')+'Swing '+degrees(cab.rotation.y%(2*Math.PI))+'   Boom '+degrees(a)+'   Stick '+degrees(b)+'   Bucket '+degrees(c)+'   Thumb '+degrees(d)
 }
 function stop(){
  keys.clear();thumb=null;boomTarget=a;stickTarget=b;yawTarget=cab.rotation.y
  if(raf)cancelAnimationFrame(raf)
  raf=null
 }
 function reset(){
  base.position.set(0,0,0);base.rotation.y=cab.rotation.y=a=b=c=d=0
  stop()
  camera.position.set(-1.8,5.18,-16.3);orbit.target.set(2.15,2.82,0);orbit.update();pose()
  status()
 }
 reset()
 console.info('Sculta rig',pieces,'parts',Object.keys(bins).length,'batches',r.info.render.calls,'calls including grid',r.info.render.triangles,'triangles')
 byId('reset').onclick=()=>{reset();host.focus({preventScroll:true})}
 function wake(){
  if(!raf){prev=performance.now()-16;raf=requestAnimationFrame(tick)}
 }
 const approach=(p,q,max)=>p+clamp(q-p,-max,max)
 function tick(t){
  raf=null
  const dt=clamp((t-prev)/1000,.001,.05);prev=t
  const speed=dt*precision()
  base.rotation.y+=axis('a','d')*speed*.74
  base.translateX(axis('w','s')*speed*1.46);base.position.clampLength(0,4)
  if(axis('z','x'))yawTarget=cab.rotation.y+axis('z','x')*speed*.96
  if(axis('k','i'))boomTarget=clamp(a+axis('k','i')*speed*.36,-.145,.5)
  if(axis('e','q'))stickTarget=clamp(b+axis('e','q')*speed*.66,-.79,.78)
  a=approach(a,boomTarget,dt*.57)
  b=approach(b,stickTarget,dt*.86)
  cab.rotation.y=approach(cab.rotation.y,yawTarget,dt*1.1)
  const command=bucketInput()
  // An explicit dump cancels a pending thumb-close so the opening always grows.
  if(command>0&&thumb===restGap)thumb=null
  c=clamp(c+command*speed,curlStop(),maxDump)
  if(axis('u','o')){thumb=null;d=clamp(d+axis('u','o')*speed,thumbOpen,thumbStop())}
  if(thumb!==null){
   const target=Math.min(thumb,thumbStop())
   d=approach(d,target,speed*1.38)
   if(d===target)thumb=null
  }
  // Follow the midpoint between the undercarriage and working end as the cab turns.
  const focus=V(2.15,2.82).applyQuaternion(cab.quaternion).applyQuaternion(base.quaternion).add(base.position)
  camera.position.add(focus.clone().sub(orbit.target));orbit.target.copy(focus);orbit.update()
  pose();status()
  if(keys.size||thumb!==null||a!==boomTarget||b!==stickTarget||cab.rotation.y!==yawTarget)raf=requestAnimationFrame(tick)
 }
 function hold(k){keys.add(k);wake()}
 function toggleThumb(){
  const opening=thumb===null ? d>=thumbStop()-1e-6 : thumb===restGap
  thumb=opening?thumbOpen:restGap
  wake()
 }
 function setCapture(){
  stop();orbit.enabled=!active();status()
  if(active())host.focus({preventScroll:true})
 }
 function release(){
  hover=false
  if(locked())document.exitPointerLock()
  setCapture()
 }
 function fallback(){
  if(!locked()){hover=true;setCapture()}
 }
 engage.onclick=()=>{
  if(active()){release();return}
  host.focus({preventScroll:true})
  if(!canvas.requestPointerLock){fallback();return}
  try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
 }
 document.addEventListener('pointerlockchange',()=>{hover=false;setCapture()})
 document.addEventListener('pointerlockerror',fallback)
 host.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.key.toLowerCase()
  if(k==='escape'){release();return}
  if(k===' '){e.preventDefault();if(!e.repeat)toggleThumb();return}
  if(k==='shift'||(k.length===1&&'wasdzxqeikjluoc'.includes(k))){e.preventDefault();hold(k)}
 })
 window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());status()})
 host.addEventListener('blur',()=>{if(active())release();else stop()})
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 canvas.onpointerdown=()=>host.focus({preventScroll:true})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('mousedown',e=>{
  if(!active())return
  e.preventDefault()
  const k=['left','middle','right'][e.button]
  if(k){
   // Even a click shorter than one rendered frame gets a small, visible nudge.
   if(k==='left'||k==='right'){
    const dir=k==='left'?-1:1
    if(dir>0&&thumb===restGap)thumb=null
    c=clamp(c+dir*.026*precision(),curlStop(),maxDump)
    pose()
   }
   hold(k);status()
  }
 })
 window.addEventListener('mouseup',e=>{keys.delete(['left','middle','right'][e.button]);status()})
 canvas.addEventListener('mouseleave',()=>{if(hover){stop();status()}})
 canvas.addEventListener('mousemove',e=>{
  if(!active())return
  const dx=clamp(e.movementX,-120,120),dy=clamp(e.movementY,-120,120)
  if(orbiting()){orbit.rotateLeft(dx*.005);orbit.rotateUp(dy*.005);return}
  const gain=precision()*Number(byId('gain').value)/100
  // Limit unexecuted travel to prevent a flick from causing a long swing.
  yawTarget=clamp(yawTarget-dx*.005*gain,cab.rotation.y-.23,cab.rotation.y+.23)
  boomTarget=clamp(clamp(boomTarget-dy*.0027*gain*(byId('invert').checked?-1:1),a-.11,a+.11),-.145,.5)
  wake()
 })
 canvas.addEventListener('wheel',e=>{
  if(!active()||e.ctrlKey)return
  e.preventDefault()
  const travel=clamp(e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?100:1),-120,120)
  if(orbiting()){
   const offset=camera.position.clone().sub(orbit.target)
   offset.setLength(clamp(offset.length()*Math.exp(travel*.0014),4,36))
   camera.position.copy(orbit.target).add(offset);orbit.update();return
  }
  stickTarget=clamp(stickTarget-travel*.00135*precision(),-.79,.78);wake()
 },{passive:false})
 for(const el of document.querySelectorAll('[data-drive]')){
  el.disabled=false;el.title=el.closest("tr").cells[0].innerText
  el.onpointerdown=e=>{e.preventDefault();host.focus({preventScroll:true});el.setPointerCapture(e.pointerId);hold(el.dataset.drive)}
  el.onlostpointercapture=()=>keys.delete(el.dataset.drive)
  el.onclick=e=>{if(!e.detail){hold(el.dataset.drive);setTimeout(()=>keys.delete(el.dataset.drive),150)}}
 }
 }catch(err){console.warn(err);start.textContent='WebGL unavailable';note.textContent='Static profile · Try a WebGL 2 browser to move the rig'}
}
