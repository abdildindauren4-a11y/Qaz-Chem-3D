import assert from 'node:assert/strict';
import {visualTrials} from '../src/data/lab/visualTrials.js';
import {APPARATUS_EXPERIMENTS} from '../src/data/lab/apparatusExperiments.js';
import {watch} from '../src/data/lab/watch.js';
const entries=[...visualTrials,...APPARATUS_EXPERIMENTS];
assert.deepEqual(Object.keys(watch).sort(),entries.map(e=>e.id).sort());
assert.equal(new Set(Object.values(watch)).size,entries.length);
for(const e of entries){
 assert.ok(watch[e.id].length>32,e.id);
 if(e.actions){assert.equal(e.actions.length,3);for(const row of e.actions)assert.ok(row[2].length)}
}
console.log('Checked',entries.length,'guides');
