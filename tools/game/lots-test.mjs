import assert from 'node:assert/strict'
import source from '../../assets/level.json' with {type:'json'}
import {assemble} from './sites.mjs'
import {experience,leads,open,rank,accept,backup,careerJob,fresh,hire,jobs,loadout,nextSite,restore,settle,store} from './career.mjs'
import {blockPlan} from './block.mjs'
import {Job,init} from './physics.mjs'
import {Site} from './site.mjs'

const profile=()=>({...fresh(),world:71968,owned:store.map(s=>s.id)})
const legacy={...fresh(),runs:{shed:41},next:42}
assert.equal(careerJob(legacy,0),jobs[0])
assert.equal(accept(legacy,0),41)
settle(legacy,jobs[0],41,300)
assert.equal(careerJob(legacy,0).number,2)
const prior={...fresh(),world:71968,runs:{shed:44},lots:{shed:1}}
const previous=careerJob(prior,0)
assert(!previous.draw&&!previous.layout.residential)
prior.records.glasshouse={count:3,best:120}
assert.deepEqual(careerJob(prior,0),previous)
const quote=careerJob(legacy,1)
assert(hire(legacy,1))
assert.deepEqual(careerJob(legacy,1),quote)
const book=profile()
const starter={...fresh(),world:411}
const garage=jobs.findIndex(j=>j.id==='lockup')
assert.deepEqual(leads(starter).slice(0,2),[0,garage])
const masonry=careerJob(starter,garage),run=accept(starter,garage)
assert(run&&open(starter,garage))
assert.equal(loadout(starter,masonry).p.tool,3)
assert.deepEqual(starter.owned,['hammer'])
const unsigned=careerJob(starter,7)
settle(starter,careerJob(starter,0),accept(starter,0),300)
assert.deepEqual(careerJob(starter,garage),masonry)
assert.equal(leads(starter)[0],garage)
assert.notEqual(careerJob(starter,7).layout.seed,unsigned.layout.seed)
settle(starter,masonry,run,300)
assert.equal(experience(starter),3)
settle(starter,careerJob(starter,7),accept(starter,7),200)
assert.equal(rank(starter),2)
assert(open(starter,2)&&!starter.records.garage)
assert.deepEqual(leads(starter),leads(restore(backup(starter))))
for(let world=0;world<256;world++){
 const s={...fresh(),world}
 for(let k=0;k<4;k++){
  const list=leads(s)
  assert.equal(list.length,3)
  assert(list.every(i=>open(s,i)&&Number.isFinite(careerJob(s,i).pay)))
  const i=list[0]
  s.owned=profile().owned
  settle(s,careerJob(s,i),accept(s,i),300)
 }
}
for(let i=0;i<6;i++){
 assert.equal(nextSite(book),i)
 const job=careerJob(book,i),run=accept(book,i)
 assert.deepEqual(careerJob(structuredClone(book),i),job)
 settle(book,job,run,300)
 assert(!settle(book,job,run,300))
 assert.notEqual(careerJob(book,i).layout.seed,job.layout.seed)
}
for(let round=0;round<10;round++){
 const seen=new Set()
 for(let n=0;n<jobs.length;n++){
  const index=nextSite(book),job=careerJob(book,index)
  assert.equal(nextSite(restore(backup(book))),index)
  assert.deepEqual(careerJob(restore(backup(book)),index),job)
  seen.add(index)
  settle(book,job,accept(book,index),300)
 }
 assert.equal(seen.size,jobs.length)
}
const paid=careerJob(book,0)
settle(book,paid,accept(book,0),300)
accept(book,0,paid.number,paid.draw)
assert.deepEqual(careerJob(book,0),paid)
assert.deepEqual(blockPlan('town',10),blockPlan('town',10))
assert.notDeepEqual(blockPlan('farm',10),blockPlan('farm',11))
// Test both client requests, failed bonuses and single settlement.
const bonuses=new Set()
for(let world=0;world<16;world++)for(const pass of [true,false]){
 const s={...profile(),world}
 settle(s,careerJob(s,0),accept(s,0),100)
 const j=careerJob(s,0),signed=accept(s,0)
 bonuses.add(!!j.chainGoal)
 const result=settle(s,j,signed,600,{chain:{best:pass?100:0}},[pass?'hammer':'recip'])
 assert.equal(result.extra,pass?j.extraPay:0)
 assert.equal(result.pay,j.pay+result.bonus+result.extra)
 assert.equal(settle(s,j,signed,600),undefined)
}
assert.equal(bonuses.size,2)
await init()
// Exercise the loaner on every elevation. Move between points around the
// garage, leaving all fracture and collapse decisions to the live solver.
{
 const level=assemble(source,'lockup')
 level.contract=loadout(fresh(),jobs[garage])
 const sim=new Job(level)
 sim.site=new Site(sim,level.contract)
 sim.useFast()
 const p=sim.site.p,held={keys:new Set(['left']),dx:0},idle={keys:new Set()}
 const step=input=>{sim.step(input);sim.fx.length=0;sim.changed.clear()}
 for(const [x,z,yaw,n] of [[8.67,.28,0,16],[13.95,-.87,-Math.PI/2,21],
  [15.23,3.45,Math.PI,16],[9.95,4.47,Math.PI/2,21]]){
  Object.assign(p,{x,y:.225,z,yaw,pitch:-.72})
  for(let i=0;i<n&&!sim.won;i++){
   for(let tick=0;tick<65;tick++)step(held)
   p.x=x+(i+1)*.2*Math.sin(yaw);p.z=z+(i+1)*.2*Math.cos(yaw)
  }
  for(let tick=0;tick<100&&!sim.won;tick++)step(idle)
 }
 assert(sim.won)
 assert.deepEqual(p.used,['sds'])
 console.log('Loaned breaker cleared',sim.score.progress+'% of the brick garage')
 sim.free()
}
const original=JSON.stringify(source)
for(const [i,base] of jobs.entries()){
 const layouts=new Set(),maps=new Set(),state=profile()
 for(let count=0;count<12;count++){
  state.records[base.id]={count,best:300}
  const j=careerJob(state,i),l=assemble(source,j.id,j.layout)
  maps.add(j.environment)
  const {nodes}=l
  layouts.add(nodes.length)
  assert(nodes.filter(n=>n.tree).length===1)
  assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length)
  for(const u of nodes){
   assert(u.p.every(Number.isFinite)&&u.mass>0)
   for(const k of u.links)assert(nodes[k]&&nodes[k]!==u,u.id)
   if(u.model==='pier'&&u.p[1]>3){
    const floor=nodes[u.links[0]]
    assert.equal(floor.model,'slabTile')
    assert.equal(floor.p[0],u.p[0]);assert.equal(floor.p[2],u.p[2])
   }
  }
  for(const k of l.rests){
   const seat=nodes[k],support=nodes[seat.links[0]]
   assert(Math.abs(seat.p[2]-support.p[2])<.01)
  }
  if(j.decks)assert.equal(nodes.filter(n=>n.model==='slabTile').length,j.slabs)
  if(j.glazing)assert.equal(nodes.filter(n=>n.kind==='glass').length,j.panes)
  if(j.id==='stack'){
   assert.equal(nodes.length,j.layout.courses*10+2)
   assert.equal(nodes.find(n=>n.id==='flue').links.length,10)
  }
  if(count>=(['bungalow','house','tower','office'].includes(j.id)?3:8))continue
  l.contract=loadout(state,j)
  const sim=new Job(l)
  try{
   const site=sim.site=new Site(sim,l.contract)
   sim.useFast()
   for(let step=0;step<5;step++)sim.step({keys:new Set()})
   const p=site.p
   assert(!site.blocked(p.x,p.y,p.z),j.id+' blocked')
   assert(!sim.won&&sim.left>0)
   if(j.glazing||j.decks)assert.equal(sim.left,j.panes??j.slabs)
   const target=['stud','stud',null,null,null,null,'stud','glass','brick','glass','stud',null,'brick'][i]
   if(target)assert.equal(site.aim()?.u.kind,target,JSON.stringify(j.layout))
  }finally{sim.free()}
 }
 assert(layouts.size>=3&&maps.size===2)
 console.log(base.id,layouts.size,'piece counts across 12 lots')
}
assert.equal(JSON.stringify(source),original)
