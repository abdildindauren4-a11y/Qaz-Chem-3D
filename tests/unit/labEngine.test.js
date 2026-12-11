// S2 «Ядро мен деректер»: дайын критерийлері
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ELEMENTS_BY_SYMBOL } from "../../src/data/elementsEncyclopedia118.js";
import { ACID_BASE_AND_GAS_REACTIONS } from "../../src/data/lab/reactionsAcidBaseAndGas.js";
import { PRECIPITATION_AND_COMPLEX_REACTIONS } from "../../src/data/lab/reactionsPrecipitationAndComplex.js";
import { REDOX_AND_METAL_REACTIONS } from "../../src/data/lab/reactionsRedoxAndMetals.js";
import { LAB_REAGENTS } from "../../src/data/lab/reagentsCatalog.js";
import {
  ACTIVITY,
  REACTIONS,
  SUBSTANCES,
  TABLES,
  addedTotals,
  applyAction,
  balanceReport,
  composeSalt,
  createLabJournal,
  createWorldState,
  elementTotals,
  findReactions,
  molarMassOf,
  mulberry32,
  replayWorld,
  resolveId,
  ruleForPair,
} from "../../src/lab/engine/index.js";

const ROOT = resolve(import.meta.dirname, "../..");
const DB = [...ACID_BASE_AND_GAS_REACTIONS, ...PRECIPITATION_AND_COMPLEX_REACTIONS, ...REDOX_AND_METAL_REACTIONS];
const side = (xs) => xs.map((x) => ({ formula: x.id, nu: x.nu }));

describe("деректер", () => {
  it("reactions.json генератормен сәйкес (қолмен өзгертілмеген)", () => {
    expect(() => execFileSync("node", ["scripts/build-lab-data.mjs", "--check"], { cwd: ROOT, stdio: "pipe" })).not.toThrow();
  });

  it("дерекқордағы 147 реакцияның бәрі reactions.json-да бар (+ термит)", () => {
    expect(DB).toHaveLength(147);
    const ids = new Set(REACTIONS.map((r) => r.id));
    for (const r of DB) expect(ids.has(r.id), r.id).toBe(true);
    expect(ids.has("rxn_thermite")).toBe(true);
    expect(REACTIONS).toHaveLength(148);
  });

  it("атомдық массалар энциклопедиямен сәйкес (±0,015: Pb 207,2 мен 207,21)", () => {
    for (const [el, m] of Object.entries(TABLES.atomic_mass)) {
      expect(Math.abs(Number(ELEMENTS_BY_SYMBOL[el].atomic_mass) - m), el).toBeLessThan(0.015);
    }
  });

  it("әр заттың M мәні формуладан есептелгенмен сәйкес", () => {
    for (const s of SUBSTANCES) expect(Math.abs(s.M - molarMassOf(s.id)), s.id).toBeLessThan(1e-3);
  });
});

describe("147/147 реакция: атом, заряд, масса", () => {
  it.each(REACTIONS.map((r) => [r.id, r]))("%s", (_id, r) => {
    for (const st of r.steps) {
      const rep = balanceReport(side(st.reactants), side(st.products));
      expect(rep.atomDiff, JSON.stringify(rep.atomDiff)).toEqual([]);
      expect(rep.charge[0]).toBe(rep.charge[1]);
      expect(rep.massOk).toBe(true);
    }
  });

  it("түзетілген теңдеулердің себебі жазылған", () => {
    const corrected = REACTIONS.filter((r) => r.corrected);
    expect(corrected.map((r) => r.id).sort()).toEqual(["rxn_co_hcl_chloro", "rxn_kmno4_feso4_two"]);
    for (const r of corrected) expect(r.corrected.note_kk.length).toBeGreaterThan(20);
  });
});

describe("шешілмеген ID саны 0", () => {
  it("реакциялардағы барлық реагент пен өнім id-лері затқа шешіледі", () => {
    const unresolved = [];
    for (const r of DB) for (const rid of r.reactants) if (!resolveId(rid)) unresolved.push(`${r.id}: ${rid}`);
    for (const r of REACTIONS) {
      for (const id of r.requires) if (!resolveId(id)) unresolved.push(`${r.id}: requires ${id}`);
      for (const st of r.steps) for (const x of [...st.reactants, ...st.products]) if (!resolveId(x.id)) unresolved.push(`${r.id}: ${x.id}`);
    }
    for (const rg of LAB_REAGENTS) if (!resolveId(rg.id)) unresolved.push(`каталог: ${rg.id}`);
    expect(unresolved).toEqual([]);
  });
});

describe("реакцияларды табу", () => {
  it("HCl + Zn + CuSO₄ → екі реакция", () => {
    const { reactions } = findReactions(["HCl", "Zn_granules", "CuSO4"]);
    expect(reactions.map((r) => r.id).sort()).toEqual(["rxn_zn_cuso4", "rxn_zn_hcl"]);
  });

  it("Cu + HCl → «реакция жоқ» және кернеу қатары", () => {
    const { reactions, none } = findReactions(["Cu_turnings", "HCl"]);
    expect(reactions).toEqual([]);
    expect(none).toHaveLength(1);
    expect(none[0].reason_kk).toMatch(/сутектен кейін/);
    expect(none[0].activity_series.map((a) => a.el)).toEqual(ACTIVITY.map((a) => a.el));
    expect(none[0].position.index).toBeGreaterThan(none[0].position.hydrogenIndex);
  });

  it("индикаторлы нұсқа индикаторсыз нұсқаны қайталамайды", () => {
    expect(findReactions(["NaOH", "HCl", "Phenolphthalein"]).reactions.map((r) => r.id)).toEqual(["rxn_titration_naoh_hcl_phen"]);
  });

  it("ережелер: Al + HCl, Al + CuSO₄, CaCl₂ + Na₃PO₄, NaCl + KNO₃", () => {
    expect(ruleForPair("Al", "HCl").reaction.steps[0].products.map((p) => [p.id, p.nu])).toEqual([
      ["AlCl3", 2],
      ["H2", 3],
    ]);
    expect(ruleForPair("Al", "CuSO4").reaction.steps[0].products.map((p) => p.id)).toEqual(["Al2(SO4)3", "Cu"]);
    const ca = ruleForPair("CaCl2", "Na3PO4").reaction.steps[0].products.find((p) => p.phase === "s");
    expect(ca.id).toBe("Ca3(PO4)2");
    expect(ruleForPair("NaCl", "KNO3").none.rule).toBe("exchange_precipitate");
    expect(ruleForPair("Ag", "CuSO4").none.rule).toBe("metal_salt");
  });

  it("ереже тұқымдарынан шығатын барлық теңдеу теңескен", () => {
    const { cations, anions } = TABLES.ions;
    const salts = [];
    for (const c of cations) for (const a of anions) salts.push(composeSalt(c, a));
    const metals = ACTIVITY.map((a) => a.el).filter((el) => el !== "H" && el in TABLES.atomic_mass);
    let n = 0;
    for (const a of [...metals, ...salts]) {
      for (const b of salts) {
        const res = ruleForPair(a, b);
        if (!res?.reaction) continue;
        n++;
        const st = res.reaction.steps[0];
        const rep = balanceReport(side(st.reactants), side(st.products));
        expect(rep.atomsOk && rep.chargeOk, res.reaction.id).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(50);
  });
});

// Кездейсоқ жүріс: каталогтағы реагенттер, қыздыру, уақыт
const POOL = [...LAB_REAGENTS.map((r) => r.id), "Al", "Fe2O3"];
function randomActions(seed, n = 10) {
  const rnd = mulberry32(seed);
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const acts = [];
  for (let i = 0; i < n; i++) {
    const u = rnd();
    if (u < 0.5) {
      const id = pick(POOL);
      const s = SUBSTANCES.find((x) => x.id === resolveId(id));
      if (s.phase === "aq") acts.push({ type: "add", id, mL: 5 + Math.floor(rnd() * 30), molarity: Math.round((0.05 + rnd() * 2) * 100) / 100 });
      else if (s.id === "H2O") acts.push({ type: "add", id, mL: 5 + Math.floor(rnd() * 30) });
      else acts.push({ type: "add", id, g: Math.round((0.02 + rnd() * 1.5) * 1000) / 1000 });
    } else if (u < 0.6) {
      acts.push({ type: "heat", T: 100 + Math.floor(rnd() * 1300) });
    } else {
      acts.push({ type: "tick", dt: Math.round((0.1 + rnd() * 4) * 100) / 100 });
    }
  }
  return acts;
}
const OPTS = { ambientC: 25, vessels: [{ id: "flask", name_kk: "Колба", capacity_mL: 500 }] };

describe("1 000 seed: кездейсоқ жүрісте масса сақталады", () => {
  it("элементтер мольдері 1e-9 дәлдікпен, масса 1e-7 г дәлдікпен", () => {
    let reacted = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const s = createWorldState(OPTS);
      for (const a of randomActions(seed)) applyAction(s, a);
      const now = elementTotals(s);
      const added = addedTotals(s);
      let massDiff = 0;
      for (const el of new Set([...Object.keys(now), ...Object.keys(added)])) {
        const d = (now[el] ?? 0) - (added[el] ?? 0);
        if (Math.abs(d) >= 1e-9) throw new Error(`seed ${seed}: ${el} ${d}`);
        massDiff += d * TABLES.atomic_mass[el];
      }
      expect(Math.abs(massDiff)).toBeLessThan(1e-7);
      for (const mol of Object.values(s.vessels.flask.contents)) expect(mol).toBeGreaterThan(0);
      if (s.events.some((e) => e.kind === "reaction")) reacted++;
    }
    // жүрістердің едәуір бөлігінде реакция жүрді (тест бос өтпесін)
    expect(reacted).toBeGreaterThan(300);
  });
});

describe("журнал (zustand + immer)", () => {
  it("журналды қайталау тірі күйге тең (50 seed)", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const j = createLabJournal(OPTS);
      for (const a of randomActions(seed, 14)) j.getState().dispatch(a);
      const live = j.getState().world;
      const saved = JSON.parse(j.getState().serialize());
      expect(replayWorld(saved.actions, saved.opts)).toEqual(live);
    }
  });

  it("болдырмау: соңғы оқушы әрекеті алынады, уақыт сақталады", () => {
    const j = createLabJournal(OPTS);
    const st = () => j.getState();
    st().dispatch({ type: "add", id: "HCl", mL: 50, molarity: 1 });
    st().tick(1);
    st().dispatch({ type: "add", id: "Zn_granules", g: 0.654 });
    st().tick(2);
    st().undo();
    expect(st().world.vessels.flask.contents.Zn).toBeUndefined();
    expect(st().world.released.H2).toBeUndefined();
    expect(st().world.t).toBeCloseTo(3, 9);
  });
});

describe("химия мысалдары", () => {
  it("0,654 г Zn + артық HCl → 0,0100 моль H₂", () => {
    const s = createWorldState(OPTS);
    applyAction(s, { type: "add", id: "HCl", mL: 50, molarity: 1 });
    applyAction(s, { type: "add", id: "Zn_granules", g: 0.654 });
    applyAction(s, { type: "tick", dt: 120 });
    expect(s.released.H2).toBeCloseTo(0.654 / 65.38, 6);
    expect(s.vessels.flask.T).toBeGreaterThan(25);
  });

  it("термит: қыздырмаса жүрмейді, 1000 °C-тан кейін Fe мен Al₂O₃ түзіледі", () => {
    const s = createWorldState(OPTS);
    applyAction(s, { type: "add", id: "Fe2O3", g: 1.6 });
    applyAction(s, { type: "add", id: "Al", g: 0.54 });
    applyAction(s, { type: "tick", dt: 5 });
    expect(s.vessels.flask.contents.Fe).toBeUndefined();
    applyAction(s, { type: "heat", T: 1100 });
    applyAction(s, { type: "tick", dt: 60 });
    expect(s.vessels.flask.contents.Fe).toBeCloseTo(0.02, 4);
    expect(s.vessels.flask.contents.Al2O3).toBeCloseTo(0.01, 4);
  });

  it("термит түзетуі: 3D үстелдегі тәжірибе Al мен Fe₂O₃ береді", () => {
    const src = readFileSync(join(ROOT, "src/components/three/InteractiveWorkbench3D.jsx"), "utf8");
    const block = src.slice(src.indexOf('id: "exp_thermite"'), src.indexOf('id: "exp_thermite"') + 400);
    expect(block).toMatch(/reagents: \["Al", "Fe2O3"\]/);
  });
});

describe("ядро three/react импорттамайды", () => {
  it("src/lab/engine импорт графында react/three жоқ", () => {
    const engineDir = join(ROOT, "src/lab/engine");
    const seen = new Set();
    const bare = new Set();
    const visit = (file) => {
      if (seen.has(file)) return;
      seen.add(file);
      if (!file.endsWith(".js")) return;
      const code = readFileSync(file, "utf8");
      for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        const spec = m[1];
        if (spec.startsWith(".")) visit(resolve(dirname(file), spec));
        else bare.add(spec);
      }
    };
    for (const f of readdirSync(engineDir)) visit(join(engineDir, f));
    expect([...bare].sort()).toEqual(["immer", "zustand/middleware/immer", "zustand/vanilla"]);
    for (const f of seen) expect(f).not.toMatch(/components|three|pages|routes/);
    // zustand-тың өз файлдары да react-сыз
    for (const f of ["node_modules/zustand/esm/vanilla.mjs", "node_modules/zustand/esm/middleware/immer.mjs"]) {
      expect(readFileSync(join(ROOT, f), "utf8")).not.toMatch(/from ['"]react|require\(['"]react/);
    }
  });
});
