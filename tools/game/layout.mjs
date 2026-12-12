import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import spec from '../../assets/kit.json' with {type:'json'}
import {response} from '../../research/bay.mjs'
import {catalog} from './models.mjs'
const get=async name=>(await new GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('assets/'+name+'.glb')).buffer,'')).scene
const models=catalog(await get('kit'),await get('interior'))
const picking={},nodes=[],index={},rests=[],base=.204,half=Math.PI/2
const dens={brick:1020,ceramic:137,appliance:96,loose:140,chair:38}
let count=0
const additions=[]
const later=(...args)=>additions.push(args)
const vec=(...p)=>new T.Vector3(...p)
function add(id,model,[x,z,yaw=0,h=base],links=[],type){
 const [kind,,tilt]=spec[model]||[type,[],0]
 if(!kind||index[id]!=null||!models[model])throw Error(id+' '+model)
 const bounds=new T.Box3(),rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'))
 for(const mesh of models[model]){
  const a=mesh.geometry.attributes.position
  for(let i=0;i<a.count;i++)bounds.expandByPoint(vec().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).applyAxisAngle(vec(1,0,0),-tilt))
  count++
 }
 const pos=bounds.getCenter(vec()),size=bounds.getSize(vec())
 // Retain one indexed triangle soup per distinct Sculta template. Only
 // hand tools use this narrow phase, after the oriented bounds test.
 if(!picking[model]&&(model==='maple'||models[model].length>1||['glass','osb','stud','gypsum'].includes(kind))){
  const vertices=[],faces=[]
  for(const mesh of models[model]){
   const g=mesh.geometry,offset=vertices.length/3
   const unique=new Map(),remap=[]
   for(let j=0;j<g.attributes.position.count;j++){
    const a=vec().fromBufferAttribute(g.attributes.position,j).applyMatrix4(mesh.matrixWorld).applyAxisAngle(vec(1,0,0),-tilt).sub(pos)
    const key=a.toArray().map(n=>n.toFixed(5)).join(',')
    if(!unique.has(key)){unique.set(key,offset+unique.size);vertices.push(...a.toArray())}
    remap.push(unique.get(key))
   }
   for(const n of g.index.array)faces.push(remap[n])
  }
  picking[model]={vertices,faces}
 }
 const local=pos.toArray()
 const p=pos.applyQuaternion(rot).add(vec(x,h,z)).toArray()
 const s=size.toArray()
 const volume=s.reduce((a,b)=>a*b,1)
 // Gypsum sheets and the insulation resting above them have separate mass.
 const mass=model==='door_leaf0'?24:model.startsWith('inset')?5:model.startsWith('course')?2.32:model.startsWith('ceiling')?volume*710:Math.min(kind==='brick'?122:85,Math.max(.16,volume*(dens[kind]??response[kind][2])*({rafter:.17,timber:.29,siding:.48,deck:.56,gypsum:.58,sash:.32,cabinet:.12,trim:.65,wrap:.17}[kind]??1)))
 index[id]=nodes.length
 const fitting=model==='door_leaf0'?{type:'swing',edge:-.516,offset:-.003,hinges:[.24,1.08,1.93],latch:[.399,.957]}:undefined
 nodes.push({id,model,kind,links,p,s,q:rot.toArray(),mass,local,tilt,fitting})
 return id
}
function wall(code,style,site){
 for(const [key,[,links]] of Object.entries(spec)){
  if(!key.startsWith(style+'_'))continue
  const id=code+key.slice(style.length+1),anchors=links.map(k=>code+k)
  if(!key.includes('_ins')){add(id,key,site,anchors);continue}
  // Each friction-fit batt depends only on the studs bounding its bay.
  const [x,z,r]=site
  for(const side of [0,-1,1]){
   const offset=side*.384
   const adjacent=anchors.length===4?anchors.slice(side+1,side+3):anchors
   const place=side?later:add
   place(side?id+'_'+side:id,key,[x+offset*Math.cos(r),z-offset*Math.sin(r),r],adjacent)
  }
 }
 if(style==='window'){
  for(const side of [-1,1]){
   const [x,z,r]=site
   add(code+'shade'+side,'shutter',[x+.707*Math.cos(r)*side,z-.707*Math.sin(r)*side,r],[code+'jamb'+(side>0?1:0)])
  }
 }
}
for(let j=0;j<12;j++){
 const z=-4.8+1.2*j
 for(const side of ['F','R']){
  const front=side==='F',code=side+j+'_',x=front?7.8:16.1,yaw=front?-half:half,site=[x,z,yaw]
  wall(code,front&&j===8?'door':(front?[1,4,6,10]:[2,5,9]).includes(j)?'window':'solid',site)
  if(j===0||j===11){
   const edge=[x,z+(j?.535:-.535),yaw]
   add(code+'corner','edge',edge,[code+'s02',code+'s32'])
   add(code+'drain','valley',edge,[code+'corner',code+'gutter'])
  }
  // Joist and rafter seats can bridge a failed support until their neighbours overload.
  const seats=[j,j-1,j+1].filter(i=>i>=0&&i<12).map(i=>side+i+'_cap')
  const bearing=add(code+'rafter2','rafter2',site,seats)
  rests.push(bearing)
  for(let k=2;k>=0;k--){
   const r=code+'rafter'+k,b=code+'joist'+k
   if(code==='F9_'&&k<2){
    // Separate headers on both sides leave the shaft open to the sky.
    if(k)add(r,'rafter1',site,[bearing])
    for(const tag of ['A','B']){
     const put=tag==='A'?add:later,suffix=tag==='A'?'':'B'
     if(!k)put(r+suffix,'rail'+tag,site,[code+'rafter1'])
     put(b+suffix,'tie'+k+tag,site,[k?bearing:code+'joist1'+suffix])
     put(code+'ceiling'+k+suffix,'soffit'+k+tag,site,[b+suffix])
    }
    later(code+'fill'+k,'infill'+k,site,[b,b+'B'])
    later(code+'loft'+k,'padding'+k,site,[code+'fill'+k])
    if(!k){
     add(code+'deck00','deck00',site,[r,r+'B'])
     add(code+'deck01','roofSideA',site,[r])
     later(code+'deck01B','roofSideB',site,[r+'B'])
     for(const tag of ['A','B'])later(code+'flash'+tag,'flashing'+tag,site,[r,r+'B'])
     continue
    }
    for(let a=0;a<2;a++)add(code+'deck1'+a,'deck1'+a,site,[r])
    continue
   }
   if(k<2)add(r,'rafter'+k,site,[code+'rafter'+(k+1)])
   add(b,'joist'+k,site,[k===2?bearing:code+'joist'+(k+1)])
   add(code+'ceiling'+k,'ceiling'+k,site,[b])
   later(code+'loft'+k,'loft'+k,site,[code+'ceiling'+k])
   for(let a=0;a<2;a++)add(code+'deck'+k+a,'deck'+k+a,site,[r])
  }
  add(code+'web',code==='F9_'?'braceA':'web',site,[code+'rafter0',code+'joist0'])
  if(code==='F9_')later(code+'webB','braceB',site,[code+'rafter0B',code+'joist0B'])
  add(code+'gutter','gutter',site,[bearing])
  if(front)add(code+'ridge','ridge',site,[code+'rafter0','R'+j+'_rafter0'])
  if(front&&j>=7&&j<=9){
   const links=[code+'cap']
   if(j!==8){
    const foot=add(code+'post','plinth',site)
    links.push(add(code+'column','pillar',site,[foot]))
   }
   add(code+'awning','porch',site,links)
  }
 }
}
for(const [key,z,yaw] of [['L',-5.34,Math.PI],['B',8.94,0]]){
 const site=[11.95,z,yaw]
 for(let i=0;i<7;i++){
  const code=key+i+'_'
  wall(code,(i===1&&key==='B')||i===5?'window':'solid',[11.95+Math.cos(yaw)*(i-3)*1.2,z,yaw])
  add(code+'peak','gable'+i,site,[code+'cap'])
  if(i===3)add(key+'vent','vent',site,[code+'peak'])
 }
 for(const s of [-1,1])for(let i=0;i<3;i++)add(key+s+'rake'+i,'barge'+(1+s)+i,site,[key+(3+s*(i+1))+'_peak'])
}
// Alternate which pair of faces runs through the corners. Each half of
// the bed bears on a different brick below, including at the returns.
let bed=new Map()
for(let row=0;row<64;row++){
 const next=new Map()
 function lay(x,z,alongZ){
  const cells=[x*6+z,(x+Number(!alongZ))*6+z+Number(alongZ)]
  const anchors=row?[...new Set(cells.map(k=>bed.get(k)))]:[]
  const first=!next.size&&row%4===0
  const id=first?'stack'+(row/4):'clay'+row+'_'+next.size/2
  const tone=Math.floor((Math.sin(row*15+next.size*31)*4317%1+1)*2)
  const px=10.79+(x-2.5+(alongZ?0:.5))*.1016,pz=6+(z-2.5+(alongZ?.5:0))*.1016
  const end=alongZ?z:x,corner=end===0||end===4
  const rotation=(alongZ?half:0)+(end===(alongZ?0:4)?Math.PI:0)
  const place=first?add:later
  place(id,'course'+tone+(corner?'end':''),[px,pz,rotation,base+.016+.076*row],anchors)
  for(const k of cells)next.set(k,id)
 }
 for(const k of [0,5]){
  for(let i=0;i<6;i+=2)row%2?lay(k,i,true):lay(i,k,false)
  for(let i=1;i<5;i+=2)row%2?lay(i,k,false):lay(k,i,true)
 }
 bed=next
}
add('flue','chimney',[10.79,6,0,base+.016+4.864],[...new Set(bed.values())])
// Living and kitchen zone faces a partition backing the two rear rooms.
for(let i=0;i<7;i++)if(i!==1)wall('I'+i+'_','inner',[8.35+1.2*i,2.9,0])
for(let i=0;i<5;i++)if(i!==1)wall('P'+i+'_','inner',[12.92,3.51+1.2*i,half])
for(let i=0;i<7;i++)for(let j=0;j<12;j++)add('finish'+i+'_'+j,i>=4&&j>=7?'tiles':'floor',[8.35+1.2*i,-4.8+j*1.2])
for(const [name,x,z,a] of [['bed',9.44,7.65,Math.PI],['dresser',12.48,7.66,-half],['tub',15.46,7.54,0],['wc',13.75,8.44,Math.PI],['vanity',15.69,4.61,-half],['mirror',15.994,4.61,-half],['console',15.64,-.13,-half]]){
 add(name,name,[x,z,a,.221],name==='mirror'?['R8_s02']:[])
}
add('tv','screen',[15.64,-.13,-half,.552],['console'])
add('bedding','mattress',[9.44,7.65,Math.PI,.221],['bed'])
for(let i of [-1,1])add('pillow'+i,'pillow',[9.44+.39*i,7.65,Math.PI,.221],['bedding'])
for(const name of Object.keys(models)){
 if(!name.startsWith('room'))continue
 const i=+name.slice(4)
 let links=[],kind='cabinet'
 const site=[8.5,2.21,0,.221]
 if(i>=382&&i<=590)site[1]=-1.14
 if(i===249)kind='chair'
 if(i>=256&&i<=266){kind='batt';links=['room249']}
 if(i===272||i>=375&&i<382||i>=636){
  kind='loose'
  if(i>=375&&i<382)links=['room369']
  if(i>=636)links=i>=646?['room544']:['room591']
  if(i>=646)site[1]=-1.14
 }
 if(i===382||i>=549&&i<=564||i===581){
  kind=i===382?'ceramic':'cabinet'
  links=['L2_s02','L2_s32']
  if(i===382)links.push('L1_s32')
 }
 if(i===544)links=['room516','room523','room530']
 if(i===546)links=['room544']
 if(i===545)links=['room537']
 if(i===565||i===583)kind='appliance'
 if(i===584||i===586){links=['room583'];kind='trim'}
 if(i>=591&&i<=635)kind='chair'
 add(name,name,site,links,kind)
}
// Append new parts to keep indices in existing checkpoints stable.
for(let i=0;i<2;i++){
 add('F8_inset'+i,'inset'+i,[7.8,4.8,-half],['F8_leaf0'])
 nodes.at(-1).material='panel'
}
for(const args of additions)add(...args)
add('yardMaple','maple',[13.12,-8.46,0,0])
Object.assign(nodes.at(-1),{tree:true,grainAxis:1,mass:415})
for(const u of nodes){
 if(u.model.startsWith('course'))u.material='masonry'
 if(u.model.startsWith('loft')||u.model.startsWith('padding')||u.model.includes('_ins'))u.material='batt'
}
for(const u of nodes)u.links=u.links.map(k=>{if(index[k]==null)throw Error('Missing '+k);return index[k]})
const doc={picking,nodes,rests:rests.map(k=>index[k]),count}
console.log(count,'meshes',nodes.length,'bodies',nodes.reduce((n,u)=>n+u.links.length,0),'links')
fs.writeFileSync('assets/level.json',JSON.stringify(doc,(_,x)=>typeof x==='number'?+x.toFixed(6):x))

// Only export one instance of each additional career module. The browser
// assembles the selected contract, keeping all other sites out of the solver.
const modules={},modulePicking={}
for(const name of Object.keys(spec).slice(Object.keys(spec).indexOf('hutPost'))){
 add('module_'+name,name,[0,0,0,0])
 modules[name]=nodes.at(-1)
 if(picking[name])modulePicking[name]=picking[name]
}
fs.writeFileSync('assets/modules.json',JSON.stringify({modules,picking:modulePicking},(_,x)=>typeof x==='number'?+x.toFixed(6):x))
