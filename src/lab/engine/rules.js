// Ереже тұқымдары (rules.json): металл + қышқыл, металл + тұз, алмасу (тұнба).
// Кестелерден (кернеу қатары, иондар, ерігіштік) теңдеу құрастырып, balance() арқылы теңестіреді.

import { ACTIVITY, ACTIVITY_BY_EL, RULES, TABLES, compositionKey, resolveId, substanceByComposition } from "./data.js";
import { balance, balanceReport } from "./formula.js";

const SEED = Object.fromEntries(RULES.seeds.map((s) => [s.id, s]));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// Сандар қазақша жазылады: 0,34
const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => (typeof vars[k] === "number" ? String(vars[k]).replace(".", ",") : String(vars[k] ?? "")));

const CATIONS = TABLES.ions.cations;
const ANIONS = TABLES.ions.anions;
const SOL_COL = new Map(TABLES.solubility.columns.map((c, i) => [c, i]));

export function solubility(catId, anId) {
  const row = TABLES.solubility.rows[anId];
  const i = SOL_COL.get(catId);
  return row && i != null ? row[i] : null;
}

// Катион + анион → формула (жай мәтін; бар затпен құрамы арқылы сәйкестендіріледі)
export function composeSalt(cat, an) {
  const c = cat.charge;
  const a = -an.charge;
  const g = gcd(c, a);
  const nc = a / g;
  const na = c / g;
  const part = (ion, n) => (n === 1 ? ion.part : ion.poly ? `(${ion.part})${n}` : `${ion.part}${n}`);
  const raw = part(cat, nc) + part(an, na);
  return substanceByComposition(raw) ?? raw;
}

// Құрам кілті → { cat, an }
const IONIC = new Map();
for (const cat of CATIONS) for (const an of ANIONS) IONIC.set(compositionKey(composeSalt(cat, an)), { cat, an });
export const ionsOf = (formula) => {
  try {
    return IONIC.get(compositionKey(formula)) ?? null;
  } catch {
    return null;
  }
};

const isMetal = (id) => ACTIVITY_BY_EL.has(id) && id !== "H";
const activityList = () => ACTIVITY.map(({ el, E0 }) => ({ el, E0 }));

function makeReaction(rule, reactantIds, productIds, phases, extra = {}) {
  const co = balance(reactantIds, productIds);
  const steps = [
    {
      reactants: reactantIds.map((id, i) => ({ id, nu: co.reactants[i], phase: phases[id] ?? "aq" })),
      products: productIds.map((id, i) => ({ id, nu: co.products[i], phase: phases[id] ?? "aq" })),
    },
  ];
  const rep = balanceReport(
    steps[0].reactants.map((x) => ({ formula: x.id, nu: x.nu })),
    steps[0].products.map((x) => ({ formula: x.id, nu: x.nu })),
  );
  if (!rep.atomsOk || !rep.chargeOk) return null;
  return {
    id: `rule:${rule}:${reactantIds.join("+")}`,
    source: "rule",
    rule,
    explain_kk: SEED[rule].explain_kk,
    reversible: false,
    apply: true,
    requires: [...reactantIds].filter((id) => id !== "H2O"),
    catalysts: [],
    fromAir: [],
    conditions: { needsHeat: false, minT: null },
    steps,
    dH_kJ: null,
    Ea_kJ: null,
    ...extra,
  };
}

// Бір жұп үшін ереже: { reaction } | { none } | null
export function ruleForPair(a, b) {
  const A = resolveId(a) ?? a;
  const B = resolveId(b) ?? b;
  for (const [m, other] of [
    [A, B],
    [B, A],
  ]) {
    if (!isMetal(m)) continue;
    const metal = ACTIVITY_BY_EL.get(m);
    const metalCation = CATIONS.find((c) => c.id === metal.ion);
    // металл + қышқыл
    if (SEED.metal_acid.acids.includes(other)) {
      if (metal.E0 >= 0) {
        return { none: { rule: "metal_acid", pair: [m, other], reason_kk: fill(SEED.metal_acid.none_kk, { metal: m, E0: metal.E0, acid: other }), activity_series: activityList(), position: { metal: m, index: metal.index, hydrogenIndex: ACTIVITY_BY_EL.get("H").index } } };
      }
      const an = ionsOf(other)?.an;
      if (!an || !metalCation) return null;
      const salt = composeSalt(metalCation, an);
      const r = makeReaction("metal_acid", [m, other], [salt, "H2"], { [m]: "s", H2: "g" });
      return r ? { reaction: r } : null;
    }
    // металл + тұз (тұздың катионы — металл)
    const ions = ionsOf(other);
    if (ions && ions.cat.id !== "H^+" && ions.an.id !== "OH^-") {
      const otherEl = ions.cat.part;
      const o = ACTIVITY_BY_EL.get(otherEl);
      if (!o || !metalCation || otherEl === m) continue;
      if (solubility(ions.cat.id, ions.an.id) !== "Р") continue;
      if (metal.E0 >= o.E0) {
        return { none: { rule: "metal_salt", pair: [m, other], reason_kk: fill(SEED.metal_salt.none_kk, { metal: m, E0: metal.E0, other: otherEl, E0other: o.E0 }), activity_series: activityList(), position: { metal: m, index: metal.index, otherIndex: o.index } } };
      }
      // сілтілік/сілтілік-жер металдары алдымен сумен әрекеттеседі — бұл ереже оларға қолданылмайды
      if (metal.reactsWithWater) return null;
      if (solubility(metalCation.id, ions.an.id) !== "Р") return null;
      const salt = composeSalt(metalCation, ions.an);
      const r = makeReaction("metal_salt", [m, other], [salt, otherEl], { [m]: "s", [otherEl]: "s" });
      return r ? { reaction: r } : null;
    }
  }
  // алмасу: екеуі де иондық, ериді
  const ia = ionsOf(A);
  const ib = ionsOf(B);
  if (!ia || !ib || ia.cat.id === ib.cat.id || ia.an.id === ib.an.id) return null;
  const soluble = (x) => x.cat.id === "H^+" || solubility(x.cat.id, x.an.id) === "Р";
  if (!soluble(ia) || !soluble(ib)) return null;
  const p1 = { cat: ia.cat, an: ib.an };
  const p2 = { cat: ib.cat, an: ia.an };
  const s1 = solubility(p1.cat.id, p1.an.id);
  const s2 = solubility(p2.cat.id, p2.an.id);
  // су/газ түзілетін жағдайлар (H⁺ + OH⁻, CO₃²⁻, S²⁻) және «—» ұяшықтары — бұл ережеге жатпайды
  if ([s1, s2].includes("—") || [s1, s2].includes(null) || [p1, p2].some((p) => p.cat.id === "H^+")) return null;
  if (s1 !== "Н" && s2 !== "Н") {
    return { none: { rule: "exchange_precipitate", pair: [A, B], reason_kk: SEED.exchange_precipitate.none_kk } };
  }
  const f1 = composeSalt(p1.cat, p1.an);
  const f2 = composeSalt(p2.cat, p2.an);
  const r = makeReaction("exchange_precipitate", [A, B], [f1, f2], { [f1]: s1 === "Н" ? "s" : "aq", [f2]: s2 === "Н" ? "s" : "aq" });
  return r ? { reaction: r } : null;
}
