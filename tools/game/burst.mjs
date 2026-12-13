import * as T from 'three'
import {v,clamp,floorHeight} from './machine.mjs'

// All hot gas, ash and rolling dust share a depth-sorted batch. The atlas
// stores integrated density, sun visibility and internal glow, premultiplied.
export function bursts(scene,atlas,rng,motion){
 const particles=[],sparks=[],events=[]
 const capacity=108,limit=320
 const geo=new T.PlaneGeometry(1,1)
 const row=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 geo.setAttribute('data',row)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{atlas:{value:atlas}},
  vertexShader:`
   attribute vec4 data;
   varying vec2 coord;
   varying vec3 fire;
   void main(){
    vec4 p=modelViewMatrix*instanceMatrix[3];
    float a=instanceMatrix[0].y;
    float s=sin(a),c=cos(a);
    vec2 local=mat2(c,s,-s,c)*position.xy;
    local.y*=instanceMatrix[0].z;
    p.xy+=local*instanceMatrix[0].x;
    gl_Position=projectionMatrix*p;
    coord=(uv*.98+.01+vec2(mod(data.x,4.),floor(data.x*.25)))*vec2(.25,.5);
    fire=vec3(data.y*smoothstep(.18,1.65,-p.z),data.zw);
   }`,
  fragmentShader:`
   uniform sampler2D atlas;
   varying vec2 coord;
   varying vec3 fire;
   void main(){
    vec3 fog=texture2D(atlas,coord).rgb;
    float density=fog.r;
    if(density<.008)discard;
    float lit=fog.g/density;
    float core=clamp(fog.b/density*1.4,0.,1.);
    vec3 ash=mix(vec3(.018,.016,.016),vec3(.32,.29,.26),fire.z);
    ash+=vec3(.22,.185,.14)*lit;
    float heat=min(1.62,fire.y*(.085+.98*core+.16*lit));
    vec3 ember=vec3(3.75,.155,.005)*pow(heat,2.5)+vec3(2.1,1.24,.045)*pow(heat,6.)+vec3(.57,.72,.46)*pow(heat,11.);
    gl_FragColor=vec4(ash+ember,clamp(fire.x*density,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const smoke=new T.InstancedMesh(geo,mat,capacity)
 const streaks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),limit)
 for(const mesh of [smoke,streaks]){
  mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
 }
 smoke.renderOrder=4;streaks.renderOrder=5
 const lamp=new T.PointLight(0xff8426,0,12,1.6)
 scene.add(lamp)
 function erupt(x,y,z,strength,cheap,group=1){
  const large=strength===2,k=large?1.46:1,origin=v(x,y,z)
  events.push({pos:origin,age:0,k})
  // Split the particle pool evenly so the last marker can't evict
  // the first. Leave headroom for overlapping cascades on small GPUs.
  const count=Math.min(cheap?21:38,Math.floor((cheap?60:capacity)/group))
  const trails=Math.min(cheap?46:108,Math.floor((cheap?144:limit)/group))
  const phase=events.length*1.73+rng()*3
  for(let i=0;i<count;i++){
   // The core opens first. Later lobes roll up through it while a low
   // skirt spreads over the ground. Give each ring its own angular spacing.
   const base=i%4===3,jet=i%4===2,core=i===0
   const a=phase+(base?Math.floor(i/4):i)*2.4
   const speed=k*(core?0:base?3.8+rng():jet?2+2.2*rng():.44+1.35*rng())
   const dir=v(Math.sin(a)*speed,base?.19:jet?.6+rng()*2.35:rng()*1.4,Math.cos(a)*speed)
   const start=origin.clone()
   if(base)start.y=Math.max(floorHeight(x,z)+.09,y-2)
   const size=k*(base?2.05:jet?1.08:core?3.45:2.42)*(1+rng()*.52)
   const delay=core?0:base?.043:jet?rng()*.045:.025+.14*rng()
   particles.push({start,pos:v(),dir,base,jet,size,age:-delay,life:base?1.6:2.38+rng()*1.52,
    opacity:(group===1?1:.84)*(base?.58:jet?.68:1),turn:(rng()-.5)*1.4,roll:rng()*6,
    tile:i%8,hot:base?0:core?1.59:jet?.61:1.03+rng()*.47,depth:0})
  }
  if(particles.length>capacity)particles.splice(0,particles.length-capacity)
  for(let i=0;i<trails;i++){
   const speed=k*(3+rng()*15),a=rng()*Math.PI*2
   sparks.push({pos:origin.clone(),vel:v(Math.cos(a)*speed,(rng()-.24)*15,Math.sin(a)*speed),life:.44+rng()*1.13,age:-rng()*.08,size:.008+rng()*.018})
  }
  if(sparks.length>limit)sparks.splice(0,sparks.length-limit)
 }
 // Landing dust is expendable. Never evict a flash for an aftershock.
 function land(x,y,z,power,cheap){
  const count=Math.min(cheap?2:power>.6?5:3,(cheap?48:capacity)-particles.length)
  const phase=rng()*6
  for(let i=0;i<count;i++){
   const a=phase+i*2.4,r=(.25+power*.94)*(.64+rng()*.5)
   particles.push({start:v(x,y+.08,z),pos:v(),dir:v(Math.sin(a)*r,.06+.16*rng(),Math.cos(a)*r),
    base:true,size:(.48+rng()*.33)*(1+power),age:0,life:.56+rng()*.36+power*.46,
    opacity:.23+power*.34,turn:rng()-.5,roll:rng()*6,tile:Math.floor(rng()*8),hot:0,depth:0})
  }
 }
 const m=new T.Matrix4(),up=v(0,1,0),q=new T.Quaternion(),size=v(),color=new T.Color(),dir=v(),sorted=[]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function draw(camera,dt,survey){
  let power=0,shake=0,time=0,clustered=0
  for(let i=events.length-1;i>=0;i--){
   const e=events[i],t=e.age
   e.age+=dt
   if(t>1){events.splice(i,1);continue}
   const strength=e.k*Math.exp(-5*t)
   if(strength>power){
    power=strength;time=t
    lamp.position.copy(e.pos)
    shake=strength*clamp(7/camera.position.distanceTo(e.pos),.21,1)
    clustered=1
   }else if(strength===power){
    lamp.position.lerp(e.pos,1/++clustered)
    shake=Math.max(shake,strength*clamp(7/camera.position.distanceTo(e.pos),.21,1))
   }
  }
  if(power){lamp.position.lerp(camera.position,.055);lamp.position.y+=.36}
  lamp.intensity=survey?0:power*(reduced.matches?32:65+51*Math.exp(-24*time))
  if(!survey&&motion&&!reduced.matches&&shake){
   camera.rotateX(shake*.014*Math.sin(89*time))
   camera.rotateZ(shake*.011*Math.cos(68*time))
  }
  sorted.length=0
  camera.getWorldDirection(dir)
  for(let i=particles.length-1;i>=0;i--){
   const o=particles[i],t=o.age+=dt
   if(t>o.life){particles.splice(i,1);continue}
   if(t<0)continue
   const spread=1-Math.exp(-t*(o.base?5.6:o.jet?7:4.6))
   o.pos.copy(o.start).addScaledVector(o.dir,spread)
   o.pos.y+=t*(o.base?.12:o.jet?.54:.85+.26*t)
   o.pos.z+=t*t*(o.base?.08:.19)
   o.depth=o.pos.dot(dir)
   sorted.push(o)
  }
  sorted.sort((a,b)=>b.depth-a.depth)
  let n=0
  for(const o of sorted){
   const t=o.age
   m.identity().setPosition(o.pos)
   m.elements[0]=o.size*(.24+.62*(1-Math.exp(-9*t))+.24*t)
   m.elements[1]=o.roll+o.turn*t
   m.elements[2]=o.base?.36+.26*t:1
   smoke.setMatrixAt(n,m)
   row.setXYZW(n++,o.tile,o.opacity*(1-t/o.life)**1.94,o.hot*Math.exp(-1.86*t-2.7*t*t),o.base?1:Math.min(.47,.04+t*.21))
  }
  smoke.count=survey?0:n
  if(n){row.needsUpdate=true;smoke.instanceMatrix.needsUpdate=true}
  n=0
  for(let i=sparks.length-1;i>=0;i--){
   const o=sparks[i]
   o.age+=dt
   if(o.age<0)continue
   if(o.age>o.life){sparks.splice(i,1);continue}
   const step=Math.min(o.age,dt)
   o.vel.y-=step*9.81;o.vel.multiplyScalar(Math.exp(-step*1.52))
   o.pos.addScaledVector(o.vel,step)
   const floor=floorHeight(o.pos.x,o.pos.z)+.026
   if(o.pos.y<floor&&o.vel.y<0){
    o.pos.y=floor;o.vel.y*=-.33;o.vel.x*=.73;o.vel.z*=.73
    o.life=Math.min(o.life,o.age+.26)
   }
   q.setFromUnitVectors(up,dir.copy(o.vel).normalize())
   const f=1-o.age/o.life
   size.set(o.size*f,.012+o.vel.length()*.019,o.size*f)
   streaks.setMatrixAt(n,m.compose(o.pos,q,size))
   streaks.setColorAt(n++,color.setRGB(4*f,.88*f*f,.12*f*f))
  }
  streaks.count=survey?0:n
  if(n){streaks.instanceMatrix.needsUpdate=true;streaks.instanceColor.needsUpdate=true}
  return survey?0:power
 }
 function clear(){particles.length=sparks.length=events.length=0;lamp.intensity=0}
 return {draw,erupt,land,clear}
}
