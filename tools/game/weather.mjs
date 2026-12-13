import * as T from 'three'

// A site always gets the same shift. Chosen presets can be changed while
// paused. Drive weather from simulation time so a save resumes in place.
export const presets=['shift','clear','morning','shower','evening']
export function forecast(style='shift',seed=1,seconds=0){
 const index=style==='shift'?Math.abs(seed)%5:presets.indexOf(style)
 const start=[12,14,7,10,16.9][index]??12
 const t=seconds/60
 const hour=start+(18.9-start)*(1-Math.exp(-t/(18.9-start)*.21))
 const daylight=Math.cos((hour-12)*Math.PI/15)
 const warmth=Math.min(1,Math.max(0,(.68-daylight)*2.1))
 const rain=index===3?.52+.44*Math.cos(seconds*.045):
  index===0?Math.max(0,Math.sin(seconds*.021-1.75))**2*.84:0
 const overcast=Math.min(1,rain*1.38+(index===3?.27:.05))
 return {hour,daylight,warmth,rain,overcast,wet:Math.sqrt(rain)}
}

// Height of the highest surviving roof or deck in each cell. Refresh a
// small mask when it rains. Released panels uncover the room below.
export function roofMap(nodes,buffer,out){
 out.fill(0)
 for(const u of nodes){
  if(!u||u.s[0]<.38||u.s[2]<.38)continue
  const j=u.i*8,x=buffer[j],y=buffer[j+1],z=buffer[j+2]
  if(y<1.55)continue
  const a=buffer[j+4],b=buffer[j+5],c=buffer[j+6],d=buffer[j+7]
  const ny=1-2*(a*a+c*c)
  if(Math.abs(ny)<.6)continue
  const w=.5*(Math.abs(1-2*(b*b+c*c))*u.s[0]+Math.abs(2*(a*c+b*d))*u.s[2])
  const h=.5*(Math.abs(1-2*(a*a+b*b))*u.s[2]+Math.abs(2*(a*c-b*d))*u.s[0])
  const end=Math.min(64,Math.ceil((x+w-4)*4)),bottom=Math.min(64,Math.ceil((z+h+6)*4))
  const sx=2*(a*b-c*d)/ny,sz=2*(b*c+a*d)/ny
  const top=y+Math.min(.32,u.s[1]*.5/Math.abs(ny))
  for(let row=Math.max(0,Math.floor((z-h+6)*4));row<bottom;row++){
   for(let i=Math.max(0,Math.floor((x-w-4)*4));i<end;i++){
    const k=row*64+i
    const surface=top-sx*(4.125+i*.25-x)-sz*(row*.25-5.875-z)
    const height=Math.min(255,Math.ceil(surface*6))
    if(out[k]<height)out[k]=height
   }
  }
 }
 return out
}

function drizzle(scene,building){
 const mask=new T.DataTexture(new Uint8Array(4096),64,64,T.RedFormat)
 const g=new T.BufferGeometry(),seeds=new Float32Array(16000*3)
 let random=73
 for(let j=0;j<seeds.length;j+=6){
  for(let k=0;k<3;k++)seeds[j+k]=seeds[j+k+3]=(random=Math.imul(1664525,random)+1013904223>>>0)/4294967296
 }
 g.setAttribute('position',new T.BufferAttribute(seeds,3))
 const uniforms={shelter:{value:mask},seconds:{value:0},strength:{value:0},cab:{value:0}}
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`
   uniform float seconds,strength,cab;
   uniform sampler2D shelter;
   varying float opacity;
   void main(){
    float end=mod(float(gl_VertexID),2.);
    vec3 home=cameraPosition-vec3(14.,8.,14.);
    vec3 field=vec3(28.,16.,28.);
    vec3 velocity=vec3(.94,-9.-5.*position.z,.36);
    vec3 p=home+mod(position*field+velocity*seconds-home,field);
    vec2 cell=(p.xz-vec2(4.,-6.))/16.;
    float roof=0.;
    if(all(greaterThanEqual(cell,vec2(0.)))&&all(lessThan(cell,vec2(1.))))roof=texture2D(shelter,cell).r*42.5;
    float r=length(p-cameraPosition);
    opacity=step(roof+.05,p.y)*smoothstep(.42+cab,1.32+cab,r)*(1.-smoothstep(7.,14.,r))*(.15+.28*strength)*(.54+.46*end);
    gl_Position=projectionMatrix*viewMatrix*vec4(p+velocity*end*.013,1.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    gl_FragColor=vec4(.68,.79,.89,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const lines=new T.LineSegments(g,mat)
 lines.frustumCulled=false
 lines.renderOrder=6
 scene.add(lines)
 let last=-1
 return (time,rain,low,cab)=>{
  lines.visible=rain>.02
  if(!lines.visible)return
  uniforms.seconds.value=time;uniforms.strength.value=rain;uniforms.cab.value=cab?1.7:0
  g.setDrawRange(0,2*Math.floor(rain*(low?2300:8000)))
  if(time<last||time-last>.16){
   roofMap(building.nodes,building.buffer,mask.image.data)
   mask.needsUpdate=true;last=time
  }
 }
}

export function atmosphere(scene,building,camera,sun,rim,hemi,maps,level){
 const cool=new T.Color(0xc5daff),dusk=new T.Color(0xffb574),grey=new T.Color(0x8097af)
 const mist=new T.Color(0xacbac3),amber=new T.Color(0xffce99)
 const direct=new T.Color(0xffe3ba),gold=new T.Color(0xff8a3d)
 const wet=maps.wet
 const shower=drizzle(scene,building)
 const sky=new T.Mesh(new T.SphereGeometry(169,36,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{...maps.clouds.def,panorama:{value:maps.daylight},lightDir:{value:new T.Vector3()},tone:{value:new T.Color()},clouds:{value:0},wind:{value:0},glow:{value:0}},
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 direction;
   uniform sampler2D panorama,weatherMap;
   uniform vec3 cloudOffset;
   uniform vec3 lightDir,tone;
   uniform float clouds,wind,glow;
   void main(){
    vec3 d=normalize(direction);
    vec2 uv=vec2(fract(atan(d.z,d.x)*.159155+.9663+wind),asin(d.y)*.31831+.5);
    vec3 day=texture2D(panorama,uv).rgb;
    float luma=dot(day,vec3(.26,.64,.1));
    vec3 sky=mix(day,vec3(.48,.56,.69)*(.2+.64*luma),clouds);
    float disc=max(dot(d,lightDir),0.);
    sky=mix(sky,tone*(.43+.64*luma),glow*(1.-smoothstep(.02,.66,d.y))*.82);
    sky+=tone*(1.-clouds)*(.3*pow(disc,9.)+1.55*pow(disc,270.)+5.*smoothstep(.99981,.99994,disc));
    vec2 sampleAt=(cameraPosition.xz+d.xz*(98.-cameraPosition.y)/max(.062,d.y))*.0022+vec2(cloudOffset.z,cloudOffset.z*.31);
    vec2 vapor=texture2D(weatherMap,sampleAt).rg;
    float coverage=vapor.r*smoothstep(.06,.23,d.y);
    vec3 silver=mix(tone,vec3(.46,.55,.64),clouds)*(.35+.88*vapor.g);
    sky=mix(sky,silver,coverage*.81);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 scene.background=null
 maps.daylight.mapping=T.UVMapping;maps.daylight.wrapS=T.RepeatWrapping
 sky.renderOrder=8;sky.frustumCulled=false
 scene.add(sky)
 let lastAngle=-10
 return (time=0,style='shift',low,survey,cab)=>{
  const {hour,daylight,warmth,rain,overcast,wet:film}=forecast(style,level.shiftSeed,time)
  const angle=(hour-12)*.23-.43
  const moved=Math.abs(lastAngle-angle)>.003
  if(moved){
   lastAngle=angle
   const elevation=.12+.93*daylight
   sun.position.set(7+25*Math.sin(angle)*Math.cos(elevation),25*Math.sin(elevation),1.5-25*Math.cos(angle)*Math.cos(elevation))
  }
  const u=sky.material.uniforms
  sky.position.copy(camera.position)
  u.lightDir.value.copy(sun.position).sub(sun.target.position).normalize()
  u.wind.value=time*.00018;u.clouds.value=overcast;u.glow.value=warmth
  sun.color.copy(direct).lerp(gold,warmth)
  u.tone.value.copy(sun.color)
  sun.intensity=(3.86-.84*warmth)*(1-.88*overcast)
  hemi.color.copy(cool).lerp(dusk,warmth*.38).lerp(grey,overcast*.23)
  hemi.intensity=1.22+.48*overcast-.28*warmth
  rim.intensity=.37-.14*warmth
  scene.environmentIntensity=.62-.14*warmth-.16*overcast
  scene.fog.color.copy(mist).lerp(amber,warmth).lerp(grey,overcast)
  scene.fog.density=(low?.0075:.0066)+.006*overcast
  maps.clouds.update(time,u.lightDir.value,overcast,low)
  wet.value=film
  shower(time,survey?0:rain,low,cab)
  return moved
 }
}
