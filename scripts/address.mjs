import assert from 'node:assert/strict'
import {data,quiz} from '../src/q3/address/science.js'
const groups=[1,18,1,2,13,14,15,16,17,18,1,2,13,14,15,16,17,18,1,2]
for(let i=0;i<20;i++){
 const {z,shells,group,period,mass}=data[i]
 assert.equal(z,i+1);assert.equal(group,groups[i]);assert.equal(period,z<3?1:z<11?2:z<19?3:4)
 assert.equal(shells.reduce((a,b)=>a+b,0),z)
 assert.equal(shells.at(-1),z===2?2:group>12?group-10:group)
 assert.equal(Array.from({length:mass},(_,i)=>Math.floor((i+1)*z/mass)>Math.floor(i*z/mass)).filter(Boolean).length,z)
}
assert.deepEqual(quiz.map(q=>q[2]),[1,2,0,3,1,2,0,3]);console.log("20 neutral atoms, shells, protons, groups, periods, 8 quiz keys OK")
