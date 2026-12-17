import React, { useCallback, useState } from "react";
import { Scene } from "../q3/desk/Desk";
import { Pick } from "../q3/desk/Pick";
import { RotateCcw } from "lucide-react";
const palette = {
  H: 0xf7faff,
  C: 0x466278,
  N: 0x4778f1,
  O: 0xf74f39,
  Cl: 0x51c17b,
  Na: 0xb286f3,
  S: 0xffc243,
  Cu: 0xcf6937,
  Si: 0x7898b0,
};
export const structures = {
  20: ["Байланыс құру", ["H₂", "O₂", "HCl"]],
  21: ["NaCl · электрон тасымалы", ["Бастапқы атомдар", "Иондар", "Тор"]],
  22: ["Тор түйіндері", ["NaCl", "Алмаз", "Мыс", "Мұз"]],
  31: ["S₈ сақинасы", ["Бір сақина", "Қабаттасу"]],
  35: ["Азот молекуласы", ["N₂"]],
  42: ["Кристалл фрагменттері", ["C", "Si", "SiO₂", "SiC"]],
  53: ["Молекулалық және эмпирикалық формула", ["Этилен", "Метан"]],
  54: ["Гомологтық қатар", ["Метан", "Этан", "Пропан", "Бутан"]],
  65: ["Байланыс энергиясы", ["N₂", "O₂"]],
  66: ["Аммоний ионы", ["NH₃", "NH₄⁺"]],
};
function model(p, i, v) {
  const a = [],
    b = [];
  function atom(k, x, y, z) {
    a.push({ k, r: [x, y, z] });
    return a.length - 1;
  }
  function bond(j, k, n = 1) {
    b.push([j, k, n]);
  }
  let title,
    caption,
    tip = "";
  const rot = (i, n) => (2 * Math.PI * i) / n;
  const tetra = [
    [1, 1, 1],
    [-1, -1, 1],
    [1, -1, -1],
    [-1, 1, -1],
  ];
  if ([20, 35, 65].includes(p)) {
    const left = p === 20 ? ["H", "O", "H"][i] : i === 0 ? "N" : "O";
    const right = p === 20 && i === 2 ? "Cl" : left;
    const m = { H: 1, N: 3, O: 2 }[left];
    let count = p === 65 ? m : Math.min(v, m);
    atom(left, -1, 0, 0);
    atom(right, 1, 0, 0);
    if (count) bond(0, 1, count);
    title = structures[p][1][i];
    caption =
      p === 65
        ? i
          ? "O=O · 498 кДж/моль"
          : "N≡N · 945 кДж/моль"
        : "Ортақ жұп · " + count;
    tip =
      p === 65
        ? "Газ фазасындағы байланысты үзу энергиясы жуықтап берілген. Реакцияның активтену энергиясы бөлек шама."
        : count === m
          ? left === right
            ? "Байланыс полюссіз."
            : "Электрон тығыздығы Cl жағына ығысқан."
          : "Ортақ электрон жұбын қосыңыз.";
  } else if (p === 21 && i < 2) {
    atom("Na", -1.25, 0, 0);
    atom("Cl", 1.25, 0, 0);
    atom("e", i ? 0.62 : -0.62, 0.18, 0.22);
    title = i ? "Na⁺   ·   Cl⁻" : "Na   +   Cl";
    caption = i ? "2, 8　·　2, 8, 8" : "2, 8, 1　·　2, 8, 7";
    tip = "Сары нүкте — Na атомынан Cl атомына өтетін бір электрон.";
  } else if (p === 21 || (p === 22 && i === 0)) {
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++)
          atom((x + y + z) % 2 ? "Na" : "Cl", x * 1.07, y * 1.07, z * 1.07);
    title = "NaCl";
    caption = "Иондық тор · орталық Cl⁻ ионын 6 Na⁺ қоршайды.";
    tip =
      "Күлгін — Na⁺, жасыл — Cl⁻. Қиып алынған тор бөлігі жеке молекула болмайды.";
  } else if (p === 22 && i === 2) {
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++)
          if (!((x + y + z) % 2)) atom("Cu", x, y, z);
    title = "Cu";
    caption = "Металдық тор";
    tip = "Орталық атомның ең жақын 12 көршісі бар.";
  } else if (p === 22 && i === 3) {
    atom("O", 0, 0, 0);
    tetra.forEach((u, j) => {
      const k = atom("O", ...u.map((x) => x * 1.13));
      const h = atom("H", ...u.map((x) => x * (j < 2 ? 0.39 : 0.74)));
      bond(j < 2 ? 0 : k, h);
      bond(j < 2 ? k : 0, h, -1);
      let other = atom("H", u[0] * 0.79, u[1] * 1.49, u[2] * 1.55);
      bond(k, other);
      if (j < 2) bond(k, atom("H", u[0] * 1.5, u[1] * 0.78, u[2] * 1.53));
    });
    title = "Мұз";
    caption = "Молекулалық тор";
    tip = "Молекулалар арасындағы сутектік байланыс үзік сызықпен берілген.";
  } else if (p === 22 || p === 42) {
    let k = p === 22 ? 0 : i;
    atom(k ? "Si" : "C", 0, 0, 0);
    tetra.forEach((u) => bond(0, atom(["C", "Si", "O", "C"][k], ...u)));
    title = ["Алмаз", "Кремний", "Кварц", "Кремний карбиді"][k];
    caption = "Тетраэдрлік орта · 4 жақын көрші";
    tip =
      k === 2
        ? "Әр O екі Si-ге ортақ. Тордағы қатынас SiO₂."
        : "Орталық атомның жақын көршілері ғана көрсетілген.";
  } else if (p === 31) {
    for (let j = 0; j <= i; j++)
      for (let m = 0; m < 8; m++) {
        let t = rot(m, 8) + j * 0.34;
        let k = atom(
          "S",
          1.47 * Math.cos(t),
          1.15 * Math.sin(t),
          0.32 * (-1) ** m + j * 1.55 - i * 0.775,
        );
        bond(k, m === 7 ? k - 7 : k + 1);
      }
    title = "S₈";
    caption = "Тәж тәрізді тұйық сақина";
    tip =
      "Ромбтық және моноклиндік күкіртте S₈ сақиналары бар. Екі сақина сұлбасы нақты кристалл ұяшығын көрсетпейді.";
  } else if (p === 66) {
    atom("N", 0, 0, 0);
    tetra.forEach((u, j) => {
      if (j === 0 && !i) {
        for (let t of [-1, 1])
          atom("e", 0.48 + t * 0.15, 0.48 - t * 0.15, 0.55);
      } else bond(0, atom("H", ...u.map((x) => x * 0.77)));
    });
    title = i ? "NH₄⁺" : "NH₃";
    caption = i
      ? "Тетраэдр · төрт N–H байланысы"
      : "Үшбұрышты пирамида · бос жұп";
    tip = i
      ? "NH₃ + H⁺ → NH₄⁺. Төрт N–H байланысы тең."
      : "Протон азоттың бос электрон жұбын қабылдайды.";
  } else if (p === 53 && !i) {
    for (let sign of [-1, 1]) {
      let k = atom("C", sign * 0.74, 0, 0);
      for (let y of [-1, 1]) bond(k, atom("H", sign * 1.32, 0.96 * y, 0));
    }
    bond(0, 3, 2);
    title = "CH₂=CH₂";
    caption = "C₂H₄ · ең қарапайым формула CH₂";
    tip = "Көміртек атомдарының арасында қос байланыс бар.";
  } else {
    let n = p === 53 ? 1 : i + 1;
    const sign = (j) => (j % 2 ? 1 : -1);
    for (let j = 0; j < n; j++)
      atom("C", (j - (n - 1) / 2) * 1.01, n === 1 ? 0 : sign(j) * 0.36, 0);
    a.slice().forEach(({ r: [x, y] }, j) => {
      if (j) bond(j - 1, j);
      if (n === 1)
        tetra.forEach((u) => bond(j, atom("H", ...u.map((x) => x * 0.72))));
      else if (!j || j === n - 1) {
        let dx = j ? 0.817 : -0.817,
          dy = sign(j) * 0.577;
        for (let h = 0; h < 3; h++) {
          let t = rot(h, 3);
          bond(
            j,
            atom(
              "H",
              x + dx * 0.32 - dy * 0.86 * Math.cos(t),
              y + dy * 0.32 + dx * 0.86 * Math.cos(t),
              0.86 * Math.sin(t),
            ),
          );
        }
      } else
        for (let z of [-1, 1])
          bond(j, atom("H", x, y + 0.52 * sign(j), z * 0.75));
    });
    title = ["CH₄", "C₂H₆", "C₃H₈", "C₄H₁₀"][n - 1];
    caption = "C · " + n + "　H · " + (2 * n + 2);
    tip =
      n === 1
        ? "Метанның пішіні тетраэдрге ұқсайды."
        : "Көршілес гомологтардың айырмасы — бір CH₂ буыны.";
  }
  return { a, b, title, caption, tip };
}
export { model };
export default function Structure({ p }) {
  let [i, I] = useState(0),
    [v, V] = useState(0),
    [hide, H] = useState(false);
  let { title, caption, tip } = model(p, i, v);
  let draw = useCallback(
    ({ ball, link }) => {
      const { a, b } = model(p, i, v);
      const size = p === 54 && i === 3 ? 0.91 : 1;
      const pos = (k, t = 0) =>
        a[k].r.map((x, j) => x * size + (j === 1 ? t : 0));
      a.forEach(({ k }, j) => {
        if (!hide || k !== "H")
          ball(
            ...pos(j),
            size *
              ({ e: 0.12, H: 0.23, Na: 0.36, Cu: 0.62, Cl: 0.56, S: 0.36 }[k] ||
                0.41),
            palette[k] || 0xffb928,
          );
      });
      for (let [j, k, n] of b) {
        if (hide && (a[j].k === "H" || a[k].k === "H")) continue;
        if (n === -1) {
          let f = (t) => pos(j).map((x, u) => x * (1 - t) + pos(k)[u] * t);
          for (let h = 0; h < 8; h++)
            link(f(h / 8), f((h + 0.55) / 8), 0.025, 0x7ed9f1);
        }
        for (let h = 0; h < n; h++) {
          let t = (h - (n - 1) / 2) * 0.18;
          link(pos(j, t), pos(k, t), 0.056, n === 1 ? 0xd3e2ed : 0xffc369);
        }
      }
    },
    [p, i, v, hide],
  );
  function pick(k) {
    I(k);
    V(0);
    H(false);
  }
  return (
    <div className="lab-grid lab-study">
      <section>
        <h2>{structures[p][0]}</h2>
        <Scene label={title} draw={draw} />
        <Pick list={structures[p][1]} value={i} on={pick} />
      </section>
      <aside>
        <h3>{caption}</h3>
        <div className="lab-note">{tip}</div>
        {[20, 35].includes(p) && (
          <button
            className="accent"
            disabled={v >= (p === 35 ? 3 : i === 1 ? 2 : 1)}
            onClick={() => V(v + 1)}
          >
            + Бір электрон жұбы
          </button>
        )}
        {p === 66 && (
          <button className="accent" onClick={() => pick(1 - i)}>
            {i ? "H⁺ ажырату" : "H⁺ қосу"}
          </button>
        )}
        {p === 54 && (
          <button
            disabled={i === 3}
            className="accent"
            onClick={() => pick(i + 1)}
          >
            + CH₂
          </button>
        )}
        {[53, 54, 66].includes(p) && (
          <button onClick={() => H(!hide)}>
            {hide ? "Сутекті көрсету" : "Сутекті жасыру"}
          </button>
        )}
        <button onClick={() => pick(0)}>
          <RotateCcw />
          Қайта бастау
        </button>
        <p>Оқу моделі. Түс пен өлшем шартты.</p>
      </aside>
    </div>
  );
}
