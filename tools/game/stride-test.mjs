import assert from 'node:assert/strict'
import {v} from './machine.mjs'
import {stride} from './operator-body.mjs'
const hip=v(),knee=v(),ankle=v()
for(const speed of [0,1.55,4.45])for(const direction of [-Math.PI/2,0,Math.PI/2,Math.PI]){
 const p={move:speed,yaw:0,motor:{landing:0,gait:speed},vx:speed*Math.cos(direction),vz:speed*Math.sin(direction),vy:0}
 for(let i=0;i<64;i++){
  p.pace=i*Math.PI/32
  let contact=false
  for(const side of [-1,1]){
   stride(p,side,hip,knee,ankle)
   assert(ankle.y>=.116&&knee.y>ankle.y&&hip.y>knee.y)
   assert(Math.abs(knee.distanceTo(hip)-.42)<.1)
   assert(Math.abs(knee.distanceTo(ankle)-.4)<.1)
   if(ankle.y<.11601)contact=true
  }
  assert(contact)
 }
}
console.log('Gait, knee travel and planted feet passed')
