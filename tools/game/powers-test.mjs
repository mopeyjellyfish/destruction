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
// Resume an older checkpoint while an effect is still in flight.
{
 const legacy={id:5,hit:.74,kick:[1,2,3],spin:[4,5,6]}
 const j=start(true,{powers:{waves:[[[legacy],[]]]}})
 const packed=[[[5,.74,1,2,3,4,5,6],[]]]
 assert.deepEqual(j.site.powers.waves,packed)
 const restored=start(true,JSON.parse(JSON.stringify(j.site.state())))
 assert.deepEqual(restored.site.powers.waves,packed)
 j.free();restored.free()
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

// Compare grid traversal with a full scan, including axial rays.
j=start(true)
j.site.choose(5)
const s=j.site,initial={...s.p}
s.aim()
const grid=s.grid
for(let i=0;i<128;i++){
 Object.assign(s.p,{yaw:(i%16)*Math.PI/8,pitch:(Math.floor(i/16)-3)*.15,x:i%2?12:1,z:i%9-3})
 const picked=s.aim()
 s.grid={trace:()=>j.units}
 const ref=s.aim()
 s.grid=grid
 assert.equal(picked?.u.i,ref?.u.i)
}
Object.assign(s.p,initial)
step(j,'left')
for(let n=0;n<17;n++)step(j)
step(j,'left')
assert.equal(s.p.placed,1)
step(j)
step(j,'left',71)
const latest=s.powers.tokens.at(-1)
step(j,'x',-71)
assert.equal(s.p.placed,1)
assert.equal(s.powers.tokens[0],latest)
step(j,'x')
assert.equal(s.p.placed,1)
step(j)
step(j,'left')
step(j,'q')
step(j,'q')
assert.equal(s.p.together,true)
const checkpoint=JSON.parse(JSON.stringify(s.state()))
j.free()
const resumeTick=j.tick
j=start(true,checkpoint)
j.tick=resumeTick
assert.equal(j.site.p.together,true)
step(j,'right')
let together=0
for(let n=0;n<20;n++)together=Math.max(together,step(j))
assert.equal(together,2)
assert.equal(j.site.p.placed,0)
j.free()
console.log('Picking, marker editing and simultaneous burst after restore passed')

// Mark the lower half of a timber, then cut above it. The badge should
// stay put on the new fixed piece while the original ID tips away.
j=start(true,null,{tools:[0,2,5],vehicles:[],p:{x:5.18,z:3.6,pitch:-.58,yaw:0,tool:5}})
step(j,'left')
for(let i=0;i<17;i++)step(j)
const token=j.site.powers.tokens[0],before=token.pos.slice()
j.site.choose(2)
j.site.p.pitch=-.21
for(let i=0;i<100;i++)j.step({keys:new Set(['shift','left'])})
assert.equal(token.id,j.site.splits[0].base)
assert(!j.units[token.id].live)
assert(Math.hypot(...token.pos.map((x,i)=>x-before[i]))<.001)
assert.deepEqual(j.site.p.used,['chain'])
j.free()
console.log('Marker stayed on the fixed side of a cut')
