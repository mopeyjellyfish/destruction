// Keep a short sliding window at 20 samples/s. Freeze the largest chain
// after the debris lands. No pixel readback or second physics simulation.
export function collapseReplay(){
 let buffer=[],best=[],last=-1,released=0,peak=0,deadline=0,dirty=false
 let cursor=0,time=0
 const save=()=>{best=buffer.slice();deadline=0}
 function push(frame,poses){
  const {tick,score,full}=frame
  if(full){
   buffer=[];best=[];released=score.count;last=-1;peak=deadline=0
  }
  dirty||=full||frame.data.length>0
  if(score.count>released&&score.chain.count>=peak){
   peak=score.chain.count
   deadline=tick+125
  }
  released=score.count
  if(!full&&!score.won&&last>=0&&tick-last<3)return
  if(!dirty&&!deadline)return
  // Reuse idle poses during the settling period. Recycle old typed arrays
  // unless they belong to the selected highlight.
  const previous=buffer.at(-1)
  if(previous&&tick-previous.tick>12){
   buffer.length=0
   buffer.push({...previous,tick:tick-12})
  }
  const old=buffer.length>=73?buffer.shift():null
  let sample=previous?.sample
  if(dirty||!sample){
   sample=old&&old.sample!==buffer[0]?.sample&&!best.some(b=>b.sample===old.sample)?old.sample:new Float32Array(poses.length)
   sample.set(poses)
  }
  buffer.push({sample,tick,m:frame.m,others:frame.site?.others})
  dirty=false;last=tick
  if(deadline&&(score.won||tick>=deadline))save()
 }
 function start(){cursor=0;time=best[0].tick}
 function advance(dt){
  const end=best.at(-1).tick
  time+=dt*36
  if(time>end+14)return
  while(cursor+2<best.length&&best[cursor+1].tick<time)cursor++
  const a=best[cursor],b=best[cursor+1]
  return {a,b,t:Math.min(1,(time-a.tick)/Math.max(1,b.tick-a.tick)),progress:Math.min(1,(time-best[0].tick)/Math.max(1,end-best[0].tick))}
 }
 return {push,start,advance,get ready(){return best.length>1}}
}
