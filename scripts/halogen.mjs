import assert from 'node:assert/strict'
import {h,mark,quiz} from '../src/q3/halogen/science.js'
assert.deepEqual(h.map(x=>x[2]),[-188,-34,59,184])
assert.deepEqual(h.map(x=>x[3]),h.map((x,i)=>20<[-220,-101,-7,114][i]?'Қатты':20<x[2]?'Сұйық':'Газ'))
assert.equal(mark([0,1,2,3],2),5);assert.equal(mark([1,0,2,3],0),2)
assert.deepEqual(quiz.map(q=>q[1][q[2]]),['Br₂','1','I₂','Ковалентті полюссіз','7','F₂ және Cl₂','3','Лондон күштері'])
