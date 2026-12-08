/* Ойын сұрағының мәтінінен сәйкес 3D модельді (молекула немесе элемент) автоматты табу.
 *
 * Тәртібі:
 *   1. Латын әрпімен жазылған формулалар (H₂SO₄, NH₃, Al³⁺ ...) — алдымен 3D молекулалар
 *      каталогынан, табылмаса жалғыз элемент таңбасы ретінде іздейміз.
 *   2. Қазақша атаулар («Аммиак», «Фосфор» ...) — молекула, содан кейін элемент.
 * Мәтінде ең бірінші кездескен сәйкестік қайтарылады.
 */
import { MOLECULES_3D_CATALOG } from "../data/moleculesAndCrystalsData.js";
import { ELEMENTS_118 } from "../data/elementsEncyclopedia118.js";

const SUB_DIGITS = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };

/** «H₂SO₄» → «H2SO4», бос орындар мен нүктелер алынып тасталады. */
export function normalizeFormula(str) {
  return String(str || "")
    .replace(/[₀-₉]/g, (d) => SUB_DIGITS[d])
    .replace(/[\s·•]/g, "");
}

const MOLECULE_BY_FORMULA = new Map();
for (const mol of MOLECULES_3D_CATALOG) {
  // «NaCl (Галит торы)» → «NaCl», «[Cu(NH₃)₄]²⁺» → «[Cu(NH3)4]», «NO₂•» → «NO2»; «C (Алмаз)» кілт болмайды
  const key = normalizeFormula(String(mol.formula).replace(/\s\(.*$/, "").replace(/^цис-/, ""))
    .replace(/[⁰-⁹¹²³⁺⁻•]+$/g, "");
  if (key.length < 2) continue;
  if (key && !MOLECULE_BY_FORMULA.has(key)) MOLECULE_BY_FORMULA.set(key, mol);
}

const ELEMENT_BY_SYMBOL = new Map(ELEMENTS_118.map((el) => [el.symbol, el]));

/* Атаудың бірінші сөзі (жақшаға дейін). Тым қысқа/жалпы сөздер жалған сәйкестік береді. */
const firstWord = (name) => String(name || "").split(/[\s(,]/)[0].trim().toLowerCase();
const NAME_STOPWORDS = new Set(["су", "тұз", "газ", "қышқыл", "оксид"]);

/* Қазақ тіліндегі дыбыс алмасуы: «сутек» → «сутегі», «оттек» → «оттегі» — соңғы к/қ/п әрпін алып тастаймыз */
const stem = (w) => (w.length >= 5 && /[кқп]$/.test(w) ? w.slice(0, -1) : w);

const ELEMENT_WORDS = new Set(ELEMENTS_118.map((el) => firstWord(el.name_kk)));

const NAME_INDEX = [];
for (const mol of MOLECULES_3D_CATALOG) {
  const w = firstWord(mol.name_kk);
  // «Темір пентакарбонилі», «Фосфор(V) хлориді» сияқты атаулар элемент атауымен басталады — оларды
  // атау бойынша іздемейміз, әйтпесе кез келген «темір» сөзі осы молекуланы көрсетеді.
  if (w.length >= 5 && !NAME_STOPWORDS.has(w) && !ELEMENT_WORDS.has(w)) {
    NAME_INDEX.push({ word: stem(w), type: "molecule", item: mol });
  } else if (ELEMENT_WORDS.has(w)) {
    // Бірақ екі сөзбен толық айтылса танимыз: «Күкірт қышқылы(н)» → H₂SO₄
    const second = String(mol.name_kk).toLowerCase().split(/[\s(),«»]+/).filter(Boolean)[1] || "";
    if (second.length >= 5 && /^[а-яёәіңғүұқөһ]+$/.test(second)) {
      NAME_INDEX.push({ word: `${stem(w)}[а-яёәіңғүұқөһ]{0,6}\\s+${second.slice(0, 5)}`, type: "molecule", item: mol });
    }
  }
}
for (const el of ELEMENTS_118) {
  const w = firstWord(el.name_kk);
  if (w.length >= 4) NAME_INDEX.push({ word: stem(w), type: "element", item: el });
}
// Ұзын атаулар бірінші тексеріледі («Күкірт қышқылы» «Күкірт» сөзінен бұрын)
NAME_INDEX.sort((a, b) => b.word.length - a.word.length);
NAME_INDEX.forEach((entry, i) => {
  entry.rank = i;
});

/* Ескерту: ескі Safari (< 16.4) «(?<!…)» lookbehind өрнегін түсінбейді — ол бүкіл сайтты тоқтатады.
   Сондықтан алдыңғы әріпті төменде қолмен тексереміз. */
const FORMULA_TOKEN_RE = /[A-Z][A-Za-z0-9₀-₉()[\]]*/g;
const TOKEN_GLUE_RE = /[A-Za-zΔΣ]/;
const CYR_LETTER = "а-яёәіңғүұқөһ";
/* Сөз басынан басталып, артынан ең көбі 6 жалғау әрпі келуі керек: «азоттың» ✓, «фенолфталеин» ✗ */
const wordRe = (w) => new RegExp(`(^|[^${CYR_LETTER}])${w}[${CYR_LETTER}]{0,6}(?![${CYR_LETTER}])`, "i");

/* Химиялық емес латын белгілері: физикалық шамалар мен бірліктер */
const NON_CHEM_TOKENS = new Set(["Z", "R", "M", "T", "V", "E", "G", "L", "A", "J", "X", "Q", "N_A"]);

function matchFormulaToken(token, before, after) {
  const norm = normalizeFormula(token).replace(/[()[\]]+$/, "");
  if (!norm || NON_CHEM_TOKENS.has(norm)) return null;
  // Рим цифрлары: «Темір(II)», «IV-топ» — элемент емес
  if (/^[IVX]+$/.test(norm) && (norm.length > 1 || /[^\s]\($/.test(before))) return null;
  // Барлық бөлігі нақты элемент таңбаларынан тұруы керек: «IUPAC», «NIST» — аббревиатура
  const parts = norm.replace(/[\d()[\]]/g, " ").match(/[A-Z][a-z]?/g) || [];
  if (normalizeFormula(norm).replace(/[\d()[\]]/g, "") !== parts.join("") || !parts.every((sym) => ELEMENT_BY_SYMBOL.has(sym))) {
    return null;
  }
  // «Δ_f H°», «S°», «G°» — термодинамикалық шамалар
  if (/^[HSG]$/.test(norm) && (after.startsWith("°") || /Δ/.test(before))) return null;
  // «298 K», «25 C» — температура бірлігі, калий/көміртек емес
  if (/^[KC]$/.test(norm) && /\d\s*°?$/.test(before)) return null;

  const mol = MOLECULE_BY_FORMULA.get(norm) || (before.endsWith("[") ? MOLECULE_BY_FORMULA.get(`[${norm}]`) : null);
  if (mol) return { type: "molecule", item: mol };

  // Каталогта жоқ қосылыс (K₂SO₄, Ca(OH)₂ ...) немесе жалғыз таңба (P, Al³⁺) — бірінші элементін көрсетеміз
  // Сутек пен оттектен басқа бірінші элемент таңдалады: HCl → Cl, H₂SO₄ → S, NaOH → Na
  const symbols = [...norm.matchAll(/[A-Z][a-z]?/g)].map((m) => m[0]).filter((sym) => ELEMENT_BY_SYMBOL.has(sym));
  // Тұздарда металл басым: CH₃COONa → Na, CuSO₄ → Cu
  const isMetal = (sym) => {
    const cat = ELEMENT_BY_SYMBOL.get(sym).category || "";
    return /metal|lanthanide|actinide/.test(cat) && !/nonmetal|metalloid/.test(cat);
  };
  const pick = symbols.find(isMetal) || symbols.find((sym) => sym !== "H" && sym !== "O") || symbols[0];
  return pick ? { type: "element", item: ELEMENT_BY_SYMBOL.get(pick) } : null;
}

/**
 * @param {string} text сұрақ немесе жауап мәтіні
 * @returns {{type: "molecule"|"element", item: object, label: string} | null}
 */
export function findQuestion3D(text) {
  const src = String(text || "");
  if (!src.trim()) return null;

  const hits = [];

  for (const m of src.matchAll(FORMULA_TOKEN_RE)) {
    // сөздің ортасынан басталған таңбаны (мыс. «pH» ішіндегі «H», «ΔH») өткізіп жібереміз
    if (m.index > 0 && TOKEN_GLUE_RE.test(src[m.index - 1])) continue;
    const end = m.index + m[0].length;
    const res = matchFormulaToken(m[0], src.slice(Math.max(0, m.index - 4), m.index), src.slice(end, end + 2));
    if (res) hits.push({ ...res, pos: m.index, kind: "formula" });
  }

  const lower = src.toLowerCase();
  for (const entry of NAME_INDEX) {
    const m = lower.match(wordRe(entry.word));
    if (m) hits.push({ type: entry.type, item: entry.item, pos: m.index + m[1].length, kind: "name", rank: entry.rank });
  }

  if (!hits.length) return null;
  // Басымдық: молекула (3D құрылымы көрнекірек) > элемент; формула (дәлірек) > атау; содан кейін — мәтіндегі орны
  const weight = (h) => (h.type === "molecule" ? 0 : 2) + (h.kind === "formula" ? 0 : 1);
  hits.sort((a, b) => weight(a) - weight(b) || a.pos - b.pos || (a.rank ?? 0) - (b.rank ?? 0));
  const best = hits[0];
  return {
    type: best.type,
    item: best.item,
    label:
      best.type === "molecule"
        ? `${best.item.name_kk} · ${best.item.formula}`
        : `${best.item.name_kk} (${best.item.symbol}, Z = ${best.item.number})`,
  };
}

/**
 * Ойын сұрағы үшін 3D: жауап ашылғанға дейін тек сұрақ мәтінінен іздейміз (жауапты алдын ала
 * көрсетіп қоймас үшін). Жауап ашылған соң, сұрақта ештеңе болмаса — дұрыс жауаптан іздейміз.
 */
export function resolveGame3D(questionText, correctAnswerText, revealed) {
  const fromQuestion = findQuestion3D(questionText);
  if (fromQuestion) return { ...fromQuestion, source: "question" };
  if (revealed) {
    const fromAnswer = findQuestion3D(correctAnswerText);
    if (fromAnswer) return { ...fromAnswer, source: "answer" };
  }
  return null;
}
