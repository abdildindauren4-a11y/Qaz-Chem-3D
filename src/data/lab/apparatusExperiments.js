/* ------------------------------------------------------------------------------------------------
 * 13 аспаптың нақты дайын тәжірибелері.
 *
 * Әр тәжірибе 3D-де қадамма-қадам жүреді: қадамның ұзақтығы (dur, секунд), басталғандағы әрекет
 * (start) және әр кадрдағы өзгеріс (tick, p = қадамның 0→1 үлесі). Өлшемдер (readings) уақыт өте
 * нақты формулалармен есептеледі; соңында нәтиже кестесі мен қорытынды (result) шығады.
 *
 * M — аспаптар механикасының күйі (liveApparatusMechanics.js), h — көмекші функциялар
 * (h.color(мeш, түс), h.find(/атау/), h.temp(...) т.б.), v — осы жүрістің айнымалылары.
 * ------------------------------------------------------------------------------------------------ */

const F = 96485; // Фарадей тұрақтысы, Кл/моль
const VM = 24.45; // газдың молярлық көлемі (25 °C, 1 атм), л/моль
const lerp = (a, b, p) => a + (b - a) * Math.max(0, Math.min(1, p));
const f = (x, d = 2) => Number(x).toFixed(d);

// glb — «3D Конструктор» / BEAKER үстеліне жүктелетін модель (apparatusCatalog.js id)
export const APPARATUS_LIST = [
  { id: "kipp", glb: "kipps_apparatus", title_kk: "Кипп аппараты", group: "kipp", tool: "kipp" },
  { id: "hoffmann", glb: "hoffmann_voltameter", title_kk: "Гофман электролизері", group: "hoffmann", tool: "hoffmann" },
  { id: "sep_funnel", glb: "separatory_funnel_500ml", title_kk: "Бөлгіш воронка", group: "sep_funnel", tool: "sep_funnel" },
  { id: "buchner", glb: "buchner_vacuum_filtration", title_kk: "Бюхнер сүзгісі", group: "buchner", tool: "buchner" },
  { id: "rotavap", glb: "rotary_evaporator", title_kk: "Ротавапор", group: "rotavap", tool: "rotavap" },
  { id: "soxhlet", glb: "soxhlet_extractor", title_kk: "Сокслет экстракторы", group: "soxhlet", tool: "soxhlet" },
  { id: "uv_vis", glb: "uv_vis_spectrophotometer", title_kk: "УФ-спектрофотометр", group: "uv_vis", tool: "uv_vis" },
  { id: "centrifuge", glb: "lab_centrifuge", title_kk: "Центрифуга", group: "centrifuge", tool: "centrifuge" },
  { id: "calorimeter", glb: "bomb_calorimeter", title_kk: "Бомбалық калориметр", group: "calorimeter", tool: "calorimeter" },
  { id: "mortar", glb: "mortar_pestle_crucible_set", title_kk: "Келі-келсап, тигель", group: "mortar", tool: "mortar" },
  { id: "dewar", glb: "dewar_liquid_nitrogen", title_kk: "Дьюар (сұйық азот)", group: "dewar", tool: null },
  { id: "balance", glb: "analytical_balance", title_kk: "Аналитикалық таразы", group: "balance", tool: "balance" },
  { id: "liebig", glb: "liebig_distillation", title_kk: "Либих айдау қондырғысы", group: "distillation", tool: null },
];

/* ============================ 1. КИПП АППАРАТЫ ============================ */
const kippGas = ({ id, title, level, goal, eq, solid, solidColor, gasColor, molarSolid, gasName, test, testText, rateMl, conclusion }) => ({
  id,
  apparatus: "kipp",
  title,
  level,
  goal,
  eq,
  setup(M, h) {
    M.kippOpen = false;
    h.colorAll(/Granule_/, solidColor);
    const bub = M.refs.kipp?.bubbles;
    if (bub) bub.children.forEach((b) => b.material?.color?.set(gasColor));
  },
  steps: [
    { dur: 4, text: `Ортаңғы шарға ${solid} салынды, жоғарғы воронкаға 20 % HCl құйылды. Шүмек жабық — реакция жүрмейді.` },
    {
      dur: 4,
      text: "Газ шүмегі ашылды: қысым төмендеп, қышқыл төменгі шар арқылы көтеріліп, қатты затқа жетті.",
      start: (M, h) => {
        M.kippOpen = true;
        h.rotate(M.refs.kipp?.kippValve, "y", Math.PI / 2);
      },
    },
    {
      dur: 10,
      text: `${gasName} бөлінуде — газ сумен ығыстыру әдісімен цилиндрге жиналуда.`,
      tick: (M, h, v, p) => {
        v.V = rateMl * 10 * p;
      },
    },
    { dur: 4, text: testText, start: (M, h, v) => (v.tested = true) },
    {
      dur: 5,
      text: "Шүмек жабылды: газ қысымы қышқылды жоғарғы воронкаға ығыстырды — реакция ӨЗДІГІНЕН тоқтады (Кипп принципі).",
      start: (M, h) => {
        M.kippOpen = false;
        h.rotate(M.refs.kipp?.kippValve, "y", 0);
      },
    },
  ],
  readings(M, v) {
    const V = v.V || 0;
    const n = V / 1000 / VM;
    return [
      ["Шүмек", M.kippOpen ? "ашық" : "жабық"],
      [`V(${gasName})`, `${f(V, 1)} мл`],
      [`n(${gasName})`, `${f(n * 1000, 3)} ммоль`],
      [`Жұмсалған ${solid}`, `${f(n * molarSolid * 1000, 1)} мг`],
      ["Сынақ", v.tested ? test : "—"],
    ];
  },
  result(v) {
    const V = rateMl * 10;
    const n = V / 1000 / VM;
    return {
      rows: [
        [`Жиналған ${gasName}`, `${f(V, 1)} мл`],
        ["Зат мөлшері", `n = V / Vm = ${f(V, 1)} мл / 24.45 л/моль = ${f(n * 1000, 3)} ммоль`],
        [`Әрекеттескен ${solid}`, `m = n · M = ${f(n * molarSolid * 1000, 1)} мг`],
      ],
      conclusion,
    };
  },
});

const KIPP = [
  kippGas({
    id: "kipp_h2",
    title: "Сутек алу және «қопарылғыш газ» сынағы",
    level: "8-сынып",
    goal: "Мырыш пен тұз қышқылынан сутек алып, оның тазалығын тексеру.",
    eq: "Zn + 2HCl → ZnCl₂ + H₂↑",
    solid: "Zn",
    solidColor: "#a1a1aa",
    gasColor: "#f8fafc",
    molarSolid: 65.38,
    gasName: "H₂",
    rateMl: 6,
    test: "«пыс» — сутек таза",
    testText: "Сынауықты аузын төмен қаратып жанған шырпыға жақындаттық: ақырын «пыс» дыбысы — сутек таза.",
    conclusion: "Мырыш сутекті тұз қышқылынан ығыстырады. Кипп аппараты газды керегінше береді, шүмек жабылғанда реакция өзі тоқтайды.",
  }),
  kippGas({
    id: "kipp_co2",
    title: "Көмірқышқыл газын алу және әк суымен анықтау",
    level: "9-сынып",
    goal: "Мәрмәрден CO₂ алып, әк суы арқылы оны анықтау.",
    eq: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑;  CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O",
    solid: "CaCO₃",
    solidColor: "#f1f5f9",
    gasColor: "#e2e8f0",
    molarSolid: 100.09,
    gasName: "CO₂",
    rateMl: 8,
    test: "әк суы лайланды (CaCO₃↓)",
    testText: "Газды әк суы арқылы өткіздік: мөлдір ерітінді ақ түсті лайланды — бұл CO₂.",
    conclusion: "Мәрмәр қышқылмен әрекеттесіп CO₂ бөледі. Әк суының лайлануы — көмірқышқыл газына сапалық реакция.",
  }),
  {
    id: "kipp_principle",
    apparatus: "kipp",
    title: "Кипп принципі: газ қысымы реакцияны қалай тоқтатады",
    level: "9-сынып",
    goal: "Шүмекті ашып-жапқанда қышқыл деңгейі мен реакцияның қалай өзгеретінін бақылау.",
    eq: "Zn + 2HCl → ZnCl₂ + H₂↑",
    setup(M, h) {
      M.kippOpen = false;
      h.colorAll(/Granule_/, "#a1a1aa");
    },
    steps: [
      { dur: 4, text: "Шүмек жабық: ортаңғы шардағы газ қысымы қышқылды төмен ұстап тұр, мырыш құрғақ." },
      { dur: 5, text: "Шүмек ашылды → газ шықты → қышқыл көтеріліп мырышқа жетті → көпіршіктер.", start: (M, h) => { M.kippOpen = true; h.rotate(M.refs.kipp?.kippValve, "y", Math.PI / 2); } },
      { dur: 5, text: "Шүмек жабылды → H₂ жиналып қысым артты → қышқыл жоғарыға ығысты → реакция тоқтады.", start: (M, h) => { M.kippOpen = false; h.rotate(M.refs.kipp?.kippValve, "y", 0); } },
      { dur: 5, text: "Қайта ашылды → реакция қайта басталды. Аппарат «газ краны» сияқты жұмыс істейді.", start: (M, h) => { M.kippOpen = true; h.rotate(M.refs.kipp?.kippValve, "y", Math.PI / 2); } },
      { dur: 3, text: "Тәжірибе аяқталды, шүмек жабылды.", start: (M, h) => { M.kippOpen = false; h.rotate(M.refs.kipp?.kippValve, "y", 0); } },
    ],
    readings(M) {
      const lvl = M.kippLevel || 0;
      return [
        ["Шүмек", M.kippOpen ? "ашық" : "жабық"],
        ["Қышқыл мырышқа жетті ме", lvl > 0.35 ? "иә — реакция жүріп жатыр" : "жоқ — реакция тоқтаған"],
        ["Ортаңғы шардағы артық қысым", `${f(lerp(18, 0.5, lvl), 1)} кПа`],
      ];
    },
    result() {
      return {
        rows: [
          ["Шүмек ашық", "қысым ↓ → қышқыл ↑ → реакция жүреді"],
          ["Шүмек жабық", "қысым ↑ → қышқыл ↓ → реакция тоқтайды"],
        ],
        conclusion: "Кипп аппаратында реакцияны бөлінген газдың өз қысымы басқарады — сондықтан ол қауіпсіз және үнемді.",
      };
    },
  },
];

/* ============================ 2. ГОФМАН ЭЛЕКТРОЛИЗЕРІ ============================ */
const hoffRun = ({ id, title, level, goal, eq, volt, amp, minutes, anodeGas, anodeRatio, anodeColor, cathodeColor, note, conclusion, extraSteps = [] }) => {
  const T = minutes * 60;
  const nE = (amp * T) / F;
  const vH2 = (nE / 2) * VM * 1000;
  return {
    id,
    apparatus: "hoffmann",
    title,
    level,
    goal,
    eq,
    setup(M, h) {
      M.hoffmannOn = false;
      M.hoffmannProgress = 0;
      Object.assign(M.p, { hoffRate: 0, hoffVolt: volt, hoffFullMl: vH2, hoffAnodeRatio: anodeRatio, hoffAnodeGas: anodeGas === "Cl₂" ? "Cl2" : "O2" });
      h.color(M.refs.hoffmann?.hoffO2, anodeColor);
      h.color(M.refs.hoffmann?.hoffH2, cathodeColor);
    },
    steps: [
      { dur: 4, text: `Аспап электролитпен толтырылды (${note}), шүмектер жабық, түтіктерде ауа жоқ.` },
      { dur: 3, text: `Ток көзі қосылды: U = ${volt} В, I = ${amp} А. Электродтарда көпіршіктер пайда болды.`, start: (M) => (M.hoffmannOn = true) },
      {
        dur: 14,
        text: `Электролиз жүріп жатыр (${minutes} минут, ×${Math.round(T / 14)} жылдамдатылған): газдар түтіктердің жоғарғы жағына жиналып, сұйықты ығыстыруда.`,
        tick: (M, h, v, p) => {
          M.hoffmannProgress = p;
          v.t = p * T;
        },
      },
      ...extraSteps,
      { dur: 3, text: "Ток көзі өшірілді. Газ көлемдерін түтіктердің шкаласы бойынша оқимыз.", start: (M, h, v) => { M.hoffmannOn = false; v.t = T; } },
    ],
    readings(M, v) {
      const t = v.t || 0;
      const q = amp * t;
      const n = q / F;
      const V1 = (n / 2) * VM * 1000;
      return [
        ["Кернеу / ток", `${volt} В · ${amp} А`],
        ["Уақыт", `${f(t / 60, 1)} мин`],
        ["Заряд Q = I·t", `${f(q, 0)} Кл`],
        ["V(H₂), катод", `${f(V1, 1)} мл`],
        [`V(${anodeGas}), анод`, `${f(V1 * anodeRatio, 1)} мл`],
      ];
    },
    result() {
      return {
        rows: [
          ["Электрон мөлшері", `n(e⁻) = I·t / F = ${amp}·${T} / 96485 = ${f(nE * 1000, 2)} ммоль`],
          ["V(H₂) = n(e⁻)/2 · Vm", `${f(vH2, 1)} мл`],
          [`V(${anodeGas})`, `${f(vH2 * anodeRatio, 1)} мл`],
          ["Көлем қатынасы", `H₂ : ${anodeGas} = ${f(1 / anodeRatio, 2)} : 1`],
        ],
        conclusion,
      };
    },
  };
};

const HOFFMANN = [
  hoffRun({
    id: "hoff_water",
    title: "Суды электролиздеу: H₂ мен O₂ көлемдері 2 : 1",
    level: "8-сынып",
    goal: "Судың құрамын (H₂O) газ көлемдерінің қатынасы арқылы дәлелдеу және Фарадей заңын тексеру.",
    eq: "2H₂O —(эл. ток)→ 2H₂↑ + O₂↑",
    volt: 12,
    amp: 0.4,
    minutes: 10,
    anodeGas: "O₂",
    anodeRatio: 0.5,
    anodeColor: "#e0f2fe",
    cathodeColor: "#e0f2fe",
    note: "аздап H₂SO₄ қосылған су — ток өткізгіштігі үшін",
    conclusion: "Катодта жиналған сутектің көлемі оттектен дәл 2 есе көп. Демек су молекуласында H : O = 2 : 1, формуласы H₂O.",
  }),
  hoffRun({
    id: "hoff_voltage",
    title: "Ток күшінің әсері: 6 В-тағы электролиз",
    level: "9-сынып",
    goal: "Кернеу (және ток күші) азайғанда газдың аз бөлінетінін Фарадей заңымен түсіндіру.",
    eq: "m = M·I·t / (z·F)",
    volt: 6,
    amp: 0.18,
    minutes: 10,
    anodeGas: "O₂",
    anodeRatio: 0.5,
    anodeColor: "#e0f2fe",
    cathodeColor: "#e0f2fe",
    note: "сұйылтылған H₂SO₄",
    conclusion: "6 В-та ток 0.18 А, 12 В-та 0.40 А болды. Бірдей уақытта бөлінген газ ток күшіне тура пропорционал (Фарадей заңы): 13.7 мл орнына 30.4 мл.",
  }),
  hoffRun({
    id: "hoff_brine",
    title: "Ас тұзы ерітіндісін электролиздеу: H₂, Cl₂ және NaOH",
    level: "9–10-сынып",
    goal: "NaCl ерітіндісінің электролизінде анодта хлор, катодта сутек бөлінетінін, катод маңында сілті түзілетінін көру.",
    eq: "2NaCl + 2H₂O → H₂↑ + Cl₂↑ + 2NaOH",
    volt: 12,
    amp: 0.4,
    minutes: 10,
    anodeGas: "Cl₂",
    anodeRatio: 0.82,
    anodeColor: "#d9f99d",
    cathodeColor: "#fbcfe8",
    note: "қаныққан NaCl ерітіндісі + фенолфталеин",
    conclusion: "Катод маңы таңқурай түске боялды — NaOH түзілді (фенолфталеин). Анодта сарғыш-жасыл Cl₂ жиналды; ол суда біраз ерігендіктен, көлемі сутектен сәл аз (теория бойынша 1 : 1).",
  }),
];

/* ============================ 3. БӨЛГІШ ВОРОНКА ============================ */
const sepRun = ({ id, title, level, goal, eq, orgName, orgDensity, orgOnTop, K, vAq, vOrg, before, after, conclusion, solute }) => {
  const E = (K * vOrg) / (K * vOrg + vAq);
  return {
    id,
    apparatus: "sep_funnel",
    title,
    level,
    goal,
    eq,
    setup(M, h) {
      M.sepShaken = false;
      M.sepOpen = false;
      M.sepDrained = 0;
      const r = M.refs.sepFunnel || {};
      // төменгі қабат — тығыздығы үлкен сұйықтық
      h.color(r.sepUpper, orgOnTop ? before.org : before.aq);
      h.color(r.sepLower, orgOnTop ? before.aq : before.org);
      h.color(r.sepOut, orgOnTop ? before.aq : after.org);
    },
    steps: [
      { dur: 4, text: `Воронкаға ${vAq} мл ${solute} ерітіндісі мен ${vOrg} мл ${orgName} (ρ = ${orgDensity} г/мл) құйылды. Екі сұйық араласпайды.` },
      {
        dur: 5,
        text: "Тығынды жауып, воронканы төңкеріп шайқадық; шүмекті ашып, бу қысымын шығардық.",
        start: (M, h) => h.shake(M.refs.sepFunnel?.sepBody),
        tick: (M, h, v, p) => {
          v.p = p;
          const r = M.refs.sepFunnel || {};
          h.mix(r.sepUpper, orgOnTop ? before.org : before.aq, orgOnTop ? after.org : after.aq, p);
          h.mix(r.sepLower, orgOnTop ? before.aq : before.org, orgOnTop ? after.aq : after.org, p);
        },
      },
      { dur: 4, text: `Тұндырдық: ${orgOnTop ? `жеңіл ${orgName} ҮСТІНДЕ` : `ауыр ${orgName} АСТЫНДА`} жиналды, шекара анық көрінеді.`, start: (M, h, v) => (v.p = 1) },
      {
        dur: 7,
        text: "Шүмекті ашып, төменгі қабатты стақанға ағыздық; шекара шүмекке жеткенде жаптық.",
        start: (M, h) => {
          M.sepOpen = true;
          h.rotate(M.refs.sepFunnel?.sepHandle, "z", Math.PI / 2);
        },
        tick: (M, h, v, p) => (v.drain = p),
      },
      { dur: 2, text: "Шүмек жабылды. Қабаттар бөлінді.", start: (M, h) => { M.sepOpen = false; h.rotate(M.refs.sepFunnel?.sepHandle, "z", 0); } },
    ],
    readings(M, v) {
      const p = v.p || 0;
      return [
        ["Үстіңгі қабат", orgOnTop ? orgName : "су"],
        ["Астыңғы қабат", orgOnTop ? "су" : orgName],
        [`${solute} органикалық фазада`, `${f(E * 100 * p, 1)} %`],
        ["Ағызылған", `${f((v.drain || 0) * 100, 0)} %`],
      ];
    },
    result() {
      const E2 = 1 - (1 - E) * (1 - E);
      return {
        rows: [
          ["Бөліну коэффициенті", `K = c(орг) / c(су) ≈ ${K}`],
          ["Бір экстракция", `E = K·V(орг) / (K·V(орг) + V(су)) = ${f(E * 100, 1)} %`],
          ["Екі рет экстракцияласа", `${f(E2 * 100, 1)} %`],
        ],
        conclusion,
      };
    },
  };
};

const SEPARATORY = [
  sepRun({
    id: "sep_iodine",
    title: "Иодты судан CCl₄-ке экстракциялау",
    level: "9-сынып",
    goal: "Заттың екі араласпайтын еріткіште әртүрлі еритінін пайдаланып, иодты бөліп алу.",
    eq: "I₂(су) ⇄ I₂(CCl₄)",
    orgName: "CCl₄",
    orgDensity: 1.59,
    orgOnTop: false,
    K: 85,
    vAq: 100,
    vOrg: 20,
    solute: "иод",
    before: { aq: "#b45309", org: "#f1f5f9" },
    after: { aq: "#fef3c7", org: "#7e22ce" },
    conclusion: "Иод органикалық еріткіште суға қарағанда ~85 есе жақсы ериді. Шайқағаннан кейін ол CCl₄ қабатына өтіп, күлгін түс берді. CCl₄ ауыр болғандықтан астыңғы қабатта жиналды.",
  }),
  sepRun({
    id: "sep_bromine",
    title: "Бромды гексанмен экстракциялау (органика ҮСТІНДЕ)",
    level: "10-сынып",
    goal: "Тығыздығы судан аз еріткіш үстіңгі қабатта жиналатынын көру.",
    eq: "Br₂(су) ⇄ Br₂(C₆H₁₄)",
    orgName: "гексан",
    orgDensity: 0.66,
    orgOnTop: true,
    K: 30,
    vAq: 100,
    vOrg: 25,
    solute: "бром",
    before: { aq: "#f59e0b", org: "#f8fafc" },
    after: { aq: "#fef9c3", org: "#ea580c" },
    conclusion: "Гексан судан жеңіл (0.66 г/мл), сондықтан қызғылт-сары бромды гексан ҮСТІНДЕ қалды, ал ағызылған төменгі қабат — түссізденген су.",
  }),
  sepRun({
    id: "sep_oil",
    title: "Өсімдік майы мен суды бөлу",
    level: "7-сынып",
    goal: "Араласпайтын сұйықтықтарды бөлгіш воронкамен бөлу (қоспаларды тазарту тәсілі).",
    eq: "май + су → екі қабат (физикалық құбылыс)",
    orgName: "өсімдік майы",
    orgDensity: 0.92,
    orgOnTop: true,
    K: 1,
    vAq: 50,
    vOrg: 50,
    solute: "май",
    before: { aq: "#e0f2fe", org: "#facc15" },
    after: { aq: "#e0f2fe", org: "#eab308" },
    conclusion: "Май судан жеңіл әрі онда ерімейді — үстіңгі сары қабат. Төменгі су ағызылып, май воронкада қалды. Бұл — химиялық емес, физикалық бөлу.",
  }),
];

/* ============================ 4. БЮХНЕР СҮЗГІСІ ============================ */
const buchRun = ({ id, title, level, goal, eq, cake, filtrate, cV, cM, molar, coef = 1, obtained, product, conclusion }) => {
  const n = (cV / 1000) * cM * coef;
  const mTh = n * molar;
  return {
    id,
    apparatus: "buchner",
    title,
    level,
    goal,
    eq,
    setup(M, h) {
      M.buchnerOn = false;
      M.buchnerProgress = 0;
      M.p.buchRate = 0;
      const r = M.refs.buchner || {};
      h.color(r.buchCake, cake);
      h.color(r.buchFiltrate, filtrate);
    },
    steps: [
      { dur: 4, text: "Бюхнер воронкасына сүзгі қағаз салынып, сумен ылғалдандырылды; Бунзен колбасы вакуум сорғышқа қосылды." },
      { dur: 3, text: `Тұнба түзілді: ${eq}. Суспензия шыны таяқша бойымен воронкаға құйылды.` },
      { dur: 9, text: "Вакуум қосылды — сұйықтық тез сорылып, тұнба сүзгі қағазда тығыз қабат болып қалды.", start: (M) => (M.buchnerOn = true), tick: (M, h, v, p) => { M.buchnerProgress = p; v.p = p; } },
      { dur: 3, text: "Тұнба аз мөлшер салқын сумен жуылды (бөгде иондарды кетіру үшін)." },
      { dur: 4, text: "Вакуум ажыратылды. Тұнба кептіріліп, өлшенді.", start: (M, h, v) => { M.buchnerOn = false; v.dry = true; } },
    ],
    readings(M, v) {
      return [
        ["Вакуум", M.buchnerOn ? "қосулы (~20 кПа)" : "өшірулі"],
        ["Фильтрат", `${f((v.p || 0) * cV * 2, 0)} мл`],
        ["Тұнба массасы", v.dry ? `${f(obtained, 3)} г` : "кептірілмеген"],
      ];
    },
    result() {
      return {
        rows: [
          ["Теориялық", `n = c·V = ${f(n * 1000, 2)} ммоль → m = ${f(mTh, 3)} г ${product}`],
          ["Іс жүзінде", `${f(obtained, 3)} г`],
          ["Шығым", `η = ${f(obtained, 3)} / ${f(mTh, 3)} · 100 = ${f((obtained / mTh) * 100, 1)} %`],
        ],
        conclusion,
      };
    },
  };
};

const BUCHNER = [
  buchRun({
    id: "buch_pbi2",
    title: "Қорғасын(II) иодидінің сары тұнбасын сүзу",
    level: "9-сынып",
    goal: "Тұнбаны вакуумда тез бөліп алып, өнімнің шығымын есептеу.",
    eq: "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃",
    cake: "#facc15",
    filtrate: "#f8fafc",
    cV: 50,
    cM: 0.1,
    molar: 461.0,
    obtained: 2.19,
    product: "PbI₂",
    conclusion: "Вакуум сүзуді бірнеше есе жылдамдатады. Шығымның 100 %-дан аз болуы тұнбаның біраз бөлігі сүзгіде және ыдыста қалуымен байланысты.",
  }),
  buchRun({
    id: "buch_baso4",
    title: "Барий сульфатын гравиметриялық анықтау",
    level: "10-сынып",
    goal: "Сульфат иондарын BaSO₄ тұнбасы түрінде бөліп, массасы бойынша талдау.",
    eq: "BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl",
    cake: "#ffffff",
    filtrate: "#f8fafc",
    cV: 25,
    cM: 0.2,
    molar: 233.39,
    obtained: 1.152,
    product: "BaSO₄",
    conclusion: "BaSO₄ іс жүзінде ерімейді, сондықтан шығым жоғары (≈99 %). Бұл әдіс сульфаттардың мөлшерін анықтауда қолданылады.",
  }),
  buchRun({
    id: "buch_cuoh2",
    title: "Мыс(II) гидроксидінің көк тұнбасын бөлу",
    level: "8-сынып",
    goal: "Ерімейтін негізді алып, сүзу арқылы бөлу.",
    eq: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄",
    cake: "#38bdf8",
    filtrate: "#f8fafc",
    cV: 20,
    cM: 0.5,
    molar: 97.56,
    obtained: 0.94,
    product: "Cu(OH)₂",
    conclusion: "Көк іркілдек тұнба сүзгіде қалды, фильтрат түссіз — барлық Cu²⁺ иондары тұнбаға өтті.",
  }),
];

/* ============================ 5. РОТАВАПОР ============================ */
const rotaRun = ({ id, solvent, bp, mbar, color, conclusionExtra, level }) => ({
  id,
  apparatus: "rotavap",
  title: `${solvent} буландыру (${mbar} мбар, бу 40 °C)`,
  level,
  goal: "Вакуумда еріткіштің қайнау температурасы төмендейтінін пайдаланып, оны жұмсақ жағдайда буландыру.",
  eq: `${solvent}(с) → ${solvent}(бу) → ${solvent}(с, конденсат)`,
  setup(M, h) {
    M.rotavapOn = false;
    M.rotavapProgress = 0;
    Object.assign(M.p, { rotaRate: 0, rotaRpm: 150, rotaBath: 60, rotaMbar: 1013 });
    h.color(M.refs.rotavap?.rotaSolvent, color);
  },
  steps: [
    { dur: 3, text: `Колбаға 100 мл ${solvent} ерітіндісі құйылды. Қалыпты қысымда ол ${bp} °C-та қайнайды.` },
    { dur: 4, text: "Колба айналдырылды (150 айн/мин) — жұқа қабық пайда болып, булану беті ұлғайды.", start: (M) => (M.rotavapOn = true) },
    { dur: 4, text: `Вакуум сорғышы қосылды: қысым 1013 → ${mbar} мбар. Енді ${solvent} 40 °C-та қайнайды.`, tick: (M, h, v, p) => { M.p.rotaMbar = Math.round(lerp(1013, mbar, p)); } },
    { dur: 12, text: "Бу спиральды тоңазытқышта (20 °C) конденсацияланып, қабылдағыш колбаға тамуда.", tick: (M, h, v, p) => { M.rotavapProgress = p; v.p = p; } },
    { dur: 3, text: "Вакуум ажыратылды, айналу тоқтады. Колбада құрғақ қалдық қалды.", start: (M) => { M.rotavapOn = false; M.p.rotaMbar = 1013; } },
  ],
  readings(M, v) {
    return [
      ["Қысым", `${M.p.rotaMbar ?? 1013} мбар`],
      ["Су моншасы / бу / тоңазытқыш", "60 / 40 / 20 °C («Δ20 ережесі»)"],
      ["Айналу", M.rotavapOn ? "150 айн/мин" : "тоқтаған"],
      [`Буланған ${solvent}`, `${f((v.p || 0) * 96, 0)} мл`],
    ];
  },
  result() {
    return {
      rows: [
        [`${solvent}: қалыпты қысымда`, `t(қайнау) = ${bp} °C`],
        [`${mbar} мбар-да`, "t(қайнау) = 40 °C"],
        ["Қайтарылған еріткіш", "96 мл (96 %)"],
      ],
      conclusion: `Қысым азайған сайын қайнау температурасы төмендейді. ${conclusionExtra}`,
    };
  },
});

const ROTAVAP = [
  rotaRun({ id: "rota_ethanol", solvent: "Этанол", bp: 78, mbar: 175, color: "#fef3c7", level: "10-сынып", conclusionExtra: "Этанолды 78 °C орнына 40 °C-та айдап, жылуға сезімтал затты бұзбай сақтадық." }),
  rotaRun({ id: "rota_acetone", solvent: "Ацетон", bp: 56, mbar: 556, color: "#f8fafc", level: "10-сынып", conclusionExtra: "Ацетонның қайнау температурасы төмен болғандықтан, оған аз вакуум (556 мбар) жеткілікті." }),
  rotaRun({ id: "rota_water", solvent: "Су", bp: 100, mbar: 72, color: "#bae6fd", level: "9-сынып", conclusionExtra: "Суды 40 °C-та қайнату үшін қысымды 72 мбар-ға дейін, яғни 14 есе азайту керек болды." }),
];

/* ============================ 6. СОКСЛЕТ ============================ */
const soxRun = ({ id, title, level, goal, sample, mSample, solvent, bp, cycleSec, cycles, product, percent, color, conclusion }) => ({
  id,
  apparatus: "soxhlet",
  title,
  level,
  goal,
  eq: `${product} (${sample}) —(${solvent}, ${bp} °C)→ ерітіндіге`,
  setup(M, h) {
    M.soxhletOn = false;
    h.color(M.refs.soxhlet?.soxBoil, "#f8fafc");
  },
  steps: [
    { dur: 4, text: `${mSample} г ұсақталған ${sample} целлюлоза гильзаға салынды; колбаға 150 мл ${solvent} құйылды.` },
    { dur: 4, text: `Колбақыздырғыш қосылды: ${solvent} қайнады (${bp} °C), буы кері тоңазытқышқа көтерілді.`, start: (M) => (M.soxhletOn = true) },
    {
      dur: 14,
      text: `Конденсат гильзаға тамып, ${product} еритуде; камера толған сайын сифон ерітіндіні колбаға қайтарады.`,
      tick: (M, h, v, p) => {
        v.p = p;
        h.mix(M.refs.soxhlet?.soxBoil, "#f8fafc", color, p);
      },
    },
    { dur: 3, text: `Қыздыру тоқтатылды. ${solvent} ротавапорда буландырылып, ${product} өлшенді.`, start: (M, h, v) => { M.soxhletOn = false; v.done = true; } },
  ],
  readings(M, v) {
    const p = v.p || 0;
    const c = Math.floor(p * cycles);
    return [
      ["Қыздырғыш", M.soxhletOn ? `қосулы · ${bp} °C` : "өшірулі"],
      ["Сифон циклдері", `${c} / ${cycles} (әрқайсысы ~${cycleSec} мин)`],
      [`Шығарылған ${product}`, `${f(mSample * (percent / 100) * (1 - Math.exp(-3 * p)) / (1 - Math.exp(-3)), 2)} г`],
    ];
  },
  result() {
    const m = mSample * (percent / 100);
    return {
      rows: [
        ["Үлгі", `${mSample} г ${sample}`],
        [`Алынған ${product}`, `${f(m, 2)} г`],
        ["Массалық үлес", `ω = ${f(m, 2)} / ${mSample} · 100 = ${percent} %`],
      ],
      conclusion,
    };
  },
});

const SOXHLET = [
  soxRun({ id: "sox_oil", title: "Күнбағыс тұқымынан май алу (гексан)", level: "10-сынып", goal: "Өсімдік майын үздіксіз экстракциялап, тұқымдағы май үлесін анықтау.", sample: "күнбағыс тұқымы", mSample: 10, solvent: "гексан", bp: 69, cycleSec: 6, cycles: 8, product: "май", percent: 42, color: "#facc15", conclusion: "Сокслетте таза еріткіш үлгіні қайта-қайта жуады, сондықтан аз еріткішпен майдың барлығы дерлік бөлінеді. Күнбағыс тұқымында ~42 % май бар." }),
  soxRun({ id: "sox_chlorophyll", title: "Жапырақтан хлорофилл бөлу (этанол)", level: "8–9-сынып", goal: "Өсімдік пигменттерін органикалық еріткішпен бөліп алу.", sample: "кептірілген шпинат жапырағы", mSample: 5, solvent: "этанол", bp: 78, cycleSec: 8, cycles: 6, product: "пигменттер", percent: 3.2, color: "#16a34a", conclusion: "Этанол жасыл хлорофилл мен сары каротиноидтарды ерітіп алды — ерітінді қою жасыл болды. Жапырақ ағарып қалды." }),
  soxRun({ id: "sox_caffeine", title: "Шай жапырағынан кофеин бөлу (дихлорметан)", level: "11-сынып", goal: "Табиғи шикізаттан алкалоидты экстракциялау.", sample: "қара шай", mSample: 10, solvent: "дихлорметан", bp: 40, cycleSec: 5, cycles: 10, product: "кофеин", percent: 2.5, color: "#a16207", conclusion: "Дихлорметан кофеинді жақсы ерітеді және төмен температурада қайнайды. 10 г шайдан ~0.25 г шикі кофеин алынды." }),
];

/* ============================ 7. УФ-СПЕКТРОФОТОМЕТР ============================ */
const UV = [
  {
    id: "uv_kmno4_calib",
    apparatus: "uv_vis",
    title: "KMnO₄ концентрациясын Бугер–Ламберт–Бер заңымен анықтау",
    level: "10–11-сынып",
    goal: "Стандарт ерітінділер бойынша градуирлеу графигін тұрғызып, белгісіз ерітіндінің концентрациясын табу.",
    eq: "A = ε·l·c  (ε₅₂₅ = 2455 л/(моль·см), l = 1 см)",
    setup(M) {
      M.uvIndex = 0;
      Object.assign(M.p, { uvNm: 525, uvLive: "0.000" });
    },
    steps: [
      { dur: 3, text: "λ = 525 нм таңдалды (KMnO₄ ең көп жұтатын толқын). Таза су құйылған кюветамен нөлге келтірілді (A = 0)." },
      ...[0.04, 0.08, 0.12].map((c, i) => ({
        dur: 4,
        text: `Стандарт №${i + 1}: c = ${c} ммоль/л → A = ${f(2.455 * c, 3)}`,
        start: (M, h) => {
          M.uvIndex = i + 1;
          h.moveCarriage(i + 1);
          M.p.uvLive = f(2.455 * c, 3);
        },
      })),
      { dur: 5, text: "Белгісіз ерітінді өлшенді: A = 0.250.", start: (M, h, v) => { M.uvIndex = 0; h.moveCarriage(0); M.p.uvLive = "0.250"; v.unk = true; } },
    ],
    readings(M, v) {
      return [
        ["Толқын ұзындығы", `${M.p.uvNm ?? 525} нм`],
        ["Оптикалық тығыздық", `A = ${M.p.uvLive ?? "—"}`],
        ["Белгісіз ерітінді", v.unk ? `c = 0.250 / 2455 = ${f(0.25 / 2.455, 3)} ммоль/л` : "өлшенбеді"],
      ];
    },
    result() {
      return {
        rows: [
          ["Стандарттар", "0.04 / 0.08 / 0.12 ммоль/л → A = 0.098 / 0.196 / 0.295"],
          ["Градуирлеу түзуі", "A = 2.455 · c (ммоль/л), R² = 1.000"],
          ["Белгісіз ерітінді", "c = A / (ε·l) = 0.250 / 2455 = 1.02·10⁻⁴ моль/л"],
        ],
        conclusion: "Оптикалық тығыздық концентрацияға тура пропорционал. Градуирлеу түзуі арқылы кез келген KMnO₄ ерітіндісінің концентрациясын бір өлшеммен табуға болады.",
      };
    },
  },
  {
    id: "uv_kmno4_spectrum",
    apparatus: "uv_vis",
    title: "KMnO₄ жұтылу спектрін алу (400–700 нм)",
    level: "11-сынып",
    goal: "Заттың қай толқын ұзындығын көп жұтатынын (λmax) анықтау.",
    eq: "A(λ) = ε(λ)·l·c",
    setup(M) {
      M.uvIndex = 2;
      Object.assign(M.p, { uvNm: 400, uvLive: "0.010" });
    },
    steps: [
      { dur: 3, text: "Кюветаға 0.10 ммоль/л KMnO₄ ерітіндісі құйылды. Сканерлеу 400 нм-ден басталады." },
      {
        dur: 16,
        text: "Спектрофотометр толқын ұзындығын біртіндеп өзгертіп, әр нүктеде A өлшеуде.",
        tick: (M, h, v, p) => {
          const nm = Math.round(lerp(400, 700, p));
          M.p.uvNm = nm;
          const g = (c, w, a) => a * Math.exp(-(((nm - c) / w) ** 2));
          const A = 0.01 + g(525, 22, 0.245) + g(545, 14, 0.06) + g(507, 12, 0.05) + g(570, 14, 0.04);
          M.p.uvLive = f(A, 3);
          if (!v.max || A > v.max.A) v.max = { nm, A };
        },
      },
      { dur: 3, text: "Сканерлеу аяқталды. Ең үлкен жұтылу табылды." },
    ],
    readings(M, v) {
      return [
        ["λ", `${M.p.uvNm} нм`],
        ["A", M.p.uvLive],
        ["Әзірге ең үлкені", v.max ? `A = ${f(v.max.A, 3)} (${v.max.nm} нм)` : "—"],
      ];
    },
    result(v) {
      return {
        rows: [
          ["λmax", `${v.max?.nm ?? 525} нм (жасыл жарық)`],
          ["A(λmax)", f(v.max?.A ?? 0.255, 3)],
          ["Ерітінді түсі", "күлгін — жасыл жарықты жұтып, қызыл мен көкті өткізеді"],
        ],
        conclusion: "KMnO₄ жасыл жарықты (≈525 нм) ең көп жұтады, сондықтан көзге оның қосымша түсі — күлгін көрінеді. Концентрацияны дәл анықтау үшін өлшеу λmax-та жүргізіледі.",
      };
    },
  },
  {
    id: "uv_copper",
    apparatus: "uv_vis",
    title: "Мыс аммиакатын анықтау (610 нм)",
    level: "11-сынып",
    goal: "[Cu(NH₃)₄]²⁺ кешенінің ашық көк түсі бойынша мыс концентрациясын табу.",
    eq: "Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺;  ε₆₁₀ ≈ 52 л/(моль·см)",
    setup(M) {
      M.uvIndex = 0;
      Object.assign(M.p, { uvNm: 610, uvLive: "0.000" });
    },
    steps: [
      { dur: 3, text: "λ = 610 нм. Аммиак ерітіндісімен нөлге келтірілді." },
      ...[0.005, 0.01, 0.02].map((c, i) => ({ dur: 4, text: `Стандарт №${i + 1}: c(Cu²⁺) = ${c} моль/л → A = ${f(52 * c, 3)}`, start: (M, h) => { M.uvIndex = i + 1; h.moveCarriage(i + 1); M.p.uvLive = f(52 * c, 3); } })),
      { dur: 5, text: "Белгісіз ерітінді (мыс қорытпасының ерітіндісі): A = 0.620.", start: (M, h, v) => { M.uvIndex = 0; h.moveCarriage(0); M.p.uvLive = "0.620"; v.unk = true; } },
    ],
    readings(M, v) {
      return [
        ["λ", "610 нм"],
        ["A", M.p.uvLive],
        ["Белгісіз ерітінді", v.unk ? `c = 0.620 / 52 = ${f(0.62 / 52, 4)} моль/л` : "өлшенбеді"],
      ];
    },
    result() {
      return {
        rows: [
          ["Градуирлеу", "A = 52 · c"],
          ["c(Cu²⁺)", "0.620 / 52 = 0.0119 моль/л"],
          ["Масса (100 мл ерітіндіде)", "0.0119 · 0.1 · 63.55 = 0.0757 г Cu"],
        ],
        conclusion: "Аммиакпен түзілген кешеннің түсі қанық, сондықтан мысты аз мөлшерде де фотометриялық әдіспен анықтауға болады.",
      };
    },
  },
];

/* ============================ 8. ЦЕНТРИФУГА ============================ */
const RCF = (rpm, rCm = 10) => 1.118e-5 * rCm * rpm * rpm;
const centRun = ({ id, title, level, goal, eq, rpm, min, ppt, sup, imbalance, conclusion }) => ({
  id,
  apparatus: "centrifuge",
  title,
  level,
  goal,
  eq,
  setup(M, h) {
    M.centrifugeOn = false;
    M.centrifugeOpen = true;
    Object.assign(M.p, { centRpm: rpm, centImbalance: Boolean(imbalance) });
    h.colorAll(/Supernatant_\d/, ppt);
    h.lid(true);
  },
  steps: [
    { dur: 3, text: imbalance ? "Қақпақ ашық. Ротордың БІР ұясына ғана сынауық салынды (қарсы ұя бос) — бұл қате!" : "Қақпақ ашық. Екі сынауық ротордың ҚАРАМА-ҚАРСЫ ұяларына салынды (массалары тең)." },
    { dur: 2, text: "Қақпақ жабылды, айналу жылдамдығы мен уақыт орнатылды.", start: (M, h) => { M.centrifugeOpen = false; h.lid(false); } },
    {
      dur: imbalance ? 6 : 10,
      text: imbalance ? "Айнала бастағанда аспап қатты дірілдеді — «IMBALANCE!» датчигі іске қосылды." : `Ротор ${rpm} айн/мин-ге дейін үдеді; ${min} мин бойы тұнба түбіне тығыздалуда.`,
      start: (M) => (M.centrifugeOn = true),
      tick: (M, h, v, p) => {
        v.p = p;
        if (!imbalance) h.mixAll(/Supernatant_\d/, ppt, sup, p);
      },
    },
    { dur: 4, text: imbalance ? "Апаттық тежеу: ротор тоқтады. Сынауықтарды теңестіріп, қайта бастау керек." : "Тежеу: ротор тоқтады, қақпақ ашылды. Тұнба түбінде, үстіңгі сұйықтық мөлдір.", start: (M, h) => { M.centrifugeOn = false; } },
    { dur: 2, text: "Қақпақ ашылды.", start: (M, h) => { M.centrifugeOpen = true; h.lid(true); } },
  ],
  readings(M, v) {
    const r = Math.round(M.centrifugeRpm || 0);
    return [
      ["Айналу", `${r} айн/мин`],
      ["Салыстырмалы күш (RCF)", `${f(RCF(r), 0)} g`],
      ["Күйі", imbalance ? (r > 300 ? "⚠ теңгерілмеген — діріл!" : (v.p || 0) > 0 ? "апаттық тоқтатылды" : "қосуға дайын") : (v.p || 0) >= 1 ? "бөлінді" : "лай"],
    ];
  },
  result() {
    return {
      rows: imbalance
        ? [
            ["Қате", "бір ұяға ғана сынауық салынған"],
            ["Салдары", "діріл, ротор мен подшипник бұзылуы, сынауық сынуы"],
            ["Дұрысы", "тең массалы сынауықтарды қарама-қарсы салу"],
          ]
        : [
            ["RCF", `1.118·10⁻⁵ · r(10 см) · n² = ${f(RCF(rpm), 0)} g`],
            ["Уақыт", `${min} мин`],
            ["Нәтиже", "тұнба түбінде, үстіңгі сұйықтық (супернатант) мөлдір"],
          ],
      conclusion,
    };
  },
});

const CENTRIFUGE = [
  centRun({ id: "cent_baso4", title: "BaSO₄ суспензиясын тұндыру (3000 айн/мин)", level: "9-сынып", goal: "Ұсақ тұнбаны сүзгісіз, центрден тепкіш күшпен бөлу.", eq: "BaCl₂ + H₂SO₄ → BaSO₄↓ + 2HCl", rpm: 3000, min: 5, ppt: "#e5e7eb", sup: "#f8fafc", conclusion: "Центрифугадағы күш ауырлық күшінен ~1000 есе көп, сондықтан ұсақ тұнба бірнеше минутта түбіне жиналды." }),
  centRun({ id: "cent_cuoh2", title: "Cu(OH)₂ тұнбасын бөлу (2000 айн/мин)", level: "8-сынып", goal: "Түсті тұнбаны ерітіндіден тез бөлу.", eq: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄", rpm: 2000, min: 3, ppt: "#7dd3fc", sup: "#f0f9ff", conclusion: "Көк тұнба түбіне жиналып, үстіңгі ерітінді түссізденді — ерітіндіде мыс иондары қалмады." }),
  centRun({ id: "cent_imbalance", title: "Қауіпсіздік: теңгерілмеген ротор", level: "7–11-сынып", goal: "Сынауықтарды дұрыс орналастырудың маңызын көрсету.", eq: "F = m·ω²·r", rpm: 3000, min: 5, ppt: "#e5e7eb", sup: "#e5e7eb", imbalance: true, conclusion: "Центрифугаға сынауықтарды әрқашан жұптап, қарама-қарсы ұяларға салыңыз. Теңгерілмеген ротор аспапты бұзады және қауіпті." }),
];

/* ============================ 9. БОМБАЛЫҚ КАЛОРИМЕТР ============================ */
const C_CAL = 10.0; // кДж/К
const calRun = ({ id, title, level, goal, eq, sample, m, Q, molar, calib, conclusion }) => {
  const dT = Q / C_CAL;
  return {
    id,
    apparatus: "calorimeter",
    title,
    level,
    goal,
    eq,
    setup(M) {
      M.calorimeterFired = false;
      M.calorimeterTemp = 22.0;
      Object.assign(M.p, { calTarget: 22.0, calStart: 22.0, calRate: 0.9 });
    },
    steps: [
      { dur: 4, text: `${f(m, 3)} г ${sample} таблетка күйінде болат «бомбаға» салынып, оған 30 атм оттек толтырылды.` },
      { dur: 4, text: `Бомба 2000 г суы бар калориметрге батырылды; араластырғыш қосылды. Бастапқы температура 22.000 °C.` },
      {
        dur: 12,
        text: "Электр ұшқынымен тұтандырылды: зат оттекте толық жанып, бөлінген жылу суды қыздыруда.",
        start: (M) => {
          M.calorimeterFired = true;
          M.p.calTarget = 22.0 + dT;
        },
      },
      { dur: 3, text: `Температура тұрақтанды: ΔT = ${f(dT, 3)} K.`, start: (M) => (M.calorimeterTemp = 22.0 + dT) },
    ],
    readings(M) {
      return [
        ["Температура", `${f(M.calorimeterTemp, 3)} °C`],
        ["ΔT", `${f(M.calorimeterTemp - 22, 3)} K`],
        ["Бөлінген жылу", `Q = C·ΔT = ${f(C_CAL * (M.calorimeterTemp - 22), 2)} кДж`],
      ];
    },
    result() {
      const n = molar ? m / molar : null;
      return {
        rows: calib
          ? [
              ["Белгілі жылу", `Q = ${m} г · 26.43 кДж/г = ${f(Q, 2)} кДж`],
              ["Өлшенген ΔT", `${f(dT, 3)} K`],
              ["Калориметр тұрақтысы", `C = Q / ΔT = ${f(C_CAL, 2)} кДж/К`],
            ]
          : [
              ["Q = C·ΔT", `${f(C_CAL, 1)} · ${f(dT, 3)} = ${f(Q, 2)} кДж`],
              ["n", `${m} / ${molar} = ${f(n * 1000, 2)} ммоль`],
              ["ΔcH = −Q / n", `${f(-Q / n, 0)} кДж/моль`],
            ],
        conclusion,
      };
    },
  };
};

const CALORIMETER = [
  calRun({ id: "cal_benzoic", title: "Калориметрді бензой қышқылымен градуирлеу", level: "10–11-сынып", goal: "Калориметрдің жылу сыйымдылығын (C) жану жылуы белгілі стандарт бойынша табу.", eq: "C₆H₅COOH + 7.5O₂ → 7CO₂ + 3H₂O", sample: "бензой қышқылы", m: 1.0, Q: 26.43, calib: true, conclusion: "Калориметр тұрақтысы C = 10.0 кДж/К. Енді осы мән бойынша кез келген заттың жану жылуын есептеуге болады." }),
  calRun({ id: "cal_graphite", title: "Көміртектің (графит) жану энтальпиясы", level: "10-сынып", goal: "ΔcH(C) мәнін тәжірибе жүзінде анықтау.", eq: "C(графит) + O₂ → CO₂;  ΔH° = −393.5 кДж/моль", sample: "графит", m: 0.3, Q: (0.3 / 12.011) * 393.5, molar: 12.011, conclusion: "Тәжірибеден ΔcH ≈ −393.5 кДж/моль шықты — анықтамалық мәнмен сәйкес. Реакция экзотермиялық." }),
  calRun({ id: "cal_sucrose", title: "Қанттың (сахароза) энергиялық құндылығы", level: "9-сынып", goal: "Тағам өнімінің жанғанда қанша энергия беретінін анықтау.", eq: "C₁₂H₂₂O₁₁ + 12O₂ → 12CO₂ + 11H₂O", sample: "сахароза", m: 1.0, Q: 16.49, molar: 342.3, conclusion: "1 г қант жанғанда ~16.5 кДж (≈3.9 ккал) бөлінеді. Тағамның «калориясы» осылай анықталады." }),
];

/* ============================ 10. КЕЛІ-КЕЛСАП ЖӘНЕ ТИГЕЛЬ ============================ */
const MORTAR = [
  {
    id: "mortar_grind",
    apparatus: "mortar",
    title: "Кристалдарды ұнтақтау және жанасу беті",
    level: "8-сынып",
    goal: "Ұсақтағанда заттың беті ұлғайып, ол тезірек еритінін түсіну.",
    eq: "S ~ 1 / d (бөлшек өлшемі кішірейсе, беті артады)",
    setup(M, h) {
      M.mortarGrinding = 0;
      h.color(M.refs.mortar?.powder, "#2563eb");
      h.scale(M.refs.mortar?.powder, 1);
    },
    steps: [
      { dur: 3, text: "Келіге 5 г ірі CuSO₄·5H₂O кристалдары (≈2 мм) салынды." },
      { dur: 10, text: "Келсаппен айналдыра үгіттік — кристалдар ұсақ көгілдір ұнтаққа айналуда.", tick: (M, h, v, p) => { M.mortarGrinding = 0.3; v.p = p; h.mix(M.refs.mortar?.powder, "#2563eb", "#7dd3fc", p); } },
      { dur: 4, text: "Ұнтақ (≈0.1 мм) суға салынды — ірі кристалдардан ~20 есе тез еріді." },
    ],
    readings(M, v) {
      const d = lerp(2, 0.1, v.p || 0);
      return [
        ["Бөлшек өлшемі", `${f(d, 2)} мм`],
        ["Беттің ұлғаюы", `×${f(2 / d, 1)}`],
      ];
    },
    result() {
      return {
        rows: [
          ["Бастапқы", "d = 2 мм"],
          ["Ұнтақталғаннан кейін", "d = 0.1 мм"],
          ["Жанасу беті", "≈ 20 есе ұлғайды"],
        ],
        conclusion: "Ұнтақтау химиялық құрамды өзгертпейді (физикалық құбылыс), бірақ жанасу бетін ұлғайтып, еру мен реакция жылдамдығын арттырады.",
      };
    },
  },
  {
    id: "mortar_hydrate",
    apparatus: "mortar",
    title: "Мыс купоросының кристаллогидрат формуласын анықтау",
    level: "9-сынып",
    goal: "Қыздырғанда бөлінген судың массасы бойынша CuSO₄·xH₂O-дағы x-ті табу.",
    eq: "CuSO₄·xH₂O —(t)→ CuSO₄ + xH₂O↑",
    setup(M, h) {
      M.crucibleHeated = false;
      h.color(M.refs.mortar?.powder, "#2563eb");
    },
    steps: [
      { dur: 4, text: "Бос тигель: 25.4120 г. Оған көк кристалдар салынды: 27.9090 г (үлгі 2.4970 г)." },
      { dur: 10, text: "Тигель қақпағын сәл ашып, 250 °C-та қыздырдық: кристалдар біртіндеп АҒАРУДА, су буы бөлінуде.", start: (M, h) => { M.crucibleHeated = true; h.lift(M.refs.mortar?.crucibleLid, 0.03); }, tick: (M, h, v, p) => { v.p = p; h.mix(M.refs.mortar?.powder, "#2563eb", "#f1f5f9", p); h.glow(M.refs.mortar?.crucible, p * 0.5); } },
      { dur: 4, text: "Эксикаторда суытылып, қайта өлшенді: 27.0080 г. Масса тұрақты болғанша қайталадық.", start: (M, h, v) => { h.glow(M.refs.mortar?.crucible, 0); v.weighed = true; } },
    ],
    readings(M, v) {
      const m = lerp(27.909, 27.008, v.p || 0);
      return [
        ["Тигель + зат", `${f(m, 4)} г`],
        ["Жоғалған су", `${f(27.909 - m, 4)} г`],
        ["Түсі", (v.p || 0) > 0.7 ? "ақ (сусыз CuSO₄)" : (v.p || 0) > 0 ? "ағаруда" : "көк"],
      ];
    },
    result() {
      return {
        rows: [
          ["m(H₂O)", "27.9090 − 27.0080 = 0.9010 г → n = 0.9010 / 18.015 = 0.05001 моль"],
          ["m(CuSO₄)", "27.0080 − 25.4120 = 1.5960 г → n = 1.5960 / 159.61 = 0.01000 моль"],
          ["x = n(H₂O) / n(CuSO₄)", "0.05001 / 0.01000 = 5.00 → CuSO₄·5H₂O"],
        ],
        conclusion: "Мыс купоросының формуласы CuSO₄·5H₂O. Көк түс кристалдағы су молекулаларына байланысты, сусыз CuSO₄ — ақ.",
      };
    },
  },
  {
    id: "mortar_caco3",
    apparatus: "mortar",
    title: "Әктасты күйдіру: CaCO₃ → CaO + CO₂",
    level: "9-сынып",
    goal: "Термиялық айырылудағы массаның кемуін есептеумен салыстыру.",
    eq: "CaCO₃ —(900 °C)→ CaO + CO₂↑",
    setup(M, h) {
      h.color(M.refs.mortar?.powder, "#f5f5f4");
    },
    steps: [
      { dur: 4, text: "Тигельге 2.0000 г CaCO₃ ұнтағы салынды." },
      { dur: 10, text: "Муфель пешінде 900 °C-та күйдірілуде: CO₂ бөлініп, масса кемуде.", start: (M, h) => h.lift(M.refs.mortar?.crucibleLid, 0.03), tick: (M, h, v, p) => { v.p = p; h.glow(M.refs.mortar?.crucible, 0.15 + p * 0.6); } },
      { dur: 4, text: "Суытылып өлшенді: 1.1206 г сөндірілмеген әк (CaO).", start: (M, h) => h.glow(M.refs.mortar?.crucible, 0) },
    ],
    readings(M, v) {
      const m = lerp(2.0, 1.1206, v.p || 0);
      return [
        ["Масса", `${f(m, 4)} г`],
        ["Бөлінген CO₂", `${f(2 - m, 4)} г`],
        ["Масса кемуі", `${f(((2 - m) / 2) * 100, 1)} %`],
      ];
    },
    result() {
      return {
        rows: [
          ["Теория", "M(CO₂)/M(CaCO₃) = 44.01 / 100.09 = 44.0 %"],
          ["Тәжірибе", "(2.0000 − 1.1206) / 2.0000 = 44.0 %"],
          ["Алынған CaO", "1.1206 г (теория 1.1206 г)"],
        ],
        conclusion: "Массаның кемуі теориялық мәнге тең — әктас толық айырылды. Сөндірілмеген әк құрылыста және әк суын алуда қолданылады.",
      };
    },
  },
];

/* ============================ 11. ДЬЮАР ЫДЫСЫ ============================ */
const DEWAR = [
  {
    id: "dewar_balloon",
    apparatus: "dewar",
    title: "Шарль заңы: шар сұйық азотта кішірейеді",
    level: "8–10-сынып",
    goal: "Тұрақты қысымда газ көлемі абсолют температураға тура пропорционал екенін көрсету.",
    eq: "V₁ / T₁ = V₂ / T₂",
    setup(M, h) {
      M.dewarOpen = false;
      h.balloon(1);
    },
    steps: [
      { dur: 3, text: "Ауа толтырылған шар: V₁ = 2.00 л, T₁ = 293 K (20 °C)." },
      { dur: 3, text: "Дьюар тығыны ашылды: сұйық азот −196 °C-та қайнап, ақ тұман бөлінуде.", start: (M, h) => { M.dewarOpen = true; h.lift(M.refs.dewar?.dewarStopper, 0.14); } },
      { dur: 9, text: "Шар сұйық азотқа батырылды — ішіндегі ауа суып, шар жиырылуда.", tick: (M, h, v, p) => { v.T = lerp(293, 77, p); h.balloon(v.T / 293); } },
      { dur: 8, text: "Шар шығарылды — бөлме жылуынан ауа қайта кеңейіп, шар бастапқы өлшеміне қайтуда.", tick: (M, h, v, p) => { v.T = lerp(77, 293, p); h.balloon(v.T / 293); } },
      { dur: 2, text: "Тығын жабылды.", start: (M, h) => { M.dewarOpen = false; h.lift(M.refs.dewar?.dewarStopper, 0); } },
    ],
    readings(M, v) {
      const T = v.T || 293;
      return [
        ["Ауа температурасы", `${f(T, 0)} K (${f(T - 273, 0)} °C)`],
        ["Шар көлемі", `${f((2 * T) / 293, 2)} л`],
      ];
    },
    result() {
      return {
        rows: [
          ["V₂ = V₁·T₂ / T₁", "2.00 · 77 / 293 = 0.53 л"],
          ["Көлем кемуі", "≈ 3.8 есе"],
        ],
        conclusion: "Газ көлемі абсолют температураға тура пропорционал (Шарль заңы). Шар жарылмайды — жылыған соң көлемі қайта қалпына келеді.",
      };
    },
  },
  {
    id: "dewar_boil",
    apparatus: "dewar",
    title: "Сұйық азоттың қайнауы және булану жылуы",
    level: "10-сынып",
    goal: "Сұйық азоттың булануына қанша жылу жұмсалатынын есептеу.",
    eq: "N₂(с) → N₂(г);  ΔHбул = 199 Дж/г, tқайн = −196 °C",
    setup(M, h) {
      M.dewarOpen = false;
      h.balloon(0);
    },
    steps: [
      { dur: 3, text: "Таразыдағы ашық стақанға 200 г сұйық азот құйылды." },
      { dur: 3, text: "Тығын ашылды: азот қатты қайнап, ауадағы су буы конденсацияланып ақ тұман түзді.", start: (M, h) => { M.dewarOpen = true; h.lift(M.refs.dewar?.dewarStopper, 0.14); } },
      { dur: 12, text: "Бөлме ауасының жылуымен азот буланып, массасы кемуде (≈4 г/мин).", tick: (M, h, v, p) => (v.lost = 40 * p) },
      { dur: 2, text: "Тығын жабылды.", start: (M, h) => { M.dewarOpen = false; h.lift(M.refs.dewar?.dewarStopper, 0); } },
    ],
    readings(M, v) {
      const lost = v.lost || 0;
      return [
        ["Буланған азот", `${f(lost, 1)} г`],
        ["Жұтылған жылу", `Q = m·ΔH = ${f((lost * 199) / 1000, 2)} кДж`],
        ["Температура", "−196 °C (тұрақты — қайнау)"],
      ];
    },
    result() {
      return {
        rows: [
          ["10 минутта буланды", "40.0 г"],
          ["Жұтылған жылу", "40.0 · 199 = 7.96 кДж"],
          ["Жылу ағыны", "7.96 кДж / 600 с ≈ 13 Вт"],
        ],
        conclusion: "Қайнау кезінде температура тұрақты (−196 °C) — барлық жылу булануға жұмсалады. Дьюардың вакуумды қабырғасы бұл жылу ағынын жүздеген есе азайтады.",
      };
    },
  },
];

/* ============================ 12. АНАЛИТИКАЛЫҚ ТАРАЗЫ ============================ */
const balRun = ({ id, title, level, goal, salt, molar, c, V }) => {
  const m = c * (V / 1000) * molar;
  return {
    id,
    apparatus: "balance",
    title,
    level,
    goal,
    eq: `m = c · V · M = ${c} · ${V / 1000} · ${molar} = ${f(m, 4)} г`,
    setup(M, h) {
      M.balanceMass = 0;
      M.balanceOpen = false;
      h.door(false);
    },
    steps: [
      { dur: 3, text: "Таразы деңгейі тексерілді (көпіршік ортада). Сағат әйнегі табақшаға қойылды." },
      { dur: 2, text: "«TARE» басылды — әйнек массасы шегерілді: 0.0000 г.", start: (M) => (M.balanceMass = 0) },
      { dur: 2, text: "Шыны есік ашылды.", start: (M, h) => { M.balanceOpen = true; h.door(true); } },
      { dur: 10, text: `Шпательмен ${salt} біртіндеп салынуда; мақсатқа жақындағанда — өте аз мөлшермен.`, tick: (M, h, v, p) => { const e = 1 - (1 - p) ** 3; M.balanceMass = m * e; h.crystals(e); } },
      { dur: 4, text: "Есік жабылды — ауа ағыны тоқтап, көрсеткіш тұрақтанды.", start: (M, h) => { M.balanceOpen = false; M.balanceMass = m; h.door(false); } },
      { dur: 3, text: `Өлшенген ${salt} ${V} мл өлшеуіш колбаға ауыстырылып, белгіге дейін сумен толтырылды.` },
    ],
    readings(M) {
      return [
        ["Көрсеткіш", `${f(M.balanceMass, 4)} г`],
        ["Мақсат", `${f(m, 4)} г`],
        ["Есік", M.balanceOpen ? "ашық — көрсеткіш тербеледі" : "жабық — тұрақты"],
      ];
    },
    result() {
      return {
        rows: [
          ["Есептеу", `m = c·V·M = ${c} моль/л · ${V / 1000} л · ${molar} г/моль`],
          ["Өлшенді", `${f(m, 4)} г ${salt}`],
          ["Дайын ерітінді", `${V} мл, c = ${c} моль/л`],
        ],
        conclusion: "Аналитикалық таразы 0.1 мг дәлдікпен өлшейді. Дәл өлшеу үшін есікті жабу, таразыны «TARE» арқылы нөлдеу және затты ыдыспен бірге өлшеу керек.",
      };
    },
  };
};

const BALANCE = [
  balRun({ id: "bal_cuso4", title: "0.05 М CuSO₄ ерітіндісін дайындау (100 мл)", level: "9-сынып", goal: "Берілген концентрациялы ерітінді үшін затты дәл өлшеу.", salt: "CuSO₄·5H₂O", molar: 249.68, c: 0.05, V: 100 }),
  balRun({ id: "bal_nacl", title: "0.1 М NaCl стандарт ерітіндісін дайындау (250 мл)", level: "8-сынып", goal: "Стандарт ерітінді дайындаудың толық тәртібі.", salt: "NaCl", molar: 58.44, c: 0.1, V: 250 }),
];

/* ============================ 13. ЛИБИХ АЙДАУ ============================ */
const LIEBIG = [
  {
    id: "liebig_water",
    apparatus: "liebig",
    title: "Тұзды судан таза су алу (айдау)",
    level: "8-сынып",
    goal: "Ерітіндіден еріткішті айдау арқылы бөліп алу және дистилляттың тазалығын тексеру.",
    eq: "H₂O(с, тұзды) —(100 °C)→ H₂O(бу) → H₂O(с, таза)",
    setup(M, h) {
      M.distillOn = false;
      M.distillProgress = 0;
      M.p.distRate = 0;
      const r = M.refs.distill || {};
      h.color(r.distBoil, "#60a5fa");
      h.color(r.distPure, "#f8fafc");
    },
    steps: [
      { dur: 3, text: "Колбаға 100 мл көгілдір ерітінді (CuSO₄ + NaCl) және қайнату тастары салынды. Тоңазытқышқа су төменнен жоғары жіберілді." },
      { dur: 4, text: "Колбақыздырғыш қосылды: ерітінді қызуда.", start: (M) => (M.distillOn = true), tick: (M, h, v, p) => (v.T = lerp(22, 100, p)) },
      { dur: 12, text: "Термометр 100.0 °C: су буы тоңазытқышта конденсацияланып, қабылдағышқа МӨЛДІР тамшылар ағуда.", tick: (M, h, v, p) => { v.T = 100; M.distillProgress = p; v.V = 60 * p; } },
      { dur: 3, text: "Дистиллятқа AgNO₃ тамыздық — лайлану жоқ: Cl⁻ иондары жоқ, су таза.", start: (M, h, v) => { M.distillOn = false; v.test = true; } },
    ],
    readings(M, v) {
      return [
        ["Бу температурасы", `${f(v.T || 22, 1)} °C`],
        ["Дистиллят", `${f(v.V || 0, 0)} мл`],
        ["Колбадағы ерітінді түсі", (v.V || 0) > 30 ? "қоюланған көк" : "көгілдір"],
        ["AgNO₃ сынағы", v.test ? "лайланбады — таза" : "—"],
      ];
    },
    result() {
      return {
        rows: [
          ["Қайнау температурасы", "100.0 °C (101.3 кПа)"],
          ["Алынған таза су", "60 мл"],
          ["Тазалықты тексеру", "AgNO₃ → лайлану жоқ (Cl⁻ жоқ), түссіз (Cu²⁺ жоқ)"],
        ],
        conclusion: "Тұздар ұшпайды, сондықтан колбада қалды; ал су буланып, таза күйінде конденсацияланды. Дистилденген су осылай алынады.",
      };
    },
  },
  {
    id: "liebig_ethanol",
    apparatus: "liebig",
    title: "Этанол мен суды айдау арқылы бөлу",
    level: "10-сынып",
    goal: "Қайнау температуралары әртүрлі сұйықтарды бөлу (фракциялап айдау).",
    eq: "t(C₂H₅OH) = 78.4 °C,  t(H₂O) = 100 °C",
    setup(M, h) {
      M.distillOn = false;
      M.distillProgress = 0;
      M.p.distRate = 0;
      const r = M.refs.distill || {};
      h.color(r.distBoil, "#fde68a");
      h.color(r.distPure, "#fef9c3");
    },
    steps: [
      { dur: 3, text: "Колбаға 100 мл 40 % этанол ерітіндісі құйылды." },
      { dur: 3, text: "Қыздыру басталды.", start: (M) => (M.distillOn = true), tick: (M, h, v, p) => (v.T = lerp(22, 78.4, p)) },
      { dur: 9, text: "1-фракция: термометр ~78–80 °C-та тұр — негізінен ЭТАНОЛ айдалуда.", tick: (M, h, v, p) => { v.T = lerp(78.4, 82, p); M.distillProgress = p * 0.5; v.V1 = 38 * p; } },
      { dur: 4, text: "Температура тез көтерілді — қабылдағыш ауыстырылды.", tick: (M, h, v, p) => (v.T = lerp(82, 99, p)) },
      { dur: 6, text: "2-фракция: 100 °C — енді СУ айдалуда.", tick: (M, h, v, p) => { v.T = 100; M.distillProgress = 0.5 + p * 0.5; v.V2 = 30 * p; } },
      { dur: 2, text: "Қыздыру тоқтатылды.", start: (M) => (M.distillOn = false) },
    ],
    readings(M, v) {
      return [
        ["Бу температурасы", `${f(v.T || 22, 1)} °C`],
        ["1-фракция (этанол)", `${f(v.V1 || 0, 0)} мл`],
        ["2-фракция (су)", `${f(v.V2 || 0, 0)} мл`],
      ];
    },
    result() {
      return {
        rows: [
          ["1-фракция", "38 мл, 78–82 °C (≈ 90 % этанол)"],
          ["2-фракция", "30 мл, 100 °C (су)"],
          ["Неге 100 % емес", "этанол сумен азеотроп түзеді (95.6 %)"],
        ],
        conclusion: "Қайнау температурасы төмен сұйық бірінші айдалады. Температураның «баспалдақтары» фракцияларды ажыратуға мүмкіндік береді.",
      };
    },
  },
];

export const APPARATUS_EXPERIMENTS = [
  ...KIPP,
  ...HOFFMANN,
  ...SEPARATORY,
  ...BUCHNER,
  ...ROTAVAP,
  ...SOXHLET,
  ...UV,
  ...CENTRIFUGE,
  ...CALORIMETER,
  ...MORTAR,
  ...DEWAR,
  ...BALANCE,
  ...LIEBIG,
];

export const experimentsFor = (apparatusId) => APPARATUS_EXPERIMENTS.filter((e) => e.apparatus === apparatusId);
export const experimentDuration = (e) => e.steps.reduce((a, s) => a + s.dur, 0);
