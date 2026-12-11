// Ыдыс моделі: ішіндегі заттар (моль), ерітінді көлемі, температура.
// Сұйытылған су ерітінділері: тығыздық ≈ 1 г/мл, cp ≈ су (мектеп деңгейіндегі жақындату).

import { SUBSTANCES, substance } from "./substances.js";

const WATER = () => SUBSTANCES.H2O;

export function createVessel({ id, name_kk, capacity_mL = 250, T = 25 } = {}) {
  return { id, name_kk, capacity_mL, liquid_mL: 0, T, contents: {} };
}

export const molOf = (v, id) => v.contents[id] ?? 0;

export function addMol(v, id, mol) {
  const next = molOf(v, id) + mol;
  // Дөңгелектеу қатесінен теріс мән шықпасын
  if (next <= 1e-15) delete v.contents[id];
  else v.contents[id] = next;
}

// Қосылатын сұйықтың температурасы ыдыстағымен жылу балансы бойынша араласады
function mixTemperature(v, addedMassG, addedCp, addedT) {
  const C0 = heatCapacity(v);
  const C1 = addedMassG * addedCp;
  if (C0 + C1 <= 0) return;
  v.T = (C0 * v.T + C1 * addedT) / (C0 + C1);
}

export function addSolid(v, id, grams, T) {
  const s = substance(id);
  if (s.phase !== "s") throw new Error(`${id} қатты зат емес`);
  mixTemperature(v, grams, s.cp, T ?? v.T);
  addMol(v, id, grams / s.M);
}

// Ерітінді: еріген зат молярлығы (моль/л) және көлемі (мл)
export function addSolution(v, id, molarity, mL, T) {
  if (molarity > 0) addMol(v, id, (molarity * mL) / 1000);
  mixTemperature(v, mL * WATER().density, WATER().cp, T ?? v.T);
  v.liquid_mL += mL;
}

export function freeSpace_mL(v) {
  return v.capacity_mL - v.liquid_mL - solidVolume_mL(v);
}

export function solidVolume_mL(v) {
  let V = 0;
  for (const [id, mol] of Object.entries(v.contents)) {
    const s = SUBSTANCES[id];
    if (s?.phase === "s") V += (mol * s.M) / s.density;
  }
  return V;
}

// Жылу сыйымдылығы, Дж/К
export function heatCapacity(v) {
  let C = v.liquid_mL * WATER().density * WATER().cp;
  for (const [id, mol] of Object.entries(v.contents)) {
    const s = SUBSTANCES[id];
    if (s?.phase === "s") C += mol * s.M * s.cp;
  }
  return C;
}

export function concentration(v, id) {
  return v.liquid_mL > 0 ? molOf(v, id) / (v.liquid_mL / 1000) : 0;
}

// pH тек күшті қышқылдан (HCl). ZnCl₂ гидролизі ескерілмейді — қышқыл біткенде ≈ 7 деп көрсетеміз.
export function pH(v) {
  if (v.liquid_mL <= 0) return null;
  let h = 0;
  for (const [id] of Object.entries(v.contents)) if (SUBSTANCES[id]?.strongAcid) h += concentration(v, id);
  return h > 1e-7 ? Math.max(-1, -Math.log10(h)) : 7;
}

export function cloneVessel(v) {
  return { ...v, contents: { ...v.contents } };
}
