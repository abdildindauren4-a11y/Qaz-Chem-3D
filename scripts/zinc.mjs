import handler from "../api/live.js";
import {ml,quiz,marks,fmt} from "../src/q3/metals/science.js"
import assert from "node:assert/strict"
assert.deepEqual(marks.map(t=>fmt(ml(t))),["0,0","8,2","14,0","17,5","18,7"])
for(let i=1;i<=600;i++){
assert(ml(i/10)>ml((i-1)/10))
assert.equal(ml(i/10,1),0)
}
assert(2*.05/65.38<.010*.20)
assert(ml(60)<20)
assert.equal(ml(60),ml(100))
async function call(action, { token, code, phase, round } = {}, extra = {}) {
  let v;
  await handler(
    {
      headers: { "content-type": "application/json" },
      method: "POST",
      body: { action, code, token, phase, round, ...extra },
    },
    {
      setHeader() {},
      end(data) {
        v = JSON.parse(data);
      },
    },
  );
  assert(!v.error, v.error);
  return v;
}
let h = await call("create", {}, { pack: "zinc" });
assert.equal(h.total, 8);
const players = await Promise.all(
  ["А", "Б"].map((name) =>
    call("join", { code: h.code }, { name: name + " сыныбы" }),
  ),
);
for (const k of [1, 2, 0, 1, 3, 0, 2, 1]) {
  h = await call("next", h);
  assert.equal(h.question, quiz[h.index][0]);
  assert.equal(h.correct, undefined);
  for (const [i, p] of players.entries())
    await call("answer", await call("read", p), { pick: (k + i) % 4 });
  h = await call("read", h);
  assert.equal(h.correct, k);
}
h = await call("next", h);
assert.equal(h.phase, "final");
assert.equal(h.players[0].hits, 8);
assert.equal(h.players[1].points, 0);
console.log("Zn Cu 600 intervals, 8 classroom rounds, two scores OK");
