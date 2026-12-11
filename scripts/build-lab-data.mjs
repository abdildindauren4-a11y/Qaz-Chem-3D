// src/lab/data/{substances,reactions}.json генераторы.
// Дереккөз: src/data/lab/reactions*.js (147 реакция) және reagentsCatalog.js.
// Әр реакцияның equation_molecular мәтіні талданып, стехиометрия шығарылады.
// Оқулық мәтіні теңеспеген немесе ядроға жарамсыз жағдайлар OVERRIDES-те қолмен түзетіледі,
// әр түзетудің себебі reactions.json-ға жазылады (жасырылмайды).
//
// Іске қосу: node scripts/build-lab-data.mjs  (нәтиже детерминистік, тест оны тексереді)

import { readFileSync, writeFileSync } from "node:fs";
import { ACID_BASE_AND_GAS_REACTIONS } from "../src/data/lab/reactionsAcidBaseAndGas.js";
import { PRECIPITATION_AND_COMPLEX_REACTIONS } from "../src/data/lab/reactionsPrecipitationAndComplex.js";
import { REDOX_AND_METAL_REACTIONS } from "../src/data/lab/reactionsRedoxAndMetals.js";
import { LAB_REAGENTS } from "../src/data/lab/reagentsCatalog.js";
import { BEAKER_CHEMICALS } from "../src/data/lab/beakerReactorEngine.js";
import { balanceReport, molarMassOf, parseCharge, toAscii, toDisplay } from "../src/lab/engine/formula.js";

const OUT = new URL("../src/lab/data/", import.meta.url);

// Шартты белгілер → нақты құрам (индикаторлар, крахмал)
const SPECIES_ALIAS = {
  H2In: "C20H14O4", // фенолфталеин, түссіз түрі
  "In^2-": "C20H12O4^2-",
  K2In: "K2C20H12O4",
  HMeO: "C14H15N3O3S", // метилоранж, қышқылдық түрі
  "MeO^-": "C14H14N3O3S^-",
  HLit: "C9H10NO5", // лакмус (азолитмин) — шартты құрам
  "Lit^-": "C9H9NO5^-",
  "H2Lit^+": "C9H11NO5^+",
  Крахмал: "C6H10O5", // крахмалдың бір звеносы
  "[I2*Амилоза]": "I2*C6H10O5",
};

// Каталог id → зат id (ASCII формула)
const REAGENT_ALIAS = {
  H2S_aq: "H2S",
  NH4OH: "NH3*H2O",
  Na_metal: "Na",
  K_metal: "K",
  Mg_ribbon: "Mg",
  Zn_granules: "Zn",
  Fe_filings: "Fe",
  Cu_turnings: "Cu",
  Phenolphthalein: "C20H14O4",
  MethylOrange: "C14H14N3NaO3S",
  Litmus: "C9H10NO5",
  Starch: "C6H10O5",
};

// Қолмен түзетулер: теңдеу (оқулық жазуымен) + себебі
const OVERRIDES = {
  rxn_kmno4_feso4_two: {
    eq: "6KMnO₄ + 18FeSO₄ + 12H₂O → 6MnO₂↓ + 8Fe(OH)₃↓ + 5Fe₂(SO₄)₃ + 3K₂SO₄",
    note_kk: "Дерекқордағы теңдеу теңеспеген (S 3 → 4, O 20 → 22, H 8 → 6). Бейтарап ортадағы өнімдермен (MnO₂, Fe(OH)₃, Fe₂(SO₄)₃, K₂SO₄) қайта теңестірілді; KHSO₄ алынып тасталды.",
  },
  rxn_co_hcl_chloro: {
    eq: "CoCl₂ + 2HCl ⇄ H₂[CoCl₄]",
    note_kk: "Реагент CoCl₂ ерітіндісі болғандықтан, [Co(H₂O)₆]Cl₂ орнына CoCl₂ жазылды (гидрат суы ерітінді суына кіреді).",
  },
};

// Индикатор мен иондық теңдеулер: стехиометриясы тексеріледі, бірақ ядро мольдерді өзгертпейді (тек түс/белгі)
const NON_APPLIED = new Set(["rxn_naoh_phen", "rxn_nh4oh_phen", "rxn_na2co3_phen", "rxn_hcl_mo", "rxn_naoh_mo", "rxn_hcl_litmus", "rxn_naoh_litmus", "rxn_alcl3_litmus"]);

// Қыздыру қажет реакциялардың жуық басталу температурасы (°C)
const MIN_T = { rxn_nahco3_thermal: 150, rxn_kmno4_thermal: 240, rxn_mg_burn_air: 600 };

// Ауадан келетін заттар (ашық ыдыс): мольдері «сыртқы» есепке жазылады
const FROM_AIR = new Set(["O2"]);

const SOLID_DEFAULT = new Set(["MnO2", "MgO", "S", "Al2O3", "Fe2O3", "CaCO3", "NaHCO3"]);

const ALL = [
  ...ACID_BASE_AND_GAS_REACTIONS.map((r) => ({ r, file: "reactionsAcidBaseAndGas.js" })),
  ...PRECIPITATION_AND_COMPLEX_REACTIONS.map((r) => ({ r, file: "reactionsPrecipitationAndComplex.js" })),
  ...REDOX_AND_METAL_REACTIONS.map((r) => ({ r, file: "reactionsRedoxAndMetals.js" })),
];

const isElementMetal = (f) => /^[A-Z][a-z]?$/.test(f) && !["H", "O", "N", "S", "C", "I"].includes(f);

function parseSide(text) {
  return text
    .split(/\s\+\s/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((tok) => {
      let phase = null;
      if (/↓/.test(tok)) phase = "s";
      if (/↑/.test(tok)) phase = "g";
      tok = tok.replace(/[↓↑]/g, "");
      const m = tok.match(/^(\d+)?\s*(.+)$/);
      const nu = m[1] ? Number(m[1]) : 1;
      let f = toAscii(m[2]);
      if (SPECIES_ALIAS[f]) f = SPECIES_ALIAS[f];
      if (!phase) {
        if (f === "H2O") phase = "l";
        else if (FROM_AIR.has(f)) phase = "g";
        else if (isElementMetal(f) || SOLID_DEFAULT.has(f)) phase = "s";
        else phase = "aq";
      }
      return { id: f, nu, phase };
    });
}

function parseEquation(raw) {
  let s = String(raw);
  const conditions = {};
  // —(t°)→ , —(Fe³⁺)→
  s = s.replace(/—\(([^)]*)\)→/g, (_, c) => {
    if (/t°/.test(c)) conditions.needsHeat = true;
    else conditions.catalyst = toAscii(c);
    return "→";
  });
  // кириллицасы бар жақша ішіндегі түсініктемелерді алып тастау (бірнеше рет: ішкі жақшалар)
  for (let i = 0; i < 4; i++) s = s.replace(/\s*\([^()]*[А-Яа-яӘәҒғҚқҢңӨөҰұҮүІіЁё][^()]*\)/g, "");
  const reversible = /⇄/.test(s);
  const steps = s.split(";").map((part) => {
    const [L, R] = part.split(/→|⇄/);
    if (R == null) throw new Error(`Бағыт белгісі жоқ: «${part}»`);
    return { reactants: parseSide(L), products: parseSide(R) };
  });
  return { steps, reversible, conditions };
}

const substances = new Map();
function addSubstance(id, extra = {}) {
  const prev = substances.get(id) ?? { id, display: toDisplay(id), charge: parseCharge(id), M: Number(molarMassOf(id).toFixed(4)), reagents: [] };
  for (const [k, v] of Object.entries(extra)) {
    if (k === "reagents") prev.reagents = [...new Set([...prev.reagents, ...v])].sort();
    else if (prev[k] == null) prev[k] = v;
  }
  substances.set(id, prev);
}

function reagentSubstance(rid) {
  if (REAGENT_ALIAS[rid]) return REAGENT_ALIAS[rid];
  const cat = LAB_REAGENTS.find((x) => x.id === rid);
  if (cat) return toAscii(cat.formula);
  return toAscii(rid);
}

// Каталог реагенттері
for (const r of LAB_REAGENTS) {
  const id = reagentSubstance(r.id);
  const phase = r.state === "aqueous" ? "aq" : r.state === "liquid" ? "l" : "s";
  addSubstance(id, { name_kk: r.name_kk, phase, reagents: [r.id], color: r.color_hex });
}

const unresolved = [];
const reactions = ALL.map(({ r, file }) => {
  const ov = OVERRIDES[r.id];
  const parsed = parseEquation(ov ? ov.eq : r.equation_molecular);
  const requires = [];
  for (const rid of r.reactants) {
    const sid = reagentSubstance(rid);
    if (!substances.has(sid)) unresolved.push(`${r.id}: ${rid}`);
    requires.push(sid);
  }
  for (const st of parsed.steps) for (const x of [...st.reactants, ...st.products]) addSubstance(x.id, { phase: x.phase });
  const inSteps = new Set(parsed.steps.flatMap((st) => st.reactants.map((x) => x.id)));
  const catalysts = requires.filter((id) => !inSteps.has(id));
  const t = r.thermodynamics ?? {};
  const out = {
    id: r.id,
    source: `src/data/lab/${file}`,
    title_kk: r.title_kk,
    equation: r.equation_molecular,
    reversible: parsed.reversible,
    apply: !NON_APPLIED.has(r.id),
    requires: [...new Set(requires)],
    catalysts,
    fromAir: [...new Set(parsed.steps.flatMap((st) => st.reactants.filter((x) => FROM_AIR.has(x.id) && !requires.includes(x.id)).map((x) => x.id)))],
    conditions: { needsHeat: Boolean(parsed.conditions.needsHeat), minT: MIN_T[r.id] ?? null },
    steps: parsed.steps,
    dH_kJ: t.delta_h_kj ?? null,
    Ea_kJ: t.activation_energy_kj ?? null,
  };
  if (ov) out.corrected = { from: r.equation_molecular, note_kk: ov.note_kk };
  return out;
});

// Термит: дерекқорда жоқ еді, 3D үстелдегі «Термит реакциясы» тәжірибесі үшін қосылды
addSubstance("Al", { name_kk: "Алюминий ұнтағы", phase: "s" });
addSubstance("Fe2O3", { name_kk: "Темір(III) оксиді", phase: "s" });
addSubstance("Al2O3", { name_kk: "Алюминий оксиді", phase: "s" });
reactions.push({
  id: "rxn_thermite",
  source: "S2 (жаңа): ΔH = ΔfH°(Al₂O₃) − ΔfH°(Fe₂O₃) = −1675,7 + 824,2 кДж/моль (NIST WebBook)",
  title_kk: "Термит реакциясы: алюминий темір оксидін тотықсыздандырады",
  equation: "Fe₂O₃ + 2Al —(t°)→ Al₂O₃ + 2Fe",
  reversible: false,
  apply: true,
  requires: ["Fe2O3", "Al"],
  catalysts: [],
  fromAir: [],
  conditions: { needsHeat: true, minT: 1000 },
  steps: [{ reactants: [{ id: "Fe2O3", nu: 1, phase: "s" }, { id: "Al", nu: 2, phase: "s" }], products: [{ id: "Al2O3", nu: 1, phase: "s" }, { id: "Fe", nu: 2, phase: "l" }] }],
  dH_kJ: -851.5,
  Ea_kJ: null,
});

// Бейкер (3D стақан) химикаттарының атаулары — бар заттарға ғана
for (const c of BEAKER_CHEMICALS) {
  const id = toAscii(c.symbol ?? "");
  if (substances.has(id)) addSubstance(id, { name_kk: c.name_kk });
}

// Тексеру: теңеспеген немесе шешілмеген болса — генератор тоқтайды
const bad = [];
for (const r of reactions) {
  r.steps.forEach((st, i) => {
    const rep = balanceReport(
      st.reactants.map((x) => ({ formula: x.id, nu: x.nu })),
      st.products.map((x) => ({ formula: x.id, nu: x.nu })),
    );
    if (!rep.atomsOk || !rep.chargeOk) bad.push(`${r.id}[${i}]: ${JSON.stringify(rep.atomDiff)} заряд ${rep.charge}`);
  });
}
if (unresolved.length || bad.length) {
  console.error("Шешілмеген:", unresolved);
  console.error("Теңеспеген:", bad);
  process.exit(1);
}

const subsOut = [...substances.values()].sort((a, b) => a.id.localeCompare(b.id));
const json = (x) => JSON.stringify(x, null, 1) + "\n";
const files = {
  "substances.json": json({ _note: "Генерацияланған: node scripts/build-lab-data.mjs. M — формуладан (tables.json атомдық массалары).", substances: subsOut }),
  "reactions.json": json({ _note: "Генерацияланған: node scripts/build-lab-data.mjs. Дереккөз — src/data/lab/reactions*.js; corrected өрісі — қолмен түзету себебі.", reactions }),
};
// --check: файлдар генератордың нәтижесімен сәйкес пе (тест үшін)
if (process.argv.includes("--check")) {
  const stale = Object.entries(files).filter(([name, text]) => {
    try {
      return readFileSync(new URL(name, OUT), "utf8") !== text;
    } catch {
      return true;
    }
  });
  if (stale.length) {
    console.error("Ескірген:", stale.map(([n]) => n).join(", "), "— node scripts/build-lab-data.mjs іске қосыңыз");
    process.exit(1);
  }
  process.exit(0);
}
for (const [name, text] of Object.entries(files)) writeFileSync(new URL(name, OUT), text);
console.log(`✓ ${reactions.length} реакция, ${subsOut.length} зат, түзетілген: ${reactions.filter((r) => r.corrected).length}, ядро қолданбайтын (иондық/индикатор): ${reactions.filter((r) => !r.apply).length}`);
