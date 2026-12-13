// Retain only moving bodies, with 4 mm position precision and signed
// quaternion components. The two decoded poses are reused throughout play.
const interval=3,limit=32*1024*1024
const encode=(b,i)=>Math.max(-32767,Math.min(32767,Math.round(b*(i<4?256:32767))))
function pack(changed,poses){
 const out=new Int16Array(changed.size*8)
 let k=0
 for(const id of changed){
  const o=id*8
  out[k++]=id
  for(let i=1;i<8;i++)out[k++]=encode(poses[o+(i<4?i-1:i)],i)
 }
 return out
}
function decode(data,poses){
 for(let j=0;j<data.length;j+=8){
  const o=data[j]*8
  for(let i=1;i<4;i++)poses[o+i-1]=data[j+i]/256
  const norm=Math.hypot(data[j+4],data[j+5],data[j+6],data[j+7])||1
  for(let i=4;i<8;i++)poses[o+i]=data[j+i]/norm
 }
}

function changes(){return {changes:new Map(),soot:new Map(),splits:[],fx:[]}}
function append(to,site,fx){
 for(const [id,list] of site?.changes||[])to.changes.set(id,list)
 for(const [id,list] of site?.soot||[])to.soot.set(id,list)
 if(site?.splits?.length)to.splits.push(...site.splits)
 if(fx?.length)to.fx.push(...fx.slice(0,16))
}
function events(s){
 return {changes:Array.from(s.changes),soot:Array.from(s.soot),splits:s.splits,fx:s.fx}
}

export function collapseReplay(){
 let stateTick=-1,history
 let frames=[],base,previous,next,bytes=0,stride=interval
 let released=0,peak=0,moment=0,time=0,cursor=-1,mark=0,end=0
 let waiting=changes(),dirty=false,focus
 const changed=new Set()
 // Lower temporal resolution for unusually busy sessions without losing
 // the beginning of the job, structural splits or the settling frame.
 function reduce(){
  let write=1
  for(let i=1;i<frames.length;i+=2){
   const a=frames[i],b=frames[i+1]
   if(!b){frames[write++]=a;break}
   changed.clear()
   for(const frame of [a,b]){
    decode(frame.delta,next)
    for(let k=0;k<frame.delta.length;k+=8)changed.add(frame.delta[k])
   }
   const delta=pack(changed,next)
   const record=changes()
   for(const frame of [a,b])if(frame.events)append(record,frame.events,frame.events.fx)
   bytes+=delta.byteLength-a.delta.byteLength-b.delta.byteLength
   frames[write++]={...b,delta,events:a.events||b.events?events(record):null}
  }
  changed.clear()
  frames.length=write;stride*=2
 }
 // Frames and packed data are immutable once pushed. A save can encode
 // them in batches while gameplay continues, even during compaction.
 function snapshot(){
  if(!base||!frames.length)return
  return {base,frames:frames.slice(),stride,peak,moment,stateTick}
 }
 function resume(saved){history=saved}
 function push(frame,poses){
  const {tick,score,full,site,data,fx}=frame
  let edits=site
  if(full&&!frame.remount||!base){
   const prior=history
   history=null
   focus=null;stateTick=-1
   base=poses.slice();previous=base.slice();next=base.slice()
   bytes=peak=0;stride=interval;frames=[];cursor=-1;changed.clear()
   released=score.count;moment=tick;dirty=false;waiting=changes()
   if(prior&&prior.base.length===poses.length&&prior.frames.at(-1)?.tick<=tick){
    base=prior.base;frames=prior.frames.slice()
    stride=prior.stride;peak=prior.peak;moment=prior.moment;stateTick=prior.stateTick
    focus=frames.at(-1).focus
    next.set(base)
    let splitCount=0
    for(const row of frames){
     bytes+=row.delta.byteLength
     splitCount+=row.events?.splits.length||0
     decode(row.delta,next)
    }
    // The checkpoint can fall between samples. Commit the exact resumed
    // pose and only new splits. Recutting an existing split corrupts IDs.
    for(let i=0;i<poses.length;i+=8){
     for(let k=i;k<i+8;k++)if(k!==i+3&&Math.abs(poses[k]-next[k])>.00001){
      changed.add(i/8);break
     }
    }
    if(site)edits={...site,splits:site.splits?.slice(splitCount)}
   }
  }else for(let i=0;i<data.length;i+=9)changed.add(data[i])
  if(score.count>released&&score.chain.count>=peak){peak=score.chain.count;moment=tick}
  released=score.count
  if(!frame.remount&&(edits?.changes?.length||edits?.soot?.length||edits?.splits?.length||fx?.length)){
   dirty=true;append(waiting,edits,fx)
   const hit=fx?.find(e=>e[0]==='burst')||fx?.find(e=>e[0]!=='land')
   if(hit&&(tick-stateTick>45||!focus)){focus=hit.slice(1,4);stateTick=tick}
  }
  if(!full&&!score.won&&tick-frames.at(-1).tick<stride)return
  const delta=pack(changed,poses)
  changed.clear()
  bytes+=delta.byteLength
  const p=site?.p
  const player=p&&{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch,foot:p.foot,tool:p.tool,move:p.move,pace:p.pace,
   vx:p.vx,vz:p.vz,vy:p.vy,draw:p.draw,swing:p.swing,kick:p.kick,contact:p.contact,motor:p.motor,
   running:p.running,held:p.held,connected:p.connected}
  frames.push({tick,focus,player,weather:frame.weather,tokens:site?.tokens,partner:site?.partner,partnerVehicle:site?.partnerVehicle,m:frame.m,others:site?.others,delta,events:dirty?events(waiting):null})
  if(dirty){waiting=changes();dirty=false}
  if(bytes>limit||frames.length>30000)reduce()
 }
 function start(all=false){
  const last=frames.at(-1).tick
  end=all||!peak?last:Math.min(last,moment+135)
  mark=all||!peak?frames[0].tick:Math.max(frames[0].tick,end-245)
  seek(0)
 }
 function seek(fraction){
  cursor=-1
  time=mark+Math.max(0,Math.min(1,fraction))*(end-mark)
 }
 function state(index){
  const total=changes()
  for(let j=0;j<=index;j++){
   const e=frames[j].events
   if(e)append(total,e,null)
  }
  return events(total)
 }
 function advance(dt){
  const reset=cursor<0
  if(!reset)time=Math.min(end,time+dt*60)
  if(reset){
   previous.set(base);next.set(base)
   cursor=0
   while(cursor+1<frames.length&&frames[cursor+1].tick<=time)decode(frames[++cursor].delta,previous)
   next.set(previous)
   if(cursor+1<frames.length)decode(frames[cursor+1].delta,next)
  }
  const edits=reset?[state(cursor)]:[]
  while(cursor+1<frames.length&&frames[cursor+1].tick<=time){
   cursor++
   const swap=previous;previous=next;next=swap
   next.set(previous)
   if(cursor+1<frames.length)decode(frames[cursor+1].delta,next)
   if(frames[cursor].events)edits.push(frames[cursor].events)
  }
  const a=frames[cursor],b=frames[cursor+1]||a
  const t=(time-a.tick)/Math.max(1,b.tick-a.tick)
  return {a:{tick:a.tick,m:a.m,player:a.player,partner:a.partner,partnerVehicle:a.partnerVehicle,others:a.others,sample:previous,
   tokens:a.tokens,weather:a.weather},b:{tick:b.tick,m:b.m,sample:next,player:b.player,partner:b.partner,others:b.others},
   t,edits,reset,done:time>=end,progress:(time-mark)/Math.max(1,end-mark),
   focus:a.focus,split:b.events?.splits,elapsed:time-mark,duration:end-mark}
 }
 return {push,start,seek,advance,snapshot,resume,final:()=>state(frames.length-1),
  get ready(){return frames.length>1&&frames.at(-1).tick>frames[0].tick}}
}
