import * as T from 'three'
import {v,clamp} from './machine.mjs'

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
    p.xy+=mat2(c,s,-s,c)*position.xy*instanceMatrix[0].x;
    gl_Position=projectionMatrix*p;
    coord=(uv*.98+.01+vec2(mod(data.x,4.),floor(data.x*.25)))*vec2(.25,.5);
    fire=vec3(data.y*smoothstep(.12,1.,-p.z),data.zw);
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
    float heat=fire.y*(.12+.82*core+.26*lit);
    vec3 ember=vec3(3.75,.155,.005)*pow(heat,2.5)+vec3(2.1,1.48,.063)*pow(heat,6.)+vec3(.57,.72,.46)*pow(heat,11.);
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
  const phase=events.length*1.73
  for(let i=0;i<count;i++){
   const a=phase+i*2.4,base=i%4===3,jet=i%4===2
   const speed=k*(i===0?0:base?3.5+rng():jet?2+1.9*rng():.36+1.56*rng())
   const dir=v(Math.sin(a)*speed,base?.18:jet?1+rng()*1.7:rng()*1.64,Math.cos(a)*speed)
   const start=origin.clone()
   if(base)start.y=Math.max(.18,y-1.24)
   const size=k*(base?1.8:jet?1.25:2.8)*(1+rng()*.67)
   particles.push({start,pos:v(),dir,base,jet,size,age:-rng()*.095,life:base?2.1:2.9+rng()*1.55,
    opacity:group===1?1:.79,turn:rng()-.5,roll:rng()*6,tile:i%8,hot:base?0:jet?.55:1+rng()*.52,depth:0})
  }
  if(particles.length>capacity)particles.splice(0,particles.length-capacity)
  for(let i=0;i<trails;i++){
   const speed=k*(3+rng()*15),a=rng()*Math.PI*2
   sparks.push({pos:origin.clone(),vel:v(Math.cos(a)*speed,(rng()-.24)*15,Math.sin(a)*speed),life:.32+rng()*1.06,age:0,size:.009+rng()*.02})
  }
  if(sparks.length>limit)sparks.splice(0,sparks.length-limit)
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
  lamp.intensity=survey?0:power*64*(.9+.18*Math.cos(time*51))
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
   o.pos.copy(o.start).addScaledVector(o.dir,1-Math.exp(-t*5))
   o.pos.y+=t*(o.base?.08:.48+.22*t);o.pos.z+=t*t*.14
   o.depth=o.pos.dot(dir)
   sorted.push(o)
  }
  sorted.sort((a,b)=>b.depth-a.depth)
  let n=0
  for(const o of sorted){
   const t=o.age
   m.identity().setPosition(o.pos)
   m.elements[0]=o.size*(.19+.62*(1-Math.exp(-6*t))+.31*t)
   m.elements[1]=o.roll+o.turn*t
   smoke.setMatrixAt(n,m)
   row.setXYZW(n++,o.tile,o.opacity*(o.base?.43:.94)*(1-t/o.life)**1.67,Math.min(1.44,o.hot*Math.exp(-t*2.54)),o.base?1:Math.min(.43,t*.23))
  }
  smoke.count=survey?0:n
  if(n){row.needsUpdate=true;smoke.instanceMatrix.needsUpdate=true}
  n=0
  for(let i=sparks.length-1;i>=0;i--){
   const o=sparks[i]
   o.age+=dt
   if(o.age>o.life){sparks.splice(i,1);continue}
   o.vel.y-=dt*9.81;o.vel.multiplyScalar(Math.exp(-dt*1.9))
   o.pos.addScaledVector(o.vel,dt)
   if(o.pos.y<.04){o.pos.y=.04;o.vel.y*=-.42}
   q.setFromUnitVectors(up,dir.copy(o.vel).normalize())
   const f=1-o.age/o.life
   size.set(o.size*f,.018+o.vel.length()*.024,o.size*f)
   streaks.setMatrixAt(n,m.compose(o.pos,q,size))
   streaks.setColorAt(n++,color.setRGB(4*f,.88*f*f,.12*f*f))
  }
  streaks.count=survey?0:n
  if(n){streaks.instanceMatrix.needsUpdate=true;streaks.instanceColor.needsUpdate=true}
  return survey?0:power
 }
 function clear(){particles.length=sparks.length=events.length=0;lamp.intensity=0}
 return {draw,erupt,clear}
}
