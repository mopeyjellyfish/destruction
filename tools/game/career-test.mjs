import assert from 'node:assert/strict'
import source from '../../assets/level.json' with {type:'json'}
import {assemble} from './sites.mjs'
import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import {accept,buy,fresh,jobs,loadout,settle,rank,store} from './career.mjs'
import {materialFor} from './materials.mjs'
await init()
// Even without time bonuses, the required purchase chain is affordable.
// Buying optional gear first can be funded by replaying older work.
const state=fresh()
assert(!accept(state,1))
assert(!buy(state,'chain'))
for(const [i,id] of [null,'chain','excavator','dozer','crane',null].entries()){
 const task=jobs[i]
 if(id){
  assert(!accept(state,i))
  assert(buy(state,id))
  assert(!buy(state,id))
 }
 const run=accept(state,i)
 assert(run&&accept(state,i)===run)
 const level=assemble(structuredClone(source),task.id)
 for(const u of level.nodes){
  assert(u.links.every(k=>level.nodes[k]&&level.nodes[k]!==u))
  assert(u.mass>0&&u.p.every(Number.isFinite)&&u.s.every(x=>x>0))
  materialFor(u)
 }
 const contract=level.contract=loadout(state,task)
 const j=new Job(level)
 j.mount('excavator',parked('excavator'))
 const site=j.site=new Site(j,contract)
 assert(!site.blocked(site.p.x,site.p.y,site.p.z))
 assert.deepEqual(Object.keys(site.cars),contract.vehicles)
 site.choose(3);assert.notEqual(site.p.tool,3)
 assert(!j.won&&j.left>0)
 if(i>=2){
  assert.equal(site.p.near,i===2?'excavator':i===3?'dozer':'crane')
  site.interact();assert(!site.p.foot)
  site.interact();assert(site.p.foot)
 }else assert(!site.p.near)
 j.free()
 const result=settle(state,task,run,task.par*60+1)
 assert.equal(result.pay,task.pay)
 assert(!settle(state,task,run,0))
 assert.equal(rank(state),i+1)
 console.log(task.id,level.nodes.length,'bodies, closing balance',state.cash)
}
const repeat=accept(state,0)
assert.equal(settle(state,jobs[0],repeat,600).pay,1500)
assert.equal(state.records.shed.best,600)
assert.equal(state.records.shed.count,2)
assert.equal(rank(state),6)
// Exercise both saw sizes from the perimeter. Reposition only between
// posts, then use the ordinary tool input and let the collapse run.
for(const fast of [true,false])for(const tool of [0,1,2]){
 const task=jobs[+!!tool]
 const level=assemble(source,task.id)
 const contract=level.contract=loadout({owned:['hammer',store[tool].id]},task)
 const j=new Job(level)
 j.mount('excavator',parked('excavator'))
 const site=j.site=new Site(j,contract),p=site.p
 if(fast)j.useFast()
 const step=(held=false,dx=0)=>{j.step({keys:new Set(held?['left']:[]),dx});j.fx.length=0;j.changed.clear()}
 step()
 assert.equal(site.aim()?.u.kind,'stud')
 // Isolate any live gas/electric mains before taking down a serviced garage!
 for(const v of j.utilities.shutoffs()){
  const saved={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  Object.assign(p,{x:v.pos.x,y:.225,z:v.pos.z-.6,yaw:0})
  j.utilities.interact(p)
  Object.assign(p,saved)
 }
 const pins=j.bearings[0]
 for(const post of pins){
  if(post.live||j.won)continue
  const sign=Math.sign(post.p.x-11.95)||0
  const yaw=sign===1?Math.PI:sign===-1?0:Math.sign(post.p.z-1.8)*Math.PI/2
  Object.assign(p,{x:post.p.x-.94*Math.cos(yaw),z:post.p.z+.94*Math.sin(yaw),yaw,pitch:tool?-.67:-.48,y:.225})
  for(let t=0;t<24;t++)step()
  for(let t=0;t<250&&!post.live;t++)step(true,tool?(t>=7&&t<36?6:t>=42&&t<98?-6:0):0)
  for(let t=0;t<40;t++)step()
 }
 for(let t=0;t<600&&!j.won;t++)step()
 console.log(fast?'Fast':'Rapier',store[tool].name,j.score.progress+'%',j.score.posts,'posts')
 assert(j.won)
 j.free()
}

const {backup,restore}=await import('./career.mjs')
const copy=restore(backup(state))
assert.deepEqual(copy,{...state,next:1})
assert.throws(()=>restore(backup({...state,cash:-1})))
const side=fresh()
for(let i=6;i<jobs.length;i++){
 const task=jobs[i]
 if(task.need){
  assert(!accept(side,i))
  assert(buy(side,task.need[0]))
 }
 const run=accept(side,i)
 assert(run)
 const level=assemble(source,task.id)
 level.contract=loadout(side,task)
 const j=new Job(level)
 j.site=new Site(j,level.contract)
 j.useFast()
 assert(!j.site.blocked(j.site.p.x,j.site.p.y,j.site.p.z))
 assert(!j.won&&j.left>0)
 console.log(task.id,j.left,j.site.aim()?.u.kind)
 if(task.id!=='parking')assert.equal(j.site.aim()?.u.kind,['stud','glass','brick','glass','stud',null,'brick'][i-6])
 if(task.glazing)assert.equal(j.left,task.panes)
 if(task.decks){assert.equal(j.left,48);assert.equal(j.site.p.near,'excavator')}
 const keys=new Set(['left'])
 // Solid posts should flex and dent before their joints give way.
 const post=task.id==='pergola'||task.id==='twins'
 for(let n=0;n<180;n++)j.step({keys,dx:0})
 if(post){
  assert.equal(j.live.length,0)
  assert([...j.site.cuts.values()].some(list=>list.some(m=>m[5]===5)))
  for(let n=0;n<100&&!j.live.length;n++)j.step({keys,dx:0})
 }
 if(task.id!=='parking')assert(j.live.length>0)
 if(task.glazing)assert(j.left<task.panes)
 // Isolate live electrics if present on serviced side jobs (e.g. parking) before full drop
 for(const v of j.utilities.shutoffs()){
  const saved={x:j.site.p.x,y:j.site.p.y,z:j.site.p.z}
  Object.assign(j.site.p,{x:v.pos.x-.5,y:.225,z:v.pos.z})
  j.utilities.interact(j.site.p)
  Object.assign(j.site.p,saved)
 }
 // Remove the remaining supports to check propagation and the win test.
 for(const u of j.units){
  if(task.glazing?u.kind==='glass':['stack','lockup'].includes(task.id)?u.bed&&u.p.y<.9:u.post)j.release(u)
 }
 keys.clear()
 for(let n=0;n<640&&!j.won;n++)j.step({keys})
 assert(j.won)
 j.free()
 const bill=settle(side,task,run,500,j.score)
 assert.equal(bill.salvage,task.glazing&&j.score.preserved?task.salvage:0)
 assert(rank(side)>=1)
 assert(!accept(side,1))
}

// Salvage is optional. A replay never loses the base fee or pays twice.
for(const job of jobs.filter(j=>j.glazing)){
 const career=fresh(),i=jobs.indexOf(job)
 career.records.shed={count:1,best:300}
 for(const preserved of [true,false]){
  const run=accept(career,i)
  const bill=settle(career,job,run,job.par*60+1,{preserved})
  assert.equal(bill.pay,job.pay+(preserved?job.salvage:0))
  assert(!settle(career,job,run,100,{preserved:true}))
 }
}

// Marks belong to the career. A faster mixed-tool run keeps a previous
// specialist stamp and a slower run cannot replace the best time.
{
 const {stamps,stampCount}=await import('./career.mjs')
 const profile=fresh(),task=jobs[0]
 const finish=(ticks,used)=>settle(profile,task,accept(profile,0),ticks,{},used).earned
 assert.deepEqual(finish(9000,['hammer']),[true,false,true])
 assert.deepEqual(finish(600,['chain','hammer']),[false,true,false])
 assert.deepEqual(finish(800,['hammer']),[false,false,false])
 assert.deepEqual(stamps(task,profile.records.shed),[true,true,true])
 assert.equal(stampCount(restore(backup(profile))),3)
 assert.equal(profile.records.shed.best,600)
}
{
 const profile=fresh()
 for(const best of [16,31,12])settle(profile,jobs[0],accept(profile,0),3000,{chain:{best}})
 assert.equal(restore(backup(profile)).records.shed.peak,31)
}

// Shifts use a separate loaner kit, save slot and punch card. A replay
// can collect a missed bonus, never the same fee or punch a second time.
{
 const {dispatch,takeShift,closeShift}=await import('./career.mjs')
 const profile=fresh(),main=accept(profile,0)
 const start=20800
 for(let n=0;n<10;n++){
  const shift=dispatch(start+n+10*(n>=4))
  const {job,contract}=shift
  const data=assemble(structuredClone(source),job.id)
  data.contract=contract
  const j=new Job(data)
  j.mount(contract.vehicles[0]||'excavator',parked(contract.vehicles[0]||'excavator'))
  const site=j.site=new Site(j,contract)
  assert(!site.blocked(site.p.x,site.p.y,site.p.z),job.name)
  if(contract.vehicles.length)assert.equal(site.p.near,contract.vehicles[0])
  else assert.equal(site.p.tool,contract.p.tool)
  j.free()
  const run=takeShift(profile,shift)
  assert.equal(takeShift(profile,shift),run)
  const finish=(id,met,ticks)=>closeShift(profile,shift,id,ticks,{chain:{best:met?400:1},preserved:met})
  assert.equal(finish(run,false,1200).pay,(n+1)%5?750:2250)
  assert(!finish(run,true,1200))
  assert.equal(finish(takeShift(profile,shift),true,990).pay,250)
  assert.equal(finish(takeShift(profile,shift),true,1240).pay,0)
  assert.equal(profile.card.best,990)
  assert.equal(profile.card.punches,n+1)
  assert.equal(profile.runs.shed,main)
  assert.deepEqual(profile.owned,['hammer'])
  assert.deepEqual(profile.records,{})
  assert.deepEqual(restore(backup(profile)).card,profile.card)
 }
 assert.equal(profile.cash,13000)
 const old=dispatch(start+20),run=takeShift(profile,old)
 assert.notEqual(takeShift(profile,dispatch(start+21)),run)
 assert(!closeShift(profile,old,run,30,{}))
 console.log('Ten daily loaner kits, replay bonuses, missed days, rollover and backup passed')
}

// Dispatch uses its own checkpoint, loan kit and payments. Each seeded
// contract must have a real target and a reachable, clear starting position.
{
 const {order,ticketKit,markOrder,takeOrder,closeOrder,weeklyOrder,weeklyStage}=await import('./orders.mjs')
 const {hire,hireCost}=await import('./career.mjs')
 const book=fresh(),day=20500
 book.records.shed={best:1200,count:1}
 const lease=hire(book,1)
 assert(lease&&loadout(book,jobs[1]).tools.includes(1))
 assert.equal(settle(book,jobs[1],lease,1e5).pay,jobs[1].pay-hireCost(jobs[1]))
 assert.deepEqual(book.owned,['hammer'])
 for(let seed=12;seed<36;seed++){
  const t=order(seed),level=assemble(source,t.site,t.layout)
  assert.deepEqual(order(seed),t)
  markOrder(level,t)
  level.contract=ticketKit(t)
  const job=new Job(level)
  job.site=new Site(job,level.contract)
  const {x,y,z}=job.site.p
  assert(job.left>0&&!job.site.blocked(x,y,z))
  assert(level.nodes.every(n=>n.links.every(k=>level.nodes[k])))
  if(t.selective){
   assert.equal(job.left,job.units.filter(u=>u.target).length)
   assert(job.units.some(u=>u.protect))
   if(t.site==='shed'&&t.scope==='gates'){
    job.useFast()
    for(const part of job.units.filter(u=>u.target)){
     const p=job.site.p
     p.z=part.p.z;p.pitch=-.52
     for(let i=0;i<480&&!part.live;i++)job.step({keys:new Set(['left'])})
     assert(part.live)
    }
    for(let i=0;i<230&&!job.won;i++)job.step({keys:new Set()})
    assert(job.won&&job.score.preserved)
   }else{
    job.release(job.units.find(u=>u.protect))
    job.grade()
    assert(!job.score.preserved)
   }
  }
  job.free()
 }
 for(let i=0;i<4;i++){
  const t=weeklyOrder(book,day),run=takeOrder(book,t)
  const bill=closeOrder(book,t,run,3600,{preserved:true},day)
  assert.equal(bill.milestone,i===2?20000:0)
  assert(!closeOrder(book,t,run,3600,{},day))
 }
 assert.equal(weeklyStage(restore(backup(book)),day),3)
 assert.equal(weeklyStage(book,day+7),0)
 console.log('Dispatch objectives, door removal, rentals and weekly project passed')
}

{
 const {invest,company,pad}=await import('./company.mjs')
 const s=fresh()
 s.cash=100000
 assert(invest(s,'rake')&&!invest(s,'rake'))
 assert(invest(s,'crew'))
 assert.equal(company({head:'grab'}).head,'')
 for(const fast of [true,false]){
  const site=assemble(source,'shed')
  site.contract={...loadout(s,jobs[0]),head:'rake',crewEligible:true,recycle:true,assets:s.company.assets}
  const job=new Job(site)
  if(fast)job.useFast()
  assert.equal(job.rig.bodies[0].d,2)
  assert(!job.handoff())
  const item=job.units[0]
  job.release(item)
  item.p.set(pad.x,.3,pad.z);item.body.setLinvel({x:0,y:0,z:0},true)
  job.updatePose(item);job.updatePose(item);job.grade()
  assert.equal(job.score.kg,Math.floor(item.mass))
  item.p.x=pad.x+4;job.updatePose(item);job.grade()
  assert.equal(job.score.kg,0)
  job.score.progress=58
  assert(job.handoff()&&!job.handoff())
  const bill=settle(s,jobs[0],accept(s,0),10,job.score,['hammer'])
  assert.equal(bill.fee,125);assert.equal(bill.pay,1125)
  assert(!bill.earned[1]&&!bill.earned[2])
  job.free()
 }
 assert.deepEqual(restore(backup(s)).company,s.company)
 console.log('Sorting rake, material credit, crew invoice and workshop backup passed')
}

{
 const {order,markOrder,ticketKit,districtNumber,districtOpen,closeOrder,takeOrder,ranking}=await import('./orders.mjs')
 const profile=fresh()
 assert(!districtOpen(profile,order(districtNumber(profile))))
 profile.records.tower={best:1200,count:1}
 const heights=new Set()
 for(let k=0;k<18;k++){
  const t=order(districtNumber(profile))
  const level=assemble(source,t.site,t.layout)
  assert(level.nodes.every((n,i)=>n.links.every(j=>level.nodes[j]&&j!==i)))
  assert(level.nodes.every(n=>n.model!=='pier'||n.p[1]<3.28||n.links.length===1))
  if(!t.stage)heights.add(t.layout.floors)
  const bill=closeOrder(profile,t,takeOrder(profile,t),1000,{},20000)
  assert.equal(bill.milestone,k%6===5?50000:0)
 }
 assert.equal(heights.size,2)
 assert.equal(restore(backup(profile)).district,18)
 for(let i=1000;i<1008;i++){
  const t=order(i),level=structuredClone(source)
  markOrder(level,t)
  level.contract=ticketKit(t)
  const job=new Job(level)
  job.site=new Site(job,level.contract)
  const {x,y,z}=job.site.p
  assert(!job.site.blocked(x,y,z)&&job.site.aim()?.u.target,t.name)
  assert(job.score.preserved&&job.score.left>0)
  if(t.scope==='vanity'){
   for(let t=0;t<550&&!job.won;t++)job.step({keys:new Set(['left'])})
   assert(job.score.preserved&&job.won)
  }
  job.free()
 }
 assert.deepEqual(ranking('B2345:160,ABC12:402,INVALID:0,ABC12:101'),[['ABC12',101],['B2345',160]])
 console.log('Eight renovation starts, shared times and three full district cycles passed')
}

// A fit-out has to fit between the pier collars and curtain walls for
// every footprint. All commercial modules turn in 90 degree increments.
{
 const {order,ticketKit,markOrder,districtSeed,commercialSeed,nextTicket}=await import('./orders.mjs')
 for(const [from,to] of [[23,1000],[1007,2000],[2004,3000],[3006,4000],[4003,24]]){
  assert.equal(nextTicket(from),to)
  assert.equal(nextTicket(to,-1),from)
 }
 function checkRoom(level){
  const span=(u,i)=>u.s[i!==1&&Math.abs(u.q[1])>.7&&Math.abs(u.q[1])<.71?2-i:i]
  for(const n of level.nodes.slice(level.shellSize)){
   assert(n.storey>=0)
   for(const wall of level.nodes){
    if(!wall.post&&wall.model!=='facadeGlass'&&wall.model!=='lowFrame'&&wall.model!=='highFrame')continue
    const touches=n.p.every((v,i)=>2*Math.abs(v-wall.p[i])<span(n,i)+span(wall,i)-.001)
    assert(!touches,n.id+' intersects '+wall.id)
   }
   const support=level.nodes[n.links[0]]
   if(n.model==='desktopLCD')assert.equal(support.model,'workDesk')
   else if(n.storey||n.model==='pendant'){
    assert.equal(support.model,'slabTile')
    assert.equal(n.p[1]<support.p[1],n.model==='pendant')
   }else assert.equal(n.links.length,0)
  }
 }
 for(let seed=districtSeed;seed<districtSeed+18;seed++){
  const t=order(seed)
  checkRoom(assemble(source,t.site,t.layout))
 }
 for(const fast of [true,false]){
  const office=assemble(source,'office')
  checkRoom(office)
  const j=new Job(office)
  if(fast)j.useFast()
  const monitor=j.units.find(u=>u.storey===1&&u.model==='desktopLCD')
  const desk=j.units[monitor.links[0]],slab=j.units[desk.links[0]]
  const other=j.units.find(u=>!u.storey&&u.model==='desktopLCD')
  j.release(slab);j.resolve()
  assert(desk.live&&monitor.live&&!other.live)
  j.free()
 }
 for(const [offset,count] of [3,2,6,3,4].entries()){
  const t=order(commercialSeed+offset)
  const level=assemble(source,t.site,t.layout)
  markOrder(level,t);level.contract=ticketKit(t)
  const j=new Job(level),s=j.site=new Site(j,level.contract)
  j.useFast()
  const {x,y,z}=s.p
  assert(!s.blocked(x,y,z)&&s.aim()?.u.target,t.name)
  assert.equal(j.left,count)
  if(t.scope==='pendant')for(let i=-24;i<=24;i++)assert(!s.blocked(x,y,z+i*.1))
  assert(j.units.every(u=>!u.target||u.storey===0))
  for(let tick=0;tick<360&&j.left===count;tick++)j.step({keys:new Set(['left'])})
  assert.equal(j.left,count-1,t.name)
  assert(j.score.preserved)
  for(const u of j.units)if(u.target&&!u.live)j.release(u)
  for(let tick=0;tick<250&&!j.won;tick++)j.step({keys:new Set()})
  assert(j.won&&j.score.preserved,t.name)
  j.free()
 }
 console.log('Commercial fit, floor support, five strip-outs and preservation passed')
}

{
 const {offer,sign,currentOffer,expenses,invoice}=await import('./offers.mjs')
 const {invest}=await import('./company.mjs')
 const s=fresh(),client=offer(s,0)
 assert(!sign(s,offer(s,2)))
 const rival=offer(s,1)
 const run=sign(s,client)
 assert.equal(sign(s,client),run)
 assert(!sign(s,rival))
 assert(!invoice(s,rival,run,80,{}))
 assert.equal(currentOffer(s).seed,client.seed)
 s.cash=100000
 assert(invest(s,'service'))
 assert.equal(currentOffer(s).offer.rate,client.offer.rate)
 s.cash=0
 assert.equal(expenses(client,3600),101)
 assert(expenses(client,3600000)<=client.pay*.45)
 const receipt=invoice(s,client,run,900,{preserved:true},['hammer'])
 assert.equal(s.cash,receipt.pay)
 assert.equal(s.company.orders,1)
 assert.equal(s.company.reputation,4)
 assert.equal(receipt.pay,client.pay+receipt.salvage+receipt.bonus-receipt.costs)
 assert(!invoice(s,client,run,900,{preserved:true}))
 assert(!sign(s,client))
 const next=currentOffer(s)
 assert.equal(next.scope,'vanity')
 const penalty=invoice(s,next,sign(s,next),100000,{preserved:false})
 assert.equal(penalty.change,-2)
 assert.equal(penalty.bonus,0)
 assert.equal(penalty.salvage,0)
 for(let i=0;i<2;i++){
  const t=offer(s,1)
  assert(invoice(s,t,sign(s,t),100,{preserved:true}))
 }
 const large=offer(s,2)
 assert.equal(s.company.reputation,10)
 s.cash=400000
 assert(large.offer.rate<450)
 assert(invest(s,'haul')&&invest(s,'broker'))
 const revised=offer(s,2)
 assert(revised.pay>large.pay&&expenses(revised,3600)<expenses(large,3600))
 assert(sign(s,revised))
 assert.deepEqual(restore(backup(s)).company,s.company)
 assert(!restore(backup(s)).runs.client)
 console.log('Client choice, net invoice, reputation, operating costs and bid turnover passed')
}

{
 const {advanceSeason,achievements,finishesFor,seasonalCard,quarter}=await import('./honours.mjs')
 const {company,record}=await import('./company.mjs')
 const s=fresh()
 const dec=quarter(new Date('2026-12-01T00:00Z'))
 assert.equal(dec,quarter(new Date('2027-02-28T23:59Z')))
 assert.equal(dec+1,quarter(new Date('2027-03-01T00:00Z')))
 const c=s.company=company()
 for(const [i,tool] of ['hammer','recip','crane','sds'].entries()){
  for(let k=0;k<8;k++)advanceSeason(c,{chain:{best:30}},[tool],dec+i)
  assert.equal(c.seasons,i+1)
  assert(seasonalCard(c,dec+i).done)
  assert(!seasonalCard(c,dec+i+1).done)
 }
 assert.equal(company({paint:6}).paint,0)
 assert.deepEqual(finishesFor(c),[0,4,5,6,7])
 c.paint=6
 const restored=restore(backup(s))
 assert.equal(restored.company.colors,15)
 assert.equal(restored.company.paint,6)
 for(let i=0;i<5;i++)record(restored,{preserved:true,kg:250,chain:{best:100}},1000,['hammer'])
 assert.equal(achievements(restored).filter(a=>a.done).length,5)
 assert.deepEqual(finishesFor(restored.company),[0,1,4,5,6,7])
 console.log('Season boundaries, all four paints, achievement progress and career transfer passed')
}
{
 const {order,markOrder,ticketKit,estatesSeed}=await import('./orders.mjs')
 for(const [offset,count] of [0,8,10,0,2,8,0].entries()){
  const t=order(estatesSeed+offset)
  const level=assemble(source,t.site,t.layout)
  markOrder(level,t);level.contract=ticketKit(t)
  const j=new Job(level),s=j.site=new Site(j,level.contract)
  j.useFast()
  const {x,y,z}=s.p
  assert.equal(j.bearings[0].length,12)
  assert(!s.blocked(x,y,z),t.name)
  assert(count?s.aim()?.u.target:s.p.near===t.gear,t.name)
  if(count)assert.equal(j.left,count)
  for(let tick=0;tick<540&&j.left===count;tick++)j.step({keys:new Set(['left','shift'])})
  if(count)assert(j.left<count&&!j.lost,t.name)
  j.free()
 }
}
console.log('Seven estate contracts, machine access and initial targets passed')
