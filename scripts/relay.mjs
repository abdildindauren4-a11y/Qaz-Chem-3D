import assert from 'node:assert/strict'
import {rounds,charge,quiz} from '../src/q3/relay/science.js'
assert.deepEqual(charge(2,2),[0,0]);assert.deepEqual(charge(1,3),[1,-1])
rounds.forEach((r,i)=>{assert.equal(r[4],r[5]*[2,2,3][i]);assert.equal(r[4],r[6]*[2,1,2][i])})
assert.deepEqual(quiz.map(q=>q[1][q[2]]),['Zn','2e⁻ қабылдайды','2','Cu','+2','Cu²⁺ азаяды','Электрондар','SO₄²⁻'])
