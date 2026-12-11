// Қоспаға сәйкес реакцияларды табу: алдымен дерекқор, сосын ереже тұқымдары.

import { REACTIONS, resolveId } from "./data.js";
import { composition, toDisplay } from "./formula.js";
import { ruleForPair } from "./rules.js";

// Бірінші сатының қолтаңбасы: бірдей теңдеудің индикаторлы/индикаторсыз нұсқаларын біріктіру үшін
const signature = (r) => {
  const side = (xs) => xs.map((x) => `${x.nu}${x.id}`).sort().join("+");
  const st = r.steps[0];
  return `${side(st.reactants)}=${side(st.products)}`;
};

const CACHE = new Map();

// Ережелерден шыққан, substances.json-да жоқ өнім (мысалы Al2(SO4)3) — формуласы дұрыс болса, зат ретінде қабылданады
function asSubstance(id) {
  const sid = resolveId(id);
  if (sid) return sid;
  try {
    composition(id);
    return id;
  } catch {
    return null;
  }
}

/**
 * @param {Iterable<string>|Record<string,number>} mixture  зат/каталог id-лері немесе { id: mol }
 * @param {{ includeNonApplied?: boolean }} [opts]
 * @returns {{ reactions: object[], none: object[], unknown: string[] }}
 */
export function findReactions(mixture, opts = {}) {
  const ids = Array.isArray(mixture) || mixture instanceof Set ? [...mixture] : Object.entries(mixture).filter(([, mol]) => mol > 0).map(([id]) => id);
  const unknown = [];
  const present = new Set();
  for (const id of ids) {
    const sid = asSubstance(id);
    if (sid) present.add(sid);
    else unknown.push(id);
  }
  const has = (id) => present.has(id);
  const key = `${opts.includeNonApplied ? 1 : 0}|${[...present].sort().join(",")}|${unknown.join(",")}`;
  if (CACHE.has(key)) return CACHE.get(key);

  const db = REACTIONS.filter((r) => (opts.includeNonApplied || r.apply) && r.requires.every(has));
  // бір теңдеудің нұсқалары: ең көп шартты (мысалы, индикаторы бар) нұсқасы қалады
  const bySig = new Map();
  for (const r of db) {
    const k = signature(r);
    const prev = bySig.get(k);
    if (!prev || r.requires.length > prev.requires.length) bySig.set(k, r);
  }
  const reactions = [...bySig.values()];

  // Дерекқор қамтымаған жұптарға — ережелер
  const none = [];
  const list = [...present];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (db.some((r) => r.requires.includes(a) && r.requires.includes(b))) continue;
      const res = ruleForPair(a, b);
      if (res?.reaction) reactions.push(res.reaction);
      else if (res?.none) none.push(res.none);
    }
  }
  const out = { reactions, none, unknown };
  if (CACHE.size > 5000) CACHE.clear();
  CACHE.set(key, out);
  return out;
}

// Теңдеу мәтіні (оқулық жазуымен): «2Al + 6HCl → 2AlCl₃ + 3H₂↑»
export function equationText(r) {
  const mark = { s: "↓", g: "↑" };
  const side = (xs, isProduct) => xs.map((x) => `${x.nu > 1 ? x.nu : ""}${toDisplay(x.id)}${isProduct ? (mark[x.phase] ?? "") : ""}`).join(" + ");
  return r.steps.map((st) => `${side(st.reactants)} ${r.reversible ? "⇄" : "→"} ${side(st.products, true)}`).join("; ");
}
