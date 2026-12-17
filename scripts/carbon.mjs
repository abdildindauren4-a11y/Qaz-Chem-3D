import handler from "../api/live.js";
import {observed,quiz} from "../src/q3/carbon/science.js"
import assert from "node:assert/strict"
for(const sample of [0,1])for(const a of [false,true,null])for(const b of [false,true,null]){
assert.equal(observed(sample,[a,b]),a===!sample&&b===!sample)
}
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
let h = await call("create", {}, { pack: "carbon" });
assert.equal(h.total, 8);
const players = await Promise.all(
  ["А", "Б"].map((name) =>
    call("join", { code: h.code }, { name: name + " сыныбы" }),
  ),
);
for (const k of [1, 0, 2, 3, 1, 0, 2, 1]) {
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
console.log("18 observations, 8 classroom rounds, two scores OK");
