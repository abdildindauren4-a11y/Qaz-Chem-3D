import { describe, expect, it } from "vitest";
import { SHELF, SHELF_ITEMS, SLOTS } from "../../src/lab/bench/catalog.js";
import { createBench, vesselView } from "../../src/lab/bench/benchStore.js";
import { replayWorld, substance } from "../../src/lab/engine/index.js";

const run = (bench, seconds) => {
  for (let i = 0; i < seconds * 4; i++) bench.advance(0.25);
};

describe("жарық үстел: сөре", () => {
  it("5 санат, әр зат ядрода бар", () => {
    expect(SHELF).toHaveLength(5);
    for (const it of SHELF_ITEMS) if (!it.tool) expect(substance(it.id), it.id).toBeTruthy();
  });
  it("кілттер қайталанбайды", () => {
    const keys = SHELF_ITEMS.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("жарық үстел: күй", () => {
  it("бос үстелде уақыт журналды толтырмайды", () => {
    const b = createBench();
    run(b, 5);
    expect(b.journal.getState().actions).toHaveLength(0);
    expect(b.getSnapshot().views.every((v) => v.empty)).toBe(true);
  });

  it("Zn + HCl: тек таптар → реакция жүреді, H₂ бөлінеді, сосын тоқтайды", () => {
    const b = createBench();
    expect(b.place("HCl")).toBe(true);
    expect(b.place("Zn")).toBe(true);
    b.advance(0.25);
    const v = b.getSnapshot().views[0];
    expect(v.active).toContain("rxn_zn_hcl");
    expect(v.gassing).toBe(true);
    expect(v.solids.map((s) => s.id)).toContain("Zn");
    run(b, 120);
    const s = b.getSnapshot();
    expect(s.world.released.H2).toBeGreaterThan(0);
    expect(s.views[0].active).toHaveLength(0);
    expect(s.views[0].gassing).toBe(false);
    // жылу бөлінді → ыдыс суиды; суу кезінде журнал сирек толады
    const n = b.journal.getState().actions.length;
    for (let i = 0; i < 1000; i++) b.advance(1);
    expect(b.getSnapshot().busy).toBe(false);
    expect(b.journal.getState().actions.length - n).toBeLessThan(520);
  });

  it("Cu + HCl: реакция жоқ", () => {
    const b = createBench();
    b.place("HCl");
    b.place("Cu");
    run(b, 5);
    const v = b.getSnapshot().views[0];
    expect(v.active).toHaveLength(0);
    expect(b.getSnapshot().world.released.H2 ?? 0).toBe(0);
  });

  it("ұя таңдау: зат таңдалған пробиркаға түседі", () => {
    const b = createBench();
    b.select("t2");
    b.place("CuSO4");
    const [a, c] = [b.getSnapshot().views[0], b.getSnapshot().views[1]];
    expect(a.empty).toBe(true);
    expect(c.empty).toBe(false);
    expect(c.liquidColor).toMatch(/^#/);
    b.select("жоқ");
    expect(b.getSnapshot().selected).toBe("t2");
  });

  it("толып кетсе — бас тартады", () => {
    const b = createBench();
    for (let i = 0; i < 10; i++) b.place("H2O");
    expect(b.place("H2O")).toBe(false);
    expect(b.getSnapshot().lastEvent.rejected).toBe(true);
  });

  it("спиртовка: қыздырады, сосын суиды", () => {
    const b = createBench();
    b.place("H2O");
    b.place("tool:heat");
    expect(b.getSnapshot().views[0].T).toBeGreaterThan(70);
    run(b, 5);
    expect(b.getSnapshot().busy).toBe(true);
  });

  it("болдырмау мен қайта бастау; журнал қайталанады", () => {
    const b = createBench();
    b.place("HCl");
    b.place("Zn");
    run(b, 3);
    const { actions, world } = b.journal.getState();
    const replay = replayWorld(actions, { vessels: SLOTS });
    expect(vesselView(replay, "t1")).toEqual(vesselView(world, "t1"));
    b.undo();
    expect(b.getSnapshot().views[0].solids).toHaveLength(0);
    expect(b.getSnapshot().canUndo).toBe(true);
    b.reset();
    expect(b.getSnapshot().canUndo).toBe(false);
  });

  it("жазылушыға хабар барады", () => {
    const b = createBench();
    let n = 0;
    const off = b.subscribe(() => n++);
    b.place("HCl");
    off();
    b.place("HCl");
    expect(n).toBe(1);
  });
});

describe("жарық үстел: газ және сіріңке", () => {
  it("Zn + HCl → H₂ пробиркада жиналады → сіріңке «пуф»", () => {
    const b = createBench();
    b.place("HCl");
    b.place("Zn");
    expect(b.getSnapshot().fx.kind).toBe("drop");
    run(b, 3);
    expect(b.getSnapshot().gas.t1.H2).toBeGreaterThan(2e-5);
    expect(b.place("tool:match")).toBe(true);
    const s = b.getSnapshot();
    expect(s.fx.kind).toBe("pop");
    expect(s.status.text_kk).toContain("Пуф");
    expect(s.gas.t1.H2).toBe(0);
  });

  it("Cu + HCl: газ жоқ → сіріңке жай жанады", () => {
    const b = createBench();
    b.place("HCl");
    expect(b.getSnapshot().fx.kind).toBe("pour");
    b.place("Cu");
    run(b, 3);
    expect(b.place("tool:match")).toBe(false);
    expect(b.getSnapshot().fx.kind).toBe("match");
    expect(b.getSnapshot().status.text_kk).toContain("жанатын газ жиналмаған");
  });

  it("газ уақыт өте ұшып кетеді; жаңа оқиға үстел хабарын ығыстырады", () => {
    const b = createBench();
    b.place("HCl");
    b.place("Zn");
    run(b, 2);
    b.place("tool:match");
    b.select("t2");
    b.place("H2O");
    expect(b.getSnapshot().status.text_kk).toContain("H₂O қосылды");
    const h0 = () => b.getSnapshot().gas.t1.H2 ?? 0;
    run(b, 200);
    const left = h0();
    for (let i = 0; i < 300; i++) b.advance(1);
    expect(h0()).toBeLessThanOrEqual(left);
  });
});
