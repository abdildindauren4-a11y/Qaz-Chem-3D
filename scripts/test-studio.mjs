import fs from "node:fs";
import assert from "node:assert/strict";
import {
  initial,
  step,
  actions,
  assays,
  info,
  legacy,
  emf,
  closed,
} from "../src/studio/chem.js";
import { evidence, series } from "../src/studio/research.js";
import { labs } from "../src/q3/catalog.js";
const topics = JSON.parse(fs.readFileSync("src/studio/topics.json"));
assert.equal(new Set(topics.map((t) => t.p)).size, 83);
let total = 0;
for (const { p, g, no } of topics) {
  assert(JSON.parse(fs.readFileSync("src/q3/plan.json"))[g][no - 1]);
  if (legacy[p]) {
    assert(
      labs.some((x) => x.id === legacy[p]) ||
        [
          "zinc",
          "address",
          "radii",
          "halogen",
          "chlorine",
          "relay",
          "detective",
          "oxidation",
        ].includes(legacy[p]),
    );
    continue;
  }
  if (evidence[p]) {
    let [q, ...opts] = evidence[p];
    assert(opts.length >= 3 && opts.every((s) => s.split("|").length === 2));
    continue;
  }
  if (series[p]) {
    let [q, min, max, st, v, fn] = series[p];
    for (let i = min; i <= max; i += st)
      assert(fn(i).every((x) => Number.isFinite(x[1])));
    continue;
  }
  let s = initial();
  if (assays[p]) {
    let [samples, reag] = assays[p];
    for (let j = 0; j < reag.length; j++) {
      s.r = j;
      for (let k = 0; k < samples.length; k++) {
        s = step(p, s, k);
        assert(s.seen[j + "-" + k]?.text);
      }
    }
  } else {
    let seq = {
      9: [0, 1, 3, 2, 3],
      19: [0, 1, 2],
      24: [0, 1, 2, 3],
      25: [0, 1, 2, 2, 2, 2, 2, 2, 3, ...Array(9).fill(4)],
      26: [0, 0, 1, 1, 1, 1, 1],
      48: [0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8],
      52: [0, 1, 2],
      73: [0, 1, 3, 2, 4],
    }[p];
    assert(seq, p);
    for (let i of seq) {
      assert(actions(p, s)[i]);
      s = step(p, s, i);
      assert(!s.note, s.note);
    }
  }
  assert(info(p, s)[2], p + " " + JSON.stringify(info(p, s)));
  total++;
}
assert.equal(total, 22);
assert(!closed(step(48, initial(), 8)));
assert(Math.abs(emf({ ...initial(), cu: 0.01 }) - 1.04084) < 1e-7);
assert.equal(info(26, { ...initial(), dose: 25 })[1], "0,0667 М");
assert.equal(step(88, { ...initial(), r: 1 }, 2).history.length, 0);
function nodes(f) {
  let b = fs.readFileSync(f);
  assert.equal(b.readUInt32LE(8), b.length);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).nodes.map(
    (x) => x.name,
  );
}
let n = nodes("public/studio/instruments.glb");
for (let k of [
  "Tester",
  "Lamp",
  "Vessel",
  "Catholyte",
  "CopperPlate",
  "SaltBridge",
  "Spoon",
  "PourBottle",
  "Delivery",
  "Trigger",
  "Black",
  "Red",
  "MeterProbe",
  "CuStrip",
])
  assert(n.includes(k), k);
let files = fs
  .readdirSync("public/models/apparatus")
  .filter((k) => k.endsWith(".glb"));
for (let k of files) {
  let orig = nodes("public/models/apparatus/" + k),
    after = nodes("public/studio/" + k);
  assert(
    orig.every((x) => after.includes(x)),
    k,
  );
}
console.log("OK", topics.length, total, files.length, n.length);
