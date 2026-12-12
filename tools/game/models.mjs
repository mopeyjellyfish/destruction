// Split the Sculta room study by authored part ranges, retaining fittings on the body they move with.
export function catalog(kit,room){
 const models={}
 kit.updateMatrixWorld(true)
 room.updateMatrixWorld(true)
 for(const group of kit.children)models[group.name]=group.children
 const starts=[249,256,257,259,260,262,263,265,266,267,272,369,375,376,377,378,381,382,515,516,523,530,537,544,545,546,549,553,557,561,565,581,583,584,586,591,596,606,616,626,636,638,641,643,646,647,648,649,650,651,653]
 room.traverse(m=>{
  if(!m.isMesh)return
  const id=Number(m.name.split('_').pop()),start=starts.findLast(i=>i<=id)
  if(start)(models['room'+start]??=[]).push(m)
 })
 return models
}
