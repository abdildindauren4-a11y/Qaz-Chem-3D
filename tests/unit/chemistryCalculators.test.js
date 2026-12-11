import { describe, expect, it } from "vitest";
import {
  balanceChemicalEquation,
  calculateMolarMass,
  parseFormulaCounts,
  solveGasState,
  solveSolutionChemistry,
} from "../../src/engines/chemistryCalculators.js";
import { ELEMENTS_BY_SYMBOL } from "../../src/data/elementsEncyclopedia118.js";

describe("parseFormulaCounts", () => {
  it.each([
    ["H2O", { H: 2, O: 1 }],
    ["CuSO4*5H2O", { Cu: 1, S: 1, O: 9, H: 10 }],
    ["K4[Fe(CN)6]", { K: 4, Fe: 1, C: 6, N: 6 }],
    ["Ca3(PO4)2", { Ca: 3, P: 2, O: 8 }],
    ["CH3COOH", { C: 2, H: 4, O: 2 }],
  ])("%s", (formula, counts) => {
    expect(parseFormulaCounts(formula)).toEqual(counts);
  });
});

describe("calculateMolarMass (IUPAC массалары)", () => {
  it.each([
    ["H2O", 18.015],
    ["NaCl", 58.44],
    ["CuSO4*5H2O", 249.68],
  ])("%s ≈ %d г/моль", (formula, mass) => {
    expect(calculateMolarMass(formula, ELEMENTS_BY_SYMBOL).molar_mass).toBeCloseTo(mass, 2);
  });
  it("массалық үлестердің қосындысы 100%", () => {
    const r = calculateMolarMass("Ca3(PO4)2", ELEMENTS_BY_SYMBOL);
    expect(r.breakdown.reduce((s, b) => s + b.mass_percent, 0)).toBeCloseTo(100, 6);
  });
  it("белгісіз элементке қазақша қате", () => {
    expect(() => calculateMolarMass("Xx2", ELEMENTS_BY_SYMBOL)).toThrow(/Менделеев кестесінде 'Xx'/);
  });
});

describe("balanceChemicalEquation", () => {
  it.each([
    ["KMnO4 + HCl = KCl + MnCl2 + Cl2 + H2O", "2 KMnO4 + 16 HCl → 2 KCl + 2 MnCl2 + 5 Cl2 + 8 H2O"],
    ["Fe + O2 -> Fe2O3", "4 Fe + 3 O2 → 2 Fe2O3"],
    ["C3H8 + O2 = CO2 + H2O", "C3H8 + 5 O2 → 3 CO2 + 4 H2O"],
  ])("%s", (eq, balanced) => {
    const r = balanceChemicalEquation(eq, ELEMENTS_BY_SYMBOL);
    expect(r.balanced).toBe(balanced);
    for (const a of r.atomCheck) expect(a.left).toBe(a.right);
  });
  it("бір жақта ғана бар элементке масса сақталу қатесі", () => {
    expect(() => balanceChemicalEquation("H2 + O2 = NaCl", ELEMENTS_BY_SYMBOL)).toThrow(/Масса сақталу заңы/);
  });
  it("«=» белгісі жоқ теңдеуге қате", () => {
    expect(() => balanceChemicalEquation("H2 + O2", ELEMENTS_BY_SYMBOL)).toThrow();
  });
});

describe("solveSolutionChemistry", () => {
  it("0,1 М HCl → pH 1", () => {
    const r = solveSolutionChemistry({ molarMass: 36.46, massGrams: 0.3646, volumeMl: 100, isStrongAcid: true });
    expect(r.molarity).toBeCloseTo(0.1, 10);
    expect(r.pH).toBeCloseTo(1, 10);
    expect(r.pH + r.pOH).toBeCloseTo(14, 10);
  });
  it("0,01 М NaOH → pH 12", () => {
    expect(solveSolutionChemistry({ molarMass: 40, massGrams: 0.04, volumeMl: 100, isStrongBase: true }).pH).toBeCloseTo(12, 10);
  });
  it("0,1 М CH3COOH (pKa 4,76) → pH ≈ 2,88", () => {
    expect(solveSolutionChemistry({ molarMass: 60.05, massGrams: 0.6005, volumeMl: 100, pka: 4.76 }).pH).toBeCloseTo(2.88, 2);
  });
});

describe("solveGasState", () => {
  it("1 моль, 22,414 л, 273,15 К → 1 атм (идеал газ)", () => {
    const r = solveGasState({ moles: 1, volumeL: 22.414, tempK: 273.15, gasId: "He" });
    expect(r.pIdealAtm).toBeCloseTo(1, 4);
    expect(r.pIdealKpa).toBeCloseTo(101.325, 2);
  });
  it("CO2 Ван-дер-Ваальс бойынша идеал газдан аз қысым береді", () => {
    const r = solveGasState({ moles: 1, volumeL: 1, tempK: 300, gasId: "CO2" });
    expect(r.pVdwAtm).toBeLessThan(r.pIdealAtm);
  });
});
