import assert from 'node:assert/strict'
import source from '../../assets/level.json' with {type:'json'}
import {assemble} from './sites.mjs'
import {Job,init} from './physics.mjs'
import {Site} from './site.mjs'
import {jobs,fresh,accept,settle,loadout} from './career.mjs'
import {invest} from './company.mjs'
import {order,ticketKit,utilitySeed,nextTicket} from './orders.mjs'
import {utilityProfile} from './utilities.mjs'

await init()

// 1. Realistic varied utility profiles: NOT all buildings have gas + electric!
{
 // Unserviced outdoor/simple structures have ZERO utilities
 for(const id of ['pergola','screens','stack','shed','twins','lockup']){
  const lvl=assemble(structuredClone(source),id)
  assert.equal(lvl.utilities.length,0,id+' base should be unserviced (no gas/electric)')
 }
 // Glasshouse base has water ONLY (no gas or electric)
 const gh=utilityProfile('glasshouse',{})
 assert(!gh.gas&&!gh.elec&&gh.water,'glasshouse base should be water-only')
 // Parking & Barn have electrics + water, NO city gas!
 for(const id of ['parking','barn']){
  const p=utilityProfile(id,{})
  assert(!p.gas&&p.elec&&p.water,id+' should have electric + water, NO gas')
 }
 // All-electric bungalow variant (seed=3) has NO gas; standard bungalow has Gas + Electric + Water!
 assert(!utilityProfile('bungalow',{seed:3}).gas&&utilityProfile('bungalow',{seed:3}).elec)
 assert(utilityProfile('bungalow',{}).gas&&utilityProfile('bungalow',{}).elec&&utilityProfile('bungalow',{}).water)
 // Serviced buildings generate valid finite utility meshes
 for(const id of ['garage','bungalow','house','office','tower','parking','warehouse','barn']){
  const lvl=assemble(structuredClone(source),id)
  assert(lvl.utilities.length>=3,id+' should have utilities')
  for(const u of lvl.utilities){
   assert(u.p.every(Number.isFinite)&&u.q.every(Number.isFinite)&&u.s.every(x=>x>0),id+' bad utility '+u.type)
  }
 }
 console.log('1. Realistic per-building utility profiles verified (unserviced, water-only, elec-only, gas+elec)')
}

// 2. Safe Prep workflow: isolate gas, power & water on Bungalow -> Safe Prep bonus!
{
 const lvl=assemble(structuredClone(source),'bungalow')
 lvl.contract=loadout({...fresh(),owned:['hammer','excavator']},jobs[2])
 const j=new Job(lvl)
 j.site=new Site(j,lvl.contract)
 j.useFast()
 const shutoffs=j.utilities.shutoffs()
 assert.equal(shutoffs.length,3,'bungalow should have gas, elec, water shutoffs')
 assert.equal(j.utilities.unisolatedRequired(),true)
 for(const v of shutoffs){
  Object.assign(j.site.p,{x:v.pos.x-.7,y:.225,z:v.pos.z,yaw:0,pitch:0})
  assert(j.utilities.interact(j.site.p),'should isolate '+v.type)
 }
 const sum=j.utilities.summary()
 assert.equal(sum.prepped,true)
 assert.equal(sum.needIsolate,false)
 assert.equal(sum.gasOn,false)
 assert.equal(sum.elecOn,false)
 assert.equal(sum.waterOn,false)
 // Smashing an isolated gas pipe produces zero leak and zero blast!
 const gasPipe=j.utilities.items.find(it=>it.type==='gas_pipe')
 j.utilities.damageItem(gasPipe,2,gasPipe.pos,true,'tool')
 assert.equal(gasPipe.state,'blown')
 assert.equal(j.utilities.blasts,0)
 assert.equal(j.failed,null)
 // Check Safe Prep cash bonus (+15%, and +25% with hazmat_gear)
 const s1={...fresh(),cash:5000,owned:['hammer','excavator'],records:{shed:{count:2,best:600},garage:{count:2,best:600}}}
 const r1=accept(s1,2)
 const bill1=settle(s1,jobs[2],r1,jobs[2].par*60+10,{utilities:sum},['excavator'])
 assert.equal(bill1.prepBonus,Math.round(jobs[2].pay*.15))
 invest(s1,'hazmat_gear')
 const r2=accept(s1,2)
 const bill2=settle(s1,jobs[2],r2,jobs[2].par*60+10,{utilities:sum},['excavator'])
 assert.equal(bill2.prepBonus,Math.round(jobs[2].pay*.25))
 j.free()
 console.log('2. Safe Prep isolation & +15%/+25% Hazmat bonus verified')
}

// 3. Unisolated Live Gas + Live Wiring Explosion -> MUST FAIL CONTRACT!
{
 const lvl=assemble(structuredClone(source),'bungalow')
 lvl.contract=loadout({...fresh(),owned:['hammer','excavator']},jobs[2])
 const j=new Job(lvl)
 j.site=new Site(j,lvl.contract)
 j.useFast()
 const gasPipe=j.utilities.items.find(it=>it.type==='gas_pipe')
 const outlet=j.utilities.items.find(it=>it.type==='elec_outlet')
 assert(outlet,'bungalow should have interior electrical outlets/junction boxes')
 j.utilities.damageItem(gasPipe,2,gasPipe.pos,false,'tool')
 assert.equal(gasPipe.state,'leaking')
 for(let t=0;t<90;t++)j.step({keys:new Set()})
 // Break live electrical outlet (power NOT isolated!) -> sparks -> ignites spreading gas -> BOOM -> CONTRACT FAILED!
 j.utilities.damageItem(outlet,2,outlet.pos,true,'tool')
 assert.equal(outlet.state,'arcing')
 let ublasts=0,snaps=0
 const stepTimes=[]
 for(let t=0;t<240&&!j.failed;t++){
  const t0=performance.now()
  j.step({keys:new Set()})
  stepTimes.push(performance.now()-t0)
  for(const e of j.fx){
   if(e[0]==='ublast')ublasts++
   if(e[0]==='snap')snaps++
  }
  j.fx.length=0
 }
 stepTimes.sort((a,b)=>a-b)
 const p95=stepTimes[Math.floor(stepTimes.length*.95)]
 const mean=stepTimes.reduce((a,b)=>a+b,0)/stepTimes.length
 assert(ublasts>=1&&ublasts<=14,'expected bounded chain of gas explosions, got '+ublasts)
 assert(j.live.length>=15,'gas explosion must shatter structural pieces')
 assert(j.failed,'contract MUST FAIL when unisolated gas/electrics explode!')
 assert.equal(j.failed.code,'utility_explosion')
 assert.equal(j.won,false)
 assert(j.failed.missed.some(m=>m.net==='gas'&&!m.isolated))
 assert(p95<16.7,'p95 physics step exceeded 16.7ms budget: '+p95.toFixed(2)+'ms')
 console.log('3. Unisolated gas + live wiring explosion -> CONTRACT FAILED verified:',ublasts,'blasts,',j.live.length,'pieces,',snaps,'snaps | mean',mean.toFixed(2)+'ms, p95',p95.toFixed(2)+'ms')
 j.free()
}

// 3b. Rupturing live wiring in an electric-only garage & ignoring the 5s emergency countdown -> CONTRACT FAILED (unisolated_demo)!
{
 const lvl=assemble(structuredClone(source),'garage',{seed:1,length:5,window:2})
 lvl.contract=loadout({...fresh(),owned:['hammer','chain']},jobs[1])
 const j=new Job(lvl)
 j.site=new Site(j,lvl.contract)
 j.useFast()
 assert(!j.utilities.summary().hasGas&&j.utilities.summary().hasElec,'seed=1 garage should be electric-only')
 const outlet=j.utilities.items.find(it=>it.type==='elec_outlet')
 j.utilities.damageItem(outlet,2,outlet.pos,true,'tool')
 for(let t=0;t<360&&!j.failed;t++)j.step({keys:new Set()})
 assert(j.failed,'ignoring live unisolated wiring MUST FAIL!')
 assert.equal(j.failed.code,'unisolated_demo')
 assert.equal(j.won,false)
 j.free()
 console.log('3b. Ignoring 5s emergency countdown on unisolated live wiring -> CONTRACT FAILED verified')
}

// 3c. Racing to shut off valves during the 5s emergency countdown SAVES the job!
{
 const lvl=assemble(structuredClone(source),'garage')
 lvl.contract=loadout({...fresh(),owned:['hammer','chain']},jobs[1])
 const j=new Job(lvl)
 j.site=new Site(j,lvl.contract)
 j.useFast()
 const gasPipe=j.utilities.items.find(it=>it.type==='gas_pipe')
 j.utilities.damageItem(gasPipe,2,gasPipe.pos,false,'tool')
 for(let t=0;t<25;t++)j.step({keys:new Set()})
 assert.equal(j.utilities.emergencyActive,true,'rupturing live pipe should start emergency countdown')
 // Sprint to both shutoffs and isolate them in time!
 for(const v of j.utilities.shutoffs()){
  Object.assign(j.site.p,{x:v.pos.x,y:.225,z:v.pos.z-.5})
  j.utilities.interact(j.site.p)
 }
 j.step({keys:new Set()})
 assert.equal(j.utilities.emergencyActive,false,'isolating in time must clear emergency!')
 assert.equal(j.failed,null)
 j.free()
 console.log('3c. Isolating live valves before 5s emergency expires saves contract verified')
}

// 4. Emergent water suppression + water-on-live-electrics short circuit!
{
 const lvl=assemble(structuredClone(source),'garage')
 const j=new Job(lvl)
 j.site=new Site(j)
 j.useFast()
 const waterPipe=j.utilities.items.find(it=>it.type==='water_pipe')
 const gasPipe=j.utilities.items.find(it=>it.type==='gas_pipe')
 const elec=j.utilities.items.find(it=>it.type==='elec_panel')
 waterPipe.pos.copy(gasPipe.pos).add({x:.5,y:0,z:0})
 j.utilities.damageItem(gasPipe,2,gasPipe.pos,false,'tool')
 const gasBefore=gasPipe.gas
 j.utilities.damageItem(waterPipe,2,waterPipe.pos,false,'tool')
 assert.equal(waterPipe.state,'spraying')
 for(let t=0;t<30;t++)j.step({keys:new Set()})
 assert(gasPipe.gas<gasBefore,'water spray must suppress nearby gas buildup')
 waterPipe.pos.copy(elec.pos).add({x:.5,y:0,z:0})
 j.utilities.damageItem(elec,2,elec.pos,false,'tool')
 let shorts=0
 for(let t=0;t<60;t++){
  j.step({keys:new Set()})
  shorts+=j.fx.filter(e=>e[0]==='uarc'&&e[5]==='short').length
  j.fx.length=0
 }
 assert(shorts>=1,'water spray near live electrics must trigger short-circuit arcs')
 j.free()
 console.log('4. Water gas-suppression & wet electrical short-circuit verified ('+shorts+' shorts)')
}

// 5. Road Flare toss ignites propane tank!
{
 const lvl=assemble(structuredClone(source),'garage')
 const j=new Job(lvl)
 j.site=new Site(j)
 j.useFast()
 const tank=j.utilities.items.find(it=>it.type==='propane')
 assert(tank,'garage should have a propane tank')
 Object.assign(j.site.p,{x:tank.pos.x-1.2,y:.225,z:tank.pos.z,yaw:0,pitch:-.2})
 assert(j.utilities.tossFlare(j.site.p))
 assert.equal(j.utilities.flares.length,1)
 j.utilities.flares[0].pos.copy(tank.pos).add({x:-.4,y:0,z:0})
 j.utilities.flares[0].vel.set(0,0,0)
 for(let t=0;t<280&&j.utilities.blasts===0;t++)j.step({keys:new Set()})
 for(let t=0;t<14;t++)j.step({keys:new Set()})
 assert(j.utilities.blasts>=1,'road flare beside propane tank must detonate it')
 assert(j.live.length>0,'propane explosion must blow apart the garage')
 j.free()
 console.log('5. Road flare heating & detonating propane tank verified')
}

// 6. Sledgehammer RMB Power Slam feel, charge & shockwave!
{
 const lvl=assemble(structuredClone(source),'shed')
 lvl.contract={...loadout(fresh(),jobs[0]),assets:['heavy_sledge']}
 const j=new Job(lvl)
 j.site=new Site(j,lvl.contract)
 j.useFast()
 const p=j.site.p
 for(let t=0;t<34;t++)j.step({keys:new Set(['right'])})
 assert(p.motor.charge>=.95,'sledgehammer Power Slam must charge with RMB')
 let slamFx=0,peakSpeed=0
 for(let t=0;t<35;t++){
  j.step({keys:new Set()})
  peakSpeed=Math.max(peakSpeed,p.motor.hitSpeed)
  slamFx+=j.fx.filter(e=>e[0]==='slam').length
  j.fx.length=0
 }
 assert(peakSpeed>10.5,'Power Slam must exceed normal hit speed, got '+peakSpeed.toFixed(2))
 assert(slamFx>=1,'Power Slam must emit slam impact fx')
 assert(j.utilities.powerSlams>=1,'Power Slam counter should increment')
 assert(j.live.length>=1,'Power Slam on corner post must release pieces')
 j.free()
 console.log('6. Sledgehammer Power Slam verified (peak speed',peakSpeed.toFixed(2)+' m/s, slam fx',slamFx+')')
}

// 7. Checkpoint save & restore preserves utility states & flares!
{
 const lvl=assemble(structuredClone(source),'bungalow')
 const j=new Job(lvl)
 j.site=new Site(j)
 j.useFast()
 const v0=j.utilities.shutoffs()[0]
 Object.assign(j.site.p,{x:v0.pos.x-.5,y:.225,z:v0.pos.z,yaw:0,pitch:0})
 j.utilities.interact(j.site.p)
 const saved=JSON.parse(JSON.stringify(j.utilities.state()))
 const j2=new Job(lvl)
 j2.site=new Site(j2)
 j2.utilities.restore(saved)
 assert.equal(j2.utilities.shutCount,1)
 assert.equal(j2.utilities.items[v0.id].state,'safe')
 j.free();j2.free()
 console.log('7. Utility checkpoint save/restore verified')
}

// 8. All 6 Hazard / Volatile Dispatch Contracts (5000..5005)!
{
 for(let s=utilitySeed;s<utilitySeed+6;s++){
  const t=order(s)
  assert(t.hazardJob&&t.prepPay>0)
  const lvl=assemble(structuredClone(source),t.site,t.layout)
  lvl.contract=ticketKit(t)
  const j=new Job(lvl)
  j.site=new Site(j,lvl.contract)
  assert(Number.isFinite(j.site.p.x)&&Number.isFinite(j.site.p.z),t.name+' finite spawn')
  assert(!j.site.blocked(j.site.p.x,j.site.p.y,j.site.p.z),t.name+' spawn blocked')
  assert(j.utilities.items.length>=4,t.name+' needs rich utilities')
  j.free()
 }
 assert.equal(nextTicket(utilitySeed+5),utilitySeed)
 assert.equal(nextTicket(utilitySeed,-1),utilitySeed+5)
 console.log('8. All 6 Hazard & Volatile Blast dispatch contracts verified')
}
