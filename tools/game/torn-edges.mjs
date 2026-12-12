// Short strips close the exposed cross section of pierced sheets. These share
// the rigid transform texture, so torn edges follow individual pieces.
import * as T from 'three'
import {axes,materialFor,radiusAt,perforated,slotAngle} from './materials.mjs'
export function edges(scene,level,poses,shader,readPose){
 const cut=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.uniforms.poses={value:poses}
  s.fragmentShader='varying vec3 seam;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 grain=vec2(seam.x+seam.z,seam.y+.37*seam.z);
    float grit=fract(52.982*fract(dot(floor(grain*1350.),vec2(.06711,.00584))));
    diffuseColor.rgb*=.82+.34*grit;
  `)
  s.vertexShader='varying vec3 seam;\n'+shader+s.vertexShader.replace('void main() {','void main() {'+readPose)
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=turnBy(spin,objectNormal);')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n seam=position;transformed=turnBy(spin,transformed)+place.xyz;')
 }
 const mesh=new T.Mesh(new T.BufferGeometry(),mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true;scene.add(mesh)
 const ray=new T.Ray(),a=new T.Vector3(),b=a.clone(),c=a.clone(),pt=a.clone()
 function exists(u,p,k){
  const detail=u.detail||level.picking[u.model]
  if(!detail)return true
  const {vertices,faces}=detail
  ray.origin.copy(p).setComponent(k,-1)
  ray.direction.setScalar(0).setComponent(k,1)
  for(let i=0;i<faces.length;i+=3){
   a.fromArray(vertices,faces[i]*3);b.fromArray(vertices,faces[i+1]*3);c.fromArray(vertices,faces[i+2]*3)
   if(ray.intersectTriangle(a,b,c,false,pt))return true
  }
  return false
 }
 function build(u,list){
  const pos=[],rgb=[],mat=materialFor(u)
  const col=new T.Color(({chalk:0xe6dcc7,strand:0xb9824c,wood:0xd09a63,paper:0xd3baa1,fiber:0xffb2a1,metal:0x7f8588})[mat.sound]??0xbb9966)
  for(const m of list){
   const [,,,r,side,mode,aspect,amount]=m
   if(mode!==3&&mode!==4&&mode!==6)continue
   const [i,j]=axes(side),k=Math.abs(side)-1
   if(mode===6){
    // Rounded depression with a crumpled outline, clipped to this batt.
    const depth=Math.min(.62*u.s[k],.011+amount*.043)
    function bowl(t,q){
     const p=new T.Vector3().fromArray(m)
     const radius=r*q*(1.026+.041*(1-q)*Math.sin(t*7+q*4))
     p.setComponent(i,T.MathUtils.clamp(m[i]+radius*Math.cos(t),-u.s[i]/2,u.s[i]/2))
     p.setComponent(j,T.MathUtils.clamp(m[j]+radius*aspect*Math.sin(t),-u.s[j]/2,u.s[j]/2))
     p.setComponent(k,m[k]-Math.sign(side)*depth*(1-q*q)*(1+.046*q*Math.sin(t*13)))
     return p
    }
    for(let l=0;l<32;l++)for(let h=0;h<4;h++){
     const t=l*Math.PI/16,t1=t+Math.PI/16,q=h/4
     const a=bowl(t,q),b=bowl(t1,q),c=bowl(t1,q+.25),d=bowl(t,q+.25)
     const shade=.66+.25*q+.083*Math.sin(l*78+h*17)**2
     for(const p of h?[a,b,c,c,d,a]:[a,c,d]){
      pos.push(...p.toArray());rgb.push(col.r*shade,col.g*shade,col.b*shade)
     }
    }
    continue
   }
   if(mode===4){
    const angle=slotAngle(m),c=Math.cos(angle),s=Math.sin(angle)
    const front=m[k],back=amount>=1?-Math.sign(side)*u.s[k]/2:front-Math.sign(side)*(m[11]||.002)
    const vertex=(length,width,d)=>{
     const t=d-front,point=new T.Vector3().setComponent(k,d)
     const x=m[i]+length*c-width*s+t*(m[9]||0),y=m[j]+length*s+width*c+t*(m[10]||0)
     point.setComponent(i,T.MathUtils.clamp(x,-u.s[i]/2,u.s[i]/2))
     point.setComponent(j,T.MathUtils.clamp(y,-u.s[j]/2,u.s[j]/2))
     return point
    }
    const w=Math.abs(aspect*r)
    const ring=d=>[vertex(-r,-w,d),vertex(r,-w,d),vertex(r,w,d),vertex(-r,w,d)]
    const start=ring(front),end=ring(back)
    function face(a,b,c,d,shade){
     for(const p of [a,b,c,c,d,a]){
      pos.push(p.x,p.y,p.z);rgb.push(col.r*shade,col.g*shade,col.b*shade)
     }
    }
    if(u.tree&&j===1){
     // Follow the chord of the tapered trunk on both sides of the kerf.
     for(const width of [-w,w]){
      let previous
      for(let a=0;a<=16;a++){
       const length=r*(a/8-1)
       const x=m[i]+length*c-width*s,y=m[j]+length*s+width*c
       const radius=.066+(u.s[1]/2-y)*.13/6.84
       const depth=.99*Math.sqrt(Math.max(0,radius*radius-x*x))
       const near=new T.Vector3().setComponent(i,x).setY(y).setComponent(k,depth)
       const far=near.clone().setComponent(k,-depth)
       if(previous)face(previous.near,previous.far,far,near,width<0?.64:.31)
       previous={near,far}
      }
     }
     continue
    }
    for(let l=0;l<4;l++){
     const next=(l+1)%4
     // Don't seal a side where the slot has reached the edge of the board.
     if(l%2===1){
      const h=Math.abs(c)>Math.abs(s)?i:j
      if(Math.abs(start[l].getComponent(h))>=u.s[h]*.5-.0001)continue
     }
     face(start[l],start[next],end[next],end[l],l===0?.58:.38)
    }
    if(amount<1)face(...end,.12)
    continue
   }
   const n=64,half=Math.min(u.s[k]*.5,mat.sound==='paper'?.0015:u.fitting?.027:.082)
   const others=list.filter(h=>h!==m)
   function sample(idx){
    const t=idx/n*2*Math.PI,dx=Math.cos(t)*r,dy=Math.sin(t)*r*aspect
    let scale=1
    for(let n=0;n<3;n++)scale=radiusAt(dx*scale,dy*scale)
    return new T.Vector3().fromArray(m).setComponent(i,m[i]+dx*scale).setComponent(j,m[j]+dy*scale)
   }
   let prev=sample(0)
   for(let l=1;l<=n;l++){
    const next=sample(l),mid=prev.clone().lerp(next,.5)
    if(Math.abs(mid.getComponent(i))<=u.s[i]/2&&Math.abs(mid.getComponent(j))<=u.s[j]/2&&!perforated(others,mid)&&exists(u,mid,k)){
     const shade=.64+.28*Math.abs(Math.sin(l*7.25))
     for(const [point,sign] of [[prev,1],[next,1],[next,-1],[prev,1],[next,-1],[prev,-1]]){
      const dz=half*sign-m[k]
      const vertex=point.clone().setComponent(k,half*sign)
      vertex.setComponent(i,point.getComponent(i)+(m[9]||0)*dz)
      vertex.setComponent(j,point.getComponent(j)+(m[10]||0)*dz)
      pos.push(...vertex.toArray())
      rgb.push(col.r*shade,col.g*shade,col.b*shade)
     }
     if(mat.sound==='fiber'){
      const root=mid.clone().setComponent(k,half*Math.sign(side))
      const tip=root.clone().lerp(new T.Vector3().fromArray(m),.14+.18*Math.sin(l*32)**2)
      tip.setComponent(k,root.getComponent(k)+.014*Math.sin(l*81))
      for(const p of [root,tip,root.clone().lerp(prev,.47)]){
       pos.push(...p.toArray());rgb.push(col.r,col.g,col.b)
      }
     }
     // Bent chips of veneer and gypsum paper cast little ledges at the rim.
     if(mode===3&&Math.sin(l*31.7)>.56&&mat.sound!=='fiber'){
      const pull=(mat.sound==='wood'?.34:.14)*(.5+Math.sin(l*54)**2)
      const tip=mid.clone()
      tip.setComponent(i,mid.getComponent(i)+(m[i]-mid.getComponent(i))*.12)
      tip.setComponent(j,mid.getComponent(j)+(m[j]-mid.getComponent(j))*pull)
      tip.setComponent(k,(half+.005+.009*Math.sin(18*l))*Math.sign(side))
      for(const v of [prev,next,tip]){
       pos.push(...(v===tip?tip:v.clone().setComponent(k,half*Math.sign(side))).toArray())
       rgb.push(col.r*shade,col.g*shade,col.b*shade)
      }
     }
    }
    prev=next
   }
  }
  return {pos,rgb}
 }
 return (changes,full)=>{
  if(full)cut.clear()
  let dirty=full
  for(const [i,list] of changes||[]){
   if(!list.some(m=>m[5]===3||m[5]===4||m[5]===6)){
    if(cut.delete(i))dirty=true
    continue
   }
   const key=list.filter(m=>m[5]===3||m[5]===4||m[5]===6).map(m=>[...m.slice(0,7),m[8],m[7]>=1?-1:Math.round(500*m[11])].join(',')).join('|')
   if(cut.get(i)?.key===key)continue
   cut.set(i,{key,...build(level.nodes[i],list)});dirty=true
  }
  if(!dirty)return
  const p=[],colors=[],ids=[]
  for(const [i,{pos,rgb}] of cut){
   p.push(...pos);colors.push(...rgb)
   for(let j=0;j<pos.length;j+=3)ids.push(i)
  }
  mesh.visible=!!p.length
  mesh.geometry.dispose()
  const g=mesh.geometry=new T.BufferGeometry()
  g.setAttribute('piece',new T.Uint16BufferAttribute(ids,1))
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
 }
}
