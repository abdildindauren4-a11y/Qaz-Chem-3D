import assert from 'node:assert/strict'
import * as d from '../src/q3/chlorine/science.js'
assert.deepEqual(d.quiz.map(q=>q[1][q[2]]),["Cl₂","+3","Br₂","0","2","6","Тотықтырғыш","2Br⁻ → Br₂ + 2e⁻"])
assert.deepEqual(d.data.map(r=>r[4]),[2*3,2*1]);assert.deepEqual(d.data.map(r=>r[3]),['0 → +3','−1 → 0'])
