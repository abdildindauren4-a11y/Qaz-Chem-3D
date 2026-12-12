import { describe, expect, it } from "vitest";
import { createBench } from "../../src/lab/bench/benchStore.js";
import { amountSheet, particleMix, verdictsFor, MOLAR_VOLUME_L } from "../../src/lab/bench/insight.js";
import { ZN_HCL, protocolView } from "../../src/lab/bench/protocol.js";

const run = (b, s) => {
  for (let i = 0; i < s * 4; i++) b.advance(0.25);
};

describe("мөлшер парағы", () => {
  it("Zn + HCl: n, m, c дұрыс; H₂ көлемі қ.ж.", () => {
    const b = createBench();
    b.place("HCl");
    let sh = b.getSnapshot().sheet;
    const hcl = sh.rows.find((r) => r.id === "HCl");
    expect(hcl.mol).toBeCloseTo(0.002, 6);
    expect(hcl.c).toBeCloseTo(1, 1); // 2 мл 1 М
    b.place("Zn");
    run(b, 60);
    sh = b.getSnapshot().sheet;
    expect(sh.rows.find((r) => r.id === "HCl")).toBeUndefined(); // HCl түгел жұмсалды — мырыш артық
    const zncl2 = sh.rows.find((r) => r.id === "ZnCl2");
    expect(zncl2.mol).toBeCloseTo(0.001, 6);
    const h2 = sh.gases.find((g) => g.id === "H2");
    expect(h2.mol).toBeCloseTo(0.001, 6);
    expect(h2.V_mL).toBeCloseTo(0.001 * MOLAR_VOLUME_L * 1000, 3);
    // артық мырыш: 0,2 г − 0,001·65,38
    expect(sh.rows.find((r) => r.id === "Zn").g).toBeCloseTo(0.2 - 0.06538, 4);
  });
  it("бос ыдыс", () => {
    const b = createBench();
    expect(amountSheet(b.getSnapshot().world, "t1").rows).toEqual([]);
    expect(amountSheet(b.getSnapshot().world, "жоқ").rows).toEqual([]);
  });
});

describe("бөлшектер кірістірмесі", () => {
  it("HCl → H⁺ және Cl⁻ тең; су көрсетілмейді", () => {
    const b = createBench();
    b.place("HCl");
    const mix = b.getSnapshot().particles;
    expect(mix.map((p) => p.display).sort()).toEqual(["Cl⁻", "H⁺"]);
    expect(mix[0].count).toBe(mix[1].count);
    expect(mix.reduce((s, p) => s + p.count, 0)).toBe(36);
  });
  it("CuSO4 → Cu²⁺ + SO₄²⁻; ZnCl2 → Zn²⁺ : Cl⁻ = 1 : 2", () => {
    const b = createBench();
    b.place("CuSO4");
    expect(b.getSnapshot().particles.map((p) => p.display).sort()).toEqual(["Cu²⁺", "SO₄²⁻"]);
    b.select("t2");
    b.place("HCl");
    b.place("Zn");
    run(b, 60);
    const mix = particleMix(b.getSnapshot().world, "t2");
    const zn2 = mix.find((p) => p.id === "Zn^2+");
    const cl = mix.find((p) => p.id === "Cl^-");
    expect(cl.mol / zn2.mol).toBeCloseTo(2, 6);
    expect(mix.find((p) => p.id === "Zn").kind).toBe("solid");
  });
  it("кішкентай үлес те кем дегенде бір нүкте алады", () => {
    const b = createBench();
    b.place("H2O");
    b.place("AgNO3");
    b.place("Zn");
    const mix = b.getSnapshot().particles;
    expect(mix.every((p) => p.count >= 1)).toBe(true);
  });
});

describe("«реакция жоқ» себебі", () => {
  it("Cu + HCl: кернеу қатарымен түсіндіріледі", () => {
    const b = createBench();
    b.place("HCl");
    b.place("Cu");
    const v = b.getSnapshot().verdicts;
    expect(v).toHaveLength(1);
    expect(v[0].reason_kk).toMatch(/сутектен кейін/);
    expect(verdictsFor(b.getSnapshot().world, "t2")).toEqual([]);
  });
});

describe("протокол: болжа → істе → бақыла → түсіндір", () => {
  it("толық өту, тек үстел әрекеттерімен", () => {
    const b = createBench();
    const p = () => b.getSnapshot().protocol;
    expect(p().current).toBe("predict");
    b.answer("predict", "nothing");
    expect(p().current).toBe("do");
    b.place("HCl");
    expect(p().tasks.do[0].done).toBe(true);
    b.place("Zn");
    run(b, 1);
    expect(p().current).toBe("observe");
    expect(p().tasks.observe[0].done).toBe(true);
    b.place("tool:match");
    expect(p().current).toBe("explain");
    expect(p().compare_kk).toMatch(/сәйкес келмеді/);
    b.answer("explain", "c");
    expect(p().explain.wrong).toBe(true);
    expect(p().finished).toBe(false);
    b.answer("explain", "a");
    expect(p().finished).toBe(true);
    expect(b.getSnapshot().equations[0].equation).toBe("Zn + 2HCl → ZnCl₂ + H₂↑");
  });
  it("Cu + HCl тексерсе — себебі протоколға түседі", () => {
    const b = createBench();
    b.select("t3");
    b.place("HCl");
    b.place("Cu");
    expect(b.getSnapshot().protocol.cuVerdict).toMatch(/Cu/);
  });
  it("болжам дұрыс болса — мақтау; бөтен кезең атауы қабылданбайды", () => {
    const v = protocolView(ZN_HCL, { predict: "gas" }, { hasAcid: false, hasZnWithAcid: false, seenRxn: new Set(), bubblesSeen: false, pops: 0, cuVerdict: null });
    expect(v.compare_kk).toMatch(/дұрыс/);
    const b = createBench();
    b.answer("do", "x");
    expect(b.getSnapshot().protocol.current).toBe("predict");
  });
});

describe("тақта күйі", () => {
  it("экспорт → импорт: үстел, протокол және «пуф» қалпына келеді", () => {
    const a = createBench();
    a.answer("predict", "gas");
    a.place("HCl");
    a.place("Zn");
    run(a, 3);
    a.place("tool:match");
    a.select("t2");
    const st = JSON.parse(JSON.stringify(a.exportState()));
    expect(st.actions.filter((x) => x.type === "tick").length).toBeLessThan(3); // қатар tick-тер біріктірілді
    const b = createBench();
    expect(b.importState(st)).toBe(true);
    const [sa, sb] = [a.getSnapshot(), b.getSnapshot()];
    expect(sb.selected).toBe("t2");
    expect(sb.views[0].volume_mL).toBeCloseTo(sa.views[0].volume_mL, 9);
    expect(sb.views[0].solids[0].g).toBeCloseTo(sa.views[0].solids[0].g, 9);
    expect(sb.protocol.current).toBe(sa.protocol.current);
    expect(sb.protocol.current).toBe("explain");
    expect(b.importState({ v: 2 })).toBe(false);
    expect(b.importState(null)).toBe(false);
  });
});

import { boardHash, decodeBoard, encodeBoard, readBoardHash } from "../../src/lab/bench/boardState.js";

describe("тақта күйі: URL # бөлігі", () => {
  it("кодтау → декодтау (қазақ әріптері мен формулалар бұзылмайды)", () => {
    const st = { v: 1, t: "«Пуф!» H₂ — Қазақша ӘІҢҒҮҰҚӨҺ", n: [1, 2.5] };
    expect(decodeBoard(encodeBoard(st))).toEqual(st);
    expect(encodeBoard(st)).toMatch(/^[A-Za-z0-9_-]+$/);
  });
  it("үстелдің күйі сілтеме арқылы жаңа үстелге көшеді", () => {
    const a = createBench();
    a.place("HCl");
    a.place("Zn");
    run(a, 2);
    const h = boardHash(a.exportState());
    const b = createBench();
    expect(b.importState(readBoardHash(h))).toBe(true);
    expect(b.getSnapshot().views[0].solids[0].g).toBeCloseTo(a.getSnapshot().views[0].solids[0].g, 9);
  });
  it("бұзылған хэш — null", () => {
    expect(readBoardHash("#kuy=!!!")).toBeNull();
    expect(readBoardHash("#kuy=abc")).toBeNull();
    expect(readBoardHash("")).toBeNull();
  });
});
