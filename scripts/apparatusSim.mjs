// 36 аспап-тәжірибені 3D-сіз (жалған сахнамен) аяғына дейін жүргізеді.
// Қолданылады: scripts/test-apparatus.mjs (CLI) және tests/unit/apparatus.test.js (vitest).
import { createApparatusRunner } from "../src/components/three/apparatusRunner.js";
import { APPARATUS_EXPERIMENTS } from "../src/data/lab/apparatusExperiments.js";
import { APPARATUS_QUIZ } from "../src/data/lab/apparatusQuiz.js";

// Бұл тәжірибе әдейі қате көрсетеді (теңгерімсіз ротор)
export const EXPECT_WARN = new Set(["cent_imbalance"]);
const scene = { traverse() {}, add() {}, remove() {}, getObjectByName() {} };

/* Бір тәжірибені бір режимде жүргізіп, табылған қателер тізімін қайтарады (бос = дұрыс) */
export function simulateExperiment(e, mode) {
  const fails = [];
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
  if (!snap.done) return ["аяқталмады"];
  const rows = snap.result?.rows || [];
  if (!rows.length) fails.push("нәтиже кестесі бос");
  for (const [k, v] of rows) if (/NaN|Infinity|undefined/.test(String(v))) fails.push(`${k} = ${v}`);
  if (!snap.result?.conclusion) fails.push("қорытынды жоқ");
  if (e.chart) {
    const c = snap.chart;
    const pts = c?.points ? c.points.pts : c?.series;
    // қолмен режимде кей графиктер тек 3D-қозғалыстан/сырғытпадан толады — оны тек көрсетілімде талап етеміз
    if (mode === "auto" && (!pts || pts.length < 2)) fails.push("график деректері жоқ");
    else if (pts?.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) fails.push("графикте сан емес нүкте");
  }
  if (mode === "auto" && snap.warnings.length && !EXPECT_WARN.has(e.id)) fails.push(`көрсетілімде ескерту: ${snap.warnings.join("; ")}`);
  return fails;
}

export function checkQuiz() {
  const fails = [];
  for (const [ap, qs] of Object.entries(APPARATUS_QUIZ))
    qs.forEach((q, i) => {
      if (!(q.a >= 0 && q.a < q.o.length) || !q.why) fails.push(`${ap} ${i + 1}-сұрақ қате`);
    });
  return fails;
}

export { APPARATUS_EXPERIMENTS, APPARATUS_QUIZ };
