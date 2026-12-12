import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import R from '../research/node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs'
import {Wall} from '../research/bay.mjs'
import kit from '../assets/bay.json'

const $=s=>document.querySelector(s)
const root=$('#fracture'), viewport=$('#viewport'), boot=$('#loadWall')
const all=s=>[...root.querySelectorAll(s)]
const v=(x,y,z)=>new T.Vector3(x,y,z)
const standalone=!!document.querySelector('body.wallpage')
const target=$('#target'),power=$('#intensity'),mode=$('#loadMode'),readout=$('#wallResult')
const cases={stud:[2.845,1.66],pane:[.75,1.24],rail:[2.845,2.1],corner:[3.46,1.63]}
let aim=cases.stud,view='Front',sim,playing=true,visible=true,animate=false,frame,tickTime=0,bank=0,until=0
const fmt=x=>x.toFixed(2)
function mark(set,key){all('['+set+']').forEach(b=>b.setAttribute('aria-pressed',b.getAttribute(set)===key))}
function caption(){
 $('#loadLevel').textContent=(power.value/100).toFixed(2)+'×'
 $('#point').textContent=fmt(aim[0])+' m across · '+fmt(aim[1])+' m up'
 $('#fire').textContent=mode.value==='strike'?'Strike here':'Pull here'
}
power.oninput=caption;mode.onchange=caption;caption()
boot.onclick=async()=>{
 boot.disabled=true;boot.textContent='Loading Sculta geometry…'
 try{
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13
 const [asset]=await Promise.all([new GLTFLoader().parseAsync(Uint8Array.from(atob('BAY_BINARY'),x=>x.charCodeAt(0)).buffer,''),R.init()])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.08,65),canvas=renderer.domElement
 const orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=false;orbit.minDistance=1.35;orbit.maxDistance=12;orbit.maxPolarAngle=1.53;orbit.zoomSpeed=1.15
 scene.background=new T.Color(0xc4cecc);scene.fog=new T.Fog(0xc4cecc,9,21)
 const sun=new T.DirectionalLight(0xffe4bc,2.36)
 sun.position.set(5.9,8.6,4.6);sun.target.position.set(2,1,0);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-4.1,right:4.1,bottom:-3.8,top:3.8,near:.4,far:19})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.005;sun.shadow.bias=-.00028;sun.shadow.radius=3
 const back=new T.DirectionalLight(0xfff8e5,1.48);back.position.set(-2,4,-5)
 scene.add(new T.HemisphereLight(0xf3f8ff,0xb9a993,1.49),sun,sun.target,back)
 const nodes={},lookup=new Map()
 const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.73})
 const glass=new T.MeshStandardMaterial({vertexColors:true,color:0xb7def3,transparent:true,opacity:.57,roughness:.12,depthWrite:false})
 // For intact glazing only, conceal coincident fracture interiors at the shard boundaries.
 const pane=glass.clone()
 pane.onBeforeCompile=shader=>{
  shader.vertexShader='varying float sideFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsideFace=abs(normal.z);')
  shader.fragmentShader='varying float sideFace;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(sideFace<.8)discard;')
 }
 // Local-space grain travels with each physical object, including after a split.
 matte.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float surface; varying float finish; varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinish=surface;localP=position;')
  shader.fragmentShader=`
   varying float finish;
   varying vec3 localP;
   float rnd(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.zyx+31.32);
    return fract((p.x+p.y)*p.z);
   }
   float grain(vec3 p){
    vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 t=mix(vec2(rnd(a),rnd(a+vec3(0,0,1))),vec2(rnd(a+vec3(1,0,0)),rnd(a+vec3(1,0,1))),f.x);
    vec2 u=mix(vec2(rnd(a+vec3(0,1,0)),rnd(a+vec3(0,1,1))),vec2(rnd(a+vec3(1,1,0)),rnd(a+vec3(1,1,1))),f.x);
    vec2 h=mix(t,u,f.y);return mix(h.x,h.y,f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=localP;
   if(finish<1.5){
     if(finish>.5)p=p.yxz;
     float w=grain(p*vec3(70.,3.,83.)+grain(p*6.)*.74);
     diffuseColor.rgb*=.7+.5*w+.14*grain(p*vec3(100.,8.,60.));
   }else if(finish<2.5)diffuseColor.rgb*=.63+.7*grain(p*vec3(66.,43.,34.));
   else if(finish<3.5)diffuseColor.rgb*=.81+.23*grain(p*vec3(60.,28.,80.))+.15*grain(p*8.);
   else if(finish<4.5)diffuseColor.rgb*=.88+.16*grain(p*4.)+.08*grain(p*83.);
   else diffuseColor.rgb*=.94+.12*grain(p*vec3(12.,64.,14.));
  `)
 }
 const surfaces={sap:0,fir:0,wood:1,oak:0,strand:2,chip:2,batt:3,fuzz:3,slab:4,ground:4,tar:3,grit:3}
 asset.scene.updateMatrixWorld(true)
 sim=new Wall(R,kit)
 for(const group of asset.scene.children){
  const unit=sim.nodes[group.name], geos=[]
  if(!unit)throw Error('Unknown mechanical group '+group.name)
  const pos=v(...unit.center)
  group.traverse(m=>{
   if(!m.isMesh)return
   const g=m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-pos.x,-pos.y,-pos.z)
   const n=g.attributes.position.count,col=m.material.color,colors=new Float32Array(n*3)
   const finish=surfaces[m.material.name]??5
   for(let i=0;i<n;i++)col.toArray(colors,i*3)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   g.setAttribute('surface',new T.BufferAttribute(new Float32Array(n).fill(finish),1))
   geos.push(g)
  })
  const mesh=new T.Mesh(mergeGeometries(geos),unit.kind==='glass'?pane:matte)
  mesh.castShadow=unit.kind!=='glass'&&unit.id!=='yard';mesh.receiveShadow=true
  mesh.position.copy(pos);mesh.name=unit.id
  scene.add(mesh);nodes[unit.id]=mesh;lookup.set(mesh,unit.id)
  geos.forEach(g=>g.dispose())
 }
 if(Object.keys(nodes).length!==sim.pieces.length)throw Error('Incomplete Sculta import')
 viewport.appendChild(canvas);root.classList.add('ready')
 all('button,input,select').forEach(e=>e.disabled=false)
 const ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane(v(0,0,1),0)
 const hidden={Front:[],Frame:['Siding','Battens','Wrap','Sheathing','Insulation'],Sheets:['Siding','Battens','Wrap'],Kitchen:[]}
 function render(){
  renderer.render(scene,camera)
  const q=v(aim[0],aim[1],0).project(camera)
  target.style.left=(q.x+1)*50+'%';target.style.top=(1-q.y)*50+'%'
  target.hidden=q.z<0||q.z>1||!$('#aimToggle').checked
 }
 function update(){
  for(const u of sim.detached){
   const mesh=nodes[u.id]
   mesh.position.copy(u.body.translation());mesh.quaternion.copy(u.body.rotation())
  }
  for(const u of sim.pieces){
   if(u.kind==='glass')nodes[u.id].material=u.live?glass:pane
   if(u.kind==='siding'&&!u.live){
    // Visual compliance only. The remaining fasteners determine which end lifts.
    const mesh=nodes[u.id],bearing=u.bonds.filter(b=>!b.broken)
    const pull=u.kick?.p.mode==='pull'
    const change=pull ? u.kick.fade*u.damage : 0
    const x=bearing.reduce((sum,b)=>sum+sim.nodes[b.parent].center[0],0)/Math.max(1,bearing.length)
    const bend=(x-u.center[0])*change*.2
    mesh.rotation.y=bend
    mesh.position.z=u.center[2]+.013*change+Math.abs(bend)*u.bbox[3]/2
   }
  }
  const stats=sim.stats()
  $('#countBroken').textContent=stats.broken
  $('#countLoose').textContent=stats.released
  $('#clock').textContent=fmt(sim.tick/60)+' s'
  const types=Object.entries(stats.byKind).map(([k,n])=>{
   const word={osb:'OSB',batt:'batt',cup:'mug',glass:'shard',strip:'batten',gypsum:'drywall',stud:'stud section',siding:'lap',wrap:'wrap',trim:'trim',timber:'timber'}[k]||k
   return n+' '+word+(n===1||['OSB','drywall','wrap','trim','timber','sash'].includes(word)?'':'s')
  })
  readout.textContent=types.length?types.join('  ·  '):sim.pulses.length?'Applying load…':'No pieces released'
  $('#failureModes').textContent=Object.entries(stats.byCause).map(([label,n])=>label+' × '+n).join(' · ')||'All supports connected'
  $('#loadCue').textContent=sim.pulses.length?(sim.pulses[0].mode==='pull'?'PULLING':'IMPACT'):sim.detached.length?'RELEASED':'INTACT'
  render()
 }
 function resize(){
  const w=viewport.clientWidth,h=viewport.clientHeight
  if(!w||!h)return
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render()
 }
 function setView(which){
  view=which;mark('data-layer',view)
  for(const [id,mesh] of Object.entries(nodes))mesh.visible=!hidden[view].includes(kit.nodes[id].layer)
  const backView=view==='Kitchen'
  const range=Math.max(6.03,8.8/camera.aspect)
  camera.position.set(kit.width/2+(backView?-1:1)*range*.32,1.1+range*.38,range*(backView?-.958:.958))
  orbit.target.set(kit.width/2,1.1,0);orbit.update()
  $('#wallHint').textContent=hidden[view].length?'Cutaway · hidden layers still affect breakage':backView?'Room view · load still starts outside':'Click to aim · drag to orbit · scroll to zoom'
  render()
 }
 orbit.addEventListener('change',render)
 new ResizeObserver(resize).observe(viewport)
 $('#aimToggle').onchange=render
 function move(e){
  const box=canvas.getBoundingClientRect()
  pointer.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height)
  ray.setFromCamera(pointer,camera)
 }
 let down=null
 canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
 canvas.addEventListener('pointerup',e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
  down=null;move(e)
  const at=ray.ray.intersectPlane(plane,new T.Vector3())
  if(at&&at.x>=0&&at.x<=kit.width&&at.y>=0&&at.y<=2.74){
   aim=[at.x,at.y];mark('data-aim','');caption();render()
  }
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.buttons)return
  move(e)
  const first=ray.intersectObjects(scene.children,false).find(i=>i.object.visible&&lookup.has(i.object))
  const u=first&&sim.nodes[lookup.get(first.object)]
  $('#inspect').textContent=(!u||u.kind==='anchor')?'Inspect a material':u.label+' · '+(u.live?'loose':u.bonds.filter(b=>!b.broken).length+' links')
 })
 function loop(t){
  animate=false
  if(!visible||!playing||sim.tick>=until)return
  bank+=Math.min(.09,(t-tickTime)/1000)*($('#slow').checked?.25:1);tickTime=t
  let n=0
  while(bank>=1/60&&sim.tick<until&&n++<5){sim.step();bank-=1/60}
  if(n)update()
  if(sim.tick<until){animate=true;frame=requestAnimationFrame(loop)}else{$('#loadCue').textContent='RUN COMPLETE'}
 }
 function schedule(){
  if(playing&&visible&&!animate&&sim.tick<until){tickTime=performance.now();animate=true;frame=requestAnimationFrame(loop)}
 }
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(viewport)
 function play(on){
  playing=on;$('#pauseSim').textContent=playing?'Pause':'Resume';schedule()
 }
 function reset(){
  cancelAnimationFrame(frame);animate=false;until=bank=0
  sim.free();sim=new Wall(R,kit)
  for(const u of sim.pieces){
   const mesh=nodes[u.id];mesh.position.set(...u.center);mesh.quaternion.identity()
  }
  play(true);update()
 }
 all('[data-layer]').forEach(el=>el.onclick=()=>setView(el.dataset.layer))
 all('[data-aim]').forEach(el=>el.onclick=()=>{
  const name=el.dataset.aim
  aim=cases[name];mark('data-aim',name)
  power.value=name==='rail'?120:100
  if(name==='rail'){mode.value='strike';setView('Kitchen')}
  else if(view==='Kitchen')setView('Front')
  caption();render()
 })
 $('#fire').onclick=()=>{
  sim.fire(mode.value,...aim,power.value/100)
  until=sim.tick+360;play(true);update()
 }
 $('#pauseSim').onclick=()=>play(!playing)
 $('#restore').onclick=reset
 $('#stepSim').onclick=()=>{play(false);sim.step();update()}
 resize();setView('Front');update()
 }catch(e){console.error(e);boot.textContent='3D requires WebGL 2 and WebAssembly';$('#wallHint').textContent='See the observed results below.'}
}
if(standalone)boot.click()
