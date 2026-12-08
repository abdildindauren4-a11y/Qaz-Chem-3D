/* ------------------------------------------------------------------------------------------------
 * Зертхана қабырғасындағы Менделеев кестесі — шынайы, жазуы бар плакат.
 * Модельдегі түсті «бос» ұяшықтардың орнына 118 элементтің деректерінен canvas-та сызылған кесте:
 * реттік нөмір, таңба, қазақша атауы, атомдық масса, санат түсі, топ/период нөмірлері, түсіндірме.
 * ------------------------------------------------------------------------------------------------ */
import * as THREE from "three";
import { ELEMENTS_118 } from "../../data/elementsEncyclopedia118.js";

// Санаттар: [ұяшық түсі, жиек/жазу түсі, қазақша атауы]
const CATS = {
  "alkali metal": ["#fde2e2", "#c81e1e", "Сілтілік металдар"],
  "alkaline earth metal": ["#ffedd5", "#c2410c", "Сілтілік-жер металдары"],
  "transition metal": ["#dbeafe", "#1d4ed8", "Ауыспалы металдар (d)"],
  "post-transition metal": ["#d1fae5", "#047857", "Пост-ауыспалы металдар"],
  metalloid: ["#ccfbf1", "#0f766e", "Жартылай металдар"],
  "polyatomic nonmetal": ["#dcfce7", "#15803d", "Бейметалдар"],
  "diatomic nonmetal": ["#ecfccb", "#4d7c0f", "Екіатомды бейметалдар"],
  "noble gas": ["#e0e7ff", "#4338ca", "Асыл газдар"],
  lanthanide: ["#fef3c7", "#b45309", "Лантаноидтар (4f)"],
  actinide: ["#ffe4e6", "#be123c", "Актиноидтар (5f)"],
  unknown: ["#f1f5f9", "#475569", "Қасиеттері зерттелмеген"],
};
const catOf = (c) => {
  if (CATS[c]) return CATS[c];
  if (/unknown/.test(c)) return CATS.unknown;
  return CATS.unknown;
};

const ROMAN_A = { 1: "IA", 2: "IIA", 13: "IIIA", 14: "IVA", 15: "VA", 16: "VIA", 17: "VIIA", 18: "VIIIA" };
const ROMAN_B = { 3: "IIIB", 4: "IVB", 5: "VB", 6: "VIB", 7: "VIIB", 8: "VIIIB", 9: "VIIIB", 10: "VIIIB", 11: "IB", 12: "IIB" };

function fitFont(ctx, text, maxW, size, weight, family) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 6 && ctx.measureText(text).width > maxW) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

const massText = (m) => {
  if (m == null) return "";
  if (Number.isInteger(m) || m > 200) return `[${Math.round(m)}]`;
  return m < 10 ? m.toFixed(3) : m < 100 ? m.toFixed(2) : m.toFixed(1);
};

export function drawPeriodicPoster(canvas) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const SANS = '"Rubik", "Golos Text", system-ui, sans-serif';
  const BODY = '"Golos Text", system-ui, sans-serif';

  // фон
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = W * 0.002;
  ctx.strokeRect(W * 0.006, H * 0.008, W * 0.988, H * 0.984);

  // тақырып
  const mx = W * 0.022;
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  fitFont(ctx, "Д. И. МЕНДЕЛЕЕВТІҢ ХИМИЯЛЫҚ ЭЛЕМЕНТТЕР ПЕРИОДТЫҚ ЖҮЙЕСІ", W * 0.8, Math.round(H * 0.045), 800, SANS);
  ctx.fillText("Д. И. МЕНДЕЛЕЕВТІҢ ХИМИЯЛЫҚ ЭЛЕМЕНТТЕР ПЕРИОДТЫҚ ЖҮЙЕСІ", W / 2, H * 0.062);
  ctx.fillStyle = "#475569";
  ctx.font = `500 ${Math.round(H * 0.019)}px ${BODY}`;
  ctx.fillText("IUPAC 2021 · 118 элемент · атомдық массалар CIAAW бойынша", W / 2, H * 0.092);

  // тор өлшемдері
  const labelW = W * 0.03;
  const top = H * 0.145; // топ нөмірлері осы жерден
  const cellW = (W - 2 * mx - labelW) / 18;
  const avail = H * 0.985 - top - H * 0.035;
  const cellH = Math.min(cellW * 1.1, avail / 9.55);
  const gridTop = top + H * 0.035;
  const x0 = mx + labelW;
  const cellX = (col) => x0 + (col - 1) * cellW;
  const cellY = (row) => (row <= 7 ? gridTop + (row - 1) * cellH : gridTop + (7 + 0.45 + (row - 8)) * cellH - cellH);

  // топ нөмірлері
  ctx.textAlign = "center";
  for (let g = 1; g <= 18; g++) {
    const cx = cellX(g) + cellW / 2;
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 ${Math.round(cellH * 0.2)}px ${SANS}`;
    ctx.fillText(String(g), cx, top + cellH * 0.13);
    ctx.fillStyle = "#64748b";
    ctx.font = `600 ${Math.round(cellH * 0.13)}px ${SANS}`;
    ctx.fillText(ROMAN_A[g] || ROMAN_B[g] || "", cx, top + cellH * 0.3);
  }
  // период нөмірлері
  for (let p = 1; p <= 7; p++) {
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${Math.round(cellH * 0.28)}px ${SANS}`;
    ctx.fillText(String(p), mx + labelW / 2, cellY(p) + cellH * 0.6);
  }

  const drawCell = (x, y, w, h, el) => {
    const [bg, fg] = catOf(el.category);
    const pad = w * 0.04;
    ctx.fillStyle = bg;
    ctx.fillRect(x + pad / 2, y + pad / 2, w - pad, h - pad);
    ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(1, w * 0.018);
    ctx.strokeRect(x + pad / 2, y + pad / 2, w - pad, h - pad);
    const ix = x + w * 0.1;
    // реттік нөмір (сол жақ жоғары)
    ctx.textAlign = "left";
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.round(h * 0.16)}px ${SANS}`;
    ctx.fillText(String(el.number), ix, y + h * 0.22);
    // атомдық масса (оң жақ жоғары)
    ctx.textAlign = "right";
    ctx.fillStyle = "#334155";
    fitFont(ctx, massText(el.atomic_mass), w * 0.5, Math.round(h * 0.12), 500, BODY);
    ctx.fillText(massText(el.atomic_mass), x + w * 0.92, y + h * 0.21);
    // таңба
    ctx.textAlign = "center";
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${Math.round(h * 0.36)}px ${SANS}`;
    ctx.fillText(el.symbol, x + w / 2, y + h * 0.64);
    // қазақша атауы
    ctx.fillStyle = "#1e293b";
    fitFont(ctx, el.name_kk, w * 0.86, Math.round(h * 0.13), 600, BODY);
    ctx.fillText(el.name_kk, x + w / 2, y + h * 0.86);
  };

  for (const el of ELEMENTS_118) {
    if (!el.xpos || !el.ypos) continue;
    drawCell(cellX(el.xpos), cellY(el.ypos), cellW, cellH, el);
  }

  // лантаноидтар/актиноидтар орны (3-топ, 6 және 7 период)
  [
    [6, "57–71", "La–Lu", CATS.lanthanide],
    [7, "89–103", "Ac–Lr", CATS.actinide],
  ].forEach(([row, nums, syms, [bg, fg]]) => {
    const x = cellX(3);
    const y = cellY(row);
    ctx.fillStyle = bg;
    ctx.fillRect(x + cellW * 0.02, y + cellW * 0.02, cellW * 0.96, cellH - cellW * 0.04);
    ctx.strokeStyle = fg;
    ctx.setLineDash([cellW * 0.06, cellW * 0.04]);
    ctx.strokeRect(x + cellW * 0.02, y + cellW * 0.02, cellW * 0.96, cellH - cellW * 0.04);
    ctx.setLineDash([]);
    ctx.textAlign = "center";
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.round(cellH * 0.17)}px ${SANS}`;
    ctx.fillText(nums, x + cellW / 2, y + cellH * 0.45);
    ctx.font = `800 ${Math.round(cellH * 0.19)}px ${SANS}`;
    ctx.fillText(syms, x + cellW / 2, y + cellH * 0.72);
  });
  // f-блок жолдарының атауы
  ctx.textAlign = "right";
  ctx.fillStyle = "#475569";
  ctx.font = `700 ${Math.round(cellH * 0.15)}px ${SANS}`;
  ctx.fillText("Лантаноидтар", cellX(3) - cellW * 0.08, cellY(9) + cellH * 0.56);
  ctx.fillText("Актиноидтар", cellX(3) - cellW * 0.08, cellY(10) + cellH * 0.56);

  // Түсіндірме (кестенің жоғарғы бос жерінде: 3–12 топ, 1–3 период)
  const lx = cellX(3) + cellW * 0.2;
  const ly = cellY(1) + cellH * 0.05;
  const lw = cellW * 9.6;
  // үлгі ұяшық
  const sampleW = cellW * 1.15;
  const sampleH = cellH * 1.15;
  const sample = ELEMENTS_118[25]; // Fe
  drawCell(lx, ly + cellH * 0.35, sampleW, sampleH, sample);
  ctx.textAlign = "left";
  ctx.fillStyle = "#334155";
  ctx.font = `600 ${Math.round(cellH * 0.15)}px ${BODY}`;
  const notes = ["← реттік нөмірі (Z)", "атомдық массасы →", "химиялық таңбасы", "қазақша атауы"];
  ctx.fillText(notes[0], lx + sampleW + cellW * 0.1, ly + cellH * 0.62);
  ctx.fillText(notes[1], lx + sampleW + cellW * 0.1, ly + cellH * 0.86);
  ctx.fillText(notes[2], lx + sampleW + cellW * 0.1, ly + cellH * 1.1);
  ctx.fillText(notes[3], lx + sampleW + cellW * 0.1, ly + cellH * 1.34);
  // санаттар
  const cats = Object.values(CATS);
  const colW = (lw - sampleW - cellW * 2.6) / 2;
  const cx0 = lx + sampleW + cellW * 2.6;
  cats.forEach(([bg, fg, label], i) => {
    const col = i % 2;
    const r = Math.floor(i / 2);
    const bx = cx0 + col * colW;
    const by = ly + cellH * 0.3 + r * cellH * 0.42;
    ctx.fillStyle = bg;
    ctx.fillRect(bx, by, cellW * 0.32, cellH * 0.3);
    ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(1, cellW * 0.015);
    ctx.strokeRect(bx, by, cellW * 0.32, cellH * 0.3);
    ctx.fillStyle = "#1e293b";
    fitFont(ctx, label, colW - cellW * 0.45, Math.round(cellH * 0.17), 600, BODY);
    ctx.textAlign = "left";
    ctx.fillText(label, bx + cellW * 0.42, by + cellH * 0.24);
  });
}

/**
 * Модельдегі кесте тақтасының үстіне жазуы бар плакатты орнатады.
 * @returns {THREE.Mesh|null}
 */
export function installPeriodicPoster(model, renderer) {
  const board = model.getObjectByName("PT_Board");
  if (!board) return null;
  // ескі түсті ұяшықтарды алып тастаймыз
  const old = [];
  model.traverse((o) => {
    if (/^PT_F?Cell_/.test(o.name)) old.push(o);
  });
  old.forEach((o) => o.removeFromParent());

  const box = new THREE.Box3().setFromObject(board);
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const pw = size.x * 0.965;
  const ph = size.y * 0.94;
  const canvas = document.createElement("canvas");
  canvas.width = 3072;
  canvas.height = Math.round((3072 * ph) / pw);
  drawPeriodicPoster(canvas);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer?.capabilities?.getMaxAnisotropy?.() || 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
  mesh.name = "PT_Poster";
  mesh.position.set(c.x, c.y, box.max.z + 0.004); // тақтаның алдыңғы бетінде, бөлмеге қарап тұр
  mesh.receiveShadow = true;
  model.add(mesh);
  // қаріптер жүктелген соң қайта сызамыз (Rubik / Golos Text — қазақ әріптерімен)
  document.fonts?.ready?.then(() => {
    drawPeriodicPoster(canvas);
    tex.needsUpdate = true;
  });
  return mesh;
}
