// Барлық құрал-тәжірибелерді 3D-сіз (жалған сахнамен) аяғына дейін жүргізіп тексереді.
// Іске қосу: npm run test:apparatus
import { createApparatusRunner } from "../src/components/three/apparatusRunner.js";
import { APPARATUS_EXPERIMENTS } from "../src/data/lab/apparatusExperiments.js";
import { APPARATUS_QUIZ } from "../src/data/lab/apparatusQuiz.js";

// Бұл тәжірибе әдейі қате көрсетеді (теңгерімсіз ротор)
const EXPECT_WARN = new Set(["cent_imbalance"]);
const scene = { traverse() {}, add() {}, remove() {}, getObjectByName() {} };
const fails = [];
const bad = (id, mode, msg) => fails.push(`${id} [${mode}]: ${msg}`);

for (const mode of ["auto", "manual"]) {
  for (const e of APPARATUS_EXPERIMENTS) {
    const M = { refs: {}, p: {}, calorimeterTemp: 22 };
    const r = createApparatusRunner(M, scene);
    r.start(e.id, { manual: mode === "manual" });
    let t = 0;
    let snap = r.snapshot();
    while (t < 400 && !snap.done) {
      if (mode === "auto") r.update(0.05);
      else r.skip();
      // қарапайым механика: центрифуга мен калориметр
      M.centrifugeRpm = M.centrifugeOn ? (M.centrifugeRpm || 0) + ((M.p.centRpm || 0) - (M.centrifugeRpm || 0)) * 0.1 : (M.centrifugeRpm || 0) * 0.9;
      if (M.calorimeterFired) M.calorimeterTemp += ((M.p.calTarget ?? 22) - M.calorimeterTemp) * 0.05;
      t += 0.05;
      snap = r.snapshot();
    }
    if (!snap.done) { bad(e.id, mode, "аяқталмады"); continue; }
    const rows = snap.result?.rows || [];
    if (!rows.length) bad(e.id, mode, "нәтиже кестесі бос");
    for (const [k, v] of rows) if (/NaN|Infinity|undefined/.test(String(v))) bad(e.id, mode, `${k} = ${v}`);
    if (!snap.result?.conclusion) bad(e.id, mode, "қорытынды жоқ");
    if (e.chart) {
      const c = snap.chart;
      const pts = c?.points ? c.points.pts : c?.series;
      // қолмен режимде кей графиктер тек 3D-қозғалыстан/сырғытпадан толады — оны тек көрсетілімде талап етеміз
      if (mode === "auto" && (!pts || pts.length < 2)) bad(e.id, mode, "график деректері жоқ");
      else if (pts?.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) bad(e.id, mode, "графикте сан емес нүкте");
    }
    if (mode === "auto" && snap.warnings.length && !EXPECT_WARN.has(e.id)) bad(e.id, mode, `көрсетілімде ескерту: ${snap.warnings.join("; ")}`);
  }
}
for (const [ap, qs] of Object.entries(APPARATUS_QUIZ))
  qs.forEach((q, i) => { if (!(q.a >= 0 && q.a < q.o.length) || !q.why) bad(ap, "quiz", `${i + 1}-сұрақ қате`); });

const n = APPARATUS_EXPERIMENTS.length;
if (fails.length) {
  console.error(`✗ ${fails.length} қате:\n  ` + fails.join("\n  "));
  process.exit(1);
}
console.log(`✓ ${n} тәжірибе × 2 режим аяқталды, графиктер мен ${Object.values(APPARATUS_QUIZ).flat().length} сұрақ дұрыс`);

import {existsSync} from "node:fs";
import assert from "node:assert/strict";
import {visualTrials} from "../src/data/lab/visualTrials.js";
import {APPARATUS_LIST} from "../src/data/lab/apparatusExperiments.js";
import {APPARATUS_CATALOG} from "../src/data/lab/apparatusCatalog.js";

const cards = [...visualTrials, ...APPARATUS_EXPERIMENTS];
assert.equal(new Set(cards.map(e=>e.id)).size,cards.length);
for (const trial of visualTrials) {
  assert.ok(trial.options[trial.correct] && trial.result && trial.eq,trial.id);
  assert.equal(trial.actions.length,3);
  for (const [label,tool,observation] of trial.actions) {
    assert.ok(label && tool && observation,trial.id);
  }
}
for (const trial of APPARATUS_EXPERIMENTS) {
  const glb=APPARATUS_LIST.find(a=>a.id===trial.apparatus)?.glb;
  const model=APPARATUS_CATALOG.find(a=>a.id===glb);
  assert.ok(model && existsSync("public"+model.glb) && existsSync("public"+model.thumb),trial.id);
}
console.log("✓ Каталог",cards.length,"карточка, барлық аспаптар мен суреттер бар");

// All experimental routes need either a procedural setup or an existing GLB.
assert.ok(existsSync("public/bench.webp"));
assert.equal(visualTrials.length,18,"Update the preview sheet when adding scenes");
for (const trial of visualTrials) {
  if (trial.kind) {
    assert.equal(trial.colors.length,3,trial.id);
    assert.equal(trial.reagents.length,2,trial.id);
    assert.ok(trial.colors.every(Number.isInteger),trial.id);
    assert.ok(["solid","gas","layers","metal","color","dilution","diffusion"].includes(trial.kind),trial.id);
  } else assert.ok(["thermite","ethene","fuel","ph","flame"].includes(trial.id),trial.id);
  assert.equal(trial.options.length,2,trial.id);
  assert.equal(new Set(trial.options).size,2,trial.id);
}
