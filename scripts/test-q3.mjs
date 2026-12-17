import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs"
import { labs,value } from "../src/q3/catalog.js"
const plan=JSON.parse(readFileSync('src/q3/plan.json'))
assert.equal(new Set(labs.map(l=>l.id)).size,labs.length)
for (const g in plan) assert(labs.some(l=>l.grade==g))
for(const l of labs){
 assert(plan[l.grade][l.index].objectives.length)
 assert(statSync('public/q3/'+l.id+'.webp').size>1000)
}
assert.equal(value('acid',0),'pH 7.00')
assert.equal(value('acid',5),'pH 3.04')
assert.equal(value('buffer',5),'pH 4.74')
assert.equal(value('mass',25),'6.67 %')
assert.equal(value('dilute',25),'0.0667 моль/л')
console.log(labs.length+' labs, '+labs.filter(l=>l.kind==='model').length+' models. Checks OK')
import {mass,initial,current,act,dissolved} from '../src/q3/topicLogic.js'
assert.equal(mass(50).toFixed(2),'35.97')
assert.equal(mass(75.78).toFixed(2),'35.45')
assert.equal(current(initial),80)
assert.equal(current({...initial,sun:0}),0)
assert.ok(Math.abs(current({...initial,angle:60})-40)<.001)
assert.deepEqual(dissolved.map(x=>Math.max(0,60-x)).map(x=>x.toFixed(1)),['28.4','14.2','0.0','0.0'])
assert.equal(act(initial,'cleaning','').test,true)
assert.equal(act(initial,'isomer','').branch,true)
assert.equal(act(initial,'spectra','Sample2').sample,2)
assert.equal(act({...initial,day:7},'rusting','').day,0)
