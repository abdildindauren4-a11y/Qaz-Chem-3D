export const legacy = {
  8: "zinc",
  12: "isotopes",
  15: "address",
  16: "radii",
  28: "halogen",
  29: "chlorine",
  35: "nitrogen",
  36: "ammonia",
  42: "solar",
  47: "relay",
  53: "methane",
  55: "isomer",
  59: "detective",
  60: "oxidation",
  65: "n2",
  89: "rusting",
  91: "oxidation",
  92: "ethanol",
  94: "cleaning",
};
export const parts = [
  "Сол стақан",
  "Оң стақан",
  "ZnSO₄",
  "CuSO₄",
  "Zn пластина",
  "Cu пластина",
  "Қара сым",
  "Қызыл сым",
  "KNO₃ көпірі",
];
export const sides = [-1, 1, -1, 1, -1, 1, -1, 1, 0];
export const closed = (s) => s.set.every(Boolean);
export const emf = (s) =>
  (s.rev ? -1 : 1) * (1.1 + 0.02958 * Math.log10(s.cu / s.zn));
export function ph(c) {
  return -Math.log10((c + Math.hypot(c, 2e-7)) / 2);
}
export const sol = [31.6, 45.8, 63.9, 85.5];
export const fmt = (n, k = 2) => n.toFixed(k).replace(".", ",");
const water = "#96d6ee",
  cloud = "#fffaf0",
  gold = "#f39422",
  pink = "#db267f",
  black = "#202058",
  gas = "gas";
export const assays = {
  7: [
    ["Су", "Лимон", "Сабын"],
    ["Лакмус", "Метилоранж", "Фенолфталеин"],
    "Индикаторды үш үлгіде салыстырыңыз.",
  ],
  23: [["NaCl", "Бор", "Құм"], ["Су"], "Әр ыдысқа бірдей су қосыңыз."],
  30: [
    ["HCl", "NaCl"],
    ["Лакмус", "AgNO₃"],
    "Ортаны және Cl⁻ ионын бөлек сынаңыз.",
  ],
  33: [
    ["H₂SO₄", "Na₂SO₄", "NaCl"],
    ["Лакмус", "BaCl₂"],
    "Қышқылдық пен сульфатты бөлек тексеріңіз.",
  ],
  38: [
    ["HNO₃", "HCl"],
    ["Лакмус", "NaOH", "CaCO₃"],
    "Екі қышқылдың ортақ қасиетін табыңыз.",
  ],
  50: [
    ["Cl⁻", "Br⁻", "I⁻"],
    ["Cl₂", "Br₂", "I₂"],
    "Орынбасу жүретін жұптарды табыңыз.",
  ],
  69: [["Na₂S", "NaCl"], ["CuSO₄"], "Бақылау үлгісін сульфидпен салыстырыңыз."],
  74: [
    ["Таза су", "Буфер"],
    ["HCl · 5 мл"],
    "50 мл су мен 50 мл ацетат буферіне 0,010 М HCl қосыңыз.",
  ],
  83: [
    ["Жұмсақ", "Кермек"],
    ["Сабын", "Қайнату + сабын", "Na₂CO₃ + сабын"],
    "Уақытша кермектік кезінде көбік биіктігін салыстырыңыз.",
  ],
  85: [
    ["A", "B"],
    ["NaOH", "Артық NaOH"],
    "Түс пен ерігіштік арқылы иондарды ажыратыңыз.",
  ],
  87: [
    ["Fe²⁺", "Fe³⁺"],
    ["NaOH", "Ауада ұстау"],
    "Тұнбаның ауадағы өзгерісін бақылаңыз.",
  ],
  88: [
    ["Fe²⁺", "Fe³⁺", "Cu²⁺", "Zn²⁺", "Cr³⁺"],
    ["NaOH", "Артық NaOH", "HCl қосу"],
    "Жаңа тұнбаларды артық сілтімен және қышқылмен салыстырыңыз.",
  ],
  93: [
    ["Этаналь", "Ацетон", "CH₃COOH"],
    ["NaHCO₃", "Альдегид сынағы"],
    "Газ бөлінуі мен күміс қабатының түзілуін салыстырыңыз.",
  ],
  95: [
    ["Картоп", "Нан", "Глюкоза", "Су"],
    ["Йод"],
    "Суды бақылау үлгісі ретінде пайдаланыңыз.",
  ],
};
export function outcome(p, j, r) {
  const x = (text, color = water, fx = "", solid = cloud) => ({
    text,
    color,
    fx,
    solid,
  });
  const precip = (t, c) => x(t, water, "solid", c),
    same = x("Өзгеріс жоқ");
  switch (p) {
    case 7:
      return x(
        ["Бейтарап · pH ≈ 7", "Қышқыл · pH ≈ 2", "Сілтілі · pH ≈ 10"][j],
        [
          ["#8b59ca", "#e13451", "#2058cc"],
          ["#ffc716", "#ee3721", "#ffc716"],
          [water, water, pink],
        ][r][j],
      );
    case 23:
      return j
        ? precip("Көрінетін қалдық", j === 1 ? cloud : "#ceae72")
        : x("Мөлдір ерітінді");
    case 30:
    case 33:
    case 38:
      if (!r)
        return p === 38 || !j
          ? x("Қышқыл орта", "#f23a55")
          : x("Бейтарап орта", "#805fc2");
      if (p === 38)
        return r === 1
          ? x("H⁺ + OH⁻ → H₂O · жылу бөлінеді")
          : x("CO₂ ↑", water, gas);
      return p === 30
        ? precip("AgCl ↓", cloud)
        : j === 2
          ? same
          : precip("BaSO₄ ↓", cloud);
    case 50: {
      let f = ["Cl", "Br", "I"];
      return j > r
        ? x(
            f[r] + "₂ + 2" + f[j] + "⁻ → 2" + f[r] + "⁻ + " + f[j] + "₂",
            j === 1 ? gold : "#854228",
          )
        : x("Орынбасу жоқ", ["#cedd7c", gold, "#854228"][r]);
    }
    case 69:
      return j ? x("Тұнба жоқ", "#459ad8") : precip("CuS ↓", "#15212b");
    case 74:
      return x(
        "pH " +
          (j
            ? "4,76 → " + fmt(4.76 + Math.log10(2.45 / 2.55))
            : "7,00 → " + fmt(ph(0.05 / 55))),
        water,
      );
    case 83:
      return x(
        j && !r ? "Көбік аз" : "Көбік мол",
        water,
        j && !r ? "thin" : "foam",
      );
    case 85:
    case 87:
    case 88: {
      let i = p === 85 ? j + 2 : j;
      if (p === 87 && r) i = 1;
      if (r === 2 || (r === 1 && i >= 3))
        return x(
          "Тұнба еріді",
          r === 2
            ? ["#a0c5a2", "#f6d781", "#44bcf3", water, "#55a073"][i]
            : i === 4
              ? "#51a479"
              : water,
        );
      return precip(
        ["Fe(OH)₂", "Fe(OH)₃", "Cu(OH)₂", "Zn(OH)₂", "Cr(OH)₃"][i] + " ↓",
        ["#709566", "#a23e17", "#1388e8", cloud, "#498574"][i],
      );
    }
    case 93:
      return !r && j === 2
        ? x("CO₂ ↑", water, gas)
        : r && !j
          ? x("Ag · күміс айна", "#a5afb7", "silver")
          : same;
    case 95:
      return j < 2 ? x("Крахмал бар", black) : x("Көк түс жоқ", "#b76111");
  }
}
export const initial = () => ({
  set: Array(9).fill(false),
  ran: false,
  cut: false,
  rev: false,
  cu: 1,
  zn: 1,
  micro: false,
  pan: false,
  tare: false,
  m: 0,
  w: 0,
  temp: 0,
  dose: 0,
  probe: false,
  kind: 0,
  power: 2,
  r: 0,
  seen: {},
  tube: false,
  run: false,
  extra: false,
  control: false,
  history: [],
  note: "",
});
export function actions(p, s) {
  if (assays[p])
    return assays[p][0].map((v, i) => ({
      label: v,
      active: !!s.seen[s.r + "-" + i],
    }));
  if (p === 48) return parts.map((label, i) => ({ label, active: s.set[i] }));
  const a =
    {
      19: ["Мыс", "Графит", "Күкірт"],
      25: ["Ыдыс", "Нөлдеу", "+1 г NaCl", "−1 г NaCl", "+5 г су"],
      24: ["20 °C", "30 °C", "40 °C", "50 °C"],
      26: [
        "+10 мл",
        "+1 мл",
        "−1 мл",
        "−10 мл",
        "100 мл белгі",
        "75 мл сынама",
      ],
      9: ["Түтікті қосу", "Бор", "Шыны", "Іске қосу"],
      52: ["Түтікті қосу", "CO₂ жіберу", "Артық CO₂"],
      73: ["pH тексеру", "HCl", "NaOH", "×10", "÷10"],
    }[p] || [];
  return a.map((label, i) => ({
    label,
    active:
      p === 19
        ? s.sample === i
        : p === 25
          ? [s.pan, s.tare][i]
          : p === 24
            ? s.temp === i
            : p === 73
              ? s.probe && i === s.kind
              : p === 26
                ? i === (s.flask ? 4 : 5)
                : [
                    s.tube,
                    p === 9 ? !s.control : s.run,
                    p === 9 ? s.control : s.extra,
                    s.run,
                  ][i],
  }));
}
export function info(p, s) {
  if (assays[p]) {
    const [samples, reag, hint] = assays[p];
    const count = Object.keys(s.seen).length;
    return [
      hint,
      count + " / " + samples.length * reag.length,
      count === samples.length * reag.length,
    ];
  }
  if (p === 48) {
    let missing = s.set.indexOf(false);
    return [
      missing < 0
        ? s.cut
          ? "Концентрацияны өзгертіп, ЭҚК-ті салыстырыңыз."
          : "Көпірді ажыратып, тізбекті тексеріңіз."
        : s.ran
          ? "Көпір мен сымдарды қайта жалғаңыз."
          : parts[missing] + " · белгіге сүйреңіз немесе басыңыз.",
      closed(s) ? fmt(emf(s), 3) + " В" : "Ашық тізбек",
      s.cut && closed(s),
    ];
  }
  if (p === 19)
    return [
      "Үлгіні екі түйіспеге қойыңыз.",
      s.sample == null
        ? "Үлгі жоқ"
        : s.sample === 2
          ? "Шам өшірулі"
          : "Шам жанды",
      Object.keys(s.seen).length === 3,
    ];
  if (p === 25)
    return [
      !s.pan
        ? "Бос ыдысты таразыға қойыңыз."
        : !s.tare
          ? "Ыдыс массасын нөлдеңіз."
          : "50 г 10%-дық ерітінді дайындаңыз.",
      fmt(s.m + s.w + (s.pan && !s.tare ? 12 : 0), 1) + " г",
      s.m === 5 && s.w === 45,
    ];
  if (p === 24)
    return [
      "100 г судағы 60 г KNO₃. Төрт температураны салыстырыңыз.",
      fmt(Math.max(0, 60 - sol[s.temp]), 1) + " г қалдық",
      Object.keys(s.seen).length === 4,
    ];
  if (p === 26)
    return [
      s.flask
        ? "Меніскінің төменгі жағын 100 мл белгіге жеткізіңіз."
        : "50 мл 0,100 М ерітіндіні 75 мл-ге жеткізіңіз.",
      fmt(5 / (50 + s.dose), 4) + " М",
      s.dose === (s.flask ? 50 : 25),
    ];
  if (p === 73)
    return [
      !s.probe
        ? "Алдымен аспапты таза суда тексеріңіз."
        : "Қышқыл мен сілті концентрациясын он есе өзгертіңіз.",
      s.probe
        ? "pH " + fmt(!s.kind ? 7 : s.kind === 1 ? s.power : 14 - s.power)
        : "—",
      !!(s.seen[1] && s.seen[2] && s.seen.change),
    ];
  return [
    !s.tube
      ? "Газ түтігін жалғаңыз."
      : p === 9
        ? "Бор мен шыныны бөлек сынаңыз."
        : "Газды аз, кейін артық мөлшерде жіберіңіз.",
    !s.run ? "Дайын" : s.control ? "Газ жоқ" : s.extra ? "Мөлдір" : "CaCO₃ ↓",
    p === 9 ? !!(s.seen.chalk && s.seen.glass) : s.extra,
  ];
}
export function step(p, s, i) {
  let t = { ...s, note: "", seen: { ...s.seen }, set: [...s.set] },
    label = actions(p, s)[i]?.label;
  const no = (note) => ({ ...s, note }),
    a = assays[p];
  if (!label) return s;
  if (a) {
    let k = s.r + "-" + i;
    if (s.seen[k]) return no("Үлгі тексерілді. Жаңа сынақты таңдаңыз.");
    if ([85, 87, 88].includes(p) && s.r > 0 && !s.seen["0-" + i])
      return no("Алдымен осы үлгіге NaOH қосыңыз.");
    t.seen[k] = outcome(p, i, s.r);
    label += " · " + a[1][s.r] + " · " + t.seen[k].text;
  } else if (p === 48) {
    let dep = [-1, -1, 0, 1, 2, 3, 4, 5, 3][i];
    if (i === 8 && (!s.set[2] || !s.set[3]))
      return no("Екі ерітіндіні де құйыңыз.");
    if (!s.set[i] && dep >= 0 && !s.set[dep])
      return no("Алдымен " + parts[dep] + ".");
    if (s.set[i] && i < 4)
      return no("Ыдыс дайын. Тазалау үшін қайта бастаңыз.");
    if ((i === 4 || i === 5) && s.set[i + 2])
      return no("Алдымен сымды ажыратыңыз.");
    t.set[i] = !s.set[i];
    if (closed(t)) t.ran = true;
    if (i === 8 && closed(s)) t.cut = true;
    label += t.set[i] ? " +" : " −";
  } else if (p === 19) {
    t.sample = i;
    t.seen[i] = true;
  } else if (p === 25) {
    if (i === 0) t.pan = true;
    else if (!s.pan) return no("Ыдысты қойыңыз.");
    else if (i === 1 && !(s.w + s.m)) t.tare = true;
    else if (!s.tare) return no("Таразыны нөлдеңіз.");
    else if (i === 1) return no("Тек бос ыдысты нөлдеңіз.");
    else if (i < 4) {
      if (s.w)
        return no(
          "Еріген тұзды бөліп ала алмайсыз. Суды қоспас бұрын массаны реттеңіз.",
        );
      t.m = Math.max(0, Math.min(10, s.m + (i === 2 ? 1 : -1)));
    } else {
      if (i === 5 && s.w)
        return no("Су мен тұз араласып кетті. Кері батырмасын пайдаланыңыз.");
      if (s.m !== 5) return no("Алдымен 50 г × 0,10 мөлшерінде тұз өлшеңіз.");
      t.w = Math.max(0, Math.min(45, s.w + (i === 4 ? 5 : -5)));
    }
  } else if (p === 24) {
    t.temp = i;
    t.seen[i] = true;
  } else if (p === 26) {
    if (i >= 4) {
      t.flask = i === 4;
      t.dose = t.flask ? 40 : 0;
    } else t.dose = Math.min(50, Math.max(0, s.dose + [10, 1, -1, -10][i]));
  } else if (p === 73) {
    if (i === 0) t.probe = true;
    else if (!s.probe) return no("Суда тексеріңіз.");
    if (i < 3) {
      t.kind = i;
      t.seen[i] = true;
    } else if (!s.kind) return no("Алдымен ерітінді таңдаңыз.");
    else {
      t.power = Math.min(5, Math.max(1, s.power + (i === 3 ? -1 : 1)));
      t.seen.change = true;
    }
  } else {
    if (i === 0) t.tube = true;
    else if (!s.tube) return no("Түтікті жалғаңыз.");
    else if (p === 9 && i < 3) {
      t.control = i === 2;
      t.run = false;
    } else if (p === 52 && i === 2) {
      if (!s.run) return no("Алдымен CO₂ жіберіңіз.");
      t.extra = true;
    } else {
      t.run = true;
      t.extra = false;
      t.seen[t.control ? "glass" : "chalk"] = true;
    }
  }
  t.history = [...s.history, [label, info(p, t)[1]]].slice(-120);
  return t;
}
