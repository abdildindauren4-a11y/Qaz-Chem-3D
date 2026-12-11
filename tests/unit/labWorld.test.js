import { describe, expect, it } from "vitest";
import { ELEMENTS_BY_SYMBOL } from "../../src/data/elementsEncyclopedia118.js";
import { calculateMolarMass } from "../../src/engines/chemistryCalculators.js";
import { gasVolume_mL, STOICH } from "../../src/lab/chemistry.js";
import { ATOMIC_MASS, SUBSTANCES } from "../../src/lab/substances.js";
import { createLabWorld, replay } from "../../src/lab/world.js";

// Ыдыстағы + жиналған газдағы әр элементтің мольі
function elementMoles(w) {
  const out = {};
  const add = (id, mol) => {
    const f = SUBSTANCES[id].formula;
    const m = f.match(/[A-Z][a-z]?\d*/g);
    for (const part of m) {
      const [, el, n] = part.match(/([A-Z][a-z]?)(\d*)/);
      out[el] = (out[el] ?? 0) + mol * (n ? Number(n) : 1);
    }
  };
  for (const v of Object.values(w.state.vessels)) for (const [id, mol] of Object.entries(v.contents)) add(id, mol);
  for (const [id, mol] of Object.entries(w.state.gas)) add(id, mol);
  return out;
}

describe("заттар", () => {
  it("атомдық массалар энциклопедиямен сәйкес (±0,01)", () => {
    for (const [el, m] of Object.entries(ATOMIC_MASS)) {
      expect(Math.abs(Number(ELEMENTS_BY_SYMBOL[el].atomic_mass) - m)).toBeLessThan(0.01);
    }
  });
  it.each(Object.values(SUBSTANCES).map((s) => [s.id, s.M]))("M(%s) формуладан есептелген мәнмен сәйкес", (id, M) => {
    expect(Math.abs(calculateMolarMass(SUBSTANCES[id].formula, ELEMENTS_BY_SYMBOL).molar_mass - M)).toBeLessThan(0.01);
  });
});

describe("стехиометрия", () => {
  it.each(STOICH.map((r) => [r.id, r]))("%s: атомдар теңескен", (_id, r) => {
    const counts = (side) => {
      const out = {};
      for (const x of side) {
        const m = SUBSTANCES[x.id].formula.match(/([A-Z][a-z]?)(\d*)/g);
        for (const part of m) {
          const [, el, n] = part.match(/([A-Z][a-z]?)(\d*)/);
          out[el] = (out[el] ?? 0) + x.nu * (n ? Number(n) : 1);
        }
      }
      return out;
    };
    expect(counts(r.reactants)).toEqual(counts(r.products));
  });
});

describe("Zn + 2HCl → ZnCl₂ + H₂", () => {
  it("0,654 г Zn + артық HCl → 0,0100 моль H₂ ≈ 242,5 мл (22,4 °C, 1 атм)", () => {
    const w = createLabWorld({ ambientC: 22.4 });
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 50 });
    w.dispatch({ type: "addSolid", id: "Zn", g: 0.654 });
    w.step(600);
    const r = w.readings();
    expect(r.H2_mol).toBeCloseTo(0.0100, 4);
    expect(r.H2_mL).toBeGreaterThan(241.5);
    expect(r.H2_mL).toBeLessThan(243.5);
    expect(r.reacting).toBe(false);
    expect(w.events.some((e) => e.limiting === "Zn")).toBe(true);
  });

  it("HCl аз болса, шектеуші реагент — HCl, мырыш қалады", () => {
    const w = createLabWorld();
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 10 }); // 0,010 моль HCl
    w.dispatch({ type: "addSolid", id: "Zn", g: 1.0 }); // 0,0153 моль Zn
    expect(w.readings().limiting).toBe("HCl");
    w.step(3600);
    const r = w.readings();
    expect(r.H2_mol).toBeCloseTo(0.005, 6);
    const zn = r.contents.find((c) => c.id === "Zn");
    expect(zn.mol).toBeCloseTo(1.0 / SUBSTANCES.Zn.M - 0.005, 6);
    expect(w.events.some((e) => e.limiting === "HCl")).toBe(true);
  });

  it("масса (элементтер) сақталады, 1e-9 моль дәлдікпен", () => {
    const w = createLabWorld();
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 2, mL: 40 });
    w.dispatch({ type: "addSolid", id: "Zn", g: 1.3 });
    const before = elementMoles(w);
    for (const dt of [0.3, 1, 5, 20, 100]) {
      w.step(dt);
      const now = elementMoles(w);
      for (const el of Object.keys(before)) expect(Math.abs(now[el] - before[el])).toBeLessThan(1e-9);
    }
  });

  it("экзотермиялық: температура көтеріледі, кейін бөлмеге қарай суиды", () => {
    const w = createLabWorld({ ambientC: 25 });
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 2, mL: 50 });
    w.dispatch({ type: "addSolid", id: "Zn", g: 2.0 });
    let maxT = 25;
    for (let i = 0; i < 600; i++) {
      w.step(1);
      maxT = Math.max(maxT, w.readings().T);
    }
    expect(maxT).toBeGreaterThan(27);
    expect(maxT).toBeLessThan(25 + 16.5 + 5); // дерекқордағы ΔT ≈ 16,5 °C шамасынан аспайды
    w.step(3000);
    expect(w.readings().T).toBeLessThan(maxT);
  });

  it("жылдамдық: концентрлі қышқылда газ тезірек бөлінеді", () => {
    const run = (M) => {
      const w = createLabWorld();
      w.dispatch({ type: "addSolution", id: "HCl", molarity: M, mL: 50 });
      w.dispatch({ type: "addSolid", id: "Zn", g: 0.654 });
      w.step(5);
      return w.readings().H2_mL;
    };
    expect(run(2)).toBeGreaterThan(run(0.5));
  });

  it("pH: 0,1 М HCl → 1; қышқыл біткенде ≈ 7", () => {
    const w = createLabWorld();
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 0.1, mL: 100 });
    expect(w.readings().pH).toBeCloseTo(1, 5);
    w.dispatch({ type: "addSolid", id: "Zn", g: 2 });
    w.step(7200);
    expect(w.readings().pH).toBe(7);
  });
});

describe("қателер мен шектер", () => {
  it("Cu + HCl: реакция жүрмейді, себебі айтылады", () => {
    const w = createLabWorld();
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 50 });
    w.dispatch({ type: "addSolid", id: "Cu", g: 1 });
    w.step(60);
    expect(w.readings().H2_mol).toBe(0);
    expect(w.events.at(-1).text_kk).toMatch(/Реакция жүрмейді/);
  });

  it("ыдыс толып кетсе, әрекет қабылданбайды", () => {
    const w = createLabWorld();
    expect(w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 200 })).toBe(true);
    expect(w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 100 })).toBe(false);
    expect(w.readings().liquid_mL).toBe(200);
    expect(w.actions).toHaveLength(1);
    expect(w.events.at(-1).kind).toBe("warning");
  });

  it("нөл немесе теріс мөлшер қабылданбайды", () => {
    const w = createLabWorld();
    expect(w.dispatch({ type: "addSolid", id: "Zn", g: 0 })).toBe(false);
    expect(w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: -5 })).toBe(false);
  });
});

describe("replay", () => {
  it("әрекеттер тізімін қайта ойнатқанда сол нәтиже шығады", () => {
    const w = createLabWorld({ ambientC: 22 });
    w.dispatch({ type: "addSolution", id: "HCl", molarity: 1, mL: 30 });
    for (let i = 0; i < 37; i++) w.step(0.1);
    w.dispatch({ type: "addSolid", id: "Zn", g: 0.5 });
    for (let i = 0; i < 120; i++) w.step(0.25);
    w.dispatch({ type: "addSolution", id: "H2O", mL: 20 });
    w.step(42);
    const a = w.readings();
    const saved = JSON.parse(w.serialize());
    const b = replay(saved.actions, { ambientC: saved.ambientC, untilT: w.state.t }).readings();
    expect(b.H2_mol).toBeCloseTo(a.H2_mol, 9);
    expect(b.T).toBeCloseTo(a.T, 6);
    expect(b.liquid_mL).toBe(a.liquid_mL);
  });

  it("газ көлемі: V = nRT/P", () => {
    expect(gasVolume_mL(1, 0)).toBeCloseTo(22414, -1);
  });
});
