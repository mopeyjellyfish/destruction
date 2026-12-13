import * as T from 'three'

// Material IDs travel with the baked geometry. The operator still needs one
// draw per moving part, including all its fasteners, seams and rubber inserts.
const layers=[
 'safety motor tape enamel',
 'steel scuff forge alloy joint trimsteel light edge blade chrome iron',
 'canvas denim piping shadow rib cloth knit',
 'welt hide glove suede wax stitched seam leather tan stitch',
 'obsidian grip rubber tread'
]
export const finish=Object.fromEntries(layers.flatMap((names,i)=>names.split(' ').map(n=>[n,i+1])))

// Creased fabric conforms to the forearm. Deform all the sewn details with
// the underlying sleeve so the stitches don't float when the elbow bends.
export function tailoring(g){
 const {position:p,color:c}=g.attributes
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j),y=p.getY(j),a=Math.atan2(z,x)
  const cuff=1-T.MathUtils.smoothstep(y,.192,.25)
  const fold=Math.sin(63*y+1.7*Math.sin(a*2+19*y)+a)+.37*Math.sin(149*y+3*Math.cos(a+9*y))
  const k=1+cuff*(.047*fold+.033*Math.cos(a*5+5*y))+.026*Math.sin(3*a+2*y)
  p.setXYZ(j,x*k,y+.005*Math.sin(a*2+18*y)*cuff,z*k*.946)
  const occlusion=(.84+.15*fold*cuff)*(1-.21*T.MathUtils.smoothstep(y,.217,.254))
  c.setXYZ(j,c.getX(j)*occlusion,c.getY(j)*occlusion,c.getZ(j)*occlusion)
 }
 g.computeVertexNormals()
}
// The exporter splits normals at each polygon boundary. Stitch together
// small changes of curvature on gloves, keeping seams and hard edges sharp.
export function soften(g){
 const {position:p,normal:n}=g.attributes,groups=new Map()
 for(let i=0;i<p.count;i++){
  // Pack 10 micron cells into one exact integer. The largest sleeve
  // span is under 0.4 m, comfortably inside a 65536-cell axis.
  const key=(Math.round(p.getX(i)*1e5)*65536+Math.round(p.getY(i)*1e5))*65536+Math.round(p.getZ(i)*1e5)
  let list=groups.get(key)
  if(!list)groups.set(key,list=[])
  list.push(i)
 }
 const sum=new T.Vector3(),normal=new T.Vector3(),other=new T.Vector3()
 const original=n.clone()
 for(const list of groups.values())for(const i of list){
  normal.fromBufferAttribute(original,i)
  sum.copy(normal)
  for(const j of list)if(i!==j&&normal.dot(other.fromBufferAttribute(original,j))>.46)sum.add(other)
  sum.normalize()
  n.setXYZ(i,sum.x,sum.y,sum.z)
 }
}
export function closeMaterial(grain,wear){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:0})
 mat.onBeforeCompile=s=>{
  s.uniforms.micro={value:grain};s.uniforms.wearMap={value:wear}
  s.vertexShader='attribute float finish;varying float kind;varying vec3 pos;\n'+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nkind=finish;pos=position;')
  s.fragmentShader=`
   varying vec3 pos; varying float kind;
   uniform sampler2D micro,wearMap;
   float grit(vec2 p){return texture2D(micro,p/256.).r;}
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=pos.xy+pos.z*vec2(.742,-.85);
   float pores=grit(uv*818.)-.5,mottle=grit(uv*61.)-.5;
   float dirt=texture2D(wearMap,uv*3.1).r;
   float scratch=smoothstep(.68,.97,grit(uv*vec2(38.,1750.)));
   float worn=smoothstep(.465,.63,dirt+.07*pores);
   float rough=.67, metal=0., relief=pores*.00008;
   if(kind==1.){
    diffuseColor.rgb*=.96+pores*.13+mottle*.1;
    float chip=clamp(worn+.39*scratch,0.,1.);
    float scuff=grit(uv*vec2(142.,963.)+mottle*3.);
    relief=.00007*(pores+scuff)-.00019*chip;
    diffuseColor.rgb*=.91+.15*scuff;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.205,.17),chip);
    rough=.42+.18*mottle;metal=.15+.49*chip;
   }else if(kind==2.){
    float lathe=grit(uv*vec2(1720.,78.));
    diffuseColor.rgb*=.81+.20*lathe+.17*mottle+.1*pores;
    diffuseColor.rgb+=.046*scratch+.025*worn;
    metal=.51;rough=.49+.05*mottle+.012*pores+.08*worn;
    relief=.000005*(pores+lathe);
   }else if(kind==3.){
    vec2 threads=uv*vec2(3140.,3710.);
    vec2 fade=1.-smoothstep(vec2(1.6),vec2(4.6),fwidth(threads));
    float weave=dot(fade,sin(threads+sin(threads.yx)*.7));
    diffuseColor.rgb*=1.+.62*pores+.21*mottle+.105*weave;
    diffuseColor.rgb+=.013*worn;
    relief=.00012*pores+.000042*weave;
    rough=.94;
   }else if(kind==4.){
    float crease=grit(uv*vec2(104.,395.)+.82*mottle);
    diffuseColor.rgb*=.84+.32*crease+.38*mottle+.48*pores;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.297,.132),.25*worn);
    float grain=grit(uv*vec2(433.,166.)+2.*crease);
    float fold=1.-smoothstep(.0,.145,abs(grain-.5));
    diffuseColor.rgb*=1.04-.17*fold;
    relief=.00021*pores+.00017*crease-.00018*fold;
    rough=.77+.19*pores-.19*worn;
   }else{
    diffuseColor.rgb*=.95+.49*pores+.13*mottle;
    diffuseColor.rgb+=.018*worn;rough=.76;
   }
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=rough;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=metal;')
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 tx=cross(sy,normal),ty=cross(normal,sx);
    float det=dot(sx,tx);
    normal=normalize(normal-sign(det)*(dFdx(relief)*tx+dFdy(relief)*ty)/max(abs(det),1.e-9));
   `)
 }
 return mat
}

// Printed plates on the tool housings, in local model space.
export function markings(assets){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=384
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#171d20';ctx.fillRect(0,0,512,384)
 for(const [i,word,detail] of [[0,'FORGE','04 / KG'],[1,'R  28','BRUSHLESS'],[2,'CS  52','500  mm']]){
  ctx.save();ctx.translate(0,128*i)
  ctx.fillStyle=i===2?'#ff6e26':'#f5b52d'
  ctx.fillRect(12,12,10,104)
  ctx.font='italic 900 78px sans-serif';ctx.fillStyle='#eee9dc'
  ctx.fillText(word,35,94,242)
  ctx.font='bold 29px monospace';ctx.fillStyle='#b8beba';ctx.fillText(detail,310,78,184)
  ctx.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:.59,metalness:.24})
 function plate(group,id,w,h,x,y,z,a){
  const plane=new T.PlaneGeometry(w,h),uv=plane.attributes.uv
  for(let k=0;k<4;k++)uv.setY(k,(2-id+uv.getY(k))/3)
  const mesh=new T.Mesh(plane,mat)
  mesh.position.set(x,y,z);mesh.rotation.y=a
  assets[group].add(mesh)
 }
 for(const sign of [-1,1]){
  plate('hammer',0,.134,.033,0,.526,sign*.0464,sign>0?0:Math.PI)
  plate('recip',1,.103,.026,.049,.076,sign*.0795,sign>0?0:Math.PI)
  plate('chain',2,.155,.039,.522,.033,sign*.011,sign>0?0:Math.PI)
 }
}
