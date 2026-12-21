import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cloudUniforms} from './clouds.mjs'
import {roads} from './block.mjs'
// Shade in world metres so concrete grain, edges and tool joints stay
// consistent across the independently sized sidewalk and driveway slabs.
function finish(map,detail,kind,scale,contact,estate,wet,clouds){
 const m=new T.MeshStandardMaterial({map,roughness:.91,vertexColors:true,envMapIntensity:.19})
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,clouds.def)
  s.uniforms.wet=wet
  s.uniforms.relief={value:detail};s.uniforms.contactMap={value:contact}
  s.vertexShader='varying vec3 world;varying vec3 face;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   world=position;face=normal;
  `)
  s.fragmentShader=`
   ${cloudUniforms}
   uniform float wet;
   uniform sampler2D relief,contactMap;
   varying vec3 world,face;
   float aa(float x,float w){return 1.-smoothstep(w,w+max(.001,fwidth(x)),abs(x));}
  `+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=world.xz;
   vec2 tex=(abs(face.y)>.5?p:vec2(p.x+p.y,-world.y))*vec2(1.,-1.)/${scale.toFixed(2)};
   vec4 albedo=texture2D(map,tex);
   vec3 nr=texture2D(relief,tex).rgb;
   vec3 base=albedo.rgb;
   ${kind==='road'?`
    float u=mod(p.x+44.,67.)-33.5;
    float edge=3.5-abs(u);
    float tracks=abs(abs(abs(u)-1.65)-.78);
    float wash=texture2D(map,p.yx*.031).r;
    float patches=texture2D(map,tex*.43+vec2(.53,.43)).r;
    base*=.6+wash*.76+patches*.78-.19*exp(-tracks*tracks*8.);
    // Asphalt collar, iron ring, pick holes and tread on the utility covers.
    vec2 r=vec2(u-.38,mod(p.y+15.6,41.)-20.5);
    float len=length(r);
    if(len<.56){
     base*=1.-.41*aa(len-.42,.039);
     float lid=aa(len,.364);
     vec2 hatch=abs(fract(vec2(r.x+r.y,r.x-r.y)*24.)-.5);
     float ridge=aa(min(hatch.x,hatch.y),.12)*aa(len,.296);
     vec3 metal=vec3(.036,.031,.026)*(1.+ridge*.77+.45*aa(len-.341,.005)-.8*aa(len-.317,.009));
     metal*=1.-.96*aa(length(vec2(abs(r.x)-.245,r.y)),.018);
     base=mix(base,metal,lid);
     nr=mix(nr,vec3(.5,.5,.51),lid);
    }
    base*=.61+.39*smoothstep(.26,.91,edge);
    base=mix(base,vec3(.17,.125,.072),.34*(1.-smoothstep(.16,.59,edge)));
   `:kind==='lawn'?`
    vec3 broad=texture2D(map,tex.yx*.168).rgb;
    float moss=smoothstep(.034,.17,broad.g);
    float turf=.5+.5*sin(p.y*3.5+.23*sin(p.x*.9));
    // Secondary grain breaks up tile repetition and suggests blade clumps.
    vec3 closeUp=texture2D(map,tex.yx*2.73).rgb;
    base*=.73+2.14*closeUp.g;
    base*=.74+.26*smoothstep(0.,.16,abs(abs(mod(p.x+44.,67.)-33.5)-5.65)-.74);
    base*=mix(vec3(.92,1.12,.76),vec3(.69,1.52,.87),moss)*(.87+turf*.095+moss*.18);
    float border=abs(abs(p.y)-4.);
    if(p.x<8.22&&p.x>-4.39&&border<.36){
     float dirt=1.-smoothstep(0.,.29,border+.7*base.g);
     base=mix(base,vec3(.16,.087,.045),dirt);
    }
   `:kind==='drive'?`
    float wheel=abs(abs(p.y)-1.12);
    float rut=1.-smoothstep(.21,.46,wheel+albedo.g*.37);
    float tread=aa(abs(fract((p.x+.18*wheel)*5.6)-.5),.078);
    vec3 fine=texture2D(map,tex.yx*3.43).rgb;
    base=base*vec3(.69,1.,1.26)+fine*.26;
    base*=.82+fine.g*2.37;
    base*=.98+texture2D(map,tex*.32).r*.6-rut*(.16+tread*.29);
    float flecks=smoothstep(.18,.31,fine.g);
    base+=vec3(.13,.123,.1)*flecks;
    base*=.74+.26*smoothstep(0.,.31,4.-abs(p.y));
   `:`
    vec2 border=min(vMapUv,1.-vMapUv);

    float seam=border.x;
    float lip=aa(seam,.002),wear=aa(seam,.012);
    if(abs(face.y)<.5){lip=0.;wear=0.;}
    base=base*vec3(1.29,1.37,1.47)+.052;
    base*=1.-.52*lip-.11*wear+.11*aa(seam-.015,.004);
    float join=abs(fract((p.y+.33)/1.52)-.5)*1.52;
    float road=abs(mod(p.x+44.,67.)-33.5);
    if(road>4.82&&road<6.31){
     base*=1.-.53*aa(join,.006)-.13*aa(join,.024)+.11*aa(join-.028,.006);
     base*=.94+.06*fract(sin(floor((p.y+.33)/1.52))*51.);
    }
    if(road<3.53)base*=.54+.17*smoothstep(3.26,3.50,road);
    if(road>3.49&&road<3.67){
     float crack=abs(fract(p.y/2.95)-.5)*2.95;
     base*=1.37-.63*aa(crack,.007);
    }
    if(road<3.66)base*=.77+.24*smoothstep(0.,.085,world.y);
    ${estate&&kind==='paving'?`
    if(p.x>-3.9&&p.x<7.5&&abs(p.y-1.8)<3.48){
     float edge=abs(p.y-1.8);
     float line=aa(edge-3.39,.052);
     float chevron=aa(fract((p.x+edge)*.86)-.5,.19);
     float stripe=max(line,step(2.77,edge)*chevron);
     base=mix(base,vec3(.83,.46,.038),stripe*smoothstep(.16,.55,albedo.g));
    }`:''}
   `}
   float water=wet*${kind==='lawn'?'.17':'(.47+.49*smoothstep(.15,.56,albedo.g))'};
   base*=(1.-.44*water)*daylightAt(world);
   diffuseColor.rgb*=base*mix(texture2D(contactMap,vec2(p.x,-p.y)/128.+.5).r,1.,smoothstep(58.,64.,max(abs(p.x),abs(p.y))));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(clamp(nr.b,.41,1.),.13,water);
  `).replace('#include <normal_fragment_maps>',`
   vec2 xy=(nr.xy*2.-1.)*${kind==='lawn'?'.68':'.86'};
   normal=normalize(normal+mat3(viewMatrix)*vec3(xy.x,0.,-xy.y));
  `)
 }
 return m
}
function shadeMap(plan){
 const c=document.createElement('canvas');c.width=c.height=2048
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,2048,2048)
 g.translate(1024,1024);g.scale(16,16)
 const soft=(x,z,w,d,amount)=>{
  g.save();g.translate(x,z);g.scale(w,d)
  const gradient=g.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,'rgba(0,0,0,'+amount+')');gradient.addColorStop(.66,'rgba(0,0,0,'+amount*.62+')');gradient.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(const {front,z,s,variant} of plan.homes){
  const l=variant==null?4:variant===1?4.6:2.72
  g.save();g.translate(front,z)
  g.fillStyle='#868686';g.shadowColor='#888';g.shadowBlur=12
  g.beginPath()
  const x=s>0?-.44:-10.44
  for(const [a,b] of [[0,0],[11,0],[11+l,l],[11+l,16.8+l],[l,16.8+l],[0,16.8]])g.lineTo(x+a,b-8.4)
  g.closePath();g.fill();g.restore()
  soft(front-s,z+5.4*s,2.3,3.4,.48)
 }
 for(const [x,z] of plan.cars){
  g.save();g.fillStyle='#696969';g.shadowColor='#555';g.shadowBlur=4
  g.fillRect(x-2.21,z-.87,5.39,2.47);g.restore()
  soft(x+.49,z+.43,3.65,1.85,.53);soft(x,z,3.2,1.48,.79)
  for(const dx of [-1.44,1.44])for(const dz of [-.94,.94])soft(x+dx,z+dz,.39,.28,.91)
 }
 for(const [x,z,h] of plan.trees){
  soft(x,z,.63,.64,.56);soft(x+.41*h,z+.44*h,h*.52,h*.5,.61)
 }
 for(const [x,z,h] of plan.plants)soft(x+.16,z+.23,h*.94,h*.71,.74)
 for(const [x,z] of [[6.63,-4.1],[6.7,7.4],[10,-6.25],[18,9]])soft(x,z,1.3,1.95,.55)
 for(const z of [-1.12,1.12])soft(1.8,z,8,.61,.16)
 for(const z of plan.residential?[-11.45]:[-11.45,13.3])soft(7,z,20,.59,.45)
 soft(21,0,.61,21,.47)
 for(const r of roads)for(const s of [-1,1])soft(r+s*3.43,0,.52,128,.47)
 const t=new T.CanvasTexture(c)
 return t
}
export function street(scene,kit,plan,bake,maps){
 kit.updateMatrixWorld(true)
 const palette=[0x97afa9,0xd8b996,0x718e9a,0xd1ceba,0x9ca687,0xb48c77,0x9aa08d]
 const modules=[0,1,2].map(i=>kit.getObjectByName('home'+i).children)
 const shells=modules.map(list=>bake(list))
 // Distant rows retain their 3D roof, walls, chimney and glazing. Omit
 // small hardware, frame strips and moldings that subtend only a pixel.
 const distant=modules.map(list=>bake(list.filter(m=>['clap','tiles','mason','garage','screen','entry','foundation'].includes(m.material.name))))
 const car=bake(kit.getObjectByName('wagon').children)
 const blocks=[],library=new Map()
 function place(name,x,z,s){
  if(!library.has(name))library.set(name,bake(kit.getObjectByName(name).children))
  const g=library.get(name).clone()
  if(s===-1)g.rotateY(Math.PI)
  blocks.push(g.translate(x,0,z))
 }
 for(const [x,z] of plan.fences||[])place('paddock',x,z,1)
 for(const {front,z,s,variant,color,model} of plan.homes){
  if(model){place(model,front,z,s);continue}
  const distance=Math.hypot(front-6,z)
  const geo=(distance>49?distant:shells)[variant].clone()
  const {position,finish,color:rgb}=geo.attributes,c=new T.Color(palette[color])
  const eave=[3.25,5.96,3.46][variant]
  for(let i=0;i<finish.count;i++){
   const f=finish.getX(i),x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const t=f===6?c:new T.Color().fromBufferAttribute(rgb,i)
   if(f===9)t.setHex([0x653e33,0xac623e,0x1f363b,0x5f2622,0x334421,0x202e37,0x713429][color])
   // Recesses under eaves, porch and garage are darker than open walls.
   const porch=x>-.5&&x<.05&&z> -3.8&&z<.3&&y<3
   const ambient=porch?.49:y<.5?.63:y<=eave+.02&&y>eave-.7?.69:.92
   rgb.setXYZ(i,t.r*ambient,t.g*ambient,t.b*ambient)
  }
  if(s<0)geo.rotateY(Math.PI)
  geo.translate(front,0,z)
  blocks.push(geo)
 }
 for(const [x,z,s,color] of plan.cars){
  const geo=car.clone(),c=new T.Color([0x673435,0x263243,0xb1b2b8,0x4c5556,0x627c91,0xc5c4bf,0x36536c][color])
  const {finish,color:rgb}=geo.attributes
  for(let i=0;i<finish.count;i++)if(finish.getX(i)===10)rgb.setXYZ(i,c.r,c.g,c.b)
  if(s<0)geo.rotateY(Math.PI)
  blocks.push(geo.translate(x,0,z))
 }
 const contact=shadeMap(plan),surfaces={road:[],drive:[],lawn:[],paving:[]},iron=[]
 function rect(group,x,z,w,d,y,light=1,depth=.12){
  const g=new T.BoxGeometry(w,depth,d).translate(x,y-depth*.5,z)
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(72).fill(light),3))
  group.push(g);return g
 }
 const concrete=(...p)=>rect(surfaces.paving,...p)
 rect(surfaces.lawn,0,0,260,260,-.012)
 rect(surfaces.drive,1.78,0,11.78,8,.001)
 for(const r of roads)rect(surfaces.road,r,0,7,218,.001)
 for(const {r,s,cuts} of plan.curbs){
  // Continuous 1.48 m sidewalk. Leave a planting strip for poles and mail.
  if(plan.kind!=='farm')concrete(r+s*5.65,0,1.48,210,.028)
  concrete(r+s*3.355,0,.27,210,.009,.81)
  let last=-105
  for(const [z,half] of [...cuts,[105,0]]){
   const end=z-half
   concrete(r+s*3.575,(end+last)/2,.166,end-last,.113,.88,.15)
   if(half){
    const apron=concrete(r+s*4.20,z,1.42,2*half,.028,.91)
    const pos=apron.attributes.position
    for(let j=0;j<pos.count;j++)if((pos.getX(j)-r)*s<4.2)pos.setY(j,pos.getY(j)-.018)
    apron.computeVertexNormals()
   }
   last=z+half
  }
 }
 // Single path aligned to the front step, sized for a normal walking stride.
 function path(a,b,z,width,max,light){
  const n=Math.ceil(Math.abs(a-b)/max),step=(b-a)/n
  for(let i=0;i<n;i++)concrete(a+step*(i+.5),z,Math.abs(step)-.007,width,.027,light+.022*Math.cos(i*9))
 }
 if(plan.kind==='estate'){
  for(let row=-2;row<=2;row++)path(-4.11,19.6,1.03+row*4.55,4.536,3.4,.83)
 }else if(plan.residential){
  // Link the work apron to the front walk of the family home.
  const home=plan.homes.find(h=>h.owner)
  const run=home.path-4.65
  for(let k=0;k<11;k++)concrete(3.55,4+run*(k+.5)/11,1.26,run/11-.012,.027)
 }else path(-4.11,7.67,4.8,1.36,1.36,1.06)
 for(const {r,s,front,garage,path:z,model,z:center,width} of plan.homes){
  const x=r+s*6.39
  if(model){
   const start=r+s*4.91
   if(model==='dairy')rect(surfaces.drive,(start+front)/2,center,Math.abs(start-front),width*2,.002)
   else path(x,front,center,2*width,3.6,.88)
   continue
  }
  path(x,front-s*2.26,garage,5.06,3.7,.88)
  path(x,front-s*2.48,z,1.28,1.51,1.04)
 }
 for(const z of [-8.9,8.1])for(const s of [-1,1]){
  const x=-10.5+s*3.21
  rect(iron,x,z,.48,.84,.019,.24,.026)
  for(let i=0;i<12;i++)rect(iron,x,z-.388+i*.07,.45,.032,.028,1,.018)
  for(const dx of [-.2,0,.2])rect(iron,x+dx,z,.026,.83,.034,.85,.012)
 }
 for(const [kind,a,d,scale] of [['drive','gravel','gravel_road_detail',4.1],['paving','slab','brushed_concrete_detail',2.56],['road','road','asphalt_02_detail',5.68],['lawn','lawn','grass_ground_detail',2.55]]){
  const m=finish(maps[a],maps[d],kind,scale,contact,plan.kind==='estate',maps.wet,maps.clouds)
  if(kind==='lawn'&&maps.land?.grass)m.color.setRGB(...maps.land.grass)
  const mesh=new T.Mesh(mergeGeometries(surfaces[kind]),m)
  mesh.receiveShadow=true;mesh.renderOrder=kind==='lawn'?3:2;scene.add(mesh)
 }
 scene.add(new T.Mesh(mergeGeometries(iron),new T.MeshStandardMaterial({color:0x474342,metalness:.55,roughness:.7,vertexColors:true})))
 return mergeGeometries(blocks)
}
