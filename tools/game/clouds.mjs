import * as T from 'three'

// Integrate one repeating column per pixel through a 3D density field.
// R is optical depth and G is light escaping the top of the layer.
// The weather shader projects the layer into the sky and onto the world.
const source=`
@group(0) @binding(0) var<uniform> sky:vec4f;
@vertex fn vs(@builtin(vertex_index) k:u32)->@builtin(position) vec4f{
 let p=array(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.));
 return vec4f(p[k],0.,1.);
}
fn value(p:vec3f,span:f32)->f32{
 let a=vec3u((p-floor(p/span)*span)+vec3f(.5));
 var h=(a.x*1637u+a.y*3137u+a.z*6971u)*16807u;
 h=(h^(h>>13u))*48271u;
 return f32(h^(h>>16u))/4294967295.;
}
fn field(p:vec3f,span:f32)->f32{
 let i=floor(p);
 let f=smoothstep(vec3f(0.),vec3f(1.),fract(p));
 let x=vec3f(1.,0.,0.);
 let y=vec3f(0.,1.,0.);
 let z=vec3f(0.,0.,1.);
 let a=mix(value(i,span),value(i+x,span),f.x);
 let b=mix(value(i+y,span),value(i+x+y,span),f.x);
 let c=mix(value(i+z,span),value(i+x+z,span),f.x);
 let d=mix(value(i+y+z,span),value(i+x+y+z,span),f.x);
 return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
fn density(p:vec3f)->f32{
 let n=.55*field(p*5.,5.)+.28*field(p*10.,10.)+.13*field(p*20.,20.)+.04*field(p*40.,40.);
 return smoothstep(.46-sky.w*.12,.71,n);
}
@fragment fn fs(@builtin(position) pos:vec4f)->@location(0) vec4f{
 var transmission=1.;
 var luminance=0.;
 for(var k=0;k<10;k++){
  let h=(f32(k)+.5)*.1;
  let p=vec3f(pos.xy/256.,h*.21+sky.z);
  let absorb=density(p)*(.55-1.72*(h-.5)*(h-.5));
  if(absorb>.01){
   let light=1.-density(p+vec3f(sky.xy*.032,.042))*.68;
   luminance+=transmission*absorb*light;
   transmission*=1.-absorb;
  }
 }
 return vec4f(1.-transmission,luminance,0.,1.);
}`

export const cloudUniforms=`
 uniform sampler2D weatherMap;
 uniform vec3 cloudOffset;
 float daylightAt(vec3 p){
  if(cloudOffset.z<0.)return 1.;
  vec2 uv=(p.xz+(98.-p.y)*cloudOffset.xy)*.0022+vec2(cloudOffset.z,cloudOffset.z*.31);
  return 1.-texture2D(weatherMap,uv).r*.28;
 }`

export function cloudLayer(renderer,shared){
 const pixel=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
 pixel.needsUpdate=true
 const def={weatherMap:{value:pixel},cloudOffset:{value:new T.Vector3(0,0,-1)}}
 const canvas=renderer.domElement
 let render,last=-Infinity,previous=-1,busy=false
 const update=(time,dir,overcast,low)=>{
  if(!render||low){
   def.weatherMap.value=pixel
   def.cloudOffset.value.z=-1
   delete canvas.dataset.clouds
   return
  }
  const speed=time*.0042
  def.cloudOffset.value.set(dir.x/dir.y,dir.z/dir.y,speed)
  if(busy||time>=last&&time-last<12&&Math.abs(previous-overcast)<.29&&def.weatherMap.value!==pixel)return
  last=time;previous=overcast
  render(dir,time,overcast)
 }
 async function start(){
  const backend=new URLSearchParams(location.search).get('renderer')
  if(!navigator.gpu||backend==='webgl'||typeof OffscreenCanvas==='undefined')return
  const target=new OffscreenCanvas(256,256),context=target.getContext('webgpu')
  if(!context)return
  let device=shared
  if(!device){
   const a=await navigator.gpu.requestAdapter()
   if(!a||backend!=='webgpu'&&(a.info?.isFallbackAdapter||a.isFallbackAdapter))return
   device=await a.requestDevice()
  }
  const format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const module=device.createShaderModule({code:source})
  const pipeline=await device.createRenderPipelineAsync({layout:'auto',
   vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]}})
  const values=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:values}}]})
  const texture=new T.CanvasTexture(target)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.flipY=false
  const lost=()=>{
   render=null;def.weatherMap.value=pixel
   delete canvas.dataset.clouds;texture.dispose()
  }
  device.lost.then(lost)
  render=(direction,time,overcast)=>{
   try{
    device.queue.writeBuffer(values,0,new Float32Array([direction.x,direction.z,time*.0015,overcast]))
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}]})
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end()
    device.queue.submit([encoder.finish()])
    // Consume the offscreen frame before presentation. No CPU pixel reads.
    texture.needsUpdate=true;renderer.initTexture(texture)
    def.weatherMap.value=texture
    canvas.dataset.clouds='WebGPU'
    busy=true
    device.queue.onSubmittedWorkDone().then(()=>{busy=false},lost)
   }catch{lost()}
  }
 }
 start().catch(()=>{})
 return {def,update}
}
