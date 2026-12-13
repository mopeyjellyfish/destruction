// Time is accumulated in tick units. Unspent fractions and whole steps survive
// a yield to the worker event loop. Pausing explicitly ends the current epoch.
export const hz=60, dt=1/hz, stepMs=1000/hz
export const settleTicks=hz*3
export class Clock{
 constructor(){this.reset(0)}
 reset(now){
  this.last=now;this.due=0;this.lost=0;this.slow=0;this.recovering=false
 }
 advance(now){
  const elapsed=Math.max(0,now-this.last),ticks=elapsed/stepMs
  this.last=now
  this.due+=ticks
  // A delayed browser callback can arrive hundreds of ms late even
  // while individual steps are cheap. Repay that gap over short batches.
  // Keep the usual 250 ms bound for sustained overload and OS suspension.
  if(elapsed>=1000)this.recovering=false
  else if(elapsed>=250)this.recovering=true
  else if(this.due<=hz/4)this.recovering=false
  const limit=this.recovering?hz:hz/4
  if(this.due>limit){this.lost+=(this.due-limit)*stepMs;this.due=limit}
 }
 take(){
  if(this.due<1-1e-9)return false
  this.due=Math.max(0,this.due-1)
  return true
 }
 pressure(ms){
  // Ignore a lone expensive frame, respond quickly to repeated overruns.
  this.slow=Math.max(0,this.slow+Math.min(2.5,ms/stepMs-.77))
  return this.slow>=5
 }
}
