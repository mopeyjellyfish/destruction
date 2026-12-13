import {clipSection,extraPieces} from './section.mjs'
import * as T from 'three'
import {capacity,slotAngle} from './materials.mjs'
import {edges} from './torn-edges.mjs'

// Two RGBA texels per body. Index by the stable physics ID in the colour and
// shadow passes so there is no per-model draw or CPU transform of vertices.
const width=256
const shader=`
 uniform highp sampler2D poses;
 attribute float piece;
 vec3 turnBy(vec4 q,vec3 p){
  return p + 2.0 * cross(q.xyz,cross(q.xyz,p)+q.w*p);
 }
`
const readPose=`
 int cell=int(piece)*2;
 ivec2 uvBody=ivec2(cell%256,cell/256);
 vec4 place=texelFetch(poses,uvBody,0);
 vec4 spin=texelFetch(poses,uvBody+ivec2(1,0),0);
`
function deform(s,poses,cuts){
 s.uniforms.kerfs={value:cuts}
 s.vertexShader='varying vec3 original;flat varying int fragmentId;flat varying vec4 pieceQ;\n'+s.vertexShader.replace('#include <project_vertex>', 'original=position;fragmentId=int(piece);pieceQ=spin;\n#include <project_vertex>')
 s.fragmentShader=`varying vec3 original;flat varying int fragmentId;flat varying vec4 pieceQ;uniform highp sampler2D kerfs;
 `+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   ivec2 slot=ivec2((fragmentId%32)*${capacity*2},fragmentId/32);
   float scar=0.,fracture=0.,core=0.;
   vec3 bruise=vec3(0.);
   for(int i=0;i<${capacity};i++){
    vec4 bore=texelFetch(kerfs,slot+ivec2(i*2,0),0);
    if(bore.w<.001)break;
    vec3 q=original-bore.xyz;
    if(dot(q,q)>max(.32,bore.w*bore.w+.24))continue;
    vec4 info=texelFetch(kerfs,slot+ivec2(i*2+1,0),0);
    float axis=abs(info.x),r=bore.w;
    int mode=int(info.y);
    vec2 uv=vec2(axis==1.?q.z:q.x,axis==2.?q.z:q.y);
    float depth=axis==1.?q.x:axis==2.?q.y:q.z;
    float a=uv.x,b=uv.y;
    if(mode==4){
     bool partial=info.w<0.;
     if(partial&&-depth*sign(info.x)>-info.w)continue;
     if(!partial&&info.w<1.&&depth*sign(info.x)<-.009)continue;
     float tilt=fract(info.y)*6.2831853;
     vec2 along=vec2(cos(tilt),sin(tilt));
     float packedSlope=abs(info.z)-1.;
     vec2 slope=(vec2(floor(packedSlope/2048.),mod(packedSlope,2048.))-1024.)/256.;
     vec2 deltaUV=uv-depth*slope;
     vec2 slotUV=vec2(dot(deltaUV,along),dot(deltaUV,vec2(-along.y,along.x)));
     float fringe=.00083*sin(slotUV.x*689.+.68*sin(slotUV.x*179.));
     float edge=max(abs(slotUV.x)-r,abs(slotUV.y)-(info.z<0.?.006:.0032));
     if((partial||info.w>=1.)&&edge<0.)discard;
     scar=max(scar,(1.-smoothstep(-.0007,.0013,edge))*(.69+.3*min(1.,info.w)));
     core=max(core,(1.-smoothstep(.0008,.004+fringe,abs(edge)))*.98);
     continue;
    }
    if(mode!=3&&abs(depth)>.024)continue;
    vec2 p=uv/vec2(r,r*info.z);
    float d=length(p);
    if(d>2.35&&mode!=5)continue;
    if(mode==8||mode==5){
     // A rounded, flat-faced impression with a raised rim and compressed
     // grain. Evaluate it only on the struck side, even on thin stock.
     if(abs(depth)>.009)continue;
     vec2 fiber=info.z>1.?uv:uv.yx;
     float strand=fiber.x*703.+.53*sin(87.*fiber.y)+.87*sin(208.*fiber.x);
     float grain=sin(strand)*sin(strand*2.14+.6)+.42*sin(1.54*strand);
     float crush=smoothstep(.0,.85,info.w);
     float load=.38+.62*crush;
     vec2 box=abs(p+vec2(.084*p.y,-.073*p.x))-vec2(.39,.37);
     float rim=length(max(box,0.))+min(max(box.x,box.y),0.)-.49+.046*grain+.043*sin(8.*p.x+4.*p.y);
     float inset=1.-smoothstep(-.25,.06,rim);
     float lip=1.-smoothstep(.0,.14,abs(rim-.09));
     float wall=1.-smoothstep(.01,.26,abs(rim+.10));
     vec2 slope=sign(p)*max(box,0.)*(wall*1.65-lip*.59)*load;
     bruise+=axis==1.?vec3(0.,slope.y,slope.x):axis==2.?vec3(slope.x,0.,slope.y):vec3(slope,0.);
     float scuff=smoothstep(.1,.86,grain)*crush;
     core=max(core,load*((.23+.56*scuff)*inset+(.69+.17*grain)*lip));
     scar=max(scar,load*(inset*(.47+.105*grain)+.29*wall));
     if(mode==5){
      float split=abs(fiber.x+.0028*sin(fiber.y*55.)+.001*sin(fiber.y*278.));
      float splinter=abs(fiber.x-.008*sin(fiber.y*22.)-.002*sin(fiber.y*98.));
      float extent=1.-smoothstep(.027,.072+.14*max(0.,info.w-.68),abs(fiber.y));
      fracture=max(fracture,(1.-smoothstep(.0004,.0028,min(split,splinter+.0008)))*extent);
      core=max(core,(1.-smoothstep(.001,.006,split))*extent);
     }
     continue;
    }
    float jag=.086*sin(a*137.+b*181.)*sin(a*87.-b*96.)+.046*sin(b*315.+a*384.);
    float rho=d-jag;
    if(mode==3&&rho<1.)discard;
    if(mode==6){
     // Compressed glass fibres fold into the cavity. The curved inset
     // surface is built by torn-edges, using the same radius.
     if(abs(depth)<.012&&d<.98+jag*.31)discard;
     scar=max(scar,.15*(1.-smoothstep(1.,1.27,d)));
     continue;
    }
    if(mode==7){
     float chip=1.-smoothstep(.61,1.,rho);
     float fissure=abs(b+.21*a+.0017*sin(231.*a)+.001*sin(679.*a));
     fracture=max(fracture,(1.-smoothstep(.0003,.0017,fissure))*(1.-smoothstep(1.,2.3,d)));
     core=max(core,.84*chip);
     scar=max(scar,.32*chip+.31*(1.-smoothstep(.01,.18,abs(rho-.88))));
     vec2 dip=p*chip*min(info.w,1.);
     bruise+=axis==1.?vec3(0.,dip.y,dip.x):axis==2.?vec3(dip.x,0.,dip.y):vec3(dip,0.);
     continue;
    }
    float grain=.5+.5*sin(a*891.+sin(b*125.)*1.6);
    if(mode==3){
     core=max(core,1.-smoothstep(1.,1.07+.13*grain,rho));
     scar=max(scar,.48*(1.-smoothstep(1.,1.37,rho)));
    }else{
     float strength=clamp(.53+info.w*.53,0.,1.);
     // The flat striking face compresses the centre and curls up a rim.
     float dip=(1.-smoothstep(.58,1.05,rho))*strength;
     scar=max(scar,dip*(.61+.15*grain));
     core=max(core,.42*strength*(1.-smoothstep(0.,.13,abs(rho-.89))));
     vec2 slope=p*strength*(smoothstep(.24,.77,rho)-smoothstep(.81,1.09,rho));
     slope-=p*.3*strength*(smoothstep(.87,1.04,rho)-smoothstep(1.04,1.19,rho));
     bruise+=axis==1.?vec3(0.,slope.y,slope.x):axis==2.?vec3(slope.x,0.,slope.y):vec3(slope,0.);
    }
    if(mode==2||(mode==3&&info.z<1.25)){
     float angle=atan(b,a);
     float crack=abs(sin(5.*angle+.75*sin(3.*angle)+.72*sin(8.*d)*.21+jag));
     fracture=max(fracture,(1.-smoothstep(.008,.077,crack))*(1.-smoothstep(.9,2.23,rho)));
    }
   }
 `).replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 rawEdge=f>16.5?vec3(.62,.4,.17):f>15.5?vec3(1.,.51,.43):f>14.5?vec3(.59,.47,.34):f>13.5?vec3(.56,.18,.078):f>10.5&&f<11.5?vec3(.8,.43,.16):f>5.5&&f<6.5?vec3(.62,.34,.13):f>3.5&&f<4.5?vec3(.75,.48,.23):vec3(.91,.81,.64);
   diffuseColor.rgb=mix(diffuseColor.rgb,rawEdge,core*.86);
   diffuseColor.rgb*=1.-max(scar,.94*fracture);
 `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 perturbed=bruise+2.*cross(pieceQ.xyz,cross(pieceQ.xyz,bruise)+pieceQ.w*bruise);
   normal=normalize(normal-1.23*mat3(viewMatrix)*perturbed);
 `)
 rigid(s,poses)
}
function rigid(s,poses){
 s.uniforms.poses={value:poses}
 s.vertexShader=shader+s.vertexShader
  .replace('void main() {','void main() {'+readPose)
  .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=turnBy(spin,objectNormal);')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=turnBy(spin,transformed)+place.xyz;')
}

// Preallocate once. Compact normals, tints and IDs reduce vertex fetch bandwidth.
function batch(list,templates){
 let nv=0,ni=0
 for(const u of list){
  const g=templates[u.model]
  nv+=g.attributes.position.count;ni+=g.index.count
 }
 const position=new Float32Array(3*nv),normal=new Int8Array(3*nv),color=new Uint8Array(3*nv)
 const piece=new Uint16Array(nv),finish=new Uint8Array(nv),indices=new Uint32Array(ni)
 let k=0,v=0
 for(const u of list){
  const {attributes:a,index}=templates[u.model],n=a.position.count
  position.set(a.position.array,v*3)
  for(let j=0;j<n*3;j++){
   normal[v*3+j]=Math.round(a.normal.array[j]*127)
   color[v*3+j]=Math.min(255,Math.round(a.color.array[j]*255))
  }
  piece.fill(u.i,v,v+n)
  finish.set(a.finish.array,v)
  for(let j=0;j<index.count;j++)indices[k++]=v+index.array[j]
  v+=n
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(new T.BufferAttribute(indices,1))
 geo.setAttribute('position',new T.BufferAttribute(position,3))
 geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 geo.setAttribute('color',new T.BufferAttribute(color,3,true))
 geo.setAttribute('piece',new T.BufferAttribute(piece,1))
 geo.setAttribute('finish',new T.BufferAttribute(finish,1))
 return geo
}
export function house(scene,level,models,bake,surface){
 const maxPieces=level.nodes.length+extraPieces,nodes=level.nodes.slice()
 const h=Math.ceil(maxPieces*2/width),buffer=new Float32Array(width*h*4)
 const stride=capacity*8,marks=new Float32Array(32*Math.ceil(maxPieces/32)*stride)
 const cuts=new T.DataTexture(marks,32*capacity*2,marks.length/(32*stride),T.RGBAFormat,T.FloatType)
 cuts.needsUpdate=true
 const poses=new T.DataTexture(buffer,width,h,T.RGBAFormat,T.FloatType)
 const rims=edges(scene,{...level,nodes},poses,shader,readPose)
 poses.magFilter=poses.minFilter=T.NearestFilter
 const templates={},solid=[],glass=[]
 level.nodes.forEach((u,i)=>{
  u.i=i
  u.scored=level.contract?.selective?!!u.target:level.contract?.decks?u.model==='slabTile':level.contract?.glazing?u.kind==='glass':!u.tree&&!['loose','glass','wrap','batt'].includes(u.kind)
  if(!templates[u.model]){
   const g=bake(models[u.sourceModel||u.model],u.tilt,u.local)
   if(u.sourceModel)g.scale(.5,1,1)
   templates[u.model]=g
  }
  if(u.kind==='glass')glass.push(u)
  else solid.push(u)
 })
 // With opaque exterior skins first, early depth rejection can skip most
 // shading of studs, insulation and contents until the player exposes them.
 const order={deck:0,siding:1,trim:2,sash:2,osb:3,gypsum:4,wrap:5}
 solid.sort((a,b)=>(order[a.kind]??6)-(order[b.kind]??6))
 // Keep the fragment discard path out of the undamaged opaque pass.
 // The marked pass shares every vertex buffer and appends indices only on
 // first touch. Both passes use the same separation when casting shadows.
 const ranges=[],touched=[],fragments=new Map(),spawned=new Set()
 let splitMesh
 for(const parts of [solid,glass]){
  const intact=batch(parts,templates)
  function add(geometry,damaged){
   const mat=surface(parts===glass,true)
   const old=mat.onBeforeCompile
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   const modify=s=>damaged?deform(s,poses,cuts):rigid(s,poses)
   mat.customProgramCacheKey=depth.customProgramCacheKey=()=>damaged?'marked':'intact'
   depth.onBeforeCompile=modify
   mat.onBeforeCompile=s=>{old(s);modify(s)}
   const mesh=new T.Mesh(geometry,mat)
   mesh.renderOrder=damaged?0:1
   mesh.customDepthMaterial=depth
   mesh.frustumCulled=false;mesh.castShadow=parts===solid;mesh.receiveShadow=true
   scene.add(mesh)
   return mesh
  }
  add(intact,false)
  // Glazing shatters into authored shards and never takes a through-cut.
  if(parts===glass)continue
  const marked=new T.BufferGeometry()
  for(const [name,a] of Object.entries(intact.attributes))marked.setAttribute(name,a)
  const source=intact.index.setUsage(T.DynamicDrawUsage)
  const dest=new T.BufferAttribute(new Uint32Array(source.count+3),1).setUsage(T.DynamicDrawUsage)
  marked.setIndex(dest)
  // A degenerate triangle warms the shader before the first impact.
  marked.setDrawRange(0,3)
  add(marked,true)
  splitMesh=add(new T.BufferGeometry(),true)
  splitMesh.visible=false
  let start=0
  for(const u of parts){
   const size=templates[u.model].index.count
   ranges[u.i]={source,dest,marked,start,size,offset:0}
   start+=size
  }
 }
 function markPiece(id){
  const r=ranges[id]
  if(!r||r.offset)return
  const {marked,source,dest,start,size}=r
  r.offset=marked.drawRange.count
  dest.array.set(source.array.subarray(start,start+size),r.offset)
  dest.addUpdateRange(r.offset,size);dest.needsUpdate=true
  source.array.fill(0,start,start+size)
  source.addUpdateRange(start,size);source.needsUpdate=true
  marked.setDrawRange(0,r.offset+size)
  touched.push(r)
 }
 function clearMarks(){
  for(const r of touched){
   const {marked,source,dest,start,size,offset}=r
   source.array.set(r.original||dest.array.subarray(offset,offset+size),start)
   r.original=null
   source.addUpdateRange(start,size);source.needsUpdate=true
   marked.setDrawRange(0,3);r.offset=0
  }
  touched.length=0
 }
 // Clip on breakthrough only. The two new pieces share a single batch
 // and use the same rigid poses, damage shader and shadow pass as the house.
 function splitParts(ops,full){
  if(full){
   fragments.clear();spawned.clear()
   nodes.length=level.nodes.length
   for(const u of level.nodes)nodes[u.i]=u
  }
  for(const op of ops||[]){
   const u=nodes[op.id],template=templates[u.model],a=template.attributes
   const input=fragments.get(u.i)||{vertices:a.position.array,normals:a.normal.array,
    colors:a.color.array,finishes:a.finish.array,faces:template.index.array}
   if(!fragments.has(u.i)){
    markPiece(u.i)
    const r=ranges[u.i]
    r.original=r.dest.array.slice(r.offset,r.offset+r.size)
    r.dest.array.fill(0,r.offset,r.offset+r.size)
    r.dest.addUpdateRange(r.offset,r.size);r.dest.needsUpdate=true
   }
   for(const [k,id] of [op.id,op.base].entries()){
    const {size,offset}=op.bounds[k]
    const part=clipSection(input,op.plane,k===0?1:-1,offset)
    fragments.set(id,part)
    nodes[id]={...u,i:id,s:size,detail:part}
    spawned.add(id)
   }
  }
  if(!full&&!ops?.length)return
  splitMesh.geometry.dispose()
  splitMesh.visible=!!fragments.size
  const g=splitMesh.geometry=new T.BufferGeometry()
  if(!fragments.size)return
  const count=Array.from(fragments.values()).reduce((total,t)=>total+t.faces.length,0)
  for(const [attr,key,n] of [['position','vertices',3],['normal','normals',3],['color','colors',3],['finish','finishes',1],['piece',null,1]]){
   const data=new Float32Array(count*n)
   let k=0
   for(const [id,part] of fragments){
    if(key)data.set(part[key],k)
    else data.fill(id,k,k+part.faces.length)
    k+=part.faces.length*n
   }
   g.setAttribute(attr,new T.BufferAttribute(data,n))
  }
 }
 function reset(){
  for(const u of level.nodes){
   const j=u.i*8,[x,y,z,w]=u.q
   const top=u.p[1]+Math.abs(x*y+z*w)*u.s[0]+Math.abs(.5-x*x-z*z)*u.s[1]+Math.abs(y*z+x*w)*u.s[2]
   buffer.set(u.p,j);buffer[j+3]=u.protect?-1:u.scored&&(level.contract?.selective||top>1.104)?1:0;buffer.set(u.q,j+4)
  }
  poses.needsUpdate=true
 }
 reset()
 // Interpolate only changing transforms. Commit an object's final pose when
 // it disappears from the next update because the body went to sleep.
 const prev=buffer.slice(),next=buffer.slice(),dirty=new Uint32Array(maxPieces)
 let count=0
 function blend(t){
  if(!count)return
  for(let j=0;j<count;j++){
   const o=dirty[j]
   for(let k=o;k<o+3;k++)buffer[k]=prev[k]+(next[k]-prev[k])*t
   T.Quaternion.slerpFlat(buffer,o+4,prev,o+4,next,o+4,t)
  }
  poses.needsUpdate=true
  if(t>=1)count=0
 }
 return {
  blend,buffer,nodes,next,
  replay(clip){
   count=0
   if(!clip)buffer.set(next)
   else{
    const a=clip.a.sample,b=clip.b.sample,t=clip.t
    for(let i=0;i<nodes.length;i++){
     if(!nodes[i])continue
     const o=i*8
     // Interpolate the intact mesh only up to the moment of separation.
     if(clip.split?.some(op=>op.id===i)){buffer.set(a.subarray(o,o+8),o);continue}
     for(let j=o;j<o+3;j++)buffer[j]=a[j]+(b[j]-a[j])*t
     T.Quaternion.slerpFlat(buffer,o+4,a,o+4,b,o+4,t)
    }
   }
   poses.needsUpdate=true
  },
  cut(changes,full,splits){
   if(full){clearMarks();marks.fill(0);cuts.clearUpdateRanges()}
   if(full||splits?.length)splitParts(splits,full)
   if(changes)for(const [id,list] of changes){
    if(list.length)markPiece(id)
    marks.fill(0,id*stride,(id+1)*stride)
    // A single saw can touch this buffer sixty times a second. Upload
    // only the affected block (384 bytes) once the initial image is resident.
    if(!full&&cuts.version>1)cuts.addUpdateRange(id*stride,stride)
    list.forEach((a,k)=>{
     const offset=id*stride+k*8
     for(let n=0;n<8;n++)marks[offset+n]=a[n]
     if(a[5]===1&&a[8]===1)marks[offset+5]=8
     // Pack tilt in the unused fractional bits of the mode texel.
     if(a[5]===4){
      if(a[7]<1&&a[11])marks[offset+7]=-a[11]
      marks[offset+5]+=slotAngle(a)/(2*Math.PI)
      // Two signed 11-bit slopes fit exactly in a Float32 mantissa.
      const slope=k=>1024+Math.round((a[k]||0)*256)
      marks[offset+6]=(1+slope(9)*2048+slope(10))*(Math.abs(a[6]*a[3])>.004?-1:1)
     }
    })
   }
   if(full||changes?.length)rims(changes,full)
   if(full||changes?.length)cuts.needsUpdate=true
  },
  apply(data,full){
   if(full){count=0;reset();next.set(buffer)}
   else blend(1)
   for(let j=0;j<data.length;j+=9){
    const i=data[j],o=i*8
    dirty[count++]=o
    const first=spawned.delete(i)
    for(let k=0;k<8;k++)prev[o+k]=first&&k!==3?data[j+(k<3?k+1:k)]:next[o+k]
    next[o]=data[j+1];next[o+1]=data[j+2];next[o+2]=data[j+3]
    next[o+3]=buffer[o+3]=nodes[i].protect?-1:nodes[i].scored&&data[j+8]>(level.contract?.selective?0:1.104)?1:0
    next[o+4]=data[j+4];next[o+5]=data[j+5];next[o+6]=data[j+6];next[o+7]=data[j+7]
   }
   if(full)blend(1)
  },
  transform(i,object){
   object.position.fromArray(buffer,i*8);object.quaternion.fromArray(buffer,i*8+4)
   return nodes[i].s[1]
  },
  position(i,p){return p.fromArray(buffer,i*8)}
 }
}
