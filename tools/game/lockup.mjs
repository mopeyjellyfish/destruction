// The garage reuses the Sculta chimney's clay and mortar meshes. Cut ends
// close alternating courses flush with the jambs and window reveals.
export function brickGarage(source,nodes,picking,place,layout,cx,base,cz){
 const length=layout.length??4,step=.2032,lift=.076,depth=3*length*step
 const half=Math.PI/2,wallHeight=31*lift,cap=base+wallHeight
 const clay=new Map()
 for(const u of source.nodes)if(u.material==='masonry')clay.set(u.model,u)
 for(let i=0;i<4;i++){
  const model='course'+i,tpl=clay.get(model),halfModel=model+'Half'
  const mesh=picking[model]
  picking[halfModel]={...mesh,vertices:mesh.vertices.map((n,k)=>k%3?n:n*.5)}
  clay.set(halfModel,{...tpl,model:halfModel,sourceModel:model,s:[step/2,lift,.092],mass:tpl.mass*.5})
 }
 let panel=0
 // Maintain local bearings, including the overlaps either side of a joint.
 // The bed fracture test is local to one bay, even on a long elevation.
 function wall(x,z,yaw,count,window=-1){
  const dx=Math.cos(yaw),dz=-Math.sin(yaw),start=panel
  const bays=Math.ceil(count/6)
  panel+=bays
  let previous=[]
  for(let row=0;row<31;row++){
   const course=[],odd=row%2
   const opening=window>=0&&row>=10
   for(let i=0;i<count+odd;i++){
    let left=Math.max(0,i-odd*.5),right=Math.min(count,i+1-odd*.5)
    if(opening&&right>window*6&&left<(window+1)*6){
     if(left<window*6)right=window*6
     else if(right>(window+1)*6)left=(window+1)*6
     else continue
    }
    const cut=right-left<1
    const mid=(left+right)/2,d=(mid-count/2)*step
    const links=previous.filter(u=>u.right>left&&u.left<right).map(u=>u.k)
    const k=nodes.length
    const tpl=clay.get('course'+((i*7+row*3+row%3+start)%4)+(cut?'Half':''))
    nodes.push({...tpl,id:'bond'+k,links,p:[x+dx*d,base+(row+.5)*lift,z+dz*d],
     q:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],panel:start+Math.floor(mid/6)})
    course.push({left,right,k})
   }
   if(window>=0&&row===30){
    const d=((window+.5)*6-count/2)*step
    const sides=course.filter(u=>u.right<=window*6||u.left>=(window+1)*6)
    const a=sides.findLast(u=>u.right<=window*6),b=sides.find(u=>u.left>=(window+1)*6)
    const pins=[a.k,b.k]
    const lintel=place('hutCap',x+dx*d,base+29*lift,z+dz*d,yaw,pins)
    course.push({left:window*6,right:(window+1)*6,k:lintel})
    for(let h=0;h<3;h++){
     const y=base+10*lift+h*.48
     const frame=place('bayFrame',x+dx*d,y,z+dz*d,yaw,[lintel])
     place('bayGlass',x+dx*d,y,z+dz*d,yaw,[frame],{mass:7})
    }
   }
   previous=course
  }
  return Array.from({length:count},(_,i)=>previous.find(u=>u.left<=i&&u.right>i).k)
 }
 for(const side of [-1,1]){
  const z=cz+side*(9*step-.046),yaw=side<0?Math.PI:0
  const opening=side===(layout.sun??-1)?layout.window??1:-1
  const top=wall(cx,z,yaw,length*6-1,opening)
  for(let i=0;i<length;i++){
   const x=cx+(i-(length-1)/2)*1.2
   const rail=place('hutCap',x,cap,z,yaw,[...new Set(top.slice(i*6,i*6+6))])
   place('hutRoof',x,cap+.144+.594,cz,yaw,[rail],{mass:39})
  }
 }
 const rear=wall(cx+depth-.046,cz,half,18)
 const left=wall(cx-depth+.046,cz-7.5*step,-half,3)
 const right=wall(cx-depth+.046,cz+7.5*step,-half,3)
 for(const side of [-1,1]){
  const x=cx+side*(depth-.046),rails=[]
  for(let k=0;k<3;k++){
   const pins=side>0?rear.slice(k*6,k*6+6):k===1?[...left,...right]:k?right:left
   rails.push(place('hutCap',x,cap,cz+1.2*(k-1),side*half,pins))
  }
  place('hutPeak',x,cap+.144,cz,side*half,rails,{mass:24})
  if(side<0)for(const s of [-1,1]){
   let anchor=rails[s<0?0:2]
   for(let k=4;k>=0;k--){
    const h=base+k*.47,z=cz+s*.6
    const glass=k===3&&layout.lights!==false
    anchor=place(glass?'bayFrame':'roller',x,h,z,-half,[anchor])
    if(glass)place('bayGlass',x,h,z,-half,[anchor],{mass:7})
   }
  }
 }
}
