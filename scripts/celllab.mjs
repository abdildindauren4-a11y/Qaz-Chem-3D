import assert from 'node:assert/strict'
import * as d from '../src/q3/celllab/science.js'
assert.deepEqual(d.quiz.map(q=>q[1][q[2]]),["1,10 В","Zn → Cu","Zn","Иондар","2e⁻ қабылдайды","Тұрақты ток тоқтайды","Реакция бағыты","Азаяды"])
assert.equal(d.emf,'1,10');assert(d.closed([1,1,1]));d.faults.forEach(i=>assert(!d.closed(d.parts.map((_,k)=>k!==i))))
