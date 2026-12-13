// Shorten the kitchen end in whole truss bays. Keep the other end fixed
// so the hearth, chimney flashing, bathroom and front step stay aligned.
export function remodel(source,{trim,opening,windows}){
 const nodes=[],indices=new Map(),caps=new Map()
 const swap=[[3,4,5,6],[3,4],[]][windows]
 const front=[0,1,2,3,4,5,6]
 for(let i=0;i<swap.length;i+=2){
  const a=swap[i],b=swap[i+1]
  front[a]=b;front[b]=a
 }
 for(const [i,u] of source.nodes.entries()){
  const bay=/^([FR])(\d+)_/.exec(u.id),floor=/^finish\d+_(\d+)$/.exec(u.id)
  const row=Number(bay?.[2]??floor?.[1])
  if(row>0&&row<=trim)continue
  const partition=/^I(\d+)_/.exec(u.id)
  if(partition&&+partition[1]>=2&&+partition[1]<=opening+1)continue
  const n={...u,p:u.p.slice()}
  if(row===0||/^L/.test(n.id)||n.id.startsWith('room')&&n.p[2]<-4)n.p[2]+=trim*1.2
  if(bay?.[1]==='F'&&row>=3&&row<=6){
   const to=front[row]
   n.id='F'+to+n.id.slice(2)
   n.p[2]+=(to-row)*1.2
  }
  indices.set(i,nodes.length)
  if(bay&&n.id.endsWith('_cap'))caps.set(n.id,nodes.length)
  nodes.push(n)
 }
 for(const n of nodes){
  const seat=/^([FR])(\d+)_rafter2$/.exec(n.id)
  if(!seat){n.links=n.links.map(k=>indices.get(k));continue}
  const row=+seat[2],first=trim+1
  n.links=[row,row===first?0:row-1,row===0?first:row+1]
   .map(j=>caps.get(seat[1]+j+'_cap')).filter(k=>k!==undefined)
 }
 const rests=source.rests.filter(k=>indices.has(k)).map(k=>indices.get(k))
 rests.sort((a,b)=>nodes[a].p[2]-nodes[b].p[2]||nodes[a].p[0]-nodes[b].p[0])
 return {nodes,rests}
}
