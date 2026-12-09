/* Аспап тәжірибелерінің журналы: әр аяқталған жүріс, баға және тест нәтижесі.
 * Браузердің localStorage-ында сақталады (жеке оқушыға ыңғайлылық үшін; қолжетімсіз болса — жадта). */
const KEY = "qazchem.apparatusJournal.v1";
const MAX_RUNS = 60;
let state = read();
const subs = new Set();

function read() {
  try {
    const s = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (s && Array.isArray(s.runs)) return { runs: s.runs, quiz: s.quiz || {} };
  } catch {
    /* жеке терезе немесе бұғатталған сақтау — бос журналмен жалғастырамыз */
  }
  return { runs: [], quiz: {} };
}
function write(next) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* сақталмаса да, осы сессияда жұмыс істей береді */
  }
  subs.forEach((f) => f());
}

export const journalStore = {
  subscribe(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => state,
};

// Оқушы өзі жүргізгенде баға: 5 жұлдыздан әр ескерту үшін 1 жұлдыз кемиді (ең азы 1)
export const scoreOf = (warnings) => Math.max(1, 5 - (warnings?.length || 0));

export function saveRun(rec) {
  if (state.runs.some((r) => r.key === rec.key)) return;
  write({ ...state, runs: [rec, ...state.runs].slice(0, MAX_RUNS) });
}
export function saveQuiz(apparatus, correct, total) {
  const prev = state.quiz[apparatus];
  if (prev && prev.best >= correct) return;
  write({ ...state, quiz: { ...state.quiz, [apparatus]: { best: correct, total } } });
}
export function clearJournal() {
  write({ runs: [], quiz: {} });
}
export const bestScore = (runs, expId) => runs.filter((r) => r.expId === expId && r.manual).reduce((m, r) => Math.max(m, r.score), 0);

// Журнал жазбасын мәтін ретінде (дәптерге/мұғалімге жіберу үшін)
export function runAsText(r) {
  const lines = [
    `QazChem 3D — зертханалық жұмыс`,
    `${r.title}`,
    `${new Date(r.ts).toLocaleString("kk-KZ")} · ${r.manual ? `өзім жүргіздім · баға ${r.score}/5` : "көрсетілім"}`,
  ];
  if (r.params && Object.keys(r.params).length) lines.push(`Параметрлер: ${r.params.map(([k, v]) => `${k} = ${v}`).join("; ")}`);
  lines.push("", "Нәтиже:");
  r.rows.forEach(([k, v]) => lines.push(`• ${k}: ${v}`));
  if (r.warnings.length) {
    lines.push("", "Ескертулер:");
    r.warnings.forEach((w) => lines.push(`⚠ ${w}`));
  }
  lines.push("", `Қорытынды: ${r.conclusion}`);
  return lines.join("\n");
}
