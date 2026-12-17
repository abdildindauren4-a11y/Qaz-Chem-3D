import handler from "../api/live.js";
import { ph, quiz } from "../src/q3/first/science.js";
import assert from "node:assert/strict";
for (let i = 1; i <= 2500; i++) assert(ph(i) > ph(i - 1));
assert.equal(ph(1000), 7);
assert.equal(ph(0).toFixed(2), "2.00");
assert.equal(ph(500).toFixed(2), "2.48");
assert.equal(ph(1500).toFixed(2), "11.30");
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
let h = await call("create", {}, { pack: "colour" });
assert.equal(h.total, 8);
const players = await Promise.all(
  ["А", "Б"].map((name) =>
    call("join", { code: h.code }, { name: name + " сыныбы" }),
  ),
);
for (const k of [1, 0, 3, 0, 2, 2, 1, 3]) {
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
console.log("pH 2501 states, 8 classroom rounds, two scores OK");
