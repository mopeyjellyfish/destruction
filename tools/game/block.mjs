// A parcel has a single frontage, one driveway on the garage side, and a
// pedestrian connection. No rendering randomness can move buildings or trees.
export const spacing=26,roads=[-10.5,56.5,-77.5]
// The owner's home occupies the next frontage on the same property.
// Its nearest eave is beyond the work zone. Keep the rest of the street
// on its normal pitch, with a second curb cut for the owner's driveway.
function owner(homes,plants,cars,cuts,random,r){
 const front=r+16.75+1.2*random(),z=21.43+random()*.65,garage=z+5.4
 const color=Math.floor(random()*7)
 homes.push({r,s:1,row:1,owner:true,front,z,garage,path:z-1.65,variant:Math.floor(random()*3),color})
 cuts.push([garage,2.53])
 cars.push([(front+r+4.13)/2,garage+.65,1,color])
 for(const d of [-7,-5.4,-3.8,.6,1.7])plants.push([front-.85,z+d,1.15])
 for(let k=0;k<9;k++)plants.push([front+1+k,12.36+.15*random(),.85+random()*.32])
}
export function blockPlan(kind='suburb',seed,residential=false){
 let state=seed??729
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const generated=seed!==undefined,pitch=generated?26+random()*4:spacing
 if(kind!=='suburb')return district(kind,generated?random:null,pitch,residential)
 const homes=[],plants=[],curbs=[],trees=[],cars=[]
 for(const [k,r] of roads.entries())for(const s of [-1,1]){
  const cuts=[]
  curbs.push({r,s,cuts})
  for(let row=-3;row<=3;row++){
   if(residential&&!k&&s===1&&row===1){owner(homes,plants,cars,cuts,random,r);continue}
   const az=.95+pitch*row
   if(!k&&s===1&&!row){
    cuts.push([0,4])
    continue
   }
   const z=az+random()*1.8-.9,front=r+s*(15.7+random()*2.2)
   if(generated&&random()<.16){
    // Leave the kerb intact across undeveloped parcels.
    for(let j=-1;j<=1;j++)trees.push([front+s*random()*4,z+6*j,5+random()*2,2])
    continue
   }
   const garage=z+s*5.4,path=z-s*1.65
   const variant=generated?Math.floor(random()*3):(row+4+k+(s>0?1:0)+Number(row===-2))%3
   homes.push({r,s,front,z,garage,path,variant,color:Math.floor(random()*7),row})
   cuts.push([garage,2.53])
   if(!k&&Math.abs(row)<3&&(generated?random()<.64:(row+s)%3!==0)){
    cars.push([(front+r+s*4.13)/2,garage+s*(row%2?.78:-.97),s,homes.at(-1).color])
   }
   if(k===2||k&&s===1)continue
   for(const p of [-7.1,-5.9,-4.7,-3.6,.61,1.67]){
    plants.push([front-s*.84,z+s*p,.8+random()*.48])
   }
   // Keep the entire crown in the front lawn or the shared rear garden.
   trees.push([r+s*8.43,z-s*6.7,5.3+random()*.95,row%3===1?0:2])
   if(s<0&&!k||k===1){
    trees.push([r+s*33.5,z+s*3.45,6.4+random()*.83,2])
    trees.push([r+s*33.5,z-s*7,4.06+random()*.51,1])
   }
  }
 }
 // One extra canopy between the two rear gardens at each lot line.
 for(const x of [-44,23])for(let i=-3;i<3;i++)trees.push([x,pitch*(i+.5)+.95,residential&&x===23&&i===0?5.8:8.1,2])
 return {homes,plants,curbs,trees,cars,residential}
}

// Reserve the central lot and its street access on every map. Rows are
// aligned to the same road grid, including the loading apron cut-outs.
function district(kind,random,pitch,residential){
 const farm=kind==='farm',urban=kind==='town'
 const homes=[],plants=[],curbs=[],trees=[],cars=[],fences=[]
 for(const [k,r] of roads.entries())for(const s of [-1,1]){
  const cuts=[]
  curbs.push({r,s,cuts})
  for(let i=-3;i<=3;i++){
   if(residential&&!k&&s===1&&i===1){owner(homes,plants,cars,cuts,random,r);continue}
   const z=1+pitch*i,front=r+s*(17.4+(random?1.6*random():0))
   if(!k&&s===1&&!i){cuts.push([0,4]);continue}
   if(farm&&((random?random()<.72:i%3!==0)||k===0&&s<0&&i===0)){
    fences.push([r+s*8.2,z])
    for(let j=0;j<4;j++){
     trees.push([r+s*(26+j%2*1.7),z+6*j-9,6+Math.cos(i*8+j),2])
     plants.push([r+s*9,z-8+5*j,1.7])
    }
    continue
   }
   if(random&&!farm&&random()<.13){
    for(let j=-1;j<=1;j++)trees.push([r+s*(10+random()*6),z+6*j,5+random()*2,2])
    continue
   }
   const model=farm?'dairy':urban&&(random?random()<.76:k===0||i%2===0)?'flats':'works'
   const width=model==='works'?9:3.6
   homes.push({model,r,s,z,front,width})
   cuts.push([z,width])
   if(k!==2&&!farm&&(!random||random()<.78)){
    cars.push([r+s*10,z+4*s,s,(i+3+k)%7])
    if(urban)cars.push([r+s*10,z-5*s,s,(i+4+k)%7])
    else plants.push([r+s*8,z+11.1,1.8])
   }
   if(urban||farm){
    trees.push([r+s*11.8,z+9,5.2,2])
    for(let j=0;j<4;j++)plants.push([front-s*2.56,z-9+j*1.21,1.3])
   }
  }
 }
 return {kind,homes,plants,curbs,trees,cars,fences,residential}
}
