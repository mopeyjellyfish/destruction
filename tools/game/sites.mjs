import {Vector3,Quaternion,Euler} from 'three'
import {heightAt,maple,sitePoint} from './lots.mjs'
import {brickGarage} from './lockup.mjs'
import {remodel} from './ranch.mjs'
import {generateUtilities} from './utilities.mjs'
import extra from '../../assets/modules.json' with {type:'json'}
const half=Math.PI/2,base=.204,cx=11.95,cz=1.8
// Blockout and bearing IDs are shared between rendering, hand tools and
// both contact solvers. Every node uses a real, centred Sculta mesh.
export function assemble(source,id,layout={}){
 const generated=layout.seed!==undefined
 if(!id||id==='bungalow'&&!generated){
  const utilities=generateUtilities('bungalow',source,layout,false)
  return {...source,utilities}
 }
 const home=id==='house'||id==='bungalow'
 const {nodes,rests}=!home?{nodes:[],rests:[]}:generated?remodel(source,layout):
  {nodes:structuredClone(source.nodes),rests:source.rests.slice()}
 const picking={...extra.picking,...source.picking}
 const modules=extra.modules
 function place(model,x,y,z,yaw,links=[],fields={}){
  const tpl=modules[model],q=new Quaternion().setFromEuler(new Euler(tpl.tilt,yaw,0,'YXZ'))
  const p=new Vector3(...tpl.local).applyQuaternion(q).add(new Vector3(x,y,z)).toArray()
  const i=nodes.length
  nodes.push({...tpl,id:model+i,p,q:q.toArray(),links,...fields})
  return i
 }
 const support=[],rooms=[]
 // Append fixtures after the original shell and tree. A bay has a pier
 // through its centre, so furnish the strips on either side of it.
 function furnish({x,z,a,y,b,f,deck,floor,space}){
  const feet=f?[floor]:[]
  const fit=(model,mass,dx,dz,yaw,links=feet,h=0)=>
   place(model,a+dx,y+h,b+dz,yaw,links,{mass,storey:f})
  const side=x||1,heading=-side*half
  // The ceiling light drops with the slab above, not the floor below.
  if(x===0&&Math.abs(z)<=1)fit('pendant',5,.56,0,half,[deck],2.84)
  if(Math.abs(z)>1||!space)return
  if(!f&&layout.shape==='market'){
   if(x)fit('stall',55,0,1.05,heading)
   return
  }
  if(!x){
   if(layout.shape==='spire'&&f>=6&&z)fit('loungeSeat',39,0,1.05,heading)
   return
  }
  if(layout.shape==='court'||layout.shape==='arcade'&&!f){
   if(z)fit('loungeSeat',39,0,1.05,heading)
   return
  }
  if(x===(f%2?1:-1)){
   if(z&&!f)fit('archive',68,0,1.05,heading)
   else if(z&&f&&z===(f%2?1:-1))fit('loungeSeat',39,0,1.05,heading)
   return
  }
  if(f&&z===0)return
  const desk=fit('workDesk',34,0,1.05,heading)
  fit('desktopLCD',5.8,.139*side,1.05,heading,[desk],.751)
  if(f||z)fit('taskChair',13,-.744*side,1.05,heading+Math.PI)
 }
 if(id==='lockup'){
  brickGarage(source,nodes,picking,place,layout,cx,base,cz)
 }else if(id==='twins'){
  // Each shed has its own load path. Keep a single garden and tree.
  for(const shift of [-3.1,3.1]){
   const shed=assemble(source,'shed',generated?{length:shift<0?layout.length:layout.second,window:0}:{})
   const offset=nodes.length
   for(const n of shed.nodes)if(!n.tree){
    const [x,y,z]=n.p
    nodes.push({...n,id:'lot'+offset+'_'+n.id,p:[x,y,z+shift],links:n.links.map(k=>k+offset)})
   }
   support.push(shed.bearings[0].map(k=>k+offset))
  }
 }else if(id==='screens'){
  // Two staggered runs of timber-framed windbreaks, open on both sides.
  for(const side of [-1,1]){
   const x=cx+side*1.35,z=cz+side*1.5,posts=[]
   const bays=layout.bays??4
   for(let i=0;i<=bays;i++)posts.push(place('hutPost',x,base,z+(i-bays/2)*1.2,0,[],{post:true,mass:19}))
   support.push(posts)
   for(let i=0;i<bays;i++){
    const center=z+(i-(bays-1)/2)*1.2,pins=posts.slice(i,i+2)
    place('hutCap',x,base+2.4,center,half,pins)
    place('bayPanel',x,base,center,half,pins)
    for(let k=0;k<4;k++){
     const y=base+.8+.4*k
     const frame=place('sideFrame',x,y,center,half,pins)
     place('sideGlass',x,y,center,half,[frame],{mass:6})
    }
   }
  }
 }else if(id==='stack'){
  const remap=new Map(),top=[],courses=layout.courses??64
  source.nodes.forEach((node,i)=>{
   const row=Math.round((node.p[1]-.258)/.076)
   if(node.material==='masonry'&&row<courses||node.id==='flue'){
    if(row===courses-1&&node.material==='masonry')top.push(nodes.length)
    remap.set(i,nodes.length);nodes.push({...node})
   }
  })
  for(const n of nodes){
   if(n.id==='flue'&&generated){
    n.p=[n.p[0],n.p[1]-(64-courses)*.076,n.p[2]]
    n.links=top
   }else n.links=n.links.map(i=>remap.get(i))
  }
 }else if(id==='glasshouse'||id==='pergola'){
  const glass=id==='glasshouse',bays=generated&&!glass?layout.bays:glass?3:4,w=.6*bays,length=generated&&glass?layout.length:3,d=.6*length
  for(const s of [-1,1])for(const side of [-1,1])
   support.push(place('hutPost',cx+d*s,base,cz+w*side,0,[],{post:true,mass:19}))
  const pin=(x,z)=>support[(x>0?2:0)+(z>0?1:0)]
  for(const s of [-1,1]){
   const wall=(x,z,a)=>{
    const links=[pin(x,z)]
    place('hutCap',cx+x,base+2.4,cz+z,a,links)
    if(!glass)return
    place('bayPanel',cx+x,base,cz+z,a,links)
    for(let h=0;h<4;h++){
     const y=base+.8+.4*h
     place('sideFrame',cx+x,y,cz+z,a,links)
     place('sideGlass',cx+x,y,cz+z,a,links,{mass:6})
    }
   }
   for(let i=0;i<length;i++)wall((i-(length-1)/2)*1.2,s*w,s<0?Math.PI:0)
   for(let i=0;i<bays;i++)wall(d*s,(i-(bays-1)/2)*1.2,s*half)
  }
  if(glass){
   for(const s of [-1,1])for(let j=0;j<length;j++){
    const x=(j-(length-1)/2)*1.2
    place('hutRoof',cx+x,base+3.138,cz,s>0?0:Math.PI,[pin(x,s)])
   }
  }else{
   for(let row=-bays;row<=bays;row++){
    for(let n=-1;n<=1;n++)place('hutCap',cx+n*1.2,base+2.55,cz+row*(generated?.6-.32/bays:.52),0,[pin(n,row)])
   }
  }
 }else if(id==='warehouse'||id==='barn'){
  const barn=id==='barn',type=barn?'hay':'mill'
  // End walls have a 4.8 m opening with a jamb on either side.
  // The two long elevations carry opposing halves of each roof bay.
  const ends=[[],[]]
  for(const side of [-1,1]){
   const posts=[],z=cz+4.58*side,yaw=side>0?0:Math.PI
   for(let i=0;i<=3;i++){
    const pin=place(type+'Column',cx+2.24*(i-1.5),base,z,0,[],{mass:barn?106:226,post:true})
    posts.push(pin)
    if(i===0||i===3)ends[i/3].push(pin)
   }
   support.push(...posts)
   for(let i=0;i<3;i++){
    const x=cx+(i-1)*2.4,pair=posts.slice(i,i+2)
    place(type+'Pitch',x,base+5.4,cz,yaw,pair,{mass:barn?130:162})
    for(let row=0;row<4;row++){
     const at=cz+side*4.8
     if(row===2&&i===1){
      for(const offset of [-.6,.6])for(const h of [2,2.48]){
       place('bayFrame',x+offset,base+h,at,yaw,pair)
       place('bayGlass',x+offset,base+h,at,yaw,pair,{mass:7})
      }
     }else place(type+'Sheet',x,base+row,at,yaw,pair,{mass:barn?29:21})
    }
   }
  }
  for(const side of [-1,1]){
   const x=cx+3.6*side,yaw=side*half,pins=ends[side>0?1:0]
   for(const s of [-1,1]){
    const jamb=place(type+'Column',x-.24*side,base,cz+2.4*s,0,[],{mass:barn?106:226,post:true})
    support.push(jamb)
    const pair=[pins[s<0?0:1],jamb]
    for(let h=0;h<4;h++)place(type+'Sheet',x,base+h,cz+3.6*s,yaw,pair,{mass:barn?29:21})
    if(side>0){
     for(let h=0;h<4;h++)place(type+'Sheet',x,base+h,cz+1.2*s,yaw,[jamb],{mass:barn?29:21})
    }else if(barn)place('barnDoor',x,base,cz+1.2*s,yaw,[jamb],{mass:91})
    else{
     let track=jamb
     for(let h=3;h>=0;h--)track=place('millShutter',x,base+h,cz+1.2*s,yaw,[track],{mass:34})
    }
   }
   place(type+'Gable',x,base+4,cz,yaw,pins,{mass:barn?74:66})
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=cx+2.1-i*1.63,z=cz+side*3.42
   const foot=place('shippingCrate',x,base,z,half,[],{mass:84})
   if(i!==1)place('shippingCrate',x,base+1.1,z,half,[foot],{mass:56})
  }
 }else if(id==='shed'||id==='garage'){
  const garage=id==='garage',rows=garage?5:3,r=rows*.6,type=garage?'bay':'hut'
  const length=garage||layout.window!==undefined?layout.length??rows:rows,depth=.6*length
  const pins=[]
  function post(x,z){
   const index=place(type+'Post',cx+x,base,cz+z,0,[],{post:true,mass:19})
   pins.push({x,z,index});support.push(index)
  }
  for(const sign of [-1,1]){
   for(const side of [-1,1])post(sign*depth,side*r)
   if(garage){post(0,sign*r);post(depth,sign*1.2);post(-depth,sign*1.8)}
  }
  const near=(x,z)=>pins.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0].index
  for(const sign of [-1,1]){
   const yaw=sign*half,front=sign<0
   const roof=[]
   for(let i=0;i<Math.max(length,rows);i++){
    const d=(i-(rows-1)/2)*1.2
    const along=(i-(length-1)/2)*1.2
    const end=[near(sign*depth,d)],edge=[near(along,sign*r)]
    const wall=(model,y,extra={})=>place(model,cx+sign*(depth-.066),base+y,cz+d,yaw,end,extra)
    const flank=(model,y)=>place(model,cx+along,base+y,cz+sign*(r-.066),front?Math.PI:0,edge)
    const rail=i<length?flank(type+'Cap',2.4):null
    if(i<rows)roof.push(wall(type+'Cap',2.4))
    if(i<length){
     // Ridge to eave, the two halves bear on opposite long walls.
     place(type+'Roof',cx+along,base+2.544+.33*r,cz,front?Math.PI:0,[rail],{mass:garage?54:35})
     for(let j=0;j<3;j++){
      const window=layout.window===undefined?along===0:i===(front?layout.window:length-1-layout.window)
      if(j===1&&(layout.windowsBoth?window||i===(front?length-1-layout.window:layout.window):window)&&!layout.solid){
       for(const y of [.8,1.2]){flank('sideFrame',y);flank('sideGlass',y)}
      }else flank(type+'Panel',j*.8)
     }
    }
    if(i>=rows)continue
    if(front&&Math.abs(d)<(garage?1.3:.5)){
     if(garage){
      for(let j=0;j<5;j++){
       if(j===3){wall('bayFrame',j*.48);wall('bayGlass',j*.48,{mass:9})}
       else wall('roller',j*.48)
      }
     }else for(const s of [-1,1])place('gate'+s,cx-depth,base+.036,cz+.3*s,yaw,[near(-depth,s)])
    }else for(let j=0;j<3;j++)wall(type+'Panel',j*.8)
   }
   place(type+'Peak',cx+sign*depth,base+2.544,cz,yaw,roof,{mass:garage?47:24})
  }
  if(layout.crates){
   // Storage remains at the back, leaving the door and both jambs clear.
   for(const side of [-1,1])place('shippingCrate',cx+depth-.96,base,cz+side*(garage?1.66:.79),half,[],{mass:58})
  }
 }else if(id==='house'){
  // Keep the original lower walls and rooms. Lift the roof as an assembly,
  // rerouting each seat onto a new upper wall and inter-storey floor.
  const top=new Map(),caps=new Map(),start=nodes.length
  for(let i=0;i<start;i++){
   const u=nodes[i],match=/^([FRLB])(\d+)_cap$/.exec(u.id)
   if(!match)continue
   const side=match[1],j=+match[2],yaw={F:-half,R:half,L:Math.PI,B:0}[side]
   const [x,,z]=u.p
   caps.set(u.id,i)
   const ledge=place('upRail',x,base+2.5,z,yaw,[i])
   const links=[ledge]
   if(j%3===(layout.upper??1)){
    place('bayPanel',x,base+2.644,z,yaw,links)
    for(let n=0;n<3;n++){
     const h=base+3.444+.48*n
     place('bayFrame',x,h,z,yaw,links)
     place('bayGlass',x,h,z,yaw,links,{mass:9})
    }
    place('upRail',x,base+4.884,z,yaw,links)
   }else place('upWall',x,base+2.644,z,yaw,links)
   top.set(i,place('upRail',x,base+5.044,z,yaw,links))
  }
  for(let j=0;j<12;j++)for(const s of ['F','R']){
   if(j>0&&j<=layout.trim)continue
   let prev=caps.get(s+j+'_cap')
   for(let k=0;k<(s==='F'?4:3);k++)prev=place('upFloor',8.35+1.2*(s==='F'?k:6-k),base+2.5,-4.8+1.2*(j||layout.trim||0),0,[prev])
  }
  for(let i=0;i<start;i++){
   const u=nodes[i]
   if(/_(rafter|joist|ceiling|loft|web|ridge|deck|gutter|peak|fill|flash)|rake|vent/.test(u.id)){
    u.p[1]+=2.688
    u.links=u.links.map(k=>top.get(k)??k)
   }
  }
  // Extend the chimney using its original running bond.
  const courses=nodes.filter(u=>u.material==='masonry').sort((a,b)=>a.p[1]-b.p[1])
  const map=new Map(),bricksPerRow=10,extension=36*bricksPerRow
  // The bond repeats every two courses, including at the corners.
  for(let k=0;k<bricksPerRow;k++){
   const offset=k-bricksPerRow
   map.set(nodes.indexOf(courses.at(offset-extension)),nodes.indexOf(courses.at(offset)))
  }
  for(const u of courses.slice(-extension)){
   const i=nodes.indexOf(u)
   map.set(i,nodes.length)
   nodes.push({...u,id:'upper'+u.id,p:[u.p[0],u.p[1]+36*.076,u.p[2]],links:u.links.map(k=>map.get(k)??k)})
  }
  const flue=nodes.find(u=>u.id==='flue')
  flue.p[1]+=36*.076;flue.links=flue.links.map(k=>map.get(k))
 }else if(!home){
  // A pier carries a tributary slab, a perimeter bay and the pier above.
  // Failure travels up one stack, then redistributes across each storey.
  const tower=id==='tower',parking=id==='parking',floors=layout.floors??(tower?8:parking?4:3),skin=tower?'high':'low'
  const decks=new Map(),groups=[],terrace=layout.cut??2
  for(let f=0;f<floors;f++){
   const y=base+3.08*f,n=layout.shape||generated?2:tower&&f>=5?1:parking?2:layout.width??2,group=[]
   // A setback can only remove cells from the level below. Exposed
   // interior faces around courtyards use the same glazing as the street.
   function occupied(x,z){
    if(Math.abs(x)>1||Math.abs(z)>n)return false
    if(generated)return f<heightAt(layout,x,z)
    switch(layout.shape){
     case 'market':return !f||x===0
     case 'arcade':return !f||x===1||Math.abs(z)===2
     case 'court':return x!==0||Math.abs(z)===2
     case 'steps':return f<Math.ceil((z+3)*floors/5)
     case 'twins':return f<2||z!==0
     case 'spire':return f<floors-4||Math.abs(z)<=1&&(f<floors-2||x===0)
     default:return true
    }
   }
   groups.push(group)
   for(let x=-1;x<=1;x++)for(let z=-n;z<=n;z++){
    if(!occupied(x,z)||parking&&f>=terrace&&z<0)continue
    const a=cx+2.4*x,b=cz+2.4*z,key=x+':'+z
    const pier=place('pier',a,y,b,0,f?[decks.get(key)]:[],{mass:620,post:true})
    group.push(pier)
    const deck=place('slabTile',a,y+2.84,b,0,[pier],{mass:1240})
    if(!parking)rooms.push({x,z,a,y,b,f,deck,floor:decks.get(key),space:occupied(x,z+1)})
    decks.set(key,deck)
    if(parking){
     // Open decks with a stepped roof and half-height perimeter rails.
     if(x)place('lowBand',a+1.187*x,y+2.32,b,x*half,[deck])
     if(z===2||z===(f>=terrace?0:-2))place('lowBand',a,y+2.32,b+(z===2?1:-1)*1.187,z===2?0:Math.PI,[deck])
     if(f===terrace-1&&x===0&&z===-2)place('cooler',a,y+3.08,b,0,[deck])
     continue
    }
    if(f===floors-1&&x===0&&Math.abs(z)<=1)place('cooler',a,y+3.08,b,0,[deck])
    function face(dx,dz,yaw){
     const X=a+1.187*dx,Z=b+1.187*dz,lobby=f===0&&dx===-1&&z===0
     const frame=place(lobby?'lobby':skin+'Frame',X,y,Z,yaw,[pier],{mass:42})
     for(const s of [-1,1])place('facadeGlass',X+.6*dz*s,y,Z-.6*dx*s,yaw,[frame],{mass:38})
     if(lobby)place('canopy',X,y+2.46,Z,yaw,[frame])
     else place(skin+'Band',X,y+2.32,Z,yaw,[deck])
    }
    if(layout.shape==='market'&&!f)continue
    for(const side of [-1,1]){
     if(!occupied(x+side,z))face(side,0,side*half)
     if(!occupied(x,z+side))face(0,side,side>0?0:Math.PI)
    }
   }
  }
  support.push(...groups)
 }
 if(!home)nodes.push({...source.nodes.find(u=>u.tree)})
 const utilities=generateUtilities(id,{nodes},layout,false)
 if(generated){
  if(layout.offset||layout.turn){
   const spin=new Quaternion().setFromEuler(new Euler(0,(layout.turn||0)*half,0))
   for(const n of nodes)if(!n.tree){
    const [x,z]=sitePoint(layout,n.p[0],n.p[2])
    n.p=[x,n.p[1],z]
    if(layout.turn)n.q=new Quaternion(...n.q).premultiply(spin).toArray()
   }
   for(const it of utilities){
    const [x,z]=sitePoint(layout,it.p[0],it.p[2])
    it.p=[x,it.p[1],z]
    if(layout.turn){
     it.q=new Quaternion(...it.q).premultiply(spin).toArray()
     it.yaw+=(layout.turn||0)*half
    }
   }
  }
  const tree=nodes.find(n=>n.tree),[x,z]=maple(layout.seed)
  tree.p=[x,tree.p[1],z]
 }
 const shellSize=nodes.length
 for(const bay of rooms)furnish(bay)
 return {nodes,picking,rests,shellSize,utilities,residential:!!layout.residential||id==='lockup',offset:layout.offset??0,bearings:home?[]:typeof support[0]==='number'?[support]:support}
}
