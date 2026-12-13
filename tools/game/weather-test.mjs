import assert from 'node:assert/strict'
import {forecast,presets,roofMap} from './weather.mjs'
import source from '../../assets/level.json' with {type:'json'}
import {assemble} from './sites.mjs'

assert.deepEqual(forecast(),forecast('shift',1,0))
for(const style of presets){
 const f=forecast(style,42,370)
 assert.deepEqual(f,forecast(style,42,370))
 assert(f.hour>forecast(style,42,0).hour)
 assert(f.hour<19&&f.wet>=0&&f.wet<=1)
}
assert(forecast('shower',1,0).rain>.9)
assert.equal(forecast('clear',3,0).wet,0)
assert.equal(forecast('shift',5,0).rain,0)
assert(forecast('shift',5,145).rain>.7)
for(const id of ['warehouse','barn','office','garage']){
 const {nodes}=assemble(source,id)
 const buffer=new Float32Array(nodes.length*8)
 for(const [i,n] of nodes.entries()){
  n.i=i
  buffer.set(n.p,i*8);buffer.set(n.q,i*8+4)
 }
 const map=roofMap(nodes,buffer,new Uint8Array(4096))
 const here=(x,z)=>map[Math.floor((z+6)*4)*64+Math.floor((x-4)*4)]/6
 assert(here(12,1.8)>3)
 assert.equal(here(6,0),0)
 if(id==='barn'||id==='warehouse'){
  assert(here(12,1.8)>here(12,5)+.42)
  const panel=nodes.find(n=>n.model.endsWith('Pitch')&&Math.abs(n.p[0]-12)<.2&&n.p[2]>2)
  buffer[panel.i*8+1]=.32
  roofMap(nodes,buffer,map)
  assert.equal(here(12,3),0)
  assert(here(12,.5)>4)
 }
}
console.log('Forecast clock, changing showers, roof slopes, shelter and openings passed')

{
 const {coverAt}=await import('./acoustics.mjs')
 const mask=new Uint8Array(4096).fill(18)
 assert.equal(coverAt(mask,12,1.6,2),1)
 assert.equal(coverAt(mask,12,5,2),0)
 mask[32*64+32]=0
 assert.equal(coverAt(mask,12,1.6,2),2/3)
 mask.fill(0)
 assert.equal(coverAt(mask,12,1.6,2),0)
 console.log('Acoustic cover follows roof height and openings')
}
