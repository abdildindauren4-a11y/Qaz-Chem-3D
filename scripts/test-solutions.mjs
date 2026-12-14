import assert from "node:assert/strict";
import {systems,combine,initial,reading,empty,sample,capacity} from "../src/engines/aqueous.js";
import {experiments,topics,searchRows} from "../src/data/lab/studyIndex.js";
const near=(n,v)=>assert.ok(Math.abs(n-v)<1e-8,`${n} ≠ ${v}`);
const all=topics.flatMap(([,items])=>items.map(e=>e.id)).sort();
assert.deepEqual(all,experiments.map(e=>e.id).sort());
assert.equal(new Set(searchRows.map(x=>x[0])).size,searchRows.length);
for(const s of systems){
  const orig=initial(s);
  const result=combine(s,orig,0,1,50);
  assert.deepEqual(orig,initial(s));
  assert.throws(()=>combine(s,orig,0,0,5));
  assert.throws(()=>combine(s,orig,0,1,105));
  assert.throws(()=>combine(s,orig,"water",1,110));
  assert.throws(()=>combine(s,orig,2,0,5));
  assert.throws(()=>combine(s,orig,"water",1,NaN));
  near(result.made,s.id==="dilute"?0:5);
  if(s.solid){
    near(result.cups[1].solid,5);
    const next=combine(s,result.cups,1,2,200).cups;
    near(next[1].solid,5);near(next[2].solid,0);
    near(next[2].product,5);
  }
  if(s.indicator){
    near(reading(s,orig[0]).ph,1);near(reading(s,orig[1]).ph,13);
    const middle=combine(s,combine(s,orig,0,2,50).cups,1,2,50).cups;
    near(reading(s,middle[2]).ph,7);
    assert.equal(reading(s,middle[2]).label,"NaCl");
  }
  if(s.id==="dilute")near(reading(s,combine(s,orig,1,0,100).cups[0]).strength,.5);
  let cups=[sample(s,s.a,130),sample(s,s.b,120),empty()];
  const totals=cups=>[cups.reduce((n,c)=>n+c.ml,0),cups.reduce((n,c)=>n+c.x+c.product,0),cups.reduce((n,c)=>n+c.y+(s.ratio||1)*c.product,0)];
  const start=totals(cups);
  for(let i=0;i<100;i++){
    const from=i%3,to=(i+1)%3,ml=Math.min(5*(1+i%12),cups[from].ml,capacity-cups[to].ml);
    if(!ml)continue;
    cups=combine(s,cups,from,to,ml).cups;
    totals(cups).forEach((v,k)=>near(v,start[k]));
    for(const c of cups){
      assert.ok(Object.values(c).every(v=>Number.isFinite(v)&&v>=0));
      assert.ok(reading(s,c).color);
    }
  }
}
console.log('Passed',systems.length,'systems and',all.length,'catalog entries');
