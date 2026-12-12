// Ыдыстың ішін түсіндіретін көріністер: мөлшер парағы, бөлшектер кірістірмесі, «реакция жоқ» себебі.
// Таза JS — ядроның күйін ғана оқиды.

import { findReactions, ionsOf, substance, toDisplay, volume_mL } from "../engine/index.js";

export const MOLAR_VOLUME_L = 22.4; // л/моль, қалыпты жағдай (мектеп есептеріндегідей)

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Мөлшер парағы: әр зат үшін n (моль), m (г), ерітіндіде c (моль/л); бөлінген газдар — n және V (қ.ж.)
export function amountSheet(world, slotId, releasedBy = {}) {
  const v = world.vessels[slotId];
  if (!v) return { rows: [], gases: [], volume_mL: 0 };
  const V_mL = volume_mL(v);
  const rows = Object.entries(v.contents)
    .filter(([id]) => id !== "H2O")
    .map(([id, mol]) => {
      const sub = substance(id);
      const phase = v.phases[id] ?? sub?.phase ?? "aq";
      return {
        id,
        display: sub?.display ?? toDisplay(id),
        phase,
        mol,
        g: mol * (sub?.M ?? 0),
        c: phase === "aq" && V_mL > 0 ? mol / (V_mL / 1000) : null,
      };
    })
    .sort((a, b) => a.display.localeCompare(b.display));
  const gases = Object.entries(releasedBy[slotId] ?? {})
    .filter(([, mol]) => mol > 1e-9)
    .map(([id, mol]) => ({ id, display: substance(id)?.display ?? toDisplay(id), mol, V_mL: mol * MOLAR_VOLUME_L * 1000 }));
  return { rows, gases, volume_mL: V_mL };
}

// Бір заттың бөлшектері: электролит → иондар (катион мен анион саны зарядтан), қалғаны — өзі
function speciesOf(id, phase) {
  if (phase === "aq" && id !== "H2O") {
    const ions = ionsOf(id);
    if (ions) {
      const g = gcd(ions.cat.charge, -ions.an.charge);
      return [
        { id: ions.cat.id, n: -ions.an.charge / g },
        { id: ions.an.id, n: ions.cat.charge / g },
      ];
    }
  }
  return [{ id, n: 1 }];
}

const ionDisplay = (id) =>
  id.replace(/\^(\d*)([+-])$/, (_, d, s) => `${d.replace(/\d/g, (x) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[x])}${s === "+" ? "⁺" : "⁻"}`).replace(/\d/g, (x) => "₀₁₂₃₄₅₆₇₈₉"[x]);

// Бөлшектер кірістірмесі: total нүкте мольдік үлеске сай (ең үлкен қалдық әдісі), әр түрге кем дегенде 1.
// Су молекулалары көрсетілмейді — олар бәрінен көп, суретті басып кетеді.
export function particleMix(world, slotId, gasHere = {}, total = 36) {
  const v = world.vessels[slotId];
  if (!v) return [];
  const w = new Map();
  const add = (id, mol, kind) => {
    const cur = w.get(id) ?? { id, mol: 0, kind };
    cur.mol += mol;
    w.set(id, cur);
  };
  for (const [id, mol] of Object.entries(v.contents)) {
    if (id === "H2O" || !(mol > 1e-9)) continue;
    const phase = v.phases[id] ?? "aq";
    for (const sp of speciesOf(id, phase)) add(sp.id, mol * sp.n, phase === "s" ? "solid" : sp.id.includes("^") ? "ion" : "molecule");
  }
  for (const [id, mol] of Object.entries(gasHere)) if (mol > 1e-9) add(id, mol, "gas");
  const list = [...w.values()];
  if (!list.length) return [];
  const sum = list.reduce((s, x) => s + x.mol, 0);
  const n = Math.max(total, list.length);
  let given = 0;
  const parts = list.map((x) => {
    const exact = (x.mol / sum) * (n - list.length);
    const base = Math.floor(exact);
    given += base + 1;
    return { ...x, count: base + 1, rem: exact - base };
  });
  for (const p of [...parts].sort((a, b) => b.rem - a.rem || a.id.localeCompare(b.id))) {
    if (given >= n) break;
    p.count++;
    given++;
  }
  return parts
    .map(({ id, mol, kind, count }) => ({ id, display: ionDisplay(id), mol, kind, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

// Осы ыдыстағы «реакция жоқ» шешімдері (мысалы Cu + HCl): себебімен
export function verdictsFor(world, slotId) {
  const v = world.vessels[slotId];
  if (!v || !Object.keys(v.contents).length) return [];
  return findReactions(v.contents).none.map((x) => ({ key: x.pair.join("+"), pair: x.pair, reason_kk: x.reason_kk, rule: x.rule }));
}
