import * as T from 'three/webgpu'

// Map positions, pin height, inspection heading and framing height.
export const plots=[
 [0,11,3.6,.56,11], [0,0,4,-.55,13], [-12,0,4,.6,14], [12,0,5.5,.51,14],
 [0,-11,5.8,-.58,15], [12,-11,10.4,.6,18], [-12,11,2.6,.58,11], [12,11,3.6,-.52,11], [-12,-11,6,.66,13]
]
const chalk=0xfff2ce,steel=0x354957,glass=0x315568,wood=0xb07141,amber=0xffb627
const signs=[-1,1]
export function district(scene){
 const shapes=[new T.BoxGeometry(),new T.IcosahedronGeometry(.5,0),new T.CylinderGeometry(.5,.5,1,10),new T.ConeGeometry(.5,1,7)]
 const groups=shapes.map(()=>[])
 let X=0,Z=0
 const part=new T.Object3D()
 function box(x,y,z,w,h,d,c,rz=0,type=0,rx=0){
  part.position.set(x+X,y,z+Z);part.scale.set(w,h,d);part.rotation.set(rx,0,rz)
  part.updateMatrix()
  groups[type].push([part.matrix.clone(),c])
 }
 const sphere=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,0,1)
 // The drafting table and inlaid registration marks.
 box(0,-1.18,0,300,.2,300,0x172d39)
 for(let n=-48;n<=48;n+=2){
  const c=n%10===0?0x385360:0x263e4b
  box(n,-1.07,0,.024,.01,96,c);box(0,-1.07,n,96,.01,.024,c)
 }
 box(0,-.73,0,36.6,.56,33.6,0x425561)
 box(0,-.435,0,36.32,.09,33.32,0xd79442)
 box(0,-.305,0,36.25,.2,33.25,0x495360)
 for(const s of signs){
  for(const x of [6,17.48])for(let z=-16;z<=16;z+=1.5){
   if(Math.abs(Math.abs(z)-5.5)<1.2)continue
   box(x*s,-.194,z,.058,.012,.68,0xffd080)
  }
  for(const z of [5.5,16])for(let x=-17;x<=17;x+=1.5){
   if(Math.abs(Math.abs(x)-6)<1.45)continue
   box(x,-.194,z*s,.68,.012,.058,0xffd080)
  }
  for(const x of signs)for(const d of signs)for(let j=-3;j<=3;j++){
   box(6*x+j*.24,-.19,5.5*s+1.36*d,.115,.01,.46,0xd9dbc8)
  }
 }
 function tree(x,z,h,n){
  box(x,h*.29,z,.17,h*.58,.17,0x79553c,0,2)
  if(n%3===0){
   box(x,h*.55,z,h*.63,h*.72,h*.63,0x235e53,0,3)
   box(x,h*.79,z,h*.52,h*.65,h*.52,0x397965,0,3)
  }else{
   const green=n%4===1
   sphere(x,h*.7,z,h*.72,h*.86,h*.72,green?0xd67036:0x598c49)
   sphere(x+.22,h*.86,z-.08,h*.56,h*.58,h*.56,green?0xffad40:0x8cb953)
   sphere(x-.35,h*.65,z+.21,h*.46,h*.57,h*.48,green?0xed8f27:0x6ca03e)
  }
 }
 function van(x,z,c){
  for(const s of signs)for(const a of signs)box(x+.39*s,.03,z+a*.56,.19,.32,.32,0x20323b,0,2,Math.PI/2)
  box(x,.21,z,.92,.4,1.98,c)
  box(x,.51,z-.15,.81,.34,1.17,glass)
  box(x,.7,z-.15,.85,.085,1.06,c)
  for(const s of signs)box(x+.29*s,.27,z+1,.2,.1,.043,chalk)
 }
 // A tracked excavator parked on the verge of the starter lot.
 function excavator(x,z){
  for(const s of signs){
   box(x+.49*s,.2,z,.32,.42,2.06,steel)
   for(let j=-4;j<=4;j++)box(x+.49*s,.42,z+.226*j,.33,.055,.09,0x63727a)
  }
  box(x,.5,z,1.05,.24,1.64,steel)
  box(x,.79,z-.1,1.44,.45,1.58,amber)
  box(x,1.08,z-.61,1.44,.25,.59,amber)
  box(x+.29,1.35,z+.18,.71,.82,.92,glass)
  box(x+.29,1.79,z+.18,.81,.09,1.02,amber)
  for(const s of signs)for(const t of signs)box(x+.29+.34*s,1.35,z+.18+.44*t,.07,.83,.07,steel)
  const boom=(y1,z1,y2,z2,size,c)=>{
   box(x-.32,(y1+y2)/2,z+(z1+z2)/2,size,Math.hypot(y2-y1,z2-z1),size,c,0,0,Math.atan2(z2-z1,y2-y1))
  }
  boom(.91,.47,2.08,1.06,.28,amber)
  boom(2.03,1,2.32,1.87,.25,amber)
  boom(2.42,1.87,.56,2.16,.21,amber)
  boom(.9,.77,1.99,1.22,.088,steel)
  boom(2.35,2.04,1.07,2.26,.09,steel)
  box(x-.32,.41,z+2.15,.72,.6,.65,steel,0,0,.33)
  for(let j=-1;j<=1;j++)box(x-.32+j*.25,.105,z+1.88,.092,.14,.4,steel)
 }
 function cottage(i){
  const w=[3.8,5.3,6.6,5][i],h=[2.26,2.45,2.32,4.1][i],d=i===0?3.7:4.6
  const col=[0xbe4430,0x668aa5,0x79a896,0xe1ac65][i],roof=i===2?0xa84f35:0x354454
  box(0,h/2,0,w,h,d,col)
  for(let j=1;j<20;j++){
   const y=j*.19
   if(y<h)box(0,y,0,w+.036,.026,d+.032,col)
  }
  for(const s of signs){
   for(const a of signs)box(w/2*s,h/2,d/2*a,.15,h,.15,chalk)
   box(w/2*s,1.43,0,.12,1.22,1.48,chalk)
   for(const a of signs)box(w/2*s,1.43,.325*a,.14,.96,.57,glass)
   box(0,h-.04,d/2*s,w+.2,.13,.16,chalk)
  }
  const inset=d/2,door=i===1?3.42:i===0?1.69:1.04
  box(0,1.04,inset,door+.2,2.08,.19,chalk)
  box(0,.969,inset+.11,door,1.94,.08,i===1?0xb7c6c6:i===0?0x922522:0x235461)
  if(i===1){
   for(let j=1;j<=5;j++)box(0,j*.32,inset+.17,door,.04,.06,steel)
   for(let j=-2;j<=2;j++)box(j*.64,1.43,inset+.17,.54,.22,.08,glass)
  }else if(!i){
   for(const s of signs){
    box(0,1,inset+.19,2.45,.095,.05,chalk,s*.83)
    box(0,1+s*.91,inset+.18,door,.1,.06,chalk)
   }
  }else{
   box(0,.12,inset+.52,1.86,.24,.94,0xb8af98)
   box(0,2.1,inset+.46,2.1,.16,1.13,roof)
   for(const s of signs){
    box(s*.86,1.12,inset+.81,.1,1.86,.1,chalk)
    for(let f=0;f<=(i===3?1:0);f++){
     const x=w*.303*s,y=1.29+f*1.89
     box(x,y,inset,1.25,1.16,.15,chalk)
     for(const a of signs)box(x+a*.274,y,inset+.09,.48,.94,.1,glass)
    }
   }
   box(w*.28,h+.55,-.58,.67,2,.75,0xb15235)
   box(w*.28,h+1.55,-.58,.81,.14,.88,chalk)
  }
  // Gable siding, fascia, standing seams and ridge cap.
  const rise=.38,angle=Math.atan(rise),len=(w/2+.25)*Math.hypot(1,rise)
  for(let k=0;k<13;k++)box(0,h+(k+.5)*w*rise/26,0,w*(1-k/13),w*rise/26,d,col)
  for(const s of signs){
   const x=s*(w/2+.25)/2,y=h+.13+(w/4-.125)*rise
   box(x,y,0,len,.21,d+.52,roof,-s*angle)
   for(const a of signs)box(x,y,a*(d/2+.26),len,.2,.09,chalk,-s*angle)
   for(let z=-d/2;z<=d/2;z+=.38)box(x,y+.129,z,len,.05,.047,roof,-s*angle)
  }
  box(0,h+.26+w*rise/2,0,.21,.14,d+.54,roof)
 }
 for(const [i,[x,z]] of plots.entries()){
  X=x;Z=z
  const city=i===4||i===5||i===8
  box(0,-.139,0,9.98,.16,8.96,0xc5bfa9)
  box(0,-.04,0,9,.08,8,city?0x9ea7a5:i%2?0x8ca55c:0x93ae65)
  box(0,.017,2.81,i===1?3.7:1.46,.04,3.28,0xdacdb1)
  for(let j=-4;j<=4;j++)box(j,-.047,4.24,.025,.017,.44,0x737f7e)
  for(const s of signs){
   tree(s*3.76,-2.76,2.48+((i+2*s+4)%3)*.54,i+s+2)
   if(!city){
    for(let j=-7;j<=7;j++)box(j*.55,.46,-3.74,.29,.9,.1,0xd9b17c)
    box(0,.49,-3.76,8.45,.19,.14,wood)
   }
   for(let j=0;j<4;j++)sphere(s*(2.23+.45*j),.27,3.29,.74,.69,.73,j%2?0x517b3e:0x668e40)
  }
  if(i<4)cottage(i)
  else if(i<6){
   const w=i===4?6:4.1,floors=i===4?3:8,h=i===4?1.59:1.16
   for(let f=0;f<floors;f++){
    const y=f*h
    box(0,y+h*.49,0,w,h,4.28,f%2?0x386478:0x457586)
    box(0,y+h,0,w+.27,.24,4.55,i===4?0xe2b376:0xd1dbd5)
    for(const s of signs)for(let j=-2;j<=2;j++){
     box(w*j*.238,y+h/2,s*2.14,.102,h,.18,chalk)
     box(s*w/2,y+h/2,j,.14,h,.092,chalk)
    }
   }
   for(const s of signs){
    box(.67*s,floors*h+.39,-.58,1.08,.6,1.25,0x919e9d)
    box(.67*s,floors*h+.71,-.58,.7,.1,.7,steel,0,2)
   }
   box(0,1.29,2.53,2.95,.18,1.21,amber)
  }else if(i===8){
   for(let j=0;j<22;j++){
    const w=2.01-j*.034
    box(0,j*.246+.113,0,w,.24,w,j%3?0xb45437:0xca6745)
   }
   box(0,5.46,0,1.58,.2,1.58,chalk)
   box(0,5.58,0,.88,.06,.88,steel)
   for(const s of signs)for(let j=0;j<4;j++)box(s*2.45,.14+j*.27,1,.99,.24,1.23,j%2?wood:0xc79055)
  }else{
   const c=i===6?wood:chalk
   for(const s of signs){
    for(const a of signs)box(1.89*s,1.22,2.19*a,.19,2.44,.19,c)
    box(0,2.29,2.19*s,4.5,.23,.21,c)
    box(1.89*s,2.29,0,.2,.23,4.9,c)
    if(i===7){
     box(s*1.87,1.08,0,.07,2.18,4.38,0x58949c)
     box(0,1.08,2.17*s,3.78,2.18,.07,0x85c7ca)
     box(.99*s,2.79,0,2.27,.1,4.56,0x79b9ca,-s*.4)
     for(let j=-3;j<=3;j++){
      box(1.89*s,1.14,j*.63,.11,2.28,.08,c)
      box(j*.54,1.14,2.19*s,.08,2.28,.11,c)
      box(.99*s,2.86,j*.73,2.26,.08,.073,c,-s*.4)
     }
    }
   }
   if(i===6)for(let j=-5;j<=5;j++)box(0,2.48,j*.45,4.53,.18,.18,0xd59550)
  }
  if(!i)excavator(3.2,-.49)
  if(i%2)van(-3.75,1.04,i===3?0x9c332c:amber)
  else tree(-3.82,1.13,2.42,i)
  box(4.56,1.22,3.62,.076,2.6,.076,steel)
  box(4.31,2.47,3.62,.63,.14,.22,steel)
  box(4.16,2.39,3.62,.3,.055,.21,chalk)
  for(let j=0;j<3;j++){
   const x=3.22+j*.46
   box(x,.01,4.21,.27,.1,.27,steel)
   box(x,.24,4.21,.24,.43,.24,0xfe7029,0,3)
   box(x,.22,4.21,.15,.08,.15,chalk,0,2)
  }
 }
 const mat=new T.MeshLambertMaterial()
 groups.forEach((list,i)=>{
  const mesh=new T.InstancedMesh(shapes[i],mat,list.length)
  list.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,new T.Color(c))})
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 })
 const marker=new T.Group()
 const edge=new T.MeshBasicMaterial({color:0xffc542})
 for(const side of signs)for(const k of signs){
  const strip=new T.Mesh(shapes[0],edge)
  strip.scale.set(side===1?10:.15,.06,side===1?.15:9)
  strip.position.set(side===1?0:k*4.92,.025,side===1?k*4.43:0)
  marker.add(strip)
 }
 scene.add(marker)
 return marker
}
