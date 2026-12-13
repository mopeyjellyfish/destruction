// Time is accumulated in tick units. Unspent fractions and whole steps survive
// a yield to the worker event loop. Pausing explicitly ends the current epoch.
export const hz=60, dt=1/hz, stepMs=1000/hz
export const settleTicks=hz*3
export class Clock{
 constructor(){this.reset(0)}
 reset(now){
  this.last=now;this.due=0;this.lost=0;this.slow=0
 }
 advance(now){
  const ticks=Math.max(0,now-this.last)/stepMs
  this.last=now
  this.due+=ticks
  // Bound recovery from an OS suspension. Report any dropped time in the HUD.
  if(this.due>15){this.lost+=(this.due-15)*stepMs;this.due=15}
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
