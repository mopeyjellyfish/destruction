import * as T from 'three'
import {v,clamp,floorHeight} from './machine.mjs'

const COLORS={
 gas:0xf5b82e,
 fuel:0xe03226,
 elec:0xff5722,
 water:0x29c7ff,
 safe:0x36f29a,
 danger:0xff2846
}

function hazardCanvas(bg,fg,symbol){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d')
 x.fillStyle=bg;x.fillRect(0,0,64,64)
 x.strokeStyle='#111';x.lineWidth=4;x.strokeRect(3,3,58,58)
 x.fillStyle=fg;x.font='bold 38px sans-serif';x.textAlign='center';x.textBaseline='middle'
 x.fillText(symbol,32,34)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 return t
}

export function utilitiesView(scene,defs,dustTex,rng,motion){
 const root=new T.Group(),xrayGroup=new T.Group()
 scene.add(root,xrayGroup)
 xrayGroup.visible=false

 // Shared physically-based materials (minimal shader programs & draw overhead)
 const mats={
  gasPipe:new T.MeshStandardMaterial({color:0xf0b826,roughness:.36,metalness:.52}),
  waterPipe:new T.MeshStandardMaterial({color:0xc97343,roughness:.32,metalness:.72}),
  waterBlue:new T.MeshStandardMaterial({color:0x1b8ce8,roughness:.38,metalness:.34}),
  conduit:new T.MeshStandardMaterial({color:0xe86424,roughness:.42,metalness:.55}),
  steel:new T.MeshStandardMaterial({color:0x586268,roughness:.44,metalness:.66}),
  darkSteel:new T.MeshStandardMaterial({color:0x272d31,roughness:.52,metalness:.58}),
  cabinet:new T.MeshStandardMaterial({color:0x7c878e,roughness:.48,metalness:.46}),
  whiteTank:new T.MeshStandardMaterial({color:0xdde3e6,roughness:.36,metalness:.26}),
  redPaint:new T.MeshStandardMaterial({color:0xd92b24,roughness:.38,metalness:.28}),
  yellowStripe:new T.MeshStandardMaterial({color:0xf7c926,roughness:.42,metalness:.18}),
  brass:new T.MeshStandardMaterial({color:0xd4a437,roughness:.28,metalness:.82}),
  ceramic:new T.MeshStandardMaterial({color:0xe8e4da,roughness:.22,metalness:.06}),
  transBody:new T.MeshStandardMaterial({color:0x4a5b52,roughness:.54,metalness:.42}),
  dial:new T.MeshBasicMaterial({map:hazardCanvas('#f7f5ec','#141a1d','G')}),
  boltSign:new T.MeshBasicMaterial({map:hazardCanvas('#ffcb2b','#151515','⚡')}),
  flameSign:new T.MeshBasicMaterial({map:hazardCanvas('#ffcb2b','#b81814','▲')}),
  flareBody:new T.MeshStandardMaterial({color:0xe62922,roughness:.5,metalness:.1}),
  flareTip:new T.MeshBasicMaterial({color:0xfff0d6})
 }
 const xrayMats={
  gas:new T.MeshBasicMaterial({color:COLORS.gas,transparent:true,opacity:.48,depthTest:false,depthWrite:false}),
  fuel:new T.MeshBasicMaterial({color:COLORS.fuel,transparent:true,opacity:.56,depthTest:false,depthWrite:false}),
  elec:new T.MeshBasicMaterial({color:COLORS.elec,transparent:true,opacity:.52,depthTest:false,depthWrite:false}),
  water:new T.MeshBasicMaterial({color:COLORS.water,transparent:true,opacity:.48,depthTest:false,depthWrite:false}),
  safe:new T.MeshBasicMaterial({color:COLORS.safe,transparent:true,opacity:.32,depthTest:false,depthWrite:false}),
  danger:new T.MeshBasicMaterial({color:COLORS.danger,transparent:true,opacity:.72,depthTest:false,depthWrite:false})
 }
 const ledLiveGas=new T.MeshBasicMaterial({color:0xffb824})
 const ledLiveElec=new T.MeshBasicMaterial({color:0xff3b1f})
 const ledLiveWater=new T.MeshBasicMaterial({color:0x32e2ff})
 const ledSafe=new T.MeshBasicMaterial({color:0x2ff796})
 const ledDanger=new T.MeshBasicMaterial({color:0xff1a3c})

 const cyl=new T.CylinderGeometry(1,1,1,12)
 const box=new T.BoxGeometry(1,1,1)
 const torus=new T.TorusGeometry(.11,.022,8,16)
 const sphere=new T.SphereGeometry(1,10,8)
 const cone=new T.ConeGeometry(.24,1.05,10)

 function part(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz)
  m.castShadow=true;m.receiveShadow=true
  parent.add(m)
  return m
 }

 const nodes=[]
 for(const d of defs||[]){
  const g=new T.Group()
  g.position.set(...d.p)
  g.quaternion.set(...d.q)
  root.add(g)

  let handle=null,led=null,flame=null
  if(d.type==='gas_valve'){
   // Steel gas meter box + risers + pressure dial + red T-handle shutoff valve!
   part(g,box,mats.gasPipe,0,0,0,.22,.32,.26)
   part(g,cyl,mats.gasPipe,0,-.24,-.06,.038,.36,.038)
   part(g,cyl,mats.gasPipe,0,.22,.06,.036,.32,.036)
   part(g,box,mats.dial,0,.02,.135,.13,.13,.01)
   part(g,box,mats.flameSign,0,-.09,.135,.1,.08,.01)
   // Valve assembly with rotating red T-handle
   const pivot=new T.Group();pivot.position.set(0,-.15,.15);g.add(pivot)
   part(pivot,cyl,mats.brass,0,0,0,.032,.06,.032,Math.PI/2)
   part(pivot,box,mats.redPaint,0,0,.045,.19,.036,.03)
   handle={node:pivot,kind:'gas'}
   led=part(g,sphere,ledLiveGas,0,.21,.13,.038,.038,.038)
  }else if(d.type==='gas_pipe'){
   const len=d.vertical?d.s[1]:d.s[2]
   const r=.042
   if(d.vertical){
    part(g,cyl,mats.gasPipe,0,0,0,r,len,r)
    for(const y of [-len*.45,0,len*.45])part(g,cyl,mats.darkSteel,0,y,0,r*1.42,.045,r*1.42)
   }else{
    part(g,cyl,mats.gasPipe,0,0,0,r,len,r,Math.PI/2)
    for(const z of [-len*.45,0,len*.45])part(g,cyl,mats.darkSteel,0,0,z,r*1.42,.045,r*1.42,Math.PI/2)
   }
  }else if(d.type==='boiler'){
   // Tall hot-water gas boiler with copper & gas stubs + burner window
   part(g,cyl,mats.whiteTank,0,-.04,0,.28,1.22,.28)
   part(g,sphere,mats.steel,0,.56,0,.28,.13,.28)
   part(g,cyl,mats.yellowStripe,0,.15,0,.285,.12,.285)
   part(g,cyl,mats.gasPipe,-.12,.68,0,.028,.22,.028)
   part(g,cyl,mats.waterPipe,.12,.68,0,.028,.22,.028)
   part(g,box,mats.darkSteel,0,-.45,.25,.18,.18,.08)
   part(g,box,mats.flameSign,0,.15,.285,.15,.15,.012)
   led=part(g,sphere,ledLiveGas,0,-.45,.295,.036,.036,.036)
  }else if(d.type==='propane'){
   // Iconic bright RED propane cylinder with yellow hazard band & brass valve
   part(g,cyl,mats.redPaint,0,-.06,0,.185,.66,.185)
   part(g,sphere,mats.redPaint,0,.27,0,.185,.13,.185)
   part(g,cyl,mats.yellowStripe,0,.06,0,.19,.11,.19)
   part(g,cyl,mats.steel,0,.38,0,.09,.09,.09)
   part(g,cyl,mats.brass,0,.43,0,.032,.07,.032)
   part(g,torus,mats.darkSteel,0,.36,0,1.0,1.0,1.0,Math.PI/2)
  }else if(d.type==='fuel_drum'){
   // Ribbed 55-gallon crimson & yellow fuel barrel
   part(g,cyl,mats.redPaint,0,0,0,.285,.92,.285)
   part(g,cyl,mats.yellowStripe,0,0,0,.292,.24,.292)
   for(const y of [-.28,.28])part(g,cyl,mats.darkSteel,0,y,0,.296,.042,.296)
   part(g,box,mats.flameSign,0,0,.294,.18,.18,.012)
  }else if(d.type==='elec_panel'){
   // Industrial grey breaker box + lightning hazard sign + throw lever + bright LED
   part(g,box,mats.cabinet,0,0,0,.18,.64,.44)
   part(g,box,mats.darkSteel,0,.01,.015,.20,.54,.36)
   part(g,box,mats.boltSign,0,.06,.23,.22,.22,.012)
   part(g,cyl,mats.conduit,0,.38,0,.034,.22,.034)
   const lever=new T.Group();lever.position.set(.11,.02,.08);g.add(lever)
   part(lever,box,mats.redPaint,.05,.09,0,.045,.20,.045)
   handle={node:lever,kind:'elec'}
   led=part(g,sphere,ledLiveElec,0,.24,.23,.042,.042,.042)
  }else if(d.type==='elec_conduit'){
   const len=d.vertical?d.s[1]:d.s[2]
   const r=.032
   if(d.vertical){
    part(g,cyl,mats.conduit,0,0,0,r,len,r)
    part(g,box,mats.cabinet,0,0,0,.14,.18,.14)
   }else{
    part(g,cyl,mats.conduit,0,0,0,r,len,r,Math.PI/2)
    part(g,box,mats.cabinet,0,0,0,.14,.14,.18)
   }
  }else if(d.type==='elec_outlet'){
   // Realistic wall electrical junction box / outlet with copper ground & glowing live indicator!
   part(g,box,mats.cabinet,0,0,0,.16,.22,.10)
   part(g,box,mats.darkSteel,0,0,.052,.11,.15,.012)
   part(g,box,mats.boltSign,0,-.02,.06,.075,.075,.008)
   part(g,cyl,mats.conduit,0,.15,0,.022,.16,.022)
   led=part(g,sphere,ledLiveElec,0,.07,.062,.024,.024,.024)
  }else if(d.type==='transformer'){
   // High-voltage commercial transformer with cooling fins & ceramic bushings
   part(g,box,mats.transBody,0,-.06,0,.86,.96,.74)
   for(let k=-2;k<=2;k++)part(g,box,mats.darkSteel,.46,-.06,k*.14,.08,.82,.04)
   for(const dz of [-.22,0,.22]){
    part(g,cyl,mats.ceramic,0,.52,dz,.055,.24,.055)
    part(g,cyl,mats.brass,0,.65,dz,.02,.06,.02)
   }
   part(g,box,mats.boltSign,0,.04,.38,.28,.28,.015)
   led=part(g,sphere,ledLiveElec,0,.32,.38,.05,.05,.05)
  }else if(d.type==='water_valve'){
   // Copper riser + brass valve + bright BLUE spinning wheel handle!
   part(g,cyl,mats.waterPipe,0,-.04,0,.042,.56,.042)
   part(g,box,mats.brass,0,.05,0,.12,.12,.14)
   const wheel=new T.Group();wheel.position.set(0,.05,.12);g.add(wheel)
   part(wheel,torus,mats.waterBlue,0,0,0,1.0,1.0,1.0)
   part(wheel,box,mats.waterBlue,0,0,0,.20,.026,.026)
   part(wheel,box,mats.waterBlue,0,0,0,.026,.20,.026)
   handle={node:wheel,kind:'water'}
   led=part(g,sphere,ledLiveWater,0,.24,.07,.036,.036,.036)
  }else if(d.type==='water_pipe'||d.type==='hot_pipe'){
   const hot=d.type==='hot_pipe'
   const bandMat=hot?mats.redPaint:mats.waterBlue
   const len=d.vertical?d.s[1]:d.s[2]
   const r=.038
   if(d.vertical){
    part(g,cyl,mats.waterPipe,0,0,0,r,len,r)
    for(const y of [-len*.45,0,len*.45])part(g,cyl,bandMat,0,y,0,r*1.4,.055,r*1.4)
   }else{
    part(g,cyl,mats.waterPipe,0,0,0,r,len,r,Math.PI/2)
    for(const z of [-len*.45,0,len*.45])part(g,cyl,bandMat,0,0,z,r*1.4,.055,r*1.4,Math.PI/2)
   }
  }
  // Realistic underground utility locate flags planted near exterior shutoffs!
  if(d.shutoff){
   const flagMat=d.net==='gas'?mats.yellowStripe:d.net==='elec'?mats.redPaint:mats.waterBlue
   const stake=new T.Group()
   const gy=floorHeight(d.p[0],d.p[2])
   stake.position.set(d.p[0]-Math.sin(d.yaw)*.55,gy,d.p[2]+Math.cos(d.yaw)*.55)
   part(stake,cyl,mats.steel,0,.22,0,.008,.44,.008)
   part(stake,box,flagMat,.06,.40,0,.13,.09,.01)
   root.add(stake)
  }

  // Roaring gas torch flame mesh (hidden until burning!)
  if(d.volatile){
   const fMat=new T.MeshBasicMaterial({color:0xff7b18,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false})
   flame=new T.Mesh(cone,fMat)
   flame.position.set(0,.52,0)
   flame.visible=false
   g.add(flame)
  }

  // X-Ray glowing silhouette clone
  const xg=new T.Mesh(box,xrayMats[d.net]||xrayMats.gas)
  xg.position.set(...d.p)
  xg.quaternion.set(...d.q)
  xg.scale.set(Math.max(.14,d.s[0]*1.12),Math.max(.14,d.s[1]*1.12),Math.max(.14,d.s[2]*1.12))
  xg.renderOrder=8
  xrayGroup.add(xg)

  nodes.push({
   def:d,group:g,xray:xg,handle,led,flame,
   pos:v(...d.p),state:'live',gas:0,valve:0,valveShown:0,primed:false
  })
 }

 // Road Flares pool (up to 6 active lit flares!)
 const flareMeshes=[]
 for(let i=0;i<6;i++){
  const fg=new T.Group();fg.visible=false;scene.add(fg)
  const body=new T.Mesh(cyl,mats.flareBody);body.scale.set(.024,.22,.024);body.rotation.z=Math.PI/2
  const tip=new T.Mesh(sphere,mats.flareTip);tip.scale.set(.042,.042,.042);tip.position.set(.12,0,0)
  fg.add(body,tip)
  flareMeshes.push(fg)
 }
 const flareLight=new T.PointLight(0xff3018,0,9,1.8)
 scene.add(flareLight)

 // Bounded VFX particle pools:
 // 1. Pressurized water geyser droplets
 const waterCap=180
 const waterGeo=new T.BoxGeometry(.032,.16,.032)
 const waterMat=new T.MeshBasicMaterial({color:0x8beeff,transparent:true,opacity:.78,depthWrite:false})
 const waterMesh=new T.InstancedMesh(waterGeo,waterMat,waterCap)
 waterMesh.frustumCulled=false;waterMesh.count=0;waterMesh.renderOrder=4
 scene.add(waterMesh)
 const waterDrops=[]

 // 2. Billowing gas vapor clouds
 const gasCap=84
 const gasGeo=new T.PlaneGeometry(1,1)
 const gasFade=new T.InstancedBufferAttribute(new Float32Array(gasCap),1)
 gasGeo.setAttribute('fade',gasFade)
 const gasMat=new T.MeshBasicMaterial({map:dustTex,color:0xe8f590,transparent:true,depthWrite:false})
 gasMat.onBeforeCompile=s=>{
  s.vertexShader='attribute float fade;varying float vAlpha;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*instanceMatrix[0][0];
   gl_Position=projectionMatrix*mvPosition;
   vAlpha=fade;
  `)
  s.fragmentShader='varying float vAlpha;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=vAlpha;')
 }
 const gasMesh=new T.InstancedMesh(gasGeo,gasMat,gasCap)
 gasMesh.frustumCulled=false;gasMesh.count=0;gasMesh.renderOrder=4
 scene.add(gasMesh)
 const gasPuffs=[]

 // 3. Electric sparks + metallic sledgehammer sparks!
 const sparkCap=160
 const sparkMat=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const sparkMesh=new T.InstancedMesh(new T.BoxGeometry(.016,.14,.016),sparkMat,sparkCap)
 sparkMesh.frustumCulled=false;sparkMesh.count=0;sparkMesh.renderOrder=5
 scene.add(sparkMesh)
 const sparks=[]

 // 4. 3D Jagged Electric Lightning Arcs + flickering Arc PointLight!
 const arcLines=[]
 const arcMat=new T.LineBasicMaterial({color:0x7cf4ff,transparent:true,opacity:.95,blending:T.AdditiveBlending})
 for(let i=0;i<6;i++){
  const posArr=new Float32Array(9*3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(posArr,3))
  const line=new T.Line(geo,arcMat)
  line.visible=false;line.frustumCulled=false;line.renderOrder=6
  scene.add(line)
  arcLines.push({line,arr:posArr,ttl:0})
 }
 const arcLight=new T.PointLight(0x55d8ff,0,10,1.7)
 scene.add(arcLight)

 let activeFlares=[],xrayOn=false,introPulse=defs?.length?4.2:0
 const m=new T.Matrix4(),q=new T.Quaternion(),up=v(0,1,0),dir=v(),sz=v(),col=new T.Color(),proj=v()

 function emitSparks(x,y,z,count,electric=false,power=1){
  const cap=sparkCap
  for(let i=0;i<count;i++){
   const a=rng()*Math.PI*2,spd=(2.2+rng()*6.5)*power
   sparks.push({
    pos:v(x,y,z),
    vel:v(Math.cos(a)*spd,(rng()-.15)*6.2*power,Math.sin(a)*spd),
    age:0,life:.22+rng()*.42,
    electric
   })
  }
  if(sparks.length>cap)sparks.splice(0,sparks.length-cap)
 }

 function spawnArc(x,y,z,power=1){
  const slot=arcLines.find(a=>a.ttl<=0)||arcLines[0]
  slot.ttl=.12+rng()*.11
  const len=(.65+rng()*1.1)*Math.min(1.6,power)
  const theta=rng()*Math.PI*2,phi=(rng()-.35)*1.4
  const ex=x+Math.cos(theta)*Math.cos(phi)*len
  const ey=Math.max(.26,y+Math.sin(phi)*len)
  const ez=z+Math.sin(theta)*Math.cos(phi)*len
  const arr=slot.arr
  for(let k=0;k<9;k++){
   const t=k/8,jag=k===0||k===8?0:.18*Math.sin(t*Math.PI)
   arr[k*3]=x+(ex-x)*t+(rng()-.5)*jag
   arr[k*3+1]=y+(ey-y)*t+(rng()-.5)*jag
   arr[k*3+2]=z+(ez-z)*t+(rng()-.5)*jag
  }
  slot.line.geometry.attributes.position.needsUpdate=true
  slot.line.visible=true
  arcLight.position.set(x,y+.15,z)
  arcLight.intensity=Math.max(arcLight.intensity,18*power)
  emitSparks(x,y,z,Math.round(10*power),true,power)
 }

 function apply(uFrame,fx,full){
  if(full){
   waterDrops.length=0;gasPuffs.length=0;sparks.length=0
   for(const a of arcLines){a.ttl=0;a.line.visible=false}
   arcLight.intensity=0;flareLight.intensity=0
   introPulse=nodes.length?4.2:0
  }
  if(uFrame){
   activeFlares=uFrame.flares||[]
   for(const [id,st,gas,valve,primed] of uFrame.items||[]){
    const n=nodes[id]
    if(!n)continue
    n.state=st;n.gas=gas;n.valve=valve;n.primed=!!primed
    const gone=st==='blown'
    n.group.visible=!gone
    n.xray.visible=!gone
    if(n.flame)n.flame.visible=st==='burning'
    if(n.led){
     n.led.material=st==='safe'?ledSafe:
      st==='leaking'||st==='arcing'||st==='burning'?ledDanger:
      n.def.net==='gas'?ledLiveGas:n.def.net==='elec'?ledLiveElec:ledLiveWater
    }
    n.xray.material=st==='safe'?xrayMats.safe:
     st==='leaking'||st==='arcing'||st==='burning'||primed?xrayMats.danger:
     xrayMats[n.def.net]||xrayMats.gas
   }
  }
  for(const e of fx||[]){
   const [kind,x,y,z,power=1]=e
   if(kind==='uarc')spawnArc(x,y,z,power)
   else if(kind==='uspark')emitSparks(x,y,z,Math.round(12*power),e[5]==='elec',power)
   else if(kind==='slam')emitSparks(x,y,z,14,false,1.2)
   else if(kind==='snap')emitSparks(x,y,z,5,false,.65)
   else if(kind==='uflare')emitSparks(x,y,z,12,false,.7)
  }
 }

 function draw(dt,camera,survey,timeSec,cheap){
  if(introPulse>0)introPulse=Math.max(0,introPulse-dt)
  const showXray=xrayOn||survey||introPulse>0
  xrayGroup.visible=showXray&&nodes.length>0
  if(showXray){
   const pulse=.42+.24*Math.sin(timeSec*5.2)
   const fade=xrayOn||survey?1:Math.min(1,introPulse/1.2)
   xrayMats.gas.opacity=pulse*fade
   xrayMats.fuel.opacity=(pulse+.08)*fade
   xrayMats.elec.opacity=(pulse+.06)*fade
   xrayMats.water.opacity=pulse*fade
   xrayMats.safe.opacity=.26*fade
   xrayMats.danger.opacity=(.55+.35*Math.abs(Math.sin(timeSec*11)))*fade
  }

  // Animate handles, whistling tanks, burning flames, continuous gas/water emissions!
  for(const n of nodes){
   if(n.state==='blown')continue
   if(n.handle){
    n.valveShown+=(n.valve-n.valveShown)*Math.min(1,dt*10)
    if(n.handle.kind==='gas')n.handle.node.rotation.z=n.valveShown*Math.PI*.5
    else if(n.handle.kind==='elec')n.handle.node.rotation.x=n.valveShown*1.65
    else if(n.handle.kind==='water')n.handle.node.rotation.z=n.valveShown*Math.PI*3
   }
   if(n.primed&&motion){
    // Punctured propane / primed tank shudders before booming!
    n.group.position.set(n.pos.x+(rng()-.5)*.025,n.pos.y+(rng()-.5)*.015,n.pos.z+(rng()-.5)*.025)
   }else{
    n.group.position.copy(n.pos)
   }
   if(n.flame&&n.state==='burning'){
    const flick=.8+Math.sin(timeSec*43+n.def.id)*.28
    n.flame.scale.set(.75+rng()*.35,1.1*flick,.75+rng()*.35)
    if(rng()<(cheap?.2:.45))emitSparks(n.pos.x,n.pos.y+.5,n.pos.z,2,false,.9)
   }
   if(n.state==='spraying'&&dt>0){
    const count=cheap?2:5
    for(let k=0;k<count;k++){
     const spread=.85
     waterDrops.push({
      pos:v(n.pos.x+(rng()-.5)*.08,n.pos.y+.1,n.pos.z+(rng()-.5)*.08),
      vel:v((rng()-.5)*spread*2.4,3.8+rng()*3.2,(rng()-.5)*spread*2.4),
      age:0,life:.58+rng()*.34
     })
    }
    if(waterDrops.length>waterCap)waterDrops.splice(0,waterDrops.length-waterCap)
   }
   if(n.state==='leaking'&&dt>0&&rng()<(cheap?.35:.75)){
    const cloudSize=.55+n.gas*.95
    gasPuffs.push({
     pos:v(n.pos.x+(rng()-.5)*.18,n.pos.y+.08,n.pos.z+(rng()-.5)*.18),
     vel:v((rng()-.5)*.9,1.05+rng()*1.1,(rng()-.5)*.9),
     size:cloudSize*(.7+rng()*.5),
     age:0,life:.9+rng()*.7,
     fuel:n.def.net==='fuel'
    })
    if(gasPuffs.length>gasCap)gasPuffs.splice(0,gasPuffs.length-gasCap)
   }
  }

  // Update lit Road Flares
  let lit=false
  for(let i=0;i<flareMeshes.length;i++){
   const fm=flareMeshes[i],f=activeFlares[i]
   fm.visible=!!f
   if(!f)continue
   fm.position.set(f[0],f[1],f[2])
   fm.rotation.y=timeSec*2.5+i
   if(!lit){
    flareLight.position.set(f[0],f[1]+.2,f[2])
    flareLight.intensity=10+Math.sin(timeSec*38)*3.5
    lit=true
   }
   if(dt>0&&rng()<.65)emitSparks(f[0],f[1]+.06,f[2],2,false,.45)
  }
  if(!lit)flareLight.intensity=0

  // Update 3D Electric Lightning Arcs
  let anyArc=false
  for(const a of arcLines){
   if(a.ttl>0){
    a.ttl-=dt
    if(a.ttl<=0)a.line.visible=false
    else anyArc=true
   }
  }
  arcLight.intensity=anyArc?arcLight.intensity*Math.exp(-dt*12):0

  // Draw water geyser stream droplets
  let wn=0
  for(let i=waterDrops.length-1;i>=0;i--){
   const o=waterDrops[i]
   o.age+=dt
   if(o.age>=o.life){waterDrops.splice(i,1);continue}
   o.vel.y-=9.81*dt
   o.pos.addScaledVector(o.vel,dt)
   const fy=floorHeight(o.pos.x,o.pos.z)+.02
   if(o.pos.y<fy){o.pos.y=fy;o.vel.y*=-.25;o.vel.x*=1.3;o.vel.z*=1.3;o.life=Math.min(o.life,o.age+.12)}
   q.setFromUnitVectors(up,dir.copy(o.vel).normalize())
   const f=1-o.age/o.life
   sz.set(.85+f*.5,1+o.vel.length()*.25,.85+f*.5)
   waterMesh.setMatrixAt(wn++,m.compose(o.pos,q,sz))
  }
  waterMesh.count=survey?0:wn
  if(wn)waterMesh.instanceMatrix.needsUpdate=true

  // Draw gas vapor plumes
  let gn=0
  for(let i=gasPuffs.length-1;i>=0;i--){
   const o=gasPuffs[i]
   o.age+=dt
   if(o.age>=o.life){gasPuffs.splice(i,1);continue}
   o.pos.addScaledVector(o.vel,dt)
   o.vel.multiplyScalar(Math.exp(-dt*1.4))
   const t=o.age/o.life
   const s=o.size*(.45+t*1.65)
   gasMesh.setMatrixAt(gn,m.makeScale(s,s,1).setPosition(o.pos))
   gasMesh.setColorAt(gn,col.setHex(o.fuel?0xffe4a0:0xdff58a))
   gasFade.setX(gn++,.36*(1-t)**1.3)
  }
  gasMesh.count=survey?0:gn
  if(gn){gasMesh.instanceMatrix.needsUpdate=true;gasMesh.instanceColor.needsUpdate=true;gasFade.needsUpdate=true}

  // Draw electric & metallic sparks
  let sn=0
  for(let i=sparks.length-1;i>=0;i--){
   const o=sparks[i]
   o.age+=dt
   if(o.age>=o.life){sparks.splice(i,1);continue}
   o.vel.y-=9.81*dt
   o.pos.addScaledVector(o.vel,dt)
   const fy=floorHeight(o.pos.x,o.pos.z)+.02
   if(o.pos.y<fy){o.pos.y=fy;o.vel.y*=-.42;o.vel.x*=.7;o.vel.z*=.7}
   q.setFromUnitVectors(up,dir.copy(o.vel).normalize())
   const f=1-o.age/o.life
   sz.set(f,Math.max(.35,o.vel.length()*.18),f)
   sparkMesh.setMatrixAt(sn,m.compose(o.pos,q,sz))
   sparkMesh.setColorAt(sn++,o.electric?col.setRGB(1.4*f,3.6*f,5*f):col.setRGB(4.5*f,2.2*f*f,.35*f*f))
  }
  sparkMesh.count=survey?0:sn
  if(sn){sparkMesh.instanceMatrix.needsUpdate=true;sparkMesh.instanceColor.needsUpdate=true}
 }

 // Project crisp screen-space beacons for live shutoffs & active emergencies
 function beacons(camera,p,survey){
  const list=[]
  if(!nodes.length)return list
  const camPos=camera.position
  camera.getWorldDirection(dir)
  for(const n of nodes){
   if(n.state==='blown'||n.state==='safe')continue
   const emergency=n.state==='leaking'||n.state==='arcing'||n.state==='spraying'||n.state==='burning'||n.primed
   const dist=camPos.distanceTo(n.pos)
   const show=emergency||(n.def.shutoff&&(xrayOn||survey||introPulse>0||dist<6.5))||(n.def.type==='propane'&&(xrayOn||survey))
   if(!show||dist>46)continue
   proj.copy(n.pos);proj.y+=n.def.s[1]*.5+.26
   if(proj.clone().sub(camPos).dot(dir)<=0)continue
   proj.project(camera)
   if(Math.abs(proj.x)>1.02||Math.abs(proj.y)>1.02)continue
   const sx=(proj.x+1)*innerWidth*.5,sy=(1-proj.y)*innerHeight*.5
   let tag='',cls=n.def.net
   if(n.primed){tag='💣 EXPLODING!';cls='danger'}
   else if(n.state==='leaking'){tag='⚠️ GAS LEAK!';cls='danger'}
   else if(n.state==='arcing'){tag='⚡ LIVE ARC!';cls='danger'}
   else if(n.state==='spraying'){tag='💧 PIPE BURST!';cls='water'}
   else if(n.state==='burning'){tag='🔥 GAS FIRE!';cls='danger'}
   else if(n.def.shutoff){
    const close=p?.foot&&p.nearUtility?.id===n.def.id
    tag=(close?'[E] ':'')+(n.def.net==='gas'?'GAS VALVE':n.def.net==='elec'?'BREAKER':'WATER VALVE')
   }else if(n.def.type==='propane'){
    tag='PROPANE'
   }
   if(tag)list.push({id:n.def.id,x:sx,y:sy,tag,cls,dist:Math.round(dist),close:p?.nearUtility?.id===n.def.id})
  }
  return list.slice(0,8)
 }

 return {
  apply,draw,beacons,
  setXray(on){xrayOn=!!on;if(on)introPulse=0},
  get xray(){return xrayOn},
  ping(){introPulse=Math.max(introPulse,4.5)}
 }
}
