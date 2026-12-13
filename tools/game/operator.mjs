import {preferences} from './preferences.mjs'
import {finish,tailoring,soften,closeMaterial,markings} from './workwear.mjs'
import * as T from 'three'
import {v,clamp} from './machine.mjs'
import {arcade} from './arcade.mjs'
import {handTools} from './swing.mjs'
import {depot} from './depot.mjs'
import {operatorBody,cabOperator} from './operator-body.mjs'
import {loader} from './loader.mjs'
import {crawler} from './crawler.mjs'
const up=v(0,1,0)
import {person,seats} from './scale.mjs'
export function equipment(scene,camera,renderer,files,bake,maps,grain,shop,contract){
 const [model,dozer,crane,kit,arcadeKit,compact]=files
 const assets={},moving=preferences().motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 kit.updateMatrixWorld(true)
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.23})
 paint.onBeforeCompile=shader=>{
  shader.uniforms.surfaceMap={value:maps.paint}
  shader.vertexShader='varying vec3 localPaint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPaint=position;')
  shader.fragmentShader='uniform sampler2D surfaceMap;varying vec3 localPaint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 xy=localPaint.xy+localPaint.z*vec2(.45,1.);
    float d=texture2D(surfaceMap,xy*2.24).r;
    diffuseColor.rgb*=clamp((d-.4)*3.2+1.,.45,1.6);
    diffuseColor.rgb+=.22*smoothstep(.51,.73,d);
  `)
 }
 const legends=new T.MeshBasicMaterial({map:maps.panels,toneMapped:false})
 function label(parent,id,w,h,x,y,z,yaw,tilt=0,mat=legends){
  const geo=new T.PlaneGeometry(w,h)
  const uv=geo.attributes.uv
  for(let j=0;j<4;j++){
   const a=uv.getX(j)*.986+.007,b=uv.getY(j)*.986+.007
   uv.setXY(j,mat===legends?(id%2+a)*.5:a,mat===legends?(1-(id>>1)+b)*.5:(3-id+b)*.25)
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.rotation.set(tilt,yaw,0,'YXZ');mesh.position.set(x,y,z);parent.add(mesh)
  return mesh
 }
 const close=closeMaterial(grain,maps.paint)
 for(const g of kit.children){
  const detail=['sleeve','bicep','rear','lead','chainLink','chain','breaker','chisel','recipBlade','recip','hammer'].includes(g.name)
  const geometry=bake(g.children,0,undefined,detail?finish:undefined)
  if(g.name==='sleeve'||g.name==='bicep')tailoring(geometry)
  if(['sleeve','bicep','lead','rear'].includes(g.name))soften(geometry)
  assets[g.name]=new T.Mesh(geometry,detail?close:paint)
  assets[g.name].castShadow=assets[g.name].receiveShadow=true
 }
 markings(assets)
 const fitting=depot(scene,shop,contract,assets,bake,paint)
 const rigs={}
 const local=operatorBody(scene,assets,true)
 let partner
 function create(id){
  const rig=new T.Group();scene.add(rig)
  const update=id==='loader'?loader(rig,compact,bake,contract?.paint):crawler(rig,model,dozer,crane,id,maps.paint,id==='excavator'?fitting:null,contract?.paint)
  const cab=new T.Group(),cage=assets.cage.clone()
  if(id==='dozer')cage.scale.set(1.09,1.07,2.03)
  const controls=assets.controls.clone()
  if(id==='loader'){
   cage.scale.set(.84,.73,1.09)
  }
  controls.castShadow=false;cage.castShadow=false
  cab.add(cage,controls);rig.add(cab)
  const driver=cabOperator(cab,assets)
  const face=-Math.PI/2
  const gauge=label(cab,0,.188,.209,.495,-.185,.333,face+.384,-.175)
  const dash=document.createElement('canvas');dash.width=256;dash.height=48
  const text=dash.getContext('2d'),lcd=new T.CanvasTexture(dash)
  lcd.colorSpace=T.SRGBColorSpace
  const rpm=new T.Mesh(new T.PlaneGeometry(.097,.021),new T.MeshBasicMaterial({map:lcd,toneMapped:false}))
  rpm.position.set(0,-.002,.0007);gauge.add(rpm)
  let lastRPM
  label(cab,1,.173,.121,.565,-.453,-.255,face,-.29)
  label(cab,2,.09,.089,.58,-.452,.281,face,-.25)
  const body=new T.Group()
  rig.add(body)
  const decals=new T.MeshStandardMaterial({map:maps.livery,roughness:.48})
  const sign=(...args)=>label(body,...args,0,decals)
  if(id==='excavator'){
   sign(0,1.59,.423,-2.891,1.93,0,face)
   for(const s of [-1,1])sign(1,.974,.254,-2.24,1.945,s*1.471,s<0?Math.PI:0)
  }
  if(id==='dozer'){
   sign(0,1.49,.338,-2.59,1.835,0,face)
   for(const s of [-1,1])sign(2,.86,.341,.62,2.236,s*1.185,s<0?Math.PI:0)
  }
  if(id==='crane'){
   sign(3,2.48,.568,-2.934,1.707,0,face)
   sign(0,1.347,.327,-2.778,2.268,0,face)
  }
  if(id==='excavator'){
   label(body,3,.611,.446,-.909,2.051,-1.484,Math.PI)
   label(body,2,.194,.202,.054,1.643,-1.456,Math.PI)
  }
  if(id==='dozer'){
   for(const s of [-1,1])label(body,3,1.117,.724,1.78,2.23,s*1.193,s<0?Math.PI:0)
  }
  if(id==='crane'){
   for(const s of [-1,1])label(body,3,1.4,.71,-1.59,2,s*1.448,s<0?Math.PI:0)
  }
  const glazing=new T.MeshPhysicalMaterial({color:0x5a8594,transparent:true,opacity:.43,roughness:.12,metalness:.4,envMapIntensity:1.85,depthWrite:false})
  const inner=new T.MeshStandardMaterial({color:0xb0d9d8,metalness:.63,roughness:.147,envMapIntensity:1.6,transparent:true,opacity:.033,side:T.BackSide,depthWrite:false})
  inner.onBeforeCompile=s=>{
   s.uniforms.smear={value:maps.paint}
   s.vertexShader='varying vec3 pane;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npane=position;')
   s.fragmentShader='uniform sampler2D smear;varying vec3 pane;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float dust=texture2D(smear,pane.zy+pane.x*vec2(.75,.1)).r;
   diffuseColor.a+=.065*smoothstep(.54,.82,dust)+.12*pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),3.);
   `)
  }
  const src={excavator:model,dozer,crane,loader:compact}[id]
  let glass
  src.traverse(o=>{
   if(o.isMesh&&o.material.name==='glass'){
    glass=new T.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld),glazing);rig.add(glass)
   }
  })
  return Object.assign((m,inside,occupied)=>{
   driver(m,inside,occupied)
   // Leave the exterior frame on parked and chase-view machines.
   // In the seat, look through the glass and the actual cab pillars.
   cage.visible=!inside
   const rev=inside?Math.min(2250,820+Math.round((Math.abs(m.left)+Math.abs(m.right))*16+m.load*48)*10):0
   if(rev!==lastRPM){
    text.fillStyle='#0a0d11';text.fillRect(0,0,256,48)
    text.fillStyle='#8cf9fa';text.font='bold 46px monospace';text.textAlign='center'
    text.fillText(rev+' RPM',128,41)
    lcd.needsUpdate=true;lastRPM=rev
   }
   const heading=m.turn+m.swing
   cab.position.set(...seats[id]).applyAxisAngle(up,heading).add(v(m.x,m.y,m.z))
   cab.rotation.y=heading
   glass.position.set(m.x,m.y,m.z);glass.rotation.y=heading;glass.material=inside?inner:glazing
   body.position.copy(glass.position);body.rotation.y=heading
   return update(m)
  },{rig})
 }
 const poles=new T.Group();scene.add(poles)
 for(const z of [-26,-8,10,28]){
  const pole=assets.pole.clone();pole.position.set(-6.62,0,z);poles.add(pole)
  if(z===28)break
  for(const offset of [-.91,0,.91]){
   const curve=new T.QuadraticBezierCurve3(v(-6.62,8.23,z+offset),v(-6.62,7.27,z+9+offset),v(-6.62,8.23,z+18+offset))
   poles.add(new T.Mesh(new T.TubeGeometry(curve,10,.016,4),new T.MeshBasicMaterial({color:0x26292a})))
  }
 }
 for(const z of [-4.43,11.25]){
  const box=assets.mail.clone();box.position.set(-6.14,0,z);scene.add(box)
 }
 const overlay=new T.Scene(),holder=new T.Group(),wrist=new T.Group()
 overlay.environment=scene.environment;overlay.environmentIntensity=.82
 const hot=new T.Color(0xff8936)
 const light=new T.DirectionalLight(0xffebcf,2.23);light.position.set(-2,4,1)
 overlay.add(light,new T.HemisphereLight(0xe4f3ff,0x877b69,1.86),holder)
 holder.add(wrist)
 const tools=['hammer','recip','chain','breaker','recipBlade','chisel']
 for(const key of tools)wrist.add(assets[key])
 const powers=arcade(scene,arcadeKit,bake,close)
 wrist.add(powers.hand)
 const strike=handTools(holder,wrist,assets)
 let show=false,cutting=false
 function hand(p,t,alpha){
  show=true
  for(let i=0;i<tools.length;i++)assets[tools[i]].visible=i<4&&i===p.tool||i===4&&p.tool===1||i===5&&p.tool===3
  const m=p.motor
  holder.position.copy(camera.position)
  // Let the carry pose lag behind turns, then converge on the reticle.
  const lag=p.tool?1-m.feed:1-T.MathUtils.smoothstep(p.swing,1,9)
  // The off-hand carries part of the weight. Relax into a lower stance
  // at a run, then plant both wrists as the blade meets the work.
  const rest=moving?lag:0,pace=p.pace,walk=Math.min(1,m.gait/person.walk)
  const run=T.MathUtils.smoothstep(m.gait,person.walk,person.run)
  const draw=1-T.MathUtils.smoothstep(p.draw??1,0,1)
  const breath=Math.sin(t*.00184)*(1-walk)
  const lean=rest*(m.lean*.43+Math.sin(pace-.56)*walk*(.021+.019*run))
  holder.position.y-=rest*(.067*run+.32*draw+m.landing*.46)
  holder.rotation.set(p.pitch+rest*(m.pitch+.004*breath-.062*run-.32*draw+.013*walk*Math.sin(2*pace-.93)),
   p.yaw+rest*(m.yaw-.14*draw+.015*walk*Math.sin(pace+.23))-Math.PI/2,lean-rest*(.14*run+.24*draw),'YXZ')
  const stride=walk*(.009+.009*run)
  const sway=(Math.sin(pace-.47)*stride-.12*m.lean+.0018*breath)*rest
  const bob=((Math.sin(2*pace-.8)+.16*Math.sin(4*pace-.14))*stride*.63-m.heave+.0038*breath)*rest
  powers.hand.visible=p.tool>=4
  if(p.tool>=4)powers.update(p)
  cutting=p.tool>0&&p.tool<4
  strike(p,t,sway,bob,alpha)
 }
 return {
  tokens:powers.world,
  flash(value){light.intensity=2.23+value*3.7;light.color.setHex(0xffebcf).lerp(hot,Math.min(1,value))},
  people(p,peer,first,clean,t,alpha){
   local(p,first,clean,t,alpha)
   if(peer&&!partner)partner=operatorBody(scene,assets)
   partner?.(peer,false,false,t,alpha)
  },
  fleet(m,others,inside,menu,occupied,second){
   poles.visible=!menu
   let dirty=false;show=false
   if(!others.length)for(const fn of Object.values(rigs))fn.rig.visible=false
   for(const car of m?[m,...others]:others){
    const fn=rigs[car.vehicle]??=create(car.vehicle)
    fn.rig.visible=true
    if(fn(car,inside&&car===m,occupied&&car===m||car.vehicle===second))dirty=true
   }
   return dirty
  },
  first(m,p,view,t,alpha,target,dt){
   if(p.foot){
    camera.position.set(p.x,p.y+person.eyes+(moving?(.0026*p.motor.gait*Math.sin(2*p.pace)-p.motor.landing):0),p.z)
    camera.rotation.set(p.pitch,p.yaw-Math.PI/2,0,'YXZ')
    if(moving&&!p.tool&&p.motor.age>0&&p.motor.age<13){
     const age=p.motor.age-1+alpha
     camera.rotation.x+=p.kick*.026*Math.sin(age*.57)*Math.exp(-age*.25)
    }
    if(!view.clean)hand(p,t,alpha)
   }else{
    const a=m.turn+m.swing
    camera.position.set(...seats[m.vehicle]).applyAxisAngle(up,a).add(v(m.x,m.y,m.z))
    let yaw=0,pitch=0
    if(view.track&&target){
     const delta=target.sub(camera.position)
     const forward=delta.x*Math.cos(a)-delta.z*Math.sin(a)
     const side=delta.z*Math.cos(a)+delta.x*Math.sin(a)
     yaw=clamp(-Math.atan2(side,Math.max(.35,forward)),-.76,.76)
     pitch=clamp(Math.atan2(delta.y,Math.hypot(delta.x,delta.z))+.204,-.49,.79)
    }
    const k=1-Math.exp(-dt*6.8)
    view.pan+=(yaw-view.pan)*k
    view.tilt+=(pitch-view.tilt)*k
    camera.rotation.set(clamp(-.204+view.lookY+view.tilt,-1.38,1.36),a-Math.PI/2+view.lookX+view.pan,0,'YXZ')
   }
  },
  finish(){
   if(!show)return
   renderer.autoClear=false
   // While cutting, keep the scene depth. Teeth disappear inside the wood
   // and become visible again in open air, including beyond a narrow post.
   if(!cutting)renderer.clearDepth()
   renderer.render(overlay,camera)
   renderer.autoClear=true
  }
 }
}
