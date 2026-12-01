/**
 * QazChem 3D — Quantitative Analytical & Physical Chemistry Calculation Engines
 * 1. Recursive IUPAC Chemical Formula Parser & Mass-Fraction Analyzer
 * 2. Exact Integer Stoichiometric Chemical Equation Balancer (Gaussian Rational Elimination)
 * 3. Acid-Base pH, Molarity & Dilution (C1*V1 = C2*V2) Solver
 * 4. Ideal Gas (PV = nRT) & Van der Waals Real Gas State Solver
 */

const R_GAS_SI = 8.314462618; // J/(mol·K), CODATA 2022
const R_GAS_LATM = 0.082057366; // L·atm/(mol·K)

// Greatest Common Divisor & Least Common Multiple for exact integer stoichiometry
function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a * b) / gcd(a, b));
}

class Rational {
  constructor(num, den = 1) {
    if (den === 0) throw new Error("Нөлге бөлу қатесі");
    const sign = den < 0 ? -1 : 1;
    const g = gcd(num, den);
    this.n = (sign * num) / g;
    this.d = (sign * den) / g;
  }
  add(other) {
    return new Rational(this.n * other.d + other.n * this.d, this.d * other.d);
  }
  sub(other) {
    return new Rational(this.n * other.d - other.n * this.d, this.d * other.d);
  }
  mul(other) {
    return new Rational(this.n * other.n, this.d * other.d);
  }
  div(other) {
    return new Rational(this.n * other.d, this.d * other.n);
  }
  isZero() {
    return this.n === 0;
  }
}

/**
 * Parses nested chemical formulas including hydrates & coordination complexes:
 * e.g. "CuSO4*5H2O", "K4[Fe(CN)6]", "Ca3(PO4)2", "CH3COOH"
 */
export function parseFormulaCounts(rawFormula) {
  const cleaned = String(rawFormula || "")
    .trim()
    .replace(/·/g, "*")
    .replace(/\s+/g, "");
  if (!cleaned) throw new Error("Химиялық формуланы енгізіңіз.");

  const parts = cleaned.split("*");
  const totalCounts = {};

  for (const part of parts) {
    if (!part) continue;
    const leadMatch = part.match(/^(\d+)(.*)$/);
    const partMult = leadMatch ? parseInt(leadMatch[1], 10) : 1;
    const body = leadMatch ? leadMatch[2] : part;

    const stack = [{}];
    let i = 0;
    while (i < body.length) {
      const ch = body[i];
      if (ch === "(" || ch === "[") {
        stack.push({});
        i += 1;
      } else if (ch === ")" || ch === "]") {
        if (stack.length < 2) throw new Error(`Жақша сәйкессіздігі: ${part}`);
        const group = stack.pop();
        i += 1;
        let numStr = "";
        while (i < body.length && /\d/.test(body[i])) {
          numStr += body[i];
          i += 1;
        }
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1];
        for (const [el, cnt] of Object.entries(group)) {
          top[el] = (top[el] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i += 1;
        while (i < body.length && /[a-z]/.test(body[i])) {
          sym += body[i];
          i += 1;
        }
        let numStr = "";
        while (i < body.length && /\d/.test(body[i])) {
          numStr += body[i];
          i += 1;
        }
        const cnt = numStr ? parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1];
        top[sym] = (top[sym] || 0) + cnt;
      } else if (ch === "+" || ch === "-" || ch === "^") {
        // Ignore trailing ionic charge annotations if entered
        break;
      } else {
        throw new Error(`Белгісіз таңба '${ch}' (${part})`);
      }
    }

    if (stack.length !== 1) {
      throw new Error(`Жабылмаған жақша бар: ${part}`);
    }

    for (const [el, cnt] of Object.entries(stack[0])) {
      totalCounts[el] = (totalCounts[el] || 0) + cnt * partMult;
    }
  }

  if (Object.keys(totalCounts).length === 0) {
    throw new Error("Формуладан элементтер табылмады.");
  }
  return totalCounts;
}

/**
 * Computes exact IUPAC molar mass and mass-fraction breakdown for any formula.
 */
export function calculateMolarMass(formula, elementsBySymbol) {
  const counts = parseFormulaCounts(formula);
  let molarMass = 0;
  const breakdown = [];

  for (const [sym, count] of Object.entries(counts)) {
    const el = elementsBySymbol[sym];
    if (!el) {
      throw new Error(`Менделеев кестесінде '${sym}' элементі жоқ.`);
    }
    const subMass = el.atomic_mass * count;
    molarMass += subMass;
    breakdown.push({
      symbol: sym,
      name_kk: el.name_kk,
      number: el.number,
      count,
      atomic_mass: el.atomic_mass,
      subtotal_mass: subMass,
      cpk_hex: el.cpk_hex,
    });
  }

  for (const row of breakdown) {
    row.mass_percent = molarMass > 0 ? (row.subtotal_mass / molarMass) * 100 : 0;
  }
  breakdown.sort((a, b) => b.subtotal_mass - a.subtotal_mass);

  return {
    formula: formula.trim(),
    molar_mass: molarMass,
    atom_total: Object.values(counts).reduce((s, v) => s + v, 0),
    breakdown,
  };
}

/**
 * Balances arbitrary chemical equations via exact Rational RREF nullspace solver:
 * e.g. "KMnO4 + HCl = KCl + MnCl2 + Cl2 + H2O"
 *      -> "2 KMnO4 + 16 HCl → 2 KCl + 2 MnCl2 + 5 Cl2 + 8 H2O"
 */
export function balanceChemicalEquation(rawEquation, elementsBySymbol) {
  const normalized = String(rawEquation || "")
    .trim()
    .replace(/->|→|⇌|<=>/g, "=");
  const sides = normalized.split("=");
  if (sides.length !== 2) {
    throw new Error("Теңдеуді '=' немесе '->' белгісімен екі жаққа бөліңіз.");
  }

  const parseSide = (sideStr) =>
    sideStr
      .split("+")
      .map((s) => s.trim().replace(/^\d+\s*/, ""))
      .filter(Boolean);

  const reactants = parseSide(sides[0]);
  const products = parseSide(sides[1]);
  if (reactants.length === 0 || products.length === 0) {
    throw new Error("Реагенттер мен өнімдерді толық көрсетіңіз.");
  }

  const species = [
    ...reactants.map((f) => ({ formula: f, side: 1, counts: parseFormulaCounts(f) })),
    ...products.map((f) => ({ formula: f, side: -1, counts: parseFormulaCounts(f) })),
  ];

  const elementSet = new Set();
  for (const sp of species) {
    for (const el of Object.keys(sp.counts)) {
      if (elementsBySymbol && !elementsBySymbol[el]) {
        throw new Error(`Белгісіз химиялық таңба: '${el}'`);
      }
      elementSet.add(el);
    }
  }

  // Verify every element appears on both sides
  const reactantEls = new Set(reactants.flatMap((f) => Object.keys(parseFormulaCounts(f))));
  const productEls = new Set(products.flatMap((f) => Object.keys(parseFormulaCounts(f))));
  for (const el of elementSet) {
    if (!reactantEls.has(el) || !productEls.has(el)) {
      throw new Error(`Масса сақталу заңы бұзылған: '${el}' элементі теңдеудің екі жағында да болуы тиіс.`);
    }
  }

  const elements = Array.from(elementSet);
  const rows = elements.length;
  const cols = species.length;

  const mat = elements.map((el) =>
    species.map((sp) => new Rational((sp.counts[el] || 0) * sp.side, 1))
  );

  // Reduced Row Echelon Form (RREF) over Q
  let pivotRow = 0;
  const pivotCols = [];
  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let sel = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (!mat[r][col].isZero()) {
        sel = r;
        break;
      }
    }
    if (sel === -1) continue;
    [mat[pivotRow], mat[sel]] = [mat[sel], mat[pivotRow]];

    const pivVal = mat[pivotRow][col];
    for (let c = col; c < cols; c++) {
      mat[pivotRow][c] = mat[pivotRow][c].div(pivVal);
    }
    for (let r = 0; r < rows; r++) {
      if (r !== pivotRow && !mat[r][col].isZero()) {
        const factor = mat[r][col];
        for (let c = col; c < cols; c++) {
          mat[r][c] = mat[r][c].sub(factor.mul(mat[pivotRow][c]));
        }
      }
    }
    pivotCols.push(col);
    pivotRow += 1;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols = [];
  for (let c = 0; c < cols; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }
  if (freeCols.length === 0) {
    throw new Error("Берілген формулалар үшін стехиометриялық шешім табылмады.");
  }

  const freeCol = freeCols[0];
  const sol = Array(cols).fill(null).map(() => new Rational(0, 1));
  sol[freeCol] = new Rational(1, 1);
  for (let idx = 0; idx < pivotCols.length; idx++) {
    const pCol = pivotCols[idx];
    sol[pCol] = new Rational(-mat[idx][freeCol].n, mat[idx][freeCol].d);
  }

  let commonDen = 1;
  for (const r of sol) {
    commonDen = lcm(commonDen, r.d);
  }
  let coeffs = sol.map((r) => (r.n * commonDen) / r.d);
  if (coeffs.every((v) => v < 0)) {
    coeffs = coeffs.map((v) => -v);
  }
  if (coeffs.some((v) => v <= 0)) {
    throw new Error("Теңдеудің оң бүтін коэффициенттері табылмады — формулаларды тексеріңіз.");
  }

  const overallGcd = coeffs.reduce((g, v) => gcd(g, v), coeffs[0]);
  coeffs = coeffs.map((v) => v / overallGcd);

  const leftFormatted = reactants
    .map((f, idx) => `${coeffs[idx] > 1 ? `${coeffs[idx]} ` : ""}${f}`)
    .join(" + ");
  const rightFormatted = products
    .map((f, idx) => {
      const k = coeffs[reactants.length + idx];
      return `${k > 1 ? `${k} ` : ""}${f}`;
    })
    .join(" + ");

  const atomCheck = elements.map((el) => {
    const leftSum = reactants.reduce(
      (acc, f, idx) => acc + (parseFormulaCounts(f)[el] || 0) * coeffs[idx],
      0
    );
    const rightSum = products.reduce(
      (acc, f, idx) => acc + (parseFormulaCounts(f)[el] || 0) * coeffs[reactants.length + idx],
      0
    );
    return { element: el, left: leftSum, right: rightSum };
  });

  return {
    balanced: `${leftFormatted} → ${rightFormatted}`,
    reactants: reactants.map((f, i) => ({ formula: f, coeff: coeffs[i] })),
    products: products.map((f, i) => ({ formula: f, coeff: coeffs[reactants.length + i] })),
    atomCheck,
  };
}

/**
 * Solution Molarity, Mass Required & pH Calculator
 */
export function solveSolutionChemistry({ molarMass = 58.44, massGrams = 5.844, volumeMl = 500, isStrongAcid = false, isStrongBase = false, pka = 4.76 }) {
  const volL = Math.max(1e-6, Number(volumeMl) / 1000);
  const moles = Math.max(0, Number(massGrams)) / Math.max(1e-6, Number(molarMass));
  const molarity = moles / volL;

  let ph = 7.0;
  if (molarity > 1e-12) {
    if (isStrongAcid) {
      ph = -Math.log10(molarity);
    } else if (isStrongBase) {
      const poh = -Math.log10(molarity);
      ph = 14.0 - poh;
    } else if (pka !== null && pka !== undefined) {
      const ka = Math.pow(10, -Number(pka));
      const h = (-ka + Math.sqrt(ka * ka + 4 * ka * molarity)) / 2;
      ph = -Math.log10(Math.max(1e-14, h));
    }
  }
  ph = Math.max(-1, Math.min(15, ph));

  return {
    moles,
    molarity,
    pH: ph,
    pOH: 14.0 - ph,
    hPlus: Math.pow(10, -ph),
    ohMinus: Math.pow(10, -(14.0 - ph)),
  };
}

/**
 * Ideal Gas (PV = nRT) & Van der Waals Real Gas Pressure Comparison
 * Van der Waals: (P + a n²/V²)(V - nb) = nRT
 */
export const REAL_GAS_CONSTANTS = [
  { id: "He", label_kk: "Гелий (He)", a: 0.0346, b: 0.0238 },
  { id: "H2", label_kk: "Сутек (H₂)", a: 0.2453, b: 0.0265 },
  { id: "N2", label_kk: "Азот (N₂)", a: 1.370, b: 0.0387 },
  { id: "O2", label_kk: "Оттек (O₂)", a: 1.382, b: 0.0319 },
  { id: "CO2", label_kk: "Көмірқышқыл газы (CO₂)", a: 3.658, b: 0.0429 },
  { id: "NH3", label_kk: "Аммиак (NH₃)", a: 4.225, b: 0.0371 },
  { id: "Cl2", label_kk: "Хлор (Cl₂)", a: 6.579, b: 0.0562 },
];

export function solveGasState({ moles = 1.0, volumeL = 22.414, tempK = 273.15, gasId = "CO2" }) {
  const n = Math.max(0.001, Number(moles));
  const V = Math.max(0.08, Number(volumeL));
  const T = Math.max(1, Number(tempK));
  const gas = REAL_GAS_CONSTANTS.find((g) => g.id === gasId) || REAL_GAS_CONSTANTS[4];

  const pIdealAtm = (n * R_GAS_LATM * T) / V;
  const pIdealKpa = pIdealAtm * 101.325;

  const effVol = Math.max(0.01, V - n * gas.b);
  const pVdwAtm = (n * R_GAS_LATM * T) / effVol - (gas.a * n * n) / (V * V);
  const pVdwKpa = pVdwAtm * 101.325;
  const compressibilityZ = (pVdwAtm * V) / (n * R_GAS_LATM * T);

  return {
    gas,
    pIdealAtm,
    pIdealKpa,
    pVdwAtm,
    pVdwKpa,
    compressibilityZ,
    kineticEnergyJ: 1.5 * n * R_GAS_SI * T,
  };
}
