import * as T from 'three'
import widths from '../../assets/web/trees.json' with {type:'json'}
// Hemi-octahedral directional lookup. At street level the outer ring
// provides 32 angles. Above the site, reproject the camera plane into
// three atlas frames in the enclosing triangle and blend their coverage.
const vertex=`
 varying vec3 ta,tb,tc;
 varying vec2 weights;
 vec3 frameUV(vec2 cell,vec3 offset) {
  vec2 f=cell/8.;
  vec2 h=vec2(f.x-f.y,f.x+f.y-1.);
  vec3 n=normalize(vec3(h.x,1.-abs(h.x)-abs(h.y),h.y));
  vec3 right=length(h)<.001?vec3(1,0,0):normalize(vec3(n.z,0.,-n.x));
  vec3 up=cross(n,right);
  vec2 q=vec2(dot(right,offset),dot(up,offset))+.5;
  return vec3((cell+clamp(q,.018,.982))/9.,1.);
 }
`
const project=`
 vec3 center=instanceMatrix[3].xyz;
 vec3 ray=cameraPosition-center;
 // Pin the viewing elevation at the horizon below the crown.
 vec3 n=normalize(vec3(ray.x,max(0.,ray.y),ray.z));
 vec3 right=dot(n.xz,n.xz)<.0001?vec3(1,0,0):normalize(vec3(n.z,0,-n.x));
 vec3 offset=right*position.x+cross(n,right)*position.y;
 vec4 mvPosition=viewMatrix*vec4(center+offset*instanceMatrix[0].x,1.);
 gl_Position=projectionMatrix*mvPosition;
 vec2 m=n.xz/(abs(n.x)+n.y+abs(n.z));
 vec2 p=clamp(4.*vec2(1.+m.y+m.x,1.+m.y-m.x),0.,8.);
 vec2 c=min(floor(p),vec2(7)),d=p-c;
 vec2 axis=d.x>=d.y?vec2(1,0):vec2(0,1);
 weights=vec2(1.-max(d.x,d.y),min(d.x,d.y));
 ta=frameUV(c,offset);
 tb=frameUV(c+axis,offset);
 tc=frameUV(c+1.,offset);
`
const fragment=`
 vec4 a=texture2D(map,ta.xy),b=texture2D(map,tb.xy),c=texture2D(map,tc.xy);
 vec3 w=vec3(weights.x,1.-weights.x-weights.y,weights.y)*vec3(a.a,b.a,c.a);
 float opacitySum=w.x+w.y+w.z;
 if(opacitySum<.33)discard;
 diffuseColor.rgb*=(a.rgb*w.x+b.rgb*w.y+c.rgb*w.z)/opacitySum;
`
export function forest(scene,atlases,trees){
 for(const [id,map] of atlases.entries()){
  const row=trees.filter(t=>t[3]===id)
  const mat=new T.MeshBasicMaterial({map})
  mat.onBeforeCompile=s=>{
   s.vertexShader=vertex+s.vertexShader.replace('#include <project_vertex>',project)
   s.fragmentShader='varying vec3 ta,tb,tc;varying vec2 weights;\n'+s.fragmentShader.replace('#include <map_fragment>',fragment)
  }
  const geo=new T.PlaneGeometry(1,1),mesh=new T.InstancedMesh(geo,mat,row.length)
  row.forEach(([x,z,h],i)=>{
   const scale=h*widths[id]
   mesh.setMatrixAt(i,new T.Matrix4().makeScale(scale,scale,scale).setPosition(x,h*.49-.035,z))
   mesh.setColorAt(i,new T.Color().setRGB(.78+.11*(i%4),.86+.09*(i%3),.68+.11*(i%3)))
  })
  mesh.renderOrder=4;mesh.frustumCulled=false;scene.add(mesh)
 }
}
