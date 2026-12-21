import {loadAsset} from './asset-load.mjs'
import {listener} from './acoustics.mjs'
import {cloudLayer,cloudUniforms} from './clouds.mjs'
import {atmosphere} from './weather.mjs'
import {collapseReplay} from './replay.mjs'
import {extraPieces} from './section.mjs'
import {markers} from './markers.mjs'
import {cutGuide} from './guide.mjs'
import {gardenTree} from './garden.mjs'
import {fov as perspective} from './scale.mjs'
import {house} from './house.mjs'
import {tiers,adaptive} from './quality.mjs'
import {bursts} from './burst.mjs'
import {utilitiesView} from './utilities-view.mjs'
import {preferences} from './preferences.mjs'
import {lighting} from './lighting.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {v,clamp,attachments} from './machine.mjs'
import {catalog} from './models.mjs'
import {equipment} from './operator.mjs'
import {street} from './suburb.mjs'
import {landscape,lawnDetail} from './outdoors.mjs'
const matrix=new T.Matrix4(),spin=new T.Matrix4()
let seed=72
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const finishes={bole:18,door:11,plaster:12,linen:12,bodycoat:10,windshield:7,entry:9,tiles:5,clap:6,screen:7,grass:1,gravel:2,asphalt:8,leaf:3,green:3,bark:4,wood:4,sap:4,fir:4,oak:4,pine:4,strand:17,tar:5,grit:5,roof:5,shingle:5,batt:16,clay0:14,clay1:14,clay2:14,clay3:14,mortar:15,lap:6,lapB:6,pane:7}
function bake(meshes,tilt=0,center=[0,0,0],ids=finishes){
 const geo=[]
 for(const m of meshes){
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  if(tilt)g.rotateX(-tilt)
  g.translate(-center[0],-center[1],-center[2])
  const n=g.attributes.position.count,colors=new Float32Array(n*3)
  const col=m.material.color.clone().multiplyScalar(.94+rng()*.12)
  if(ids===finishes&&finishes[m.material.name]===5&&m.material.name!=='batt')col.lerp(new T.Color(0x3a3f45),.62)
  for(let i=0;i<n;i++)col.toArray(colors,i*3)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('finish',new T.BufferAttribute(new Float32Array(n).fill(ids[m.material.name]||0),1))
  geo.push(g)
 }
 return mergeGeometries(geo)
}
function noiseMap(){
 const bytes=new Uint8Array(256*256)
 let x=1187
 for(let i=0;i<bytes.length;i++){
  x=(Math.imul(1664525,x)+1013904223)>>>0
  bytes[i]=x>>>24
 }
 const map=new T.DataTexture(bytes,256,256,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}
function surface(survey,grain,maps,glass=false,building=false,soot,style=null){
 const mat=glass?new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.46,roughness:.11,metalness:.32,envMapIntensity:2.1,side:T.DoubleSide,depthWrite:false}):new T.MeshLambertMaterial({vertexColors:true})
 mat.customProgramCacheKey=()=>building?'house':'lot'
 mat.onBeforeCompile=s=>{
  if(building){
   s.uniforms.burns={value:soot}
   s.uniforms.sidingTint={value:style?.siding||new T.Color(1,1,1)}
   s.uniforms.roofTint={value:style?.roof||new T.Color(1,1,1)}
   s.vertexShader='uniform highp sampler2D burns; flat varying vec4 burn;\n'+s.vertexShader
   s.fragmentShader='uniform vec3 sidingTint,roofTint; flat varying vec4 burn;\n'+s.fragmentShader
  }
  Object.assign(s.uniforms,maps.clouds.def)
  s.uniforms.wet=maps.wet
  s.uniforms.mapleBark={value:maps.maple_bark}
  s.uniforms.weathered_plank_siding={value:maps.weathered_plank_siding}
  s.uniforms.survey=survey;s.uniforms.grainMap={value:grain}
  s.vertexShader='uniform float survey;attribute float finish;varying float f;varying float mark; varying vec3 wp; varying vec3 lp;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    f=finish;lp=position;
    wp=transformed;
    #ifdef USE_INSTANCING
     wp=(instanceMatrix*vec4(wp,1.)).xyz;
    #endif
    mark=${building?'place.w':'0.'};
    // Selective strip-outs take place on the ground floor. Cull complete
    // upper bodies in the vertex pass, retaining targets like the chimney.
    ${building?'if(survey>1.5&&place.y>2.5&&mark==0.)gl_Position=vec4(2.,2.,2.,1.);':''}
    ${building?'burn=texelFetch(burns,ivec2(int(piece)%256,int(piece)/256),0);':''}

   `)
  s.fragmentShader=`
   uniform sampler2D grainMap,weathered_plank_siding,mapleBark;
   ${cloudUniforms}
   uniform float wet,survey;varying float f;varying float mark;varying vec3 wp;varying vec3 lp;
   float noise(vec2 p){return texture2D(grainMap,p*(1./256.)).r;}
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 local=lp.xy+lp.z*vec2(.684,1.0);
   vec2 g=wp.xz;

   if(f>.5&&f<2.5)diffuseColor.rgb*=.64+noise(local*100.)*.43;
   else if(f>2.5&&f<3.5){
    vec2 leaves=wp.xy+vec2(wp.z*.52,0.);
    float t=noise(leaves*8.)*.36+noise(wp.yz*18.)*.25+noise(wp.xz*33.)*.39;
    diffuseColor.rgb*=(.27+1.44*smoothstep(.24,.71,t))*(.73+.31*smoothstep(.15,6.,wp.y));

   }else if(f>3.5&&f<4.5){
    vec2 board=vec2(lp.x+lp.z,lp.y);
    diffuseColor.rgb*=.47+texture2D(weathered_plank_siding,board.yx*.5).r*5.9+noise(board*vec2(94.,4.))*.14;
   }
   else if(f>4.5&&f<5.5){
    vec2 sh=vec2(lp.x+lp.z,lp.y*1.27+lp.z*.54);
    float course=floor(sh.y*5.8);
    float granules=noise(sh*217.);
    float tab=noise(vec2(floor(sh.x*3.1+course*.47),course));
    float edge=1.-smoothstep(.02,.09+fwidth(sh.y)*6.,fract(sh.y*5.8));
    diffuseColor.rgb*=(.51+.52*tab+.35*granules+.21*noise(local*6.))*(1.-.32*edge);
   }
   else if(f>5.5&&f<6.5){
    float stripe=fract(wp.y*6.);
    vec2 siding=vec2(lp.x+lp.z,lp.y);
    float streak=noise(siding*vec2(6.,154.));
    float soot=noise(siding*vec2(4.,.64));
    diffuseColor.rgb*=.81+.20*streak+.14*soot;
    diffuseColor.rgb*=.69+.31*smoothstep(.24,.82,wp.y);
    float lip=1.-smoothstep(.015,.04+fwidth(wp.y)*6.,stripe);
    diffuseColor.rgb*=(.94+.12*noise(local*vec2(6.,92.)))*(1.-.35*lip);
   }
   else if(f>17.5){
    float theta=atan(lp.z,lp.x);
    vec2 barkUV=vec2(theta*.159155+.5,lp.y*.83);
    vec3 bark=texture2D(mapleBark,fract(barkUV)).rgb;
    float ridges=noise(vec2(theta*28.+noise(local*7.)*1.25,lp.y*6.));
    diffuseColor.rgb=bark*(.76+1.24*ridges)*(.57+.51*smoothstep(0.,.47,wp.y));
   }
   else if(f>16.5){
    // Thin pressed strands with crossed grain directions.
    vec2 sheet=vec2(lp.x+lp.z,lp.y+.38*lp.z);
    float flake=noise(sheet*vec2(29.,117.));
    vec2 crossGrain=mat2(.8,.6,-.6,.8)*sheet;
    float strands=noise(crossGrain*vec2(18.,178.));
    float edge=noise(crossGrain*vec2(37.,622.));
    diffuseColor.rgb*=.62+.43*smoothstep(.27,.75,flake)+.34*smoothstep(.24,.8,strands)+.16*edge;
   }
   else if(f>15.5){
    vec2 fil=local+vec2(.004,.012)*noise(local*43.);
    diffuseColor.rgb*=.62+.34*noise(local*48.)+.22*noise(fil*vec2(119.,1060.))+.19*noise(fil*vec2(766.,275.));
   }
   else if(f>14.5){
    diffuseColor.rgb*=.65+.41*noise(local*872.)+.19*noise(local*121.);
   }
   else if(f>13.5){
    vec2 face=vec2(lp.x+lp.z,lp.y+.25*lp.z);
    float kiln=noise(face*vec2(28.,57.));
    float pits=noise(face*834.);
    diffuseColor.rgb*=.62+.39*kiln+.29*noise(face*vec2(92.,284.))+.18*pits;
    diffuseColor.rgb+=.073*smoothstep(.78,.96,pits);
   }
   else if(f>12.5){
    vec2 rings=vec2(lp.x+lp.z*.22,lp.z+lp.y*.63);
    float growth=length(rings+vec2(.042,.093))+.002*noise(local*143.);
    diffuseColor.rgb*=.82+.105*sin(781.*growth)+.25*noise(local*431.);
   }
   else if(f>11.5){
    diffuseColor.rgb*=.93+.11*noise(local*525.)+.043*noise(local*35.);
   }else if(f>10.5){
    vec2 wood=vec2(lp.x+lp.z,lp.y);
    wood.x+=.004*noise(wood*vec2(11.,3.));
    float ridge=noise(wood*vec2(353.,8.));
    float cut=noise(wood*vec2(96.,2.));
    diffuseColor.rgb*=.778+.18*ridge+.18*cut+.12*noise(local*434.);
    diffuseColor.rgb+=.009*ridge;
   }
   else if(f>8.5)diffuseColor.rgb*=.75+.45*smoothstep(.51,1.11,wp.y);
   else if(f>6.5){
    vec3 eye=normalize(wp-cameraPosition);
    float refl=clamp(eye.y+.5,.07,.94);
    float room=noise(floor(g*1.24)+floor(wp.y*.34));
    float trim=.55+.45*smoothstep(.01,.25,fract(wp.y*12.+.3));
    vec3 glassTint=mix(vec3(.018,.033,.039),vec3(.136,.224,.292),refl);
    diffuseColor.rgb=mix(diffuseColor.rgb,glassTint,.58)+vec3(.126,.101,.078)*trim*step(.66,room);

   }
   else diffuseColor.rgb*=.958+.084*noise(local*81.);
   if(wet>.01&&(f==4.||f==5.||f==6.||f==7.)){
    float water=wet*smoothstep(.15,.92,noise(g*1.2+wp.y*.9));
    diffuseColor.rgb*=1.-water*.24;
    if(f==7.)diffuseColor.rgb+=vec3(.17,.21,.22)*water*step(.7,noise(local*85.));
   }
   diffuseColor.rgb*=.76+.24*smoothstep(.02,.37,wp.y);
   ${building?`if(f>5.5&&f<6.5)diffuseColor.rgb*=sidingTint;
   else if(f>4.5&&f<5.5)diffuseColor.rgb*=roofTint;
   if(burn.w>0.){
    float mottling=.28*noise(local*4.3)+.12*noise(local*24.)+.08*noise(local*161.);
    float ash=1.-smoothstep(.28,1.08,length(lp-burn.xyz)/burn.w+.24-mottling);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.011,.008)+diffuseColor.rgb*.092,ash*.93);
   }`:''}
  `).replace('#include <opaque_fragment>',`
    outgoingLight*=daylightAt(wp);
    if(survey>1.5&&mark<-.5)outgoingLight=mix(outgoingLight,vec3(.02,.8,.56),.65);
    else if(survey>0.5&&mark>0.5&&(survey>1.5||wp.y>1.104)){
      outgoingLight=mix(outgoingLight,vec3(1.,.184,.012),.38+.54*step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/10.)));
    }
    #include <opaque_fragment>
  `)
 }
 return mat
}
const load=async data=>data.startsWith('./')?(await loadAsset(new GLTFLoader(),data)).scene:(await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),x=>x.charCodeAt(0)).buffer,'')).scene
export async function makeScene(canvas,level,files,quality,scenery,gpu){
 const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 r.shadowMap.autoUpdate=false;r.shadowMap.type=T.BasicShadowMap
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.055,210)
 const [[lot,model,kit,room,dozer,crane,operator,neighbors,arcade],maps,depot,compact]=await Promise.all([
  Promise.all(files.map(load)),landscape(scene,scenery,level.environment,level.mapSeed,level.residential),level.contract?.yard||level.contract?.head?load(DEPOT):null,
  !level.contract||level.contract.vehicles.includes('loader')?load(LOADER):null])
 maps.wet={value:0}
 maps.clouds=cloudLayer(r,gpu?.device)
 const survey={value:0},grain=noiseMap(),mat=surface(survey,grain,maps)
 const drawScene=lighting(r,camera)
 scene.fog=new T.FogExp2(0xacbac3,.0066)
 const sun=new T.DirectionalLight(0xffdbab,3.72)
 sun.position.set(-4.6,13.4,-12.1);sun.target.position.set(7,0,1.5);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16,near:.5,far:56})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.014;sun.shadow.bias=-.00023;sun.shadow.radius=2.1
 const rim=new T.DirectionalLight(0xc8dfff,.36);rim.position.set(2,5,7)
 const hemi=new T.HemisphereLight(0xc3daff,0xc4a286,1.21)
 scene.add(sun,sun.target,rim,hemi)
 lot.updateMatrixWorld(true)
 const suburb=new T.Mesh(street(scene,neighbors,maps.plan,bake,maps),mat)
 suburb.receiveShadow=true;suburb.renderOrder=1;scene.add(suburb)
 const parcel=bake(lot.children.flatMap(g=>g.children))
 if(level.residential){
  // Remove the shared side fence from the fixed Sculta site mesh. Keep
  // the rear fence, survey stakes and foundation in the same draw call.
  const keep=[],p=parcel.attributes.position,indices=parcel.index.array
  const fence=i=>Math.abs(p.getZ(i)-13.3)<.18
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   if(!(fence(a)&&fence(b)&&fence(c)))keep.push(a,b,c)
  }
  parcel.setIndex(keep)
 }
 const lotMesh=new T.Mesh(parcel,mat)
 lotMesh.receiveShadow=lotMesh.castShadow=true;lotMesh.renderOrder=2;scene.add(lotMesh)
 const models=catalog(kit,room)
 const grass=lawnDetail(scene,rng)
 const equip=equipment(scene,camera,r,[model,dozer,crane,operator,arcade,compact],bake,maps,grain,depot,level.contract)
 const rows=Math.ceil((level.nodes.length+extraPieces)/256)
 const marks=new Float32Array(256*rows*4)
 const soot=new T.DataTexture(marks,256,rows,T.RGBAFormat,T.FloatType)
 soot.needsUpdate=true
 // Seeded architectural siding & roof color schemes so every building looks distinct!
 const palettes=[
  [[1,1,1],[1,1,1]],                    // Classic original
  [[1.12,.76,.64],[.82,.82,.86]],       // Barn red & slate
  [[.78,.94,1.08],[.76,.80,.86]],       // Coastal slate blue
  [[.86,1.04,.84],[.88,.84,.78]],       // Sage craftsman
  [[1.14,1.02,.76],[.98,.80,.66]],      // Warm ochre & terracotta
  [[.84,.86,.90],[.72,.74,.78]],        // Modern charcoal
  [[1.08,.96,.84],[.84,.72,.62]],       // Cedar & chestnut
  [[.96,.98,1.04],[.88,.76,.74]]        // Colonial birch & rose slate
 ]
 const pIdx=Math.abs(level.shiftSeed||0)%palettes.length
 const style={siding:new T.Color(...palettes[pIdx][0]),roof:new T.Color(...palettes[pIdx][1])}
 const building=house(scene,level,models,bake,(glass,part)=>surface(survey,grain,maps,glass,part,soot,style))
 const listen=listener(building)
 const climate=atmosphere(scene,building,camera,sun,rim,hemi,maps,level)
 const replay=collapseReplay()
 const movement=preferences().motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 let lastCount=0,rumble=0,trauma=0,shakeClock=0,fovKick=0,hitStop=0,lastUtilityFrame=null
 const tactical=gpu?.(building,canvas,level)
 const blast=bursts(scene,maps.plumes,rng,preferences().motion)
 const guide=cutGuide(),drawMarkers=markers()
 // Keep the heading visible through solid roofs on the WebGL survey.
 const headingPin=new T.Mesh(new T.ConeGeometry(.29,.87,4),new T.MeshBasicMaterial({color:0x68fff4,depthTest:false,depthWrite:false,transparent:true}))
 headingPin.renderOrder=9;headingPin.visible=false
 scene.add(headingPin)
 const updateTree=gardenTree(scene,level,models,bake,mat,maps,building)
 const box=new T.Box3(v(6,1.104,-5.85),v(17,1.104,9.8))
 const line=new T.Box3Helper(box,0x47fffc)
 line.material.depthTest=false;line.material.transparent=true;line.material.opacity=.91;line.renderOrder=5
 line.visible=false;scene.add(line)
 function scan(on){
  survey.value=on?(level.contract?.selective?2:1):0;line.visible=on&&!level.contract?.selective

 }
 const dust=document.createElement('canvas');dust.width=dust.height=96
 const ctx=dust.getContext('2d'),gradient=ctx.createRadialGradient(48,48,1,48,48,48)
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.36,'#ffffff83');gradient.addColorStop(1,'#ffffff00')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96)
 const tex=new T.CanvasTexture(dust)
 const utilView=utilitiesView(scene,level.utilities,tex,rng,movement)
 const shade=new T.Mesh(new T.PlaneGeometry(6.8,5.1),new T.MeshBasicMaterial({map:tex,color:0x261c14,transparent:true,opacity:.64,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;scene.add(shade)
 // Camera-facing dust shares one instanced draw, even during a roof collapse.
 const cloudGeo=new T.PlaneGeometry(1,1)
 const fade=new T.InstancedBufferAttribute(new Float32Array(72),1)
 cloudGeo.setAttribute('fade',fade)
 const fog=new T.MeshBasicMaterial({map:tex,color:0xffffff,transparent:true,depthWrite:false})
 fog.onBeforeCompile=s=>{
  s.vertexShader='attribute float fade;varying float alpha;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*instanceMatrix[0][0];
   gl_Position=projectionMatrix*mvPosition;
   alpha=fade;
  `)
  s.fragmentShader='varying float alpha;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=alpha;')
 }
 const clouds=new T.InstancedMesh(cloudGeo,fog,72)
 clouds.frustumCulled=false;clouds.count=0;scene.add(clouds)
 const motes=Array.from({length:72},()=>({p:v(),vel:v(),t:2,color:new T.Color(),size:v()}))
 const splinters=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({roughness:.8,flatShading:true}),196)
 splinters.frustumCulled=false;scene.add(splinters)
 const chips=Array.from({length:splinters.count},()=>({p:v(),vel:v(),t:2,color:new T.Color(),size:v()}))
 let ci=0,mi=0
 function apply(frame){
  const {m,data,fx,full,site,tick,utilities}=frame
  if(movement){
   const delta=frame.score.count-lastCount
   if(!full&&delta>=5){
    rumble=Math.max(rumble,Math.min(1,delta/30))
    trauma=Math.min(1,trauma+Math.min(.42,delta/52))
   }
   if(full){rumble=0;trauma=0;fovKick=0;hitStop=0}
   lastCount=frame.score.count
  }
  if(utilities)lastUtilityFrame=utilities
  utilView.apply(utilities,fx,full)
  effects(site,fx,full)
  equip.tokens(site?.tokens,tick)
  building.apply(data,full)
  if(!level.remote&&!level.contract?.yard)replay.push(frame,building.next)
  if(full||data.length||site?.changes?.length)shadowDirty=true
 }
 function effects(site,fx,full){
  if(full||site?.soot?.length){
   if(full)marks.fill(0)
   for(const [i,a] of site?.soot||[])marks.set(a.slice(0,4),i*4)
   soot.needsUpdate=true
  }
  if(full)blast.clear()
  if(fx.length){
   let count=0
   for(const e of fx)if(e[0]==='burst'||e[0]==='ublast')count++
   if(count)for(const [kind,x,y,z,power] of fx)if(kind==='burst'||kind==='ublast'){
    blast.erupt(x,y,z,power,tier.shadow===0,count)
    if(movement){
     const dist=Math.max(2,camera.position.distanceTo(v(x,y,z)))
     const amp=clamp(12/dist,.28,1)*(power>=3?1:.75)
     trauma=Math.min(1,trauma+.52*amp)
     fovKick=Math.min(7.5,fovKick+3.4*amp)
     if(power>=2)hitStop=Math.max(hitStop,power>=3?.052:.034)
    }
   }
   for(const e of fx){
    const [kind,x,y,z,power]=e
    if(kind==='land'){
     blast.land(x,y,z,power,tier.shadow===0)
     if(movement&&power>.55)trauma=Math.min(1,trauma+power*.18)
    }else if(kind==='slam'){
     blast.land(x,y,z,.9,tier.shadow===0)
     if(movement){
      trauma=Math.min(1,trauma+.48)
      fovKick=Math.min(6,fovKick+3.2)
      hitStop=Math.max(hitStop,.044)
     }
    }else if(kind==='snap'&&movement){
     trauma=Math.min(1,trauma+.14)
    }else if(e[5]==='break'&&movement){
     trauma=Math.min(1,trauma+.24)
     fovKick=Math.min(5,fovKick+1.6)
     hitStop=Math.max(hitStop,.024)
    }else if(kind==='uarc'&&movement){
     const d=camera.position.distanceTo(v(x,y,z))
     if(d<7)trauma=Math.min(1,trauma+.22*(1-d/7))
    }
   }
  }
  building.cut(site?.changes,full,site?.splits)
  if(full){
   scan(!!survey.value)
   motes.forEach(o=>o.t=2);chips.forEach(o=>o.t=2)
  }
  for(const [kind,x,y,z,power,mode,dx=0,dy=0,dz=0] of fx.slice(0,9)){
   if(['burst','ublast','land','uarc','uspark','ugas','uwater','uvalve','uflare','callout','slam'].includes(kind))continue
   const fiber=kind==='fiber'||kind==='batt',chalk=kind==='chalk'||kind==='gypsum'||kind==='mortar',glass=kind==='glass',stone=kind==='stone'||kind==='brick'||kind==='tile'||kind==='ceramic'
   const metal=kind==='metal'||kind==='hardware'||kind==='appliance'
   const color=chalk?0xf1e8d9:glass?0xaad5e5:metal?0x9ba3a8:stone?kind==='brick'||kind==='stone'?0xa35a43:0xe6dfd2:fiber?0xffb4a2:0xe6b779
   const o=motes[mi++%tier.dust]
   o.t=0;o.vel.set((rng()-.5)*.36-dx*.36,.22+rng()*.32,(rng()-.5)*.36-dz*.36)
   o.p.set(x,y,z);o.power=(mode?.25:.54)+power*.11
   o.color.setHex(chalk?0xf9f6ed:stone?0xd5b399:0xe6d6b8)
   o.density=mode==='bruise'?.032:glass||metal||fiber?.052:chalk?.52:mode?.22:.32
   if(kind==='strain'||kind==='snap'){
    o.vel.set((rng()-.5)*.2,kind==='snap'?.28:-.56,(rng()-.5)*.2);o.density=.32;o.power=.46
    if(kind==='strain')continue
   }
   const count=mode==='bruise'?2:mode==='grain'?10:mode==='chip'?8:kind==='snap'?10:fiber?(mode==='break'?20:5):mode?(mode==='cut'?6:mode==='break'||mode==='slam'||glass?28:metal?4:Math.round(5+6*power)):4
   for(let i=0;i<count;i++){
    const c=chips[ci++%chips.length],speed=mode?.59+.34*power:1.65
    const scale=(.004+rng()**2*.029)*(mode==='bruise'?.22:mode==='grain'?.59:mode==='chip'?.38:mode==='cut'?.31:mode==='hit'&&!glass?.5:1)
    c.t=0;c.p.set(x,y,z);c.vel.set((rng()-.5)*3*speed-dx*rng()*2,rng()*2.5*speed-dy,(rng()-.5)*3*speed-dz*rng()*2)
    c.color.setHex(color).multiplyScalar(.65+rng()*.62)
    c.size.set(scale*(chalk||stone?1:1.87),scale*(glass?.1:chalk?.39:.28),scale*(glass||chalk||stone?.86:.33))
    if(kind==='wood'){
     // Fibres pull out in long strips on failure. The saw sheds a finer,
     // downward stream that tracks the teeth through the groove.
     c.size.set(scale*(mode==='break'?3.2:1.95),scale*.14,scale*.27)
     if(mode==='cut')c.vel.y-=1.48
    }
    c.fiber=fiber
    if(fiber){c.vel.multiplyScalar(.44);c.size.set(scale*1.84,scale*.11,scale*.19)}
    c.turn=(rng()-.5)*27;c.hit=false
   }
  }
 }
 let tier,shadowDirty=true,lastShadow=-Infinity
 const auto=adaptive(()=>resize())
 function resize(q=quality){
  if(quality!==q)auto.reset(true)
  quality=q
  const name=q==='auto'?auto.tier:q
  tier=tiers[name]
  const budget=q==='auto'?auto.pixels:tier.pixels
  const ratio=Math.min(tier.scale,devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight)))
  r.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  grass.count=tier.grass;grass.visible=!!tier.grass&&level.environment!=='estate'
  maps.detail(name==='performance')
  if(sun.shadow.mapSize.x!==tier.shadow){
   sun.shadow.map?.dispose()
   sun.shadow.map=null
   sun.shadow.mapSize.set(tier.shadow,tier.shadow)
  }
  r.shadowMap.enabled=!!tier.shadow
  r.shadowMap.type=T.PCFShadowMap
  sun.shadow.bias=name==='high'?-.00023:-.00036
  sun.shadow.normalBias=name==='high'?.014:.028
  sun.castShadow=!!tier.shadow;shadowDirty=true;lastShadow=-Infinity
 }
 resize();window.addEventListener('resize',()=>resize())
 const point=v(),focus=v(),desired=v(),projected=v()
 let initial=true
 function draw(dt,m,view,stat,alpha){
  if(view.clip){
   const {edits,reset}=view.clip
   for(let i=0;i<edits.length;i++)effects(edits[i],edits[i].fx,reset&&i===0)
   building.replay(view.clip)
   equip.tokens(view.clip.a.tokens,view.seconds*60)
   shadowDirty=true
  }else building.blend(alpha)
  if(view.survey)drawMarkers(null,camera)
  if(tactical){
   const result=tactical(view,stat,m)
   if(result!==false)return result
  }
  const p=view.site?.p,fp=p&&!view.menu&&!view.survey&&(p.foot||view.mode===3)&&!stat.won
  headingPin.visible=!!view.survey&&!stat.won
  if(headingPin.visible){
   const here=p?.foot?p:m
   headingPin.position.set(here.x,here.y+1.8,here.z)
   headingPin.rotation.set(0,here.yaw??m.turn,-Math.PI/2,'YXZ')
  }
  // Brief render-only hit-stop on heavy impacts (decays in real time, never stalls physics!)
  const realDt=dt
  if(hitStop>0&&!view.survey&&!view.clip){
   hitStop=Math.max(0,hitStop-realDt)
   dt*=0.14
  }
  const baseFov=fp?(p.foot?perspective.walk:perspective.cab):44
  if(fovKick>0.01)fovKick*=Math.exp(-realDt*14)
  else fovKick=0
  const fov=baseFov+(movement&&!view.survey&&!view.menu?fovKick:0)
  if(Math.abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix()}
  const parked=level.contract?.vehicles.length!==0&&!(view.menu&&level.preview)
  shade.visible=parked
  const actor=view.clip?view.clip.pose??view.clip.a.player:!view.menu&&!stat.won?view.player??p:null
  equip.people(actor,view.site?.partner,fp,view.clean,view.seconds*1000,alpha)
  if(equip.fleet(parked?m:null,parked?view.site?.others||[]:[],fp&&!p.foot,view.menu,actor?!actor.foot:!p&&!view.menu,view.site?.partnerVehicle))shadowDirty=true
  shade.position.set(m.x,m.y+.038,m.z);shade.rotation.z=m.turn
  updateTree()
  let count=0
  for(const o of motes)if(o.t<1){
   o.t+=dt*.94;o.p.addScaledVector(o.vel,dt)
   const size=(.67+o.t*2.12)*o.power
   clouds.setMatrixAt(count,matrix.makeScale(size,size,1).setPosition(o.p))
   clouds.setColorAt(count,o.color)
   fade.setX(count++,o.density*Math.max(0,1-o.t)**1.41)
  }
  clouds.count=count
  if(count){clouds.instanceColor.needsUpdate=true;clouds.instanceMatrix.needsUpdate=true;fade.needsUpdate=true}
  let n=0
  for(const c of chips)if(c.t<1.05){
   c.t+=dt;c.vel.y-=dt*9.81
   if(c.fiber)c.vel.multiplyScalar(Math.exp(-dt*9.8))
   c.p.addScaledVector(c.vel,dt)
   const floor=c.p.x>7.67&&c.p.x<16.24&&c.p.z>-5.48&&c.p.z<9.09?.235:.026
   if(c.p.y<floor){
    c.p.y=floor
    if(!c.hit){c.vel.multiplyScalar(.36);c.vel.y*=-.72;c.hit=true;c.turn*=.4}
    else c.vel.setScalar(0)
   }
   splinters.setColorAt(n,c.color)
   splinters.setMatrixAt(n++,matrix.makeRotationZ(c.t*c.turn).multiply(spin.makeRotationY(c.t*13)).scale(c.size).setPosition(c.p))
  }
  splinters.count=n;splinters.instanceMatrix.needsUpdate=true
  if(n)splinters.instanceColor.needsUpdate=true
  const heading=m.turn+m.swing,derrick=m.vehicle==='crane',tractor=m.vehicle==='dozer'
  const wide=Math.max(1,1.6/camera.aspect)
  let yaw=heading+view.orbit,dist=view.dist*wide,elev=view.elev
  if(view.survey){
   point.set(9.4,.38,1.25);yaw=.1+view.orbit*.25;dist=level.highRise?47*wide:29*wide;elev=1.19
   if(level.contract?.selective&&!level.contract.vehicles.length){
    point.set(11.95,.6,1.8);dist=17*wide;elev=1.38
   }
  }else if(view.mode===1){
   const rig=attachments(m)
   point.copy(rig.wrist).lerp(rig.tip,.54);point.y=Math.max(.88,point.y)
   dist=clamp(view.dist*.58,4.2,16)*wide
  }else {
   point.set(m.x+3.92*Math.cos(heading),m.y+2.08,m.z-3.92*Math.sin(heading))
   if(derrick){point.y+=1.65;dist*=1.37}
   if(tractor){point.y+=.36;dist*=1.095}
   if(m.vehicle==='loader'){
    point.set(m.x+1.72*Math.cos(heading),m.y+1.41,m.z-1.72*Math.sin(heading))
    dist*=.73
   }
   if(view.mode===2){elev=1.02;yaw=heading+view.orbit-.56;dist*=1.29}
  }
  desired.set(-Math.cos(yaw)*Math.cos(elev),Math.sin(elev),Math.sin(yaw)*Math.cos(elev)).multiplyScalar(dist).add(point)
  if(view.clip){
   const k=view.clip.progress
   const size=level.highRise?31:level.preview?clamp(12-level.preview[0],9,21):18
   const y=level.highRise?10:level.preview?.[3]??2
   point.set(11.95,Math.max(.7,y*(1-k*.76)),1.8)
   if(view.angle==='crane'){
    point.set(11.95,y*.56,1.8)
    desired.set(-.14,1.54,-.61+.85*k).multiplyScalar(size*wide).add(point)
   }else if(view.angle==='street'){
    point.set(11.95,y*.86,1.8)
    desired.set(-1.41,.06,-.44).multiplyScalar(size*wide).add(point)
   }else if(view.angle==='detail'){
    const target=view.clip.focus
    if(target)point.fromArray(target)
    else point.set(8.7,1.51,1.8)
    desired.set(-6,.84,-2.75+k*4.2).multiplyScalar(wide).add(point)
   }else{
    const a=-.77+k*1.01
    desired.set(-Math.cos(a),.28+.36*k,Math.sin(a)).multiplyScalar(size*wide*(1.26-.23*k)).add(point)
   }
  }else if(stat.won&&level.preview){
   point.set(11.95,.28,1.8)
   desired.set(-Math.cos(yaw)*Math.cos(elev),Math.sin(elev),Math.sin(yaw)*Math.cos(elev)).multiplyScalar(dist).add(point)
  }else if(view.menu&&level.preview){
   const [x,y,z,h]=level.preview
   point.set(11.95,h,1.8+(level.offset||0));desired.set(x,y,z+(level.offset||0))
  }else if(view.menu&&p){
   point.set(1.8,1.43,-.33);desired.set(-12.38,7,-17.26).sub(point).multiplyScalar(wide).add(point)
  }else if(view.menu){
   point.set(5.2,derrick?3.64:tractor?.53:1,1.03);desired.set(-4.95,derrick?6.37:5.95,derrick?-15.15:tractor?-14.25:-12.7).sub(point).multiplyScalar(wide).add(point)
  }
  const s=initial||view.cut?1:1-Math.exp(-dt*11)
  initial=false;view.cut=false
  focus.lerp(point,s);camera.position.lerp(desired,s)
  camera.lookAt(focus)
  const now=performance.now()
  if(fp){
   if(!p.foot&&view.track){
    const rig=attachments(m)
    projected.copy(rig.tip).lerp(rig.wrist,m.vehicle==='dozer'?.75:.21)
   }
   equip.first(m,view.player??p,view,now,alpha,projected,dt)
  }
  if(rumble>.001&&!view.survey&&!stat.won){
   camera.rotateX(.008*rumble*Math.sin(now*.067))
   camera.rotateZ(.004*rumble*Math.cos(now*.041))
   rumble*=Math.exp(-realDt*5.7)
  }
  // Squirrel Eiserloh trauma^2 camera shake + subtle tool vibration & electric shock jolt!
  if(movement&&!view.survey&&!stat.won){
   if(trauma>0){
    trauma=Math.max(0,trauma-realDt*1.65)
    const sq=trauma*trauma
    shakeClock+=realDt*34
    camera.rotateX(sq*.034*Math.sin(shakeClock*1.7))
    camera.rotateY(sq*.022*Math.sin(shakeClock*2.3))
    camera.rotateZ(sq*.028*Math.sin(shakeClock*1.1))
   }
   if(fp&&p?.foot&&p.tool>0&&p.tool<4&&p.motor.load>.25){
    const vib=p.motor.load*p.motor.power*(p.tool===3?.0038:.0018)
    camera.rotateX(Math.sin(now*.09)*vib)
    camera.rotateZ(Math.cos(now*.11)*vib)
   }
   if(fp&&p?.foot&&p.shock>0){
    const s=p.shock/18
    camera.rotateZ(Math.sin(now*.14)*.055*s)
    camera.rotateX(Math.cos(now*.17)*.042*s)
   }
  }
  const flash=blast.draw(camera,dt,view.survey)
  utilView.draw(dt,camera,view.survey,view.seconds,tier.shadow===0)
  equip.flash(flash)
  if(!view.survey)drawMarkers(fp&&!view.clean?view.site:null,camera)
  guide(fp&&!view.clean&&p.foot?p.guide:null,camera)
  if(climate(view.seconds,view.weather,tier===tiers.performance,view.survey,fp&&!p.foot))shadowDirty=true
  if(tier.shadow&&shadowDirty&&now-lastShadow>=(quality==='high'?0:31)){
   r.shadowMap.needsUpdate=true;lastShadow=now;shadowDirty=false
  }
  drawScene(scene,quality==='high'?1:0,equip.finish)
  view.beacons=!view.menu&&!view.clean&&!stat.won?utilView.beacons(camera,p,view.survey):[]
  if(view.survey&&stat.top!=null){
   building.position(stat.top,projected);projected.y=stat.height;projected.project(camera)
   return [clamp((projected.x+1)*innerWidth/2,85,innerWidth-85),clamp((1-projected.y)*innerHeight/2,118,innerHeight-95)]
  }
 }
 return {draw,apply,scan,resize,r,auto,replay,xray(on){utilView.setXray(on)},pingUtilities(){utilView.ping()},listen:(time,cab)=>listen(camera.position,cab,time,maps.wet.value**2),restore(frame){equip.tokens(frame.site?.tokens,frame.tick);effects(replay.final(),[],true);building.replay(null);shadowDirty=true}}
}
