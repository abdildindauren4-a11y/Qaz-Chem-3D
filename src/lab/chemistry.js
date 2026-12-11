// Химия қозғалтқышы: ыдыстағы заттарға сәйкес реакцияны табады, шектеуші реагентті ескеріп,
// мольдерді өзгертеді, ΔH-тан ΔT есептейді, газды бөледі.
// Термодинамика (ΔH, Ea) реакция дерекқорынан алынады — сандар қайталанбайды.

import { REDOX_AND_METAL_REACTIONS } from "../data/lab/reactionsRedoxAndMetals.js";
import { addMol, concentration, heatCapacity, molOf } from "./vessel.js";

const R_J = 8.314; // Дж/(моль·К)
export const R_LATM = 0.082057; // л·атм/(моль·К)

const dbReaction = (id) => {
  const r = REDOX_AND_METAL_REACTIONS.find((x) => x.id === id);
  if (!r) throw new Error(`Дерекқорда реакция жоқ: ${id}`);
  return r;
};

// Стехиометрия. k25 — 25 °C-тағы жылдамдық константасы (1/(М·с)), мектептік жақындату:
// жылдамдық = k · n(Zn)^(2/3) · n₀(Zn)^(1/3) · [H⁺]  (бет ауданы түйіршік кішірейген сайын азаяды)
const ZN_HCL = dbReaction("rxn_zn_hcl");
export const STOICH = [
  {
    id: "rxn_zn_hcl",
    equation: ZN_HCL.equation_molecular,
    reactants: [
      { id: "Zn", nu: 1, phase: "s" },
      { id: "HCl", nu: 2, phase: "aq" },
    ],
    products: [
      { id: "ZnCl2", nu: 1, phase: "aq" },
      { id: "H2", nu: 1, phase: "g" },
    ],
    dH_kJ: ZN_HCL.thermodynamics.delta_h_kj,
    Ea_kJ: ZN_HCL.thermodynamics.activation_energy_kj,
    k25: 0.05,
  },
];

// Әрекеттеспейтін жұптар: «неге газ шықпайды?» деген сұраққа жауап
export const NO_REACTION = [{ reactants: ["Cu", "HCl"], reason_kk: "Мыс сутектен кейін тұр (E° = +0,34 В), тұз қышқылынан сутекті ығыстырмайды." }];

export function findReaction(v) {
  return STOICH.find((r) => r.reactants.every((x) => molOf(v, x.id) > 0)) ?? null;
}

export function findNoReaction(v) {
  return NO_REACTION.find((r) => r.reactants.every((id) => molOf(v, id) > 0)) ?? null;
}

// Шектеуші реагент: n/ν ең кіші реагент
export function limitingReagent(rxn, v) {
  let best = null;
  for (const x of rxn.reactants) {
    const ratio = molOf(v, x.id) / x.nu;
    if (!best || ratio < best.ratio) best = { id: x.id, ratio };
  }
  return best;
}

function rate(rxn, v, state) {
  const zn = molOf(v, "Zn");
  const n0 = Math.max(state.solidStart?.Zn ?? zn, zn);
  const h = concentration(v, "HCl");
  const T = v.T + 273.15;
  const k = rxn.k25 * Math.exp((-rxn.Ea_kJ * 1000) / R_J * (1 / T - 1 / 298.15));
  return k * Math.cbrt(zn * zn) * Math.cbrt(n0) * h;
}

// Бір қадам. Қайтарады: { xi, gas: {id: mol}, rxn }
export function react(v, dt, state = {}) {
  const rxn = findReaction(v);
  if (!rxn) return { xi: 0, gas: {}, rxn: null };
  const lim = limitingReagent(rxn, v);
  const xi = Math.min(rate(rxn, v, state) * dt, lim.ratio);
  if (xi <= 0) return { xi: 0, gas: {}, rxn };
  const gas = {};
  for (const x of rxn.reactants) addMol(v, x.id, -x.nu * xi);
  // Шектеуші реагент толық біткенде дөңгелектеу қалдығын алып тастау
  if (xi === lim.ratio) delete v.contents[lim.id];
  for (const p of rxn.products) {
    if (p.phase === "g") gas[p.id] = (gas[p.id] ?? 0) + p.nu * xi;
    else addMol(v, p.id, p.nu * xi);
  }
  // Q = −ΔH·ξ, ΔT = Q / C
  const C = heatCapacity(v);
  if (C > 0) v.T += (-rxn.dH_kJ * 1000 * xi) / C;
  return { xi, gas, rxn };
}

// V = nRT/P, мл
export function gasVolume_mL(mol, T_C, P_atm = 1) {
  return (mol * R_LATM * (T_C + 273.15) * 1000) / P_atm;
}
