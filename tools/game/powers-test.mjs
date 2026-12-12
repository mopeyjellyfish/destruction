import assert from 'node:assert/strict'
import {Job,init} from './physics.mjs'
import {Site,parked} from './site.mjs'
import {jobs,loadout,restore,buy,backup} from './career.mjs'
import source from '../../assets/level.json' with {type:'json'}

const state=restore('{"format":"lowline-1","cash":3400,"owned":["hammer"],"records":{}}')
const contract=()=>loadout(state,jobs[2])
assert.deepEqual(contract().tools,[0])
assert(buy(state,'pulse'))
assert(!buy(state,'pulse'))
assert(buy(state,'tnt'))
assert.equal(state.cash,0)
assert.deepEqual(loadout(restore(backup(state)),jobs[2]).tools,[0,4,5])
assert.deepEqual(contract().vehicles,[])
await init()
function start(fast,saved,loadout=contract()){
 const j=new Job({...source,contract:loadout})
 j.mount('excavator',parked('excavator'))
 j.site=new Site(j,saved??loadout)
 if(fast)j.useFast()
 return j
}
function step(j,key,dx=0){
 j.fx.length=0
 j.step({keys:new Set(key?[key]:[]),dx})
 return j.fx.filter(e=>e[0]==='burst').length
}
const starter=start(true,null,{tools:[0],vehicles:[],p:{tool:0}})
starter.site.choose(5);assert.equal(starter.site.p.tool,0)
starter.free()
for(const fast of [true,false]){
 const j=start(fast)
 j.site.choose(4)
 for(let i=0;i<22;i++)assert.equal(step(j,'left'),0)
 assert.equal(j.live.length,0)
 assert.equal(step(j,'left'),1)
 for(let i=0;i<35;i++)assert.equal(step(j,'left'),0)
 assert(j.live.length>5&&j.live.length<j.units.length)
 assert(j.site.powers.soot.size>0)
 assert(j.live.some(u=>Math.abs(u.body.angvel().x)>.01))
 console.log(fast?'Fast':'Rapier',j.live.length,'released by pulse')
 j.free()
}
let j=start(true)
j.site.choose(5)
for(const x of [0,71,-142,11,15]){
 step(j,'left',x)
 for(let n=0;n<18;n++)step(j)
}
assert.equal(j.site.p.placed,4)
assert.equal(j.live.length,0)
const saved=JSON.parse(JSON.stringify(j.site.state()))
assert.equal(saved.powers.tokens.length,4)
j.free()
j=start(true,saved)
let bursts=step(j,'right')
j.site.choose(0)
for(let i=0;i<145;i++)bursts+=step(j)
assert.equal(bursts,4)
assert.equal(j.site.p.placed,0)
assert(j.live.length>50)
assert(j.live.every(u=>[...u.p.toArray(),...u.q.toArray()].every(Number.isFinite)))
console.log('Four linked cubes restored,',j.live.length,'pieces released')
j.free()
