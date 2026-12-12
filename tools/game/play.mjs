// Exercise the shared collision rig with fine motion, independent swing and both bucket controls.
import {drive,spawn} from './machine.mjs'
import assert from 'node:assert/strict'
const m=spawn()
const hold=(commands,n)=>{
 for(let i=0;i<n;i++)drive(m,{keys:new Set(commands)})
}
hold('j',60);assert.equal(m.c,-.65)
hold('l',120);assert.equal(m.c,1.12)
hold('z',65);assert(m.swing>1)
hold('w',60);assert(m.x>0&&m.z===0)
hold('i',100);assert(m.a<0)
hold('k',200);assert.equal(m.a,.68)
hold('e',160);assert.equal(m.b,.93)
hold('q',220);assert.equal(m.b,-.93)
console.log('Joint stops, drive and swing OK')
