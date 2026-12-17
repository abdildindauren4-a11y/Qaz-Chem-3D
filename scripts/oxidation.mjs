import assert from 'node:assert/strict'
import * as d from '../src/q3/oxidation/science.js'
assert.deepEqual(d.quiz.map(q=>q[1][q[2]]),["Спирт","CH₃CHO","–COOH","2","C=O","1-ден 2-ге","Тотығу","Альдегидтік"])
for(let i=0;i<3;i++){let {atoms,edges}=d.build(i);assert.deepEqual(['C','H','O'].map(c=>atoms.filter(x=>x.c===c).length),[[2,6,1],[2,4,1],[2,4,2]][i]);atoms.forEach(({c},j)=>assert.equal(edges.reduce((s,[a,b,v])=>s+(a===j||b===j?v:0),0),{C:4,O:2,H:1}[c]));assert.equal(atoms.filter(x=>x.g).length,i+2)}
