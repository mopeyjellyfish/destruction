import * as T from 'three'
// Depth-only ambient obscurance. Pairs of taps on opposite sides of the pixel
// reject slopes and keep the detail attached to moving instances and tracks.
export function lighting(renderer,camera){
 const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType})
 target.depthTexture=new T.DepthTexture(1,1)
 const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const scale=new T.Vector2()
 const shader=new T.ShaderMaterial({
  uniforms:{image:{value:target.texture},depth:{value:target.depthTexture},scale:{value:scale},planes:{value:new T.Vector2(camera.near,camera.far)}},
  vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D image;
   uniform highp sampler2D depth;
   uniform vec2 planes;
   uniform vec2 scale;
   float heightSample(vec2 p){
    float d=texture2D(depth,p).x;
    return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
   }
   float hemisphere(float dz,float r){
    return dz*inversesqrt(dz*dz+r*r)*(1.-smoothstep(.10,.86,abs(dz)));
   }
   void main(){
    float z=heightSample(coord);
    float occlusion=0.;
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float a=seed*3.14159;
    vec2 dir=vec2(cos(a),sin(a));
    if(z<34.){
     for(int i=0;i<9;i++){
      float t=(float(i)+.5)/9.;
      float r=.026+.49*t*t;
      vec2 off=dir*scale*r/max(z,1.4);
      float d1=z-heightSample(coord+off),d2=z-heightSample(coord-off);
      occlusion+=max(0.,hemisphere(d1,r)+hemisphere(d2,r)-.068);
      dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
     }
    }
    vec3 color=texture2D(image,coord).rgb;
    color*=clamp(1.-occlusion*.091,.41,1.);
    color*=1.05-.15*dot(coord-.5,coord-.5);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,depthTest:false,depthWrite:false
 })
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 const size=new T.Vector2()
 return function draw(scene,quality,finish){
  if(quality<.8||!renderer.extensions.has('EXT_color_buffer_float')){
   renderer.render(scene,camera);finish();return
  }
  renderer.getDrawingBufferSize(size)
  target.setSize(size.x,size.y)
  const f=.5/Math.tan(camera.fov*Math.PI/360)
  scale.set(f/camera.aspect,f)
  renderer.setRenderTarget(target);renderer.render(scene,camera);finish()
  renderer.setRenderTarget(null);renderer.render(pass,ortho)
 }
}
