// Еркін зертхана: заттар кестесі (S2 үшін ең аз жиын).
// M қолмен жазылмайды: формуладан IUPAC стандарт атомдық массаларымен есептеледі.
// Таза JS — React/three тәуелділігі жоқ, Node-та тестіленеді.

import { parseFormulaCounts } from "../engines/chemistryCalculators.js";

// IUPAC 2021 стандарт атомдық массалары (қысқартылған мәндер)
export const ATOMIC_MASS = { H: 1.008, O: 15.999, Cl: 35.45, Zn: 65.38, Cu: 63.546 };

export function molarMass(formula) {
  const counts = parseFormulaCounts(formula);
  let m = 0;
  for (const [el, n] of Object.entries(counts)) {
    if (!(el in ATOMIC_MASS)) throw new Error(`Атомдық масса жоқ: ${el}`);
    m += ATOMIC_MASS[el] * n;
  }
  return m;
}

// phase: s — қатты, aq — ерітінді, l — сұйық, g — газ
// density (г/мл, 20–25 °C), cp (Дж/(г·К)): CRC Handbook of Chemistry and Physics
const RAW = [
  { id: "Zn", formula: "Zn", display: "Zn", name_kk: "Мырыш", phase: "s", density: 7.14, cp: 0.388, color: "#94a3b8", source: "CRC Handbook" },
  { id: "Cu", formula: "Cu", display: "Cu", name_kk: "Мыс", phase: "s", density: 8.96, cp: 0.385, color: "#b87333", source: "CRC Handbook" },
  { id: "HCl", formula: "HCl", display: "HCl", name_kk: "Тұз қышқылы", phase: "aq", strongAcid: true, color: "#eef6fb", source: "—" },
  { id: "ZnCl2", formula: "ZnCl2", display: "ZnCl₂", name_kk: "Мырыш хлориді", phase: "aq", color: "#f8fafc", source: "—" },
  { id: "H2", formula: "H2", display: "H₂", name_kk: "Сутек", phase: "g", color: "#f8fafc", source: "—" },
  { id: "H2O", formula: "H2O", display: "H₂O", name_kk: "Су", phase: "l", density: 0.997, cp: 4.18, color: "#e0f2fe", source: "CRC Handbook" },
];

export const SUBSTANCES = Object.fromEntries(RAW.map((s) => [s.id, { ...s, M: molarMass(s.formula) }]));

export function substance(id) {
  const s = SUBSTANCES[id];
  if (!s) throw new Error(`Белгісіз зат: ${id}`);
  return s;
}
