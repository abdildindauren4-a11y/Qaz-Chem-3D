// Нұсқаулы протокол: «болжа → істе → бақыла → түсіндір». Таза JS.
// Протокол тәжірибені өзі жүргізбейді: оқушы еркін әрекет етеді, протокол тек үстел күйін тексереді.

export const STAGES = [
  { id: "predict", label: "Болжа" },
  { id: "do", label: "Істе" },
  { id: "observe", label: "Бақыла" },
  { id: "explain", label: "Түсіндір" },
];

export const ZN_HCL = {
  id: "zn-hcl",
  title_kk: "Мырыш пен тұз қышқылы",
  predict: {
    question_kk: "Мырыш түйіршігіне тұз қышқылын қоссақ, не байқалады деп ойлайсың?",
    options: [
      { id: "gas", text_kk: "Газ көпіршіктері бөлінеді" },
      { id: "precipitate", text_kk: "Ақ тұнба түседі" },
      { id: "nothing", text_kk: "Ештеңе болмайды" },
    ],
    correct: "gas",
  },
  explain: {
    question_kk: "Қай теңдеу болған құбылысты дұрыс сипаттайды?",
    options: [
      { id: "a", text_kk: "Zn + 2HCl → ZnCl₂ + H₂↑" },
      { id: "b", text_kk: "Zn + HCl → ZnH + Cl↑" },
      { id: "c", text_kk: "Zn + 2HCl → ZnCl₂ + Cl₂↑" },
    ],
    correct: "a",
    why_kk:
      "Мырыш кернеу қатарында сутектен бұрын тұр (E° = −0,76 В), сондықтан қышқылдан сутекті ығыстырады. Бөлінген газ — сутек: ол сіріңкеден «пуф» дыбыспен жанады.",
  },
  extra_kk: "Қосымша: басқа пробиркада мыс пен тұз қышқылын тексеріп көр. Неге реакция жүрмейді?",
};

// facts — үстелден жиналған деректер (benchStore береді):
//   hasAcid, hasZnWithAcid: boolean; seenRxn: Set<string>; bubblesSeen: boolean; pops: number; cuVerdict: string|null
// answers — { predict?: optionId, explain?: optionId }
export function protocolView(p, answers = {}, facts) {
  const tasks = {
    do: [
      { id: "acid", text_kk: "Пробиркаға тұз қышқылын құй", done: facts.hasAcid },
      { id: "zinc", text_kk: "Сол пробиркаға мырыш сал", done: facts.hasZnWithAcid || facts.seenRxn.has("rxn_zn_hcl") },
    ],
    observe: [
      { id: "bubbles", text_kk: "Көпіршіктерді бақыла", done: facts.bubblesSeen },
      { id: "match", text_kk: "Газды жанып тұрған сіріңкемен тексер", done: facts.pops > 0 },
    ],
  };
  const done = {
    predict: Boolean(answers.predict),
    do: tasks.do.every((t) => t.done),
    observe: tasks.observe.every((t) => t.done),
    explain: answers.explain === p.explain.correct,
  };
  // Ағымдағы кезең — орындалмаған алғашқысы (оқушы алдын ала жасап қойса, кезеңдер өздігінен жабылады)
  const current = STAGES.find((s) => !done[s.id])?.id ?? "finished";
  const predictRight = answers.predict ? answers.predict === p.predict.correct : null;
  return {
    id: p.id,
    title_kk: p.title_kk,
    stages: STAGES.map((s) => ({ ...s, done: done[s.id], current: s.id === current })),
    current,
    finished: current === "finished",
    predict: { ...p.predict, answer: answers.predict ?? null },
    tasks,
    explain: { ...p.explain, answer: answers.explain ?? null, wrong: Boolean(answers.explain) && answers.explain !== p.explain.correct },
    // Болжам мен нәтижені салыстыру — түсіндіру кезеңінде көрсетіледі
    compare_kk:
      predictRight === null
        ? null
        : predictRight
          ? "Болжамың дұрыс шықты: газ бөлінді."
          : "Болжамың нәтижемен сәйкес келмеді: шын мәнінде газ (сутек) бөлінді. Бұл — қалыпты, ғалымдар да болжамды тәжірибемен тексереді.",
    extra_kk: p.extra_kk,
    cuVerdict: facts.cuVerdict,
  };
}
