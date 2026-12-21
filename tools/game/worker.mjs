import {extraPieces} from './section.mjs'
import {Partner} from './partner.mjs'
import {Site,parked} from './site.mjs'
import {Job, init} from './physics.mjs'
import {attachments,fleet,v} from './machine.mjs'
import {Clock,stepMs} from './clock.mjs'
const clock=new Clock()
const samples={
 tree:{p:{x:12.02,y:0,z:-8.46,yaw:0,pitch:-.495,tool:2}},
 beam:{p:{x:5.18,y:0,z:3.54,yaw:0,pitch:-.23,tool:2}},
 chimney:{p:{x:9.45,y:.225,z:6.04,yaw:0,pitch:-.228}},
 wall:{p:{x:8.97,y:.225,z:1.2,yaw:Math.PI,pitch:-.25}}
}
let connected=false,job,level,walk,sample,playing=false,timer,mode='auto'
const wake=new MessageChannel()
wake.port1.onmessage=loop

let input,queue=new Set(),touch=new Set()
const resetInput=()=>{input={dx:0,dy:0,wheel:0,clicks:0,keys:new Set(),toggle:false};queue.clear();touch.clear()}
// A slow display may fall behind the fixed simulation. Keep changed IDs until
// a transfer buffer returns, and ship only the newest pose for each of them.
const pool=[]
let bytes=0,peak=0,trial
function send(full=false,remount=false){
 if(!pool.length&&!full&&!job.won&&!job.failed)return
 const raw=pool.pop()??new ArrayBuffer(bytes)
 const out=new Float32Array(raw)
 let i=0
 // A late join must also see stationary cuts, shifted slabs, sprung
 // timbers and swung doors that left the dirty set long ago.
 const units=!full?job.changed:connected?job.units:new Set([...job.live,...job.changed])
 for(const u of units){
  out[i++]=u.i
  u.p.toArray(out,i);i+=3
  u.q.toArray(out,i);i+=4
  out[i++]=u.score?u.height:0
 }
 job.changed.clear()
 const data=out.subarray(0,i)
 const pending=full?0:clock.due+(performance.now()-clock.last)/stepMs
 postMessage({type:'frame',remount,data,site:job.site?.frame(full),utilities:job.utilities?.frame(full),m:job.m,score:job.score,fx:job.fx.splice(0),tick:job.tick,full,cost:peak,
  pending,measuredAt:performance.now(),lost:clock.lost,solver:job.fast?'Fast':'Rapier'},[raw])
 peak=0
}
function save(auto=false){
 const pieces=job.live.map(u=>job.pieceState(u))
 const wear=job.units.filter(u=>u.wear&&!u.live).map(u=>[u.i,u.wear])
 const ties=Array.from(job.ties,({p,u,r,s,limit,wear})=>[p.i,u.i,r.toArray(),s.toArray(),limit,wear])
 const tips=Array.from(job.tips,([u,t])=>[u.i,t.dir.toArray(),t.edge,t.angle,t.speed])
 postMessage({type:'save',auto,state:{floors:job.floors.state(),chain:job.chain,fast:!!job.fast,tips,site:job.site?.state(),utilities:job.utilities?.state(),pieces,ties,wear,m:job.m,tick:job.tick,length:level.nodes.length}})
}
function start(state,vehicle){
 job?.free();job=new Job(level,vehicle)
 playing=false;clearTimeout(timer);clock.reset(performance.now());resetInput()
 // The new bay pieces were appended after the old fixed indices. Move
 // dynamically cut ends past them when loading a previous house.
 if(!level.contract&&state&&(state.length===2751||state.length===2753||state.length===3718)){
  const remap=i=>i>=state.length?i+level.nodes.length-state.length:i
  for(const list of [state.pieces,state.wear,state.site?.cuts||[]]){
   for(const a of list)a[0]=remap(a[0])
  }
  for(const pair of state.ties||[]){
   pair[0]=remap(pair[0]);pair[1]=remap(pair[1])
  }
  for(const op of state.site?.splits||[]){
   op.id=remap(op.id);op.base=remap(op.base)
  }
  state.length=level.nodes.length
 }
 const resume=state?.length===level.nodes.length
 if(walk||resume){
  const next=resume?state.m:parked(job.m.vehicle)
  Object.assign(job.m,next,{head:job.m.head,left:0,right:0,vx:0,vy:0,vz:0,drop:false,td:null,ta:next.a,tb:next.b,ts:next.swing})

  job.rig=attachments(job.m)
  job.tools.forEach(({body},i)=>{
   const proxy=job.rig.bodies[i]
   body.setTranslation(proxy.p,true);body.setRotation(proxy.q,true)
  })
 }
 if(level.contract?.vehicles.length===0)for(const t of job.tools)t.body.setEnabled(false)
 if(walk)job.site=new Site(job,resume?state.site:level.contract||samples[sample])
 if(resume){
  for(const [i,wear] of state.wear)job.units[i].wear=wear
  job.tick=state.tick
  if(state.chain)job.chain=state.chain
  // Older snapshots have no complete equipment history.
  if(level.contract&&state.tick&&!state.site?.p?.used)job.site.use('unknown')
  job.restoring=true
  for(const a of state.pieces){
   const u=job.restorePiece(a)
   if(u.kind==='stud'&&(u.detail||job.site?.cuts.get(u.i)?.some(m=>m[5]===4&&m[7]>=1&&Math.abs(m[4])!==2)))u.crosscut=true
  }
  for(const [p,u,r,s,limit,wear] of state.ties||[]){
   job.ties.add({p:job.units[p],u:job.units[u],r:v(...r),s:v(...s),limit,wear})
  }
  for(const [id,dir,edge,angle,speed] of state.tips||[])
   job.tip(job.units[id],v(...dir),edge,{angle,speed})
  if(state.utilities)job.utilities?.restore(state.utilities)
  job.restoring=false
  // Rebuilding a paused snapshot must not advance gravity or resolve an
  // impact off the clock. The first play tick owns the next physics step.
  job.resolve();job.floors.restore(state.floors);job.grade();job.fx=[]
 }
 // Brick garages and multi-storey sites can release hundreds of bodies on one
 // tick. Build the fast grid during loading rather than mid-collapse.
 const large=level.nodes.length>=300&&!level.contract?.selective&&(level.bearings?.length>=3||level.nodes[0].panel!==undefined)
 if(mode==='fast'||mode==='auto'&&(large||resume&&state.fast))job.useFast()
 if(connected&&job.site)job.site.team=new Partner(job.site)
 send(true)
}
self.onmessage=async({data:d})=>{
 switch(d.type){
  case 'init':
   walk=d.walk;sample=d.sample;mode=d.mode;level=d.level;bytes=(level.nodes.length+extraPieces)*36
   pool.push(new ArrayBuffer(bytes),new ArrayBuffer(bytes))
   if(d.benchmark)trial={steps:[],start:0,gap:0,prior:0,cold:0}
   try{await init();start(null,d.vehicle)}
   catch(error){
    if(!trial)throw error
    postMessage({type:'failure',message:error?.message||'Could not initialize physics'})
   }
   break
  case 'recycle':
   if(pool.length<2&&d.raw.byteLength===bytes)pool.push(d.raw)
   break
  case 'reset':start(d.state,d.state?.m.vehicle||d.vehicle);break
  case 'interact':
   if(playing&&job.site&&job.site.p.foot===d.foot){
    if(d.foot&&job.utilities?.interact(job.site.p)){
     job.grade();send()
    }else{
     job.site.interact();resetInput();send()
    }
   }
   break
  case 'flare':
   if(playing&&job.site&&job.site.p.foot){
    if(job.utilities?.tossFlare(job.site.p)){job.grade();send()}
   }
   break
  case 'tool':
   if(job.site&&d.id>=0&&d.id<=5){job.site.choose(d.id);send()}
   break
  case 'vehicle':
   if(!fleet.includes(d.vehicle)||job.m.vehicle===d.vehicle)break
   resetInput();job.mount(d.vehicle)
   job.score.held=undefined
   send(true,true)
   if(d.checkpoint)save()
   break
  case 'play':
   clock.reset(performance.now());playing=true;timer=setTimeout(loop,stepMs);break
  case 'pulse':
   // Frame callbacks can wake a worker whose timers are coalesced by the browser.
   if(playing&&performance.now()-clock.last>stepMs)loop()
   break
  case 'partner':
   if(d.leave)connected=false
   if(!job?.site||job.won)break
   if(d.join){
    connected=true
    job.site.team??=new Partner(job.site)
    send(true,true)
   }else if(d.leave){
    job.site.team?.leave();send()
   }else if(d.sync)send(true,true)
   else if(playing&&d.controls)job.site.team?.receive(d.controls)
   break
  case 'crew':if(!playing&&job.handoff())send();break
  case 'pause':job?.site?.team?.clear();playing=false;clearTimeout(timer);resetInput();if(job&&!job.won&&!job.failed)save();break
  case 'down':
   if(d.key==='left'&&!queue.has(d.key))input.clicks=Math.min(2,input.clicks+1)
   queue.add(d.key);touch.add(d.key);break
  case 'up':queue.delete(d.key);break
  case 'clear':resetInput();break
  case 'move':input.dx+=d.dx;input.dy+=d.dy;input.wheel+=d.wheel;break
  case 'thumb':input.toggle=true;break
 }
}
function loop(){
 if(!playing)return
 clearTimeout(timer)
 const now=performance.now()
 if(trial?.prior)trial.gap=Math.max(trial.gap,now-trial.prior)
 clock.advance(now)
 const tick=job.tick
 // Yield between batches for input. Keep every remaining step in the bank,
 // including time spent in the solver itself, until the next worker task.
 while(!job.won&&!job.failed&&clock.take()){
  input.keys=touch.size?new Set([...queue,...touch]):queue
  const t=performance.now()
  if(trial&&job.tick===60){
   for(const u of job.bearings[0])job.release(u)
  }
  job.step(input);input.clicks=0;touch.clear()
  const cost=performance.now()-t
  peak=Math.max(peak,cost)
  if(mode==='auto'&&!job.fast&&clock.pressure(cost))job.useFast()
  if(trial&&job.tick===60){
   trial.start=performance.now();trial.cold=clock.lost
  }
  if(trial&&job.tick>60){
   trial.steps.push(performance.now()-t)
   if(job.tick===360){playing=false;break}
  }
  input.dx=input.dy=input.wheel=0;input.toggle=false
  if(job.tick-tick>=8||performance.now()-now>=10)break
 }
 if(job.tick!==tick)send()
 if(trial&&!playing){
  postMessage({type:'report',ms:performance.now()-trial.start,steps:trial.steps,gap:trial.gap,cold:trial.cold,lost:clock.lost-trial.cold,
   count:job.live.length,solver:job.fast?'Fast':'Rapier'})
  return
 }
 if(level.contract&&!job.won&&!job.failed&&Math.floor(job.tick/1800)>Math.floor(tick/1800))save(true)
 if(job.won||job.failed){playing=false;return}
 if(trial?.start)trial.prior=performance.now()
 const wait=(1-clock.due)*stepMs-(performance.now()-clock.last)
 if(wait<=0)wake.port2.postMessage(0)
 else timer=setTimeout(loop,Math.ceil(wait))
}
