// Барлық құрал-тәжірибелерді 3D-сіз (жалған сахнамен) аяғына дейін жүргізіп тексереді.
// Іске қосу: npm run test:apparatus (vitest нұсқасы: tests/unit/apparatus.test.js)
import { APPARATUS_EXPERIMENTS, APPARATUS_QUIZ, checkQuiz, simulateExperiment } from "./apparatusSim.mjs";

const fails = [];
for (const mode of ["auto", "manual"])
  for (const e of APPARATUS_EXPERIMENTS) for (const f of simulateExperiment(e, mode)) fails.push(`${e.id} [${mode}]: ${f}`);
fails.push(...checkQuiz());

if (fails.length) {
  console.error(`✗ ${fails.length} қате:\n  ` + fails.join("\n  "));
  process.exit(1);
}
console.log(`✓ ${APPARATUS_EXPERIMENTS.length} тәжірибе × 2 режим аяқталды, графиктер мен ${Object.values(APPARATUS_QUIZ).flat().length} сұрақ дұрыс`);
