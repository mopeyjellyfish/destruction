import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import level from '../../assets/level.json' with {type:'json'}
await init()
for(const [name,x,z,yaw,pitch] of [['door',6.69,5.19,0,-.45],['panel',6.84,4.575,0,-.63],['wall',8.97,1.2,Math.PI,-.25],['stud',6.68,1.4,0,-.25]]){
 const job=new Job(level)
 job.mount('excavator',parked('excavator'))
 const site=job.site=new Site(job)
 job.useFast()
 Object.assign(site.p,{x,y:x>8?.225:0,z,yaw,pitch})
 const begin=site.aim()
 const time=[],strike=[]
 const keys=new Set(['left'])
 for(let i=0;i<220;i++){
  const t=performance.now()
  job.step({keys})
  const ms=performance.now()-t
  time.push(ms)
  if(site.p.motor.age===0&&site.p.connected)strike.push(ms)
  job.changed.clear();job.fx.length=0;site.updates.clear()
 }
 time.sort((a,b)=>a-b)
 console.log(name,begin.u.model,'ms p95',time[209].toFixed(2),'peak',time.at(-1).toFixed(2),'hit ticks',strike.map(ms=>ms.toFixed(2)))
 job.free()
}
