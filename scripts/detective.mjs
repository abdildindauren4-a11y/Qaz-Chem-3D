import assert from 'node:assert/strict'
import {quiz,structure,transmission as t} from '../src/q3/detective/science.js'
for(let i=0;i<3;i++){
let {atoms,bonds}=structure(i)
assert.deepEqual(['C','H','O'].map(c=>atoms.filter(a=>a[0]===c).length),[[2,6,1],[3,6,1],[6,14,0]][i])
atoms.forEach(([c],j)=>assert.equal(bonds.reduce((s,[a,b,d])=>s+([a,b].includes(j)?d?2:1:0),0),{C:4,H:1,O:2}[c]))
assert.equal(t(i,3370)<50,i===0);assert.equal(t(i,1715)<30,i===1)}
assert.deepEqual(quiz.map(q=>q[1][q[2]]),['3200–3600 см⁻¹','C=O','Гексан','C–H','Гексан','Ацетон','см⁻¹','Топ әртүрлі затта кездеседі'])
