// Зертхана әлемі (ядро): таза функциялар, күй — қарапайым объект.
// applyAction(state, action) күйді орнында өзгертеді: immer draft-ында да, қарапайым объектте де жұмыс істейді.
// Барлық өзгеріс тек әрекет арқылы: add | heat | tick. Сондықтан журналды қайталау тірі күйге тең.

import { SUBSTANCE_BY_ID, TABLES, resolveId } from "./data.js";
import { composition, molarMassOf } from "./formula.js";
import { equationText, findReactions } from "./reactions.js";

const TEXT = new Map(); // реакция id → оқиғадағы мәтін

const R_J = 8.314;
const WATER_DENSITY = 0.997; // г/мл, 25 °C
const SUBSTEP = 0.25; // с
const COOLING = 0.003; // 1/с
const T_MAX = 3500; // °C — жоғарғы шек (термит ~2500 °C)
const K25 = 1.0; // 1/с, әдепкі «жылдам» реакция

export function createWorldState({ ambientC = 25, vessels = [{ id: "flask", name_kk: "Колба", capacity_mL: 250 }] } = {}) {
  return {
    t: 0,
    ambientC,
    vessels: Object.fromEntries(vessels.map((v) => [v.id, { id: v.id, name_kk: v.name_kk, capacity_mL: v.capacity_mL, T: ambientC, contents: {}, phases: {} }])),
    added: {}, // барлық қосылған заттар (масса сақталуын тексеру үшін)
    released: {}, // ыдыстан шыққан газдар
    fromAir: {}, // ауадан алынған (O₂)
    active: {},
    events: [],
  };
}

const M = (id) => SUBSTANCE_BY_ID.get(id)?.M ?? molarMassOf(id);
const bump = (obj, id, mol) => {
  const v = (obj[id] ?? 0) + mol;
  if (Math.abs(v) < 1e-14) delete obj[id];
  else obj[id] = v;
};
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const emit = (s, kind, text_kk, extra = {}) => s.events.push({ t: round(s.t, 2), kind, text_kk, ...extra });

export function volume_mL(v) {
  let V = 0;
  for (const [id, mol] of Object.entries(v.contents)) {
    if (id === "H2O") V += (mol * M(id)) / WATER_DENSITY;
    else if (v.phases[id] === "s") V += (mol * M(id)) / 2.5;
  }
  return V;
}

export function heatCapacity(v) {
  let C = 0;
  for (const [id, mol] of Object.entries(v.contents)) {
    if (id === "H2O") C += mol * M(id) * TABLES.cp.H2O;
    else if (v.phases[id] === "s" || v.phases[id] === "l") C += mol * M(id) * TABLES.cp.default_solid;
  }
  return Math.max(C, 1);
}

function addAction(s, a) {
  const v = s.vessels[a.vessel ?? "flask"];
  if (!v) return emit(s, "warning", `Ыдыс жоқ: ${a.vessel}`);
  const sid = resolveId(a.id);
  const sub = sid && SUBSTANCE_BY_ID.get(sid);
  if (!sub) return emit(s, "warning", `Белгісіз зат: ${a.id}`, { rejected: true });
  const phase = a.phase ?? sub.phase ?? "aq";
  let mol = 0;
  let water = 0;
  if (phase === "aq") {
    if (!(a.mL > 0) || !(a.molarity >= 0)) return emit(s, "warning", "Ерітіндінің көлемі мен концентрациясын беріңіз.", { rejected: true });
    mol = (a.molarity * a.mL) / 1000;
    water = (a.mL * WATER_DENSITY) / M("H2O");
  } else if (sid === "H2O") {
    if (!(a.mL > 0)) return emit(s, "warning", "Көлемі нөлден үлкен болуы керек.", { rejected: true });
    water = (a.mL * WATER_DENSITY) / M("H2O");
  } else {
    mol = a.mol ?? (a.g > 0 ? a.g / sub.M : 0);
    if (!(mol > 0)) return emit(s, "warning", "Массасы нөлден үлкен болуы керек.", { rejected: true });
  }
  const extraV = (water * M("H2O")) / WATER_DENSITY + (phase === "s" ? (mol * sub.M) / 2.5 : 0);
  if (volume_mL(v) + extraV > v.capacity_mL + 1e-9) return emit(s, "warning", `${v.name_kk} толып кетеді.`, { rejected: true });
  // Жылу балансы: қосылған зат бөлме температурасында
  const C0 = heatCapacity(v);
  if (mol > 0) {
    bump(v.contents, sid, mol);
    bump(s.added, sid, mol);
    v.phases[sid] = phase;
  }
  if (water > 0) {
    bump(v.contents, "H2O", water);
    bump(s.added, "H2O", water);
    v.phases.H2O = "l";
  }
  const C1 = heatCapacity(v) - C0;
  if (C0 > 1 && C1 > 0) v.T = (C0 * v.T + C1 * s.ambientC) / (C0 + C1);
  else if (C0 <= 1) v.T = s.ambientC;
  emit(s, "action", `${v.name_kk}: ${sub.display} қосылды.`, { id: sid });
}

function ready(r, v) {
  if (!r.apply) return false;
  if (r.conditions?.needsHeat && v.T < (r.conditions.minT ?? 100)) return false;
  return true;
}

function rateConst(r, T) {
  const base = r.conditions?.needsHeat ? 0.2 : K25;
  if (!r.Ea_kJ) return base;
  return base * Math.exp((-r.Ea_kJ * 1000) / R_J * (1 / (T + 273.15) - 1 / 298.15));
}

function reactVessel(s, v, dt) {
  const { reactions } = findReactions(v.contents);
  const running = [];
  for (const r of reactions) {
    if (!ready(r, v)) continue;
    const k = rateConst(r, v.T);
    let xiFirst = 0;
    r.steps.forEach((st, si) => {
      let limit = Infinity;
      for (const x of st.reactants) {
        if (r.fromAir.includes(x.id)) continue;
        limit = Math.min(limit, (v.contents[x.id] ?? 0) / x.nu);
      }
      if (!(limit > 1e-14)) return;
      let xi = limit * (1 - Math.exp(-k * dt));
      if (limit - xi < 1e-12) xi = limit;
      for (const x of st.reactants) {
        if (r.fromAir.includes(x.id)) bump(s.fromAir, x.id, x.nu * xi);
        else bump(v.contents, x.id, -x.nu * xi);
      }
      for (const p of st.products) {
        if (p.phase === "g") bump(s.released, p.id, p.nu * xi);
        else {
          bump(v.contents, p.id, p.nu * xi);
          v.phases[p.id] = p.phase;
        }
      }
      if (si === 0) xiFirst = xi;
    });
    if (xiFirst > 0) {
      running.push(r.id);
      if (!TEXT.has(r.id)) TEXT.set(r.id, `${r.title_kk ? r.title_kk + ": " : ""}${equationText(r)}`);
      if (r.dH_kJ) v.T = Math.min(T_MAX, v.T + (-r.dH_kJ * 1000 * xiFirst) / heatCapacity(v));
    }
  }
  // басталды / тоқтады оқиғалары
  const before = new Set(s.active[v.id] ?? []);
  const now = new Set(running);
  for (const id of now) if (!before.has(id)) emit(s, "reaction", `Реакция басталды. ${TEXT.get(id)}`, { rxn: id, vessel: v.id });
  for (const id of before) if (!now.has(id)) emit(s, "reaction", `Реакция тоқтады (шектеуші реагент бітті). ${TEXT.get(id) ?? id}`, { rxn: id, vessel: v.id, stopped: true });
  s.active[v.id] = [...now].sort();
  v.T += (s.ambientC - v.T) * (1 - Math.exp(-COOLING * dt));
}

function tick(s, dt) {
  let left = dt;
  while (left > 1e-12) {
    const h = Math.min(SUBSTEP, left);
    s.t += h;
    for (const v of Object.values(s.vessels)) reactVessel(s, v, h);
    left -= h;
  }
}

export function applyAction(s, a) {
  switch (a.type) {
    case "add":
      return addAction(s, a);
    case "heat": {
      const v = s.vessels[a.vessel ?? "flask"];
      if (v && a.T > v.T) {
        v.T = Math.min(T_MAX, a.T);
        emit(s, "action", `${v.name_kk} ${round(v.T, 0)} °C-қа дейін қыздырылды.`);
      }
      return undefined;
    }
    case "tick":
      return tick(s, a.dt);
    default:
      return emit(s, "warning", `Белгісіз әрекет: ${a.type}`, { rejected: true });
  }
}

// Элементтер мольдері: ыдыстар + шыққан газ − ауадан алынған. Сақталу заңы: added-пен тең болуы керек
export function elementTotals(s) {
  const out = {};
  const add = (id, mol, sign = 1) => {
    for (const [el, n] of Object.entries(composition(id))) out[el] = (out[el] ?? 0) + sign * n * mol;
  };
  for (const v of Object.values(s.vessels)) for (const [id, mol] of Object.entries(v.contents)) add(id, mol);
  for (const [id, mol] of Object.entries(s.released)) add(id, mol);
  for (const [id, mol] of Object.entries(s.fromAir)) add(id, mol, -1);
  return out;
}

export function addedTotals(s) {
  const out = {};
  for (const [id, mol] of Object.entries(s.added)) for (const [el, n] of Object.entries(composition(id))) out[el] = (out[el] ?? 0) + n * mol;
  return out;
}
