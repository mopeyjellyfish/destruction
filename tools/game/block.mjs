// A parcel has a single frontage, one driveway on the garage side, and a
// pedestrian connection. No rendering randomness can move buildings or trees.
export const spacing=26,roads=[-10.5,56.5,-77.5]
export function blockPlan(){
 const homes=[],plants=[],curbs=[],trees=[],cars=[]
 let state=729
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(const [k,r] of roads.entries())for(const s of [-1,1]){
  const cuts=[]
  curbs.push({r,s,cuts})
  for(let row=-3;row<=3;row++){
   const az=.95+spacing*row
   if(!k&&s===1&&!row){
    cuts.push([0,4])
    continue
   }
   const z=az+random()*1.8-.9,front=r+s*(15.7+random()*2.2)
   const garage=z+s*5.4,path=z-s*1.65
   const variant=(row+4+k+(s>0?1:0)+Number(row===-2))%3
   homes.push({r,s,front,z,garage,path,variant,color:Math.floor(random()*7),row})
   cuts.push([garage,2.53])
   if(!k&&Math.abs(row)<3&&(row+s)%3!==0){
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
 for(const x of [-44,23])for(let i=-3;i<3;i++)trees.push([x,spacing*i+13.95,8.1,2])
 return {homes,plants,curbs,trees,cars}
}
