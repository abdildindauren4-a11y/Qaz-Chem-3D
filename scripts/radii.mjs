import assert from 'node:assert/strict'
import * as d from '../src/q3/radii/science.js'
assert.deepEqual(d.quiz.map(q=>q[1][q[2]]),["Өседі","Al","3","1","10⁻¹²","Қабат саны","38 пм","Бір кестедегі коваленттік радиустар"])
assert.deepEqual(d.values,[[128,166,203],[166,141,121]]);assert.equal(d.values[0][1],d.values[1][0])
