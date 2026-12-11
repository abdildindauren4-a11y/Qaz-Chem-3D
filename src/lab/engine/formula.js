// Формула: талдау, заряд, молярлық масса, теңдеу теңестіру.
// Ядро таза JS: react/three импорттамайды (tests/unit/labEngine.test.js тексереді).
//
// ASCII формула пішімі (substances.json id-лері):
//   "Ca(OH)2", "K[Al(OH)4]", "NH3*H2O" (аддукт/гидрат), "SO4^2-", "[Al(H2O)6]^3+"

import TABLES from "../data/tables.json" with { type: "json" };

export const ATOMIC_MASS = TABLES.atomic_mass;

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

// Оқулықтағы жазу (H₂SO₄, SO₄²⁻, NH₃·H₂O) → ASCII (H2SO4, SO4^2-, NH3*H2O)
export function toAscii(text) {
  let s = String(text).trim();
  s = s.replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c)));
  // жоғарғы индекс: заряд (²⁻, ⁺, ³⁺)
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])/g, (_, d, sign) => {
    const n = [...d].map((c) => SUP.indexOf(c)).join("");
    return `^${n || ""}${sign === "⁺" ? "+" : "-"}`;
  });
  return s.replace(/·/g, "*").replace(/\s+/g, "");
}

// ASCII → оқулықтағы жазу (интерфейс үшін)
export function toDisplay(ascii) {
  const [body, charge] = String(ascii).split("^");
  let out = body.replace(/\*/g, "·").replace(/(^|[^·\d])(\d+)/g, (m, pre, d) => pre + [...d].map((c) => SUB[c]).join(""));
  // аддукт алдындағы коэффициент (·5H₂O) индекс емес
  out = out.replace(/·([₀-₉]+)/g, (_, d) => "·" + [...d].map((c) => SUB.indexOf(c)).join(""));
  if (charge) {
    const m = charge.match(/^(\d*)([+-])$/);
    if (m) out += [...m[1]].map((c) => SUP[c]).join("") + (m[2] === "+" ? "⁺" : "⁻");
  }
  return out;
}

export function parseCharge(ascii) {
  const part = String(ascii).split("^")[1];
  if (!part) return 0;
  const m = part.match(/^(\d*)([+-])$/);
  if (!m) throw new Error(`Заряд қате: ${ascii}`);
  return (m[1] ? Number(m[1]) : 1) * (m[2] === "+" ? 1 : -1);
}

function parseGroup(s, i, close) {
  const counts = {};
  const add = (el, n) => (counts[el] = (counts[el] ?? 0) + n);
  while (i < s.length) {
    const c = s[i];
    if (c === close) return [counts, i + 1];
    if (c === "(" || c === "[") {
      const [inner, j] = parseGroup(s, i + 1, c === "(" ? ")" : "]");
      let k = j;
      while (k < s.length && /\d/.test(s[k])) k++;
      const mult = k > j ? Number(s.slice(j, k)) : 1;
      for (const [el, n] of Object.entries(inner)) add(el, n * mult);
      i = k;
      continue;
    }
    const m = s.slice(i).match(/^([A-Z][a-z]?)(\d*)/);
    if (!m) throw new Error(`Формула қате: «${s}» (${i}-орын)`);
    if (!(m[1] in ATOMIC_MASS)) throw new Error(`Белгісіз элемент: ${m[1]} («${s}»)`);
    add(m[1], m[2] ? Number(m[2]) : 1);
    i += m[0].length;
  }
  if (close) throw new Error(`Жақша жабылмаған: «${s}»`);
  return [counts, i];
}

// Элемент құрамы: { H: 2, O: 1 }
export function composition(ascii) {
  const body = String(ascii).split("^")[0];
  const total = {};
  for (const part of body.split("*")) {
    const m = part.match(/^(\d*)(.+)$/);
    const mult = m[1] ? Number(m[1]) : 1;
    const [counts] = parseGroup(m[2], 0, null);
    for (const [el, n] of Object.entries(counts)) total[el] = (total[el] ?? 0) + n * mult;
  }
  return total;
}

export function molarMassOf(ascii) {
  let m = 0;
  for (const [el, n] of Object.entries(composition(ascii))) m += ATOMIC_MASS[el] * n;
  return m;
}

// Теңдеу тексеру: атомдар, заряд, масса. side = [{ formula, nu }]
export function balanceReport(reactants, products) {
  const sum = (side) => {
    const atoms = {};
    let charge = 0;
    let mass = 0;
    for (const x of side) {
      for (const [el, n] of Object.entries(composition(x.formula))) atoms[el] = (atoms[el] ?? 0) + n * x.nu;
      charge += parseCharge(x.formula) * x.nu;
      mass += molarMassOf(x.formula) * x.nu;
    }
    return { atoms, charge, mass };
  };
  const L = sum(reactants);
  const R = sum(products);
  const els = new Set([...Object.keys(L.atoms), ...Object.keys(R.atoms)]);
  const atomDiff = [...els].filter((el) => (L.atoms[el] ?? 0) !== (R.atoms[el] ?? 0)).map((el) => ({ el, left: L.atoms[el] ?? 0, right: R.atoms[el] ?? 0 }));
  return {
    atomsOk: atomDiff.length === 0,
    atomDiff,
    chargeOk: L.charge === R.charge,
    charge: [L.charge, R.charge],
    massOk: Math.abs(L.mass - R.mass) < 1e-6,
    mass: [L.mass, R.mass],
  };
}

// Теңестіру: элементтер (және заряд) матрицасының нөлдік кеңістігі, ең кіші бүтін коэффициенттер
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function balance(reactantFormulas, productFormulas) {
  const all = [...reactantFormulas, ...productFormulas];
  const comps = all.map(composition);
  const rows = [...new Set(comps.flatMap((c) => Object.keys(c)))].map((el) => all.map((_, j) => (comps[j][el] ?? 0) * (j < reactantFormulas.length ? 1 : -1)));
  rows.push(all.map((f, j) => parseCharge(f) * (j < reactantFormulas.length ? 1 : -1)));
  // Бөлшектермен Гаусс әдісі ([алым, бөлім] жұптары)
  const n = all.length;
  const M = rows.map((r) => r.map((v) => [v, 1]));
  const norm = ([a, b]) => {
    if (a === 0) return [0, 1];
    const g = gcd(a, b);
    return b / g < 0 ? [-a / g, -b / g] : [a / g, b / g];
  };
  const sub = ([a, b], [c, d]) => norm([a * d - c * b, b * d]);
  const mul = ([a, b], [c, d]) => norm([a * c, b * d]);
  const div = ([a, b], [c, d]) => norm([a * d, b * c]);
  const pivots = [];
  let r = 0;
  for (let col = 0; col < n && r < M.length; col++) {
    const p = M.findIndex((row, i) => i >= r && row[col][0] !== 0);
    if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]];
    const pv = M[r][col];
    M[r] = M[r].map((x) => div(x, pv));
    for (let i = 0; i < M.length; i++) {
      if (i === r || M[i][col][0] === 0) continue;
      const f = M[i][col];
      M[i] = M[i].map((x, j) => sub(x, mul(f, M[r][j])));
    }
    pivots.push(col);
    r++;
  }
  const free = [...Array(n).keys()].filter((c) => !pivots.includes(c));
  if (free.length !== 1) throw new Error(`Теңдеуді бір мәнді теңестіру мүмкін емес: ${all.join(", ")}`);
  const f = free[0];
  const x = Array(n).fill([0, 1]);
  x[f] = [1, 1];
  pivots.forEach((col, i) => (x[col] = norm([-M[i][f][0], M[i][f][1]])));
  const lcm = x.reduce((acc, [, b]) => (acc * b) / gcd(acc, b), 1);
  const ints = x.map(([a, b]) => (a * lcm) / b);
  const g = ints.reduce((acc, v) => gcd(acc, v), 0);
  const out = ints.map((v) => v / g);
  if (out.some((v) => v <= 0)) throw new Error(`Теңестіру теріс коэффициент берді: ${all.join(", ")}`);
  return { reactants: out.slice(0, reactantFormulas.length), products: out.slice(reactantFormulas.length) };
}
