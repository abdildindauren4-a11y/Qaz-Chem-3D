/* ------------------------------------------------------------------------------------------------
 * 13 аспаптың нақты дайын тәжірибелері — екі режимде жүреді:
 *   «Өзім істеймін» — әр қадам оқушының 3D-дегі әрекетін күтеді (шүмекті басу, басып тұру, шайқау,
 *                     өзі тоқтату). Нәтиже оқушының істегеніне байланысты: газды қанша жинады,
 *                     затты қанша салды, қабылдағышты қашан ауыстырды т.б. Қателер ескертіледі.
 *   «Көрсетілім»    — сол қадамдар өзі жүреді.
 *
 * Қадам: { dur, text, do, start, tick, finish }
 *   do = { type: "click" | "until" | "hold" | "shake", target: /3D бөлік/, hint, end, free, max, auto }
 *   tick(M, h, v, p, dt): p — қадамның үлесі (until/hold-та 1-ден асуы мүмкін), dt — уақыт баламасы (с)
 * M — аспаптар механикасы (liveApparatusMechanics.js), h — көмекші функциялар (apparatusRunner.js),
 * v — осы жүрістің айнымалылары; v.P — оқушы қойған параметрлер, v.manual — «Өзім істеймін».
 * ------------------------------------------------------------------------------------------------ */

const F = 96485; // Фарадей тұрақтысы, Кл/моль
const VM = 24.45; // газдың молярлық көлемі (25 °C, 1 атм), л/моль
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, p) => a + (b - a) * clamp01(p);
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

/* 3D-де басылатын бөліктер (бөлмедегі де, үстелдегі де модельдердің мештері) */
const T = {
  kippValve: /Gas_ValveHandle|Gas_Stopcock|Gas_SideArm/,
  kippBody: /Kipps_|Granule_/,
  hoffPsu: /DC_PowerSupply|PSU_LCD/,
  hoffTap: /Tap_Anode|Tap_Cathode|Stopper_Anode|Stopper_Cathode|GasTube_/,
  sepBody: /SepFunnel_Body|Phase_Upper|Phase_Lower|Sep_TopStopper|Sep_StopperGrip/,
  sepCock: /Sep_Stopcock/,
  buchFunnel: /Buchner_PorcelainFunnel|PbI2_FilterCake|Filter_Paper|Perforated_Plate/,
  buchVac: /Vacuum_Hose|Vacuum_SideBarb|Vacuum_Flask|Neoprene_Adapter/,
  rotaMotor: /Motor_DriveHead|Rotavap_LCD|Rotavap_Base|Lift_Column/,
  soxMantle: /Sox_Mantle|Sox_Base|Sox_BoilingFlask|Sox_ExtractBoiling/,
  soxThimble: /Cellulose_Thimble|Botanical_Sample|Sox_Chamber/,
  uvCuv: /Quartz_Cuvette|Cuvette_Sol|Cuvette_Carriage|Sample_ChamberWell/,
  uvLcd: /Spectro_LCD|Spectro_DisplayTower|Spectro_Base/,
  centLid: /Safety_DomeLid/,
  centConsole: /Centrifuge_Console|Centrifuge_LCD|Centrifuge_Chassis/,
  calLid: /Calorimeter_InsulatedLid|Calorimeter_OuterJacket|Calorimeter_WaterBath|Calorimeter_InnerCopperCup/,
  calStir: /Stirrer_/,
  calIgn: /Ignition_Post|Calorimeter_LCD|Thermometer_Head|Temp_SensorProbe/,
  mortar: /Porcelain_Mortar|Porcelain_Pestle|CuSO4_PowderBed/,
  crucible: /Porcelain_Crucible|Crucible_Lid|Tripod_|Pipeclay_/,
  tongs: /Crucible_Tongs|Evaporating_Dish/,
  dewarStop: /Insulated_Stopper|Neck_Collar|Canister_Stem/,
  balloon: /Exp_Balloon/,
  balTare: /Balance_FrontConsole|Balance_LCD/,
  balDoor: /Shield_Right|Shield_Left|Shield_Top|Shield_Front/,
  balPan: /Watch_Glass|Weighing_Pan|Weighing_Ring|Crystal_/,
  lieHeat: /Heating_Mantle|Dist_HeatingMantle|Boiling_RBF|Dist_BoilingFlask|Dist_BoilingLiquid|Boiling_Liquid/,
  lieRec: /Receiving_Flask|Dist_ReceivingFlask|Distillate_Pure|Dist_Distillate/,
};
const click = (target, hint) => ({ type: "click", target, hint });
const until = (target, hint, max = 3, auto = 1) => ({ type: "until", target, hint, max, auto });

/* ============================ 1. КИПП АППАРАТЫ ============================ */
const kippOpen = (M, h, open) => {
  M.kippOpen = open;
  h.rotate(M.refs.kipp?.kippValve, "y", open ? Math.PI / 2 : 0);
};
const kippGas = ({ id, title, level, goal, eq, solid, solidColor, gasColor, molarSolid, gasName, rateMl, testHint, testOf, conclusion }) => ({
  id,
  apparatus: "kipp",
  title,
  level,
  goal,
  eq,
  params: [{ key: "c", label: "HCl концентрациясы", min: 5, max: 30, step: 1, def: 20, unit: "%", live: true }],
  chart: { x: "t, с", y: `V(${gasName}), мл`, sample: (M, v) => [Math.round(v.t * 10) / 10, Math.round(v.V * 10) / 10] },
  setup(M, h, v) {
    M.kippOpen = false;
    v.V = 0;
    v.t = 0;
    h.colorAll(/Granule_/, solidColor);
    const bub = M.refs.kipp?.bubbles;
    if (bub) bub.children.forEach((b) => b.material?.color?.set(gasColor));
  },
  steps: [
    { dur: 4, text: `Ортаңғы шарда ${solid}, жоғарғы воронкада HCl ерітіндісі. Шүмек жабық — реакция жүрмейді.` },
    {
      dur: 3,
      text: "Газ шүмегі ашылды: қышқыл төменгі шар арқылы көтеріліп, қатты затқа жетті — көпіршіктер.",
      do: click(T.kippValve, "Газ шүмегін басып ашыңыз"),
      start: (M, h) => kippOpen(M, h, true),
    },
    {
      dur: 10,
      text: (v) => `${gasName} цилиндрге жиналуда (сумен ығыстыру): ${f(v.V, 0)} мл.`,
      do: until(T.kippValve, "Қажетті көлем жиналғанда шүмекті қайта басып жабыңыз (немесе «Дайын»)", 4),
      tick: (M, h, v, p, dt) => {
        // реакция жылдамдығы қышқыл концентрациясына тура пропорционал
        v.V += rateMl * (v.P.c / 20) * dt;
        v.t += dt;
        if (v.P.c < 8) h.warn(v, "Қышқыл тым сұйылтылған — газ өте баяу бөлінеді.");
      },
    },
    {
      dur: 4,
      text: "Шүмек жабылды: газ қысымы қышқылды жоғарғы воронкаға ығыстырды — реакция ӨЗДІГІНЕН тоқтады.",
      start: (M, h) => kippOpen(M, h, false),
    },
    {
      dur: 4,
      text: (v) => testOf(v.V).text,
      do: click(T.kippBody, testHint),
      start: (M, h, v) => {
        v.tested = true;
        if (testOf(v.V).warn) h.warn(v, testOf(v.V).warn);
      },
    },
  ],
  readings(M, v) {
    const n = v.V / 1000 / VM;
    return [
      ["Шүмек", M.kippOpen ? "ашық" : "жабық"],
      ["c(HCl)", `${v.P.c} %`],
      [`V(${gasName})`, `${f(v.V, 1)} мл`],
      [`n(${gasName})`, `${f(n * 1000, 3)} ммоль`],
      [`Жұмсалған ${solid}`, `${f(n * molarSolid * 1000, 1)} мг`],
      ["Сынақ", v.tested ? testOf(v.V).short : "—"],
    ];
  },
  result(v) {
    const n = v.V / 1000 / VM;
    return {
      rows: [
        [`Жиналған ${gasName}`, `${f(v.V, 1)} мл`],
        ["Зат мөлшері", `n = V / Vm = ${f(v.V, 1)} мл / 24.45 л/моль = ${f(n * 1000, 3)} ммоль`],
        [`Әрекеттескен ${solid}`, `m = n · M = ${f(n * 1000, 3)} ммоль · ${molarSolid} = ${f(n * molarSolid * 1000, 1)} мг`],
        ["Сынақ", testOf(v.V).short],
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
    testHint: "Сынауықты аузын төмен қаратып, шырпыға жақындату үшін аппаратты басыңыз",
    testOf: (V) =>
      V < 25
        ? { short: "қатты «шаңқ» — ауа араласқан", text: "Қатты «шаңқ» дыбысы шықты: алғашқы газда ауа көп болды (қопарылғыш қоспа).", warn: "Газ аз жиналды: алғашқы порциялардағы ауа ығыстырылмай қалды — сутек таза емес." }
        : { short: "ақырын «пыс» — сутек таза", text: "Ақырын «пыс» дыбысы — сутек таза, ауа толық ығыстырылған." },
    conclusion: "Мырыш сутекті тұз қышқылынан ығыстырады. Алғашқы газ ауамен араласқан, сондықтан сутекті біраз уақыт жинап, тазалығын тексерген соң ғана тұтатады.",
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
    testHint: "Газды әк суы арқылы өткізу үшін аппаратты басыңыз",
    testOf: (V) =>
      V > 150
        ? { short: "алдымен лайланды, сосын қайта мөлдірленді", text: "Әк суы алдымен лайланды, бірақ артық CO₂-ден қайта мөлдір болды: CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂.", warn: "CO₂ тым көп өткізілді — тұнба еритін гидрокарбонатқа айналды." }
        : { short: "әк суы лайланды (CaCO₃↓)", text: "Мөлдір әк суы ақ түсті лайланды — бұл CO₂." },
    conclusion: "Мәрмәр қышқылмен әрекеттесіп CO₂ бөледі. Әк суының лайлануы — көмірқышқыл газына сапалық реакция; артық CO₂ тұнбаны қайта ерітеді.",
  }),
  {
    id: "kipp_principle",
    apparatus: "kipp",
    title: "Кипп принципі: газ қысымы реакцияны қалай тоқтатады",
    level: "9-сынып",
    goal: "Шүмекті өзіңіз ашып-жауып, қышқыл деңгейі мен реакцияның қалай өзгеретінін бақылау.",
    eq: "Zn + 2HCl → ZnCl₂ + H₂↑",
    chart: { x: "t, с", y: "Қышқыл деңгейі, %", sample: (M) => Math.round((M.kippLevel || 0) * 100) },
    setup(M, h, v) {
      M.kippOpen = false;
      v.cycles = 0;
      h.colorAll(/Granule_/, "#a1a1aa");
    },
    steps: [
      { dur: 4, text: "Шүмек жабық: ортаңғы шардағы газ қысымы қышқылды төмен ұстап тұр, мырыш құрғақ." },
      { dur: 5, text: "Шүмек ашылды → газ шықты → қышқыл көтеріліп мырышқа жетті → көпіршіктер.", do: click(T.kippValve, "Шүмекті ашыңыз"), start: (M, h) => kippOpen(M, h, true) },
      { dur: 5, text: "Шүмек жабылды → H₂ жиналып қысым артты → қышқыл жоғарыға ығысты → реакция тоқтады.", do: click(T.kippValve, "Енді шүмекті жабыңыз — қышқылды бақылаңыз"), start: (M, h, v) => { kippOpen(M, h, false); v.cycles++; } },
      { dur: 5, text: "Қайта ашылды → реакция қайта басталды. Аппарат «газ краны» сияқты жұмыс істейді.", do: click(T.kippValve, "Тағы ашыңыз"), start: (M, h) => kippOpen(M, h, true) },
      { dur: 3, text: "Тәжірибе аяқталды, шүмек жабылды.", do: click(T.kippValve, "Соңында шүмекті жабыңыз"), start: (M, h, v) => { kippOpen(M, h, false); v.cycles++; } },
    ],
    readings(M, v) {
      const lvl = M.kippLevel || 0;
      return [
        ["Шүмек", M.kippOpen ? "ашық" : "жабық"],
        ["Қышқыл мырышқа жетті ме", lvl > 0.35 ? "иә — реакция жүріп жатыр" : "жоқ — реакция тоқтаған"],
        ["Ортаңғы шардағы артық қысым", `${f(lerp(18, 0.5, lvl), 1)} кПа`],
        ["Ашып-жабу циклі", `${v.cycles}`],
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
const HOFF_SPEED = 600 / 14; // 14 секунд = 10 минут
const hoffRun = ({ id, title, level, goal, eq, defU, ud, anodeGas, anodeRatio, anodeColor, cathodeColor, note, testText, conclusion }) => {
  const current = (U) => Math.max(0, (U - ud) / 25.5); // Ом заңы: электролит кедергісі ≈ 25.5 Ом
  return {
    id,
    apparatus: "hoffmann",
    title,
    level,
    goal,
    eq,
    params: [{ key: "U", label: "Ток көзінің кернеуі", min: 2, max: 14, step: 0.5, def: defU, unit: "В", live: true }],
    chart: { x: "t, мин", y: "V(H₂), мл", sample: (M, v) => [Math.round((v.t / 60) * 100) / 100, Math.round(Math.min(50, (v.q / F / 2) * VM * 1000) * 10) / 10] },
    setup(M, h, v) {
      M.hoffmannOn = false;
      M.hoffmannProgress = 0;
      v.t = 0;
      v.q = 0;
      Object.assign(M.p, { hoffRate: 0, hoffVolt: defU, hoffFullMl: 50, hoffAnodeRatio: anodeRatio, hoffAnodeGas: anodeGas === "Cl₂" ? "Cl2" : "O2" });
      h.color(M.refs.hoffmann?.hoffO2, anodeColor);
      h.color(M.refs.hoffmann?.hoffH2, cathodeColor);
    },
    onParam(M, h, v, key, val) {
      if (key === "U") M.p.hoffVolt = val;
    },
    steps: [
      { dur: 4, text: `Аспап электролитпен толтырылды (${note}), шүмектер жабық, түтіктерде ауа жоқ.` },
      {
        dur: 2,
        text: (v) => `Ток көзі қосылды: U = ${v.P.U} В, I = ${f(current(v.P.U), 2)} А.`,
        do: click(T.hoffPsu, "Ток көзін (қара блок) басып қосыңыз"),
        start: (M) => (M.hoffmannOn = true),
      },
      {
        dur: 14,
        text: (v) => `Электролиз жүріп жатыр (×${Math.round(HOFF_SPEED)} жылдамдатылған): ${f(v.t / 60, 1)} мин өтті.`,
        do: until(T.hoffPsu, "Газ жеткілікті жиналғанда ток көзін басып өшіріңіз (немесе «Дайын»)", 2.2),
        tick: (M, h, v, p, dt) => {
          const I = current(v.P.U);
          if (I <= 0) h.warn(v, `Кернеу ыдырау кернеуінен (≈${ud} В) төмен — газ бөлінбейді.`);
          v.t += dt * HOFF_SPEED;
          v.q += I * dt * HOFF_SPEED;
          const vH2 = (v.q / F / 2) * VM * 1000;
          M.hoffmannProgress = Math.min(1, vH2 / 50);
          if (vH2 >= 50) h.warn(v, "Катод түтігі газға толды — электролизді тоқтату керек.");
        },
      },
      { dur: 3, text: "Ток көзі өшірілді. Газ көлемдерін түтіктердің шкаласы бойынша оқимыз.", start: (M) => (M.hoffmannOn = false) },
      { dur: 4, text: testText, do: click(T.hoffTap, "Түтіктің шүмегін ашып, газды сынаңыз (шүмекті басыңыз)") },
    ],
    readings(M, v) {
      const V1 = Math.min(50, (v.q / F / 2) * VM * 1000);
      return [
        ["Кернеу / ток", `${v.P.U} В · ${f(current(v.P.U), 2)} А`],
        ["Уақыт", `${f(v.t / 60, 1)} мин`],
        ["Заряд Q = I·t", `${f(v.q, 0)} Кл`],
        ["V(H₂), катод", `${f(V1, 1)} мл`],
        [`V(${anodeGas}), анод`, `${f(V1 * anodeRatio, 1)} мл`],
      ];
    },
    result(v) {
      const nE = v.q / F;
      const vH2 = Math.min(50, (nE / 2) * VM * 1000);
      return {
        rows: [
          ["Электрон мөлшері", `n(e⁻) = Q / F = ${f(v.q, 0)} / 96485 = ${f(nE * 1000, 2)} ммоль`],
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
    defU: 12,
    ud: 1.8,
    anodeGas: "O₂",
    anodeRatio: 0.5,
    anodeColor: "#e0f2fe",
    cathodeColor: "#e0f2fe",
    note: "аздап H₂SO₄ қосылған су — ток өткізгіштігі үшін",
    testText: "Катод газы шырпыдан «пыс» етіп жанды (H₂), анод газы шоқтанған шыбықты қайта жандырды (O₂).",
    conclusion: "Катодта жиналған сутектің көлемі оттектен 2 есе көп. Демек су молекуласында H : O = 2 : 1. Бөлінген газ мөлшері зарядқа (I·t) тура пропорционал — Фарадей заңы.",
  }),
  hoffRun({
    id: "hoff_voltage",
    title: "Кернеу мен ток күшінің әсері (Фарадей заңы)",
    level: "9-сынып",
    goal: "Кернеуді өзгертіп, ток күші мен бөлінетін газ мөлшерінің байланысын табу.",
    eq: "m = M·I·t / (z·F)",
    defU: 6,
    ud: 1.8,
    anodeGas: "O₂",
    anodeRatio: 0.5,
    anodeColor: "#e0f2fe",
    cathodeColor: "#e0f2fe",
    note: "сұйылтылған H₂SO₄",
    testText: "Газдар шүмек арқылы шығарылды. Кернеуді өзгертіп, тәжірибені қайталап салыстырыңыз.",
    conclusion: "Кернеу артқанда ток күші артады (I = (U − 1.8 В)/R), ал бірдей уақытта бөлінген газ көлемі ток күшіне тура пропорционал — Фарадей заңы.",
  }),
  hoffRun({
    id: "hoff_brine",
    title: "Ас тұзы ерітіндісін электролиздеу: H₂, Cl₂ және NaOH",
    level: "9–10-сынып",
    goal: "NaCl ерітіндісінің электролизінде анодта хлор, катодта сутек бөлінетінін, катод маңында сілті түзілетінін көру.",
    eq: "2NaCl + 2H₂O → H₂↑ + Cl₂↑ + 2NaOH",
    defU: 12,
    ud: 2.2,
    anodeGas: "Cl₂",
    anodeRatio: 0.82,
    anodeColor: "#d9f99d",
    cathodeColor: "#fbcfe8",
    note: "қаныққан NaCl ерітіндісі + фенолфталеин",
    testText: "Анод газы ылғал крахмал-иодид қағазын көгертті (Cl₂). Катод маңы таңқурай түсті (NaOH).",
    conclusion: "Катод маңы таңқурай түске боялды — NaOH түзілді. Анодта сарғыш-жасыл Cl₂ жиналды; ол суда біраз ерігендіктен көлемі сутектен аз (теория бойынша 1 : 1).",
  }),
];

/* ============================ 3. БӨЛГІШ ВОРОНКА ============================ */
const sepRun = ({ id, title, level, goal, eq, orgName, orgDensity, orgOnTop, K, vAq, defOrg, before, after, conclusion, solute }) => {
  const Eof = (vOrg) => (K * vOrg) / (K * vOrg + vAq);
  const setColors = (M, h, s) => {
    const r = M.refs.sepFunnel || {};
    h.mix(r.sepUpper, orgOnTop ? before.org : before.aq, orgOnTop ? after.org : after.aq, s);
    h.mix(r.sepLower, orgOnTop ? before.aq : before.org, orgOnTop ? after.aq : after.org, s);
  };
  const eff = (v) => (Eof(v.P.vOrg) * (1 - Math.exp(-3 * Math.min(1, v.s || 0)))) / (1 - Math.exp(-3));
  return {
    id,
    apparatus: "sep_funnel",
    title,
    level,
    goal,
    eq,
    params: [{ key: "vOrg", label: `${orgName} көлемі`, min: 10, max: 50, step: 5, def: defOrg, unit: "мл" }],
    chart: id==="sep_oil" ? null : { x: "Шайқалу, %", y: `${solute} орг. фазада, %`, sortX: true, sample: (M, v) => [Math.round(Math.min(1, v.s || 0) * 100), Math.round(eff(v) * 1000) / 10] },
    setup(M, h, v) {
      M.sepShaken = false;
      M.sepOpen = false;
      M.sepDrained = 0;
      v.s = 0;
      v.drain = 0;
      setColors(M, h, 0);
      h.color(M.refs.sepFunnel?.sepOut, orgOnTop ? before.aq : after.org);
    },
    steps: [
      { dur: 4, text: (v) => `Воронкаға ${vAq} мл ${id==="sep_oil"?"су":solute+" ерітіндісі"} мен ${v.P.vOrg} мл ${orgName} (ρ = ${orgDensity} г/мл) құйылды. Екі сұйық араласпайды.` },
      {
        dur: 5,
        text: (v) => id==="sep_oil"?"Шайқағанда май ұсақ тамшыларға бөлінеді. Тыныштықта май мен су қайта қабаттанады.":`Шайқау: ${solute} органикалық қабатқа өтуде (${f(eff(v) * 100, 0)} %).`,
        do: { type: "shake", target: T.sepBody, hint: "Воронканы ұстап, оңға-солға жылдам сүйреп шайқаңыз", max: 1.5 },
        tick: (M, h, v, p) => {
          v.s = Math.min(1.5, p);
          setColors(M, h, Math.min(1, v.s));
          if (v.manual && v.shakeDx) h.tilt(M.refs.sepFunnel?.sepBody, v.shakeDx);
          if (!v.manual) h.tilt(M.refs.sepFunnel?.sepBody, Math.sin(p * 30) * 10);
        },
        finish: (M, h, v) => {
          h.tilt(M.refs.sepFunnel?.sepBody, 0);
          if (id!=="sep_oil" && v.s < 0.6) h.warn(v, "Аз шайқалды — зат органикалық қабатқа толық өтпеді.");
        },
      },
      { dur: 4, text: `Тұндыру: ${orgOnTop ? `жеңіл ${orgName} ҮСТІНДЕ` : `ауыр ${orgName} АСТЫНДА`} жиналды, шекара анық көрінеді.` },
      {
        dur: 6,
        text: (v) => `Төменгі қабат ағуда: ${f(v.drain * 100, 0)} %.`,
        do: { type: "hold", target: T.sepCock, free: true, max: 1.4, hint: "Шүмекті басып тұрыңыз — төменгі қабат ағады. Шекара шүмекке жеткенде жіберіңіз!" },
        start: (M, h) => h.rotate(M.refs.sepFunnel?.sepHandle, "z", Math.PI / 2),
        tick: (M, h, v, p) => {
          v.drain = p;
          M.sepDrained = Math.min(1, p);
        },
        finish: (M, h, v) => {
          h.rotate(M.refs.sepFunnel?.sepHandle, "z", 0);
          if (v.drain < 0.9) h.warn(v, "Шүмек ерте жабылды — төменгі қабаттың біразы воронкада қалды.");
          if (v.drain > 1.06) h.warn(v, "Шүмек кеш жабылды — үстіңгі қабат та ағып кетіп, бөлінген фазаны ластады.");
        },
      },
      { dur: 2, text: "Шүмек жабылды. Қабаттар бөлінді." },
    ],
    readings(M, v) {
      return [
        ["Үстіңгі қабат", orgOnTop ? orgName : "су"],
        ["Астыңғы қабат", orgOnTop ? "су" : orgName],
        ["Шайқалу", `${f(Math.min(1, v.s) * 100, 0)} %`],
        id==="sep_oil"?["Май көлемі",v.P.vOrg+" мл"]:[`${solute} органикалық фазада`, `${f(eff(v) * 100, 1)} %`],
        ["Ағызылған", `${f(v.drain * 100, 0)} %`],
      ];
    },
    result(v) {
      const E = Eof(v.P.vOrg);
      const E2 = 1 - (1 - E) * (1 - E);
      const purity = v.drain > 1.06 ? "ластанған (екінші қабат араласты)" : v.drain < 0.9 ? `${f(v.drain * 100, 0)} % ғана бөлінді` : "таза бөлінді";
      return {
        rows: id==="sep_oil"?[["Су",vAq+" мл"],["Май",v.P.vOrg+" мл"],["Төменгі қабат",purity]]:[
          ["Бөліну коэффициенті", `K = c(орг) / c(су) ≈ ${K}`],
          ["Бір экстракция (толық шайқалса)", `E = K·V(орг) / (K·V(орг) + V(су)) = ${f(E * 100, 1)} %`],
          ["Сіздің нәтижеңіз", `${f(eff(v) * 100, 1)} % (шайқалу ${f(Math.min(1, v.s) * 100, 0)} %)`],
          ["Екі рет экстракцияласа", `${f(E2 * 100, 1)} %`],
          ["Ағызылған қабат", purity],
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
    defOrg: 20,
    solute: "иод",
    before: { aq: "#b45309", org: "#f1f5f9" },
    after: { aq: "#fef3c7", org: "#7e22ce" },
    conclusion: "Иод органикалық еріткіште суға қарағанда ~85 есе жақсы ериді. Шайқағанда ол CCl₄ қабатына өтіп, күлгін түс берді. CCl₄ ауыр болғандықтан астыңғы қабатта жиналды.",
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
    defOrg: 25,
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
    defOrg: 50,
    solute: "май",
    before: { aq: "#e0f2fe", org: "#facc15" },
    after: { aq: "#e0f2fe", org: "#eab308" },
    conclusion: "Май судан жеңіл әрі онда ерімейді — үстіңгі сары қабат. Төменгі су ағызылып, май воронкада қалды. Шүмекті дәл шекарада жабу маңызды.",
  }),
];

/* ============================ 4. БЮХНЕР СҮЗГІСІ ============================ */
const buchRun = ({ id, title, level, goal, eq, cake, filtrate, cV, cM, molar, coef = 1, dryMass, product, conclusion }) => {
  const n = (cV / 1000) * cM * coef;
  const mTh = n * molar;
  const massOf = (v) => dryMass * (1 + 0.4 * Math.max(0, 1 - (v.dry || 0))); // кептірілмесе — судың есебінен ауыр
  return {
    id,
    apparatus: "buchner",
    title,
    level,
    goal,
    eq,
    chart: { x: "t, с", y: "Фильтрат, мл", sample: (M) => Math.round(Math.min(1, M.buchnerProgress || 0) * cV * 2) },
    setup(M, h, v) {
      M.buchnerOn = false;
      M.buchnerProgress = 0;
      M.p.buchRate = 0;
      v.dry = 0;
      const r = M.refs.buchner || {};
      h.color(r.buchCake, cake);
      h.color(r.buchFiltrate, filtrate);
    },
    steps: [
      { dur: 4, text: "Бюхнер воронкасына сүзгі қағаз салынып, сумен ылғалдандырылды; Бунзен колбасы вакуум сорғышқа жалғанды." },
      { dur: 2, text: "Вакуум қосылды — сүзгі қағаз воронкаға тығыз жабысты.", do: click(T.buchVac, "Вакуум түтігін басып сорғышты қосыңыз"), start: (M) => (M.buchnerOn = true) },
      {
        dur: 5,
        text: `Тұнба түзілді: ${eq}. Суспензия шыны таяқша бойымен құйылды — сұйықтық тез сорылуда.`,
        do: click(T.buchFunnel, "Суспензияны құю үшін воронканы басыңыз"),
        tick: (M, h, v, p) => (M.buchnerProgress = p * 0.7),
      },
      { dur: 3, text: "Тұнба аз мөлшер салқын сумен жуылды (бөгде иондарды кетіру үшін).", do: click(T.buchFunnel, "Тұнбаны жуу үшін воронканы қайта басыңыз") },
      {
        dur: 6,
        text: (v) => `Вакуум тұнбаны кептіруде: ${f(Math.min(1, v.dry) * 100, 0)} %.`,
        do: until(T.buchVac, "Тұнба құрғағанда вакуумды басып ажыратыңыз", 2.5),
        tick: (M, h, v, p) => {
          v.dry = p;
          M.buchnerProgress = 0.7 + Math.min(1, p) * 0.3;
        },
        finish: (M, h, v) => {
          M.buchnerOn = false;
          if (v.dry < 0.8) h.warn(v, "Вакуум ерте ажыратылды — тұнба дымқыл, масса судың есебінен артық шығады.");
        },
      },
      { dur: 3, text: (v) => `Тұнба сағат әйнегіне ауыстырылып, өлшенді: ${f(massOf(v), 3)} г.`, start: (M, h, v) => (v.weighed = true) },
    ],
    readings(M, v) {
      return [
        ["Вакуум", M.buchnerOn ? "қосулы (~20 кПа)" : "өшірулі"],
        ["Фильтрат", `${f(Math.min(1, M.buchnerProgress) * cV * 2, 0)} мл`],
        ["Тұнбаның құрғақтығы", `${f(Math.min(1, v.dry) * 100, 0)} %`],
        ["Тұнба массасы", v.weighed ? `${f(massOf(v), 3)} г` : "өлшенбеді"],
      ];
    },
    result(v) {
      const m = massOf(v);
      return {
        rows: [
          ["Теориялық", `n = c·V = ${f(n * 1000, 2)} ммоль → m = ${f(mTh, 3)} г ${product}`],
          ["Іс жүзінде", `${f(m, 3)} г`],
          ["Шығым", `η = ${f(m, 3)} / ${f(mTh, 3)} · 100 = ${f((m / mTh) * 100, 1)} %`],
        ],
        conclusion: m > mTh ? "Шығым 100 %-дан асты — бұл тұнба толық кептірілмегенін көрсетеді (құрамында су бар). Вакуумда ұзағырақ кептіру керек." : conclusion,
      };
    },
  };
};

const BUCHNER = [
  buchRun({ id: "buch_pbi2", title: "Қорғасын(II) иодидінің сары тұнбасын сүзу", level: "9-сынып", goal: "Тұнбаны вакуумда тез бөліп алып, өнімнің шығымын есептеу.", eq: "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃", cake: "#facc15", filtrate: "#f8fafc", cV: 50, cM: 0.1, molar: 461.0, dryMass: 2.19, product: "PbI₂", conclusion: "Вакуум сүзуді бірнеше есе жылдамдатады. Шығымның 100 %-дан аз болуы тұнбаның біраз бөлігі сүзгіде және ыдыста қалуымен байланысты." }),
  buchRun({ id: "buch_baso4", title: "Барий сульфатын гравиметриялық анықтау", level: "10-сынып", goal: "Сульфат иондарын BaSO₄ тұнбасы түрінде бөліп, массасы бойынша талдау.", eq: "BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl", cake: "#ffffff", filtrate: "#f8fafc", cV: 25, cM: 0.2, molar: 233.39, dryMass: 1.152, product: "BaSO₄", conclusion: "BaSO₄ іс жүзінде ерімейді, сондықтан шығым жоғары (≈99 %). Бұл әдіс сульфаттардың мөлшерін анықтауда қолданылады." }),
  buchRun({ id: "buch_cuoh2", title: "Мыс(II) гидроксидінің көк тұнбасын бөлу", level: "8-сынып", goal: "Ерімейтін негізді алып, сүзу арқылы бөлу.", eq: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄", cake: "#38bdf8", filtrate: "#f8fafc", cV: 20, cM: 0.5, molar: 97.56, dryMass: 0.94, product: "Cu(OH)₂", conclusion: "Көк іркілдек тұнба сүзгіде қалды, фильтрат түссіз — барлық Cu²⁺ иондары тұнбаға өтті." }),
];

/* ============================ 5. РОТАВАПОР ============================ */
// psat — еріткіштің 40 °C-тағы қаныққан бу қысымы (мбар): осыдан төмен қысымда 40 °C-та қайнайды
const rotaRun = ({ id, solvent, bp, psat, color, level, conclusionExtra }) => ({
  id,
  apparatus: "rotavap",
  title: `${solvent} буландыру: вакуумды өзіңіз таңдаңыз`,
  level,
  goal: "Вакуумда еріткіштің қайнау температурасы төмендейтінін пайдаланып, оны жұмсақ жағдайда (бу 40 °C) буландыру.",
  eq: `${solvent}: t(қайнау) = ${bp} °C (1013 мбар);  p°(40 °C) = ${psat} мбар`,
  params: [{ key: "P", label: "Вакуум қысымы", min: 20, max: 1013, step: 1, def: 1013, unit: "мбар", live: true }],
  chart: { x: "t, с", y: `Буланған ${solvent.toLowerCase()}, мл`, sample: (M, v) => Math.round(v.evap) },
  setup(M, h, v) {
    M.rotavapOn = false;
    M.rotavapProgress = 0;
    v.evap = 0;
    v.minP = 1013;
    Object.assign(M.p, { rotaRate: 0, rotaRpm: 150, rotaBath: 60, rotaMbar: v.P.P });
    h.color(M.refs.rotavap?.rotaSolvent, color);
  },
  onParam(M, h, v, key, val) {
    if (key === "P") M.p.rotaMbar = val;
  },
  steps: [
    { dur: 3, text: `Колбаға 100 мл ${solvent} ерітіндісі құйылды, су моншасы 60 °C. Қалыпты қысымда ол ${bp} °C-та қайнайды.` },
    { dur: 3, text: "Колба айналуда (150 айн/мин) — жұқа қабық пайда болып, булану беті ұлғайды.", do: click(T.rotaMotor, "Мотор блогын басып, колбаны айналдырыңыз"), start: (M) => (M.rotavapOn = true) },
    {
      dur: 10,
      text: (v) => (v.P.P < psat ? `Қайнап жатыр! Конденсат қабылдағышқа тамуда: ${f(v.evap, 0)} мл.` : `P = ${v.P.P} мбар — әлі қайнамайды (керек: < ${psat} мбар).`),
      do: until(T.rotaMotor, `Қысымды (сырғытпа) ${psat} мбар-дан төмендетіңіз. Еріткіш буланып біткенде моторды басып тоқтатыңыз`, 8),
      tick: (M, h, v, p, dt) => {
        if (!v.manual) v.P.P = Math.round(lerp(1013, psat * 0.92, p * 3)); // көрсетілімде қысым өзі түседі
        M.p.rotaMbar = v.P.P;
        v.minP = Math.min(v.minP, v.P.P);
        const rate = clamp01((psat - v.P.P) / (0.08 * psat)) * 1.2;
        v.evap = Math.min(96, v.evap + rate * 9.6 * dt * (v.manual ? 1 : 1.4));
        M.rotavapProgress = v.evap / 96;
        if (v.P.P < psat * 0.55) {
          h.warn(v, "Қысым тым төмен — ерітінді бұрқылдап шашырады (bumping), өнім қабылдағышқа ұшып кетеді.");
          v.bump = true;
        }
      },
      finish: (M, h, v) => {
        if (v.evap < 90) h.warn(v, `Еріткіш толық буланбады (${f(v.evap, 0)} мл ғана).`);
      },
    },
    { dur: 3, text: "Вакуум ажыратылды, айналу тоқтады.", start: (M, h, v) => { M.rotavapOn = false; M.p.rotaMbar = 1013; v.P.P = 1013; } },
  ],
  readings(M, v) {
    return [
      ["Қысым", `${v.P.P} мбар`],
      [`p°(${solvent}, 40 °C)`, `${psat} мбар`],
      ["Күйі", M.rotavapOn ? (v.P.P < psat ? "қайнап жатыр" : "қайнамайды") : "тоқтаған"],
      [`Буланған ${solvent}`, `${f(v.evap, 0)} мл`],
    ];
  },
  result(v) {
    return {
      rows: [
        [`${solvent}: 1013 мбар`, `t(қайнау) = ${bp} °C`],
        ["Сіз қойған ең төмен қысым", `${v.minP} мбар (40 °C-та қайнау үшін < ${psat} мбар)`],
        ["Қайтарылған еріткіш", `${f(v.evap, 0)} мл${v.bump ? " (шашырау болды — дистиллят ластанған)" : ""}`],
      ],
      conclusion: `Қысым азайған сайын қайнау температурасы төмендейді: қысым ${psat} мбар-дан төмен болғанда ғана ${solvent} 40 °C-та қайнайды. ${conclusionExtra}`,
    };
  },
});

const ROTAVAP = [
  rotaRun({ id: "rota_ethanol", solvent: "Этанол", bp: 78, psat: 179, color: "#fef3c7", level: "10-сынып", conclusionExtra: "Этанолды 78 °C орнына 40 °C-та айдап, жылуға сезімтал затты бұзбай сақтадық." }),
  rotaRun({ id: "rota_acetone", solvent: "Ацетон", bp: 56, psat: 563, color: "#f8fafc", level: "10-сынып", conclusionExtra: "Ацетонның қайнау температурасы төмен, сондықтан оған аз вакуум жеткілікті." }),
  rotaRun({ id: "rota_water", solvent: "Су", bp: 100, psat: 74, color: "#bae6fd", level: "9-сынып", conclusionExtra: "Суды 40 °C-та қайнату үшін қысымды шамамен 14 есе азайту керек." }),
];

/* ============================ 6. СОКСЛЕТ ============================ */
const soxRun = ({ id, title, level, goal, sample, mSample, solvent, bp, cycles, product, percent, color, conclusion }) => {
  const extracted = (v) => mSample * (percent / 100) * (1 - Math.exp(-(v.cyc || 0) / (cycles / 3)));
  return {
    id,
    apparatus: "soxhlet",
    title,
    level,
    goal,
    eq: `${product} (${sample}) —(${solvent}, t(қайнау) = ${bp} °C)→ ерітіндіге`,
    params: [{ key: "T", label: "Қыздырғыш температурасы", min: 30, max: 140, step: 1, def: bp + 15, unit: "°C", live: true }],
    chart: { x: "Сифон циклі", y: `${product}, г`, sample: (M, v) => [Math.round(v.cyc * 10) / 10, Math.round(extracted(v) * 1000) / 1000] },
    setup(M, h, v) {
      M.soxhletOn = false;
      v.cyc = 0;
      h.color(M.refs.soxhlet?.soxBoil, "#f8fafc");
    },
    steps: [
      { dur: 4, text: `${mSample} г ұсақталған ${sample} целлюлоза гильзаға салынды; колбаға 150 мл ${solvent} құйылды.`, do: click(T.soxThimble, "Гильзаны (үлгіні) экстракторға салу үшін басыңыз") },
      { dur: 3, text: (v) => `Колбақыздырғыш қосылды (${v.P.T} °C).`, do: click(T.soxMantle, "Колбақыздырғышты басып қосыңыз"), start: (M) => (M.soxhletOn = true) },
      {
        dur: 14,
        text: (v) => (v.P.T <= bp ? `${v.P.T} °C — ${solvent} қайнамайды (t(қайнау) = ${bp} °C), сифон жұмыс істемейді.` : `Сифон циклдері: ${Math.floor(v.cyc)} · шығарылған ${product}: ${f(extracted(v), 2)} г`),
        do: until(T.soxMantle, "Экстракция жеткілікті болғанда қыздырғышты басып өшіріңіз", 3),
        tick: (M, h, v, p, dt) => {
          const k = clamp01((v.P.T - bp) / 15) * (v.P.T > bp + 15 ? 1 + (v.P.T - bp - 15) / 60 : 1);
          v.cyc += (cycles / 14) * k * dt;
          h.mix(M.refs.soxhlet?.soxBoil, "#f8fafc", color, v.cyc / cycles);
          if (v.P.T <= bp) h.warn(v, `Қыздырғыш температурасы ${solvent} қайнау температурасынан төмен — бу түзілмейді.`);
          if (v.P.T > bp + 45) h.warn(v, "Тым қатты қыздыру — еріткіш буы тоңазытқыштан шығып кетеді (өрт қаупі).");
        },
        finish: (M, h, v) => {
          M.soxhletOn = false;
          if (v.cyc < cycles * 0.6) h.warn(v, "Цикл аз болды — заттың едәуір бөлігі үлгіде қалды.");
        },
      },
      { dur: 3, text: (v) => `${solvent} ротавапорда буландырылып, ${product} өлшенді: ${f(extracted(v), 2)} г.` },
    ],
    readings(M, v) {
      return [
        ["Қыздырғыш", M.soxhletOn ? `қосулы · ${v.P.T} °C` : "өшірулі"],
        ["Сифон циклдері", `${Math.floor(v.cyc)} (ұсынылатыны ≥ ${cycles})`],
        [`Шығарылған ${product}`, `${f(extracted(v), 2)} г`],
      ];
    },
    result(v) {
      const m = extracted(v);
      const max = mSample * (percent / 100);
      return {
        rows: [
          ["Үлгі", `${mSample} г ${sample}`],
          [`Алынған ${product}`, `${f(m, 2)} г (үлгідегі барлығы ≈ ${f(max, 2)} г)`],
          ["Массалық үлес (табылған)", `ω = ${f(m, 2)} / ${mSample} · 100 = ${f((m / mSample) * 100, 1)} %`],
          ["Экстракция толықтығы", `${f((m / max) * 100, 0)} %`],
        ],
        conclusion,
      };
    },
  };
};

const SOXHLET = [
  soxRun({ id: "sox_oil", title: "Күнбағыс тұқымынан май алу (гексан)", level: "10-сынып", goal: "Өсімдік майын үздіксіз экстракциялап, тұқымдағы май үлесін анықтау.", sample: "күнбағыс тұқымы", mSample: 10, solvent: "гексан", bp: 69, cycles: 8, product: "май", percent: 42, color: "#facc15", conclusion: "Сокслетте таза еріткіш үлгіні қайта-қайта жуады, сондықтан циклдер саны артқан сайын май толығырақ бөлінеді. Күнбағыс тұқымында ~42 % май бар." }),
  soxRun({ id: "sox_chlorophyll", title: "Жапырақтан хлорофилл бөлу (этанол)", level: "8–9-сынып", goal: "Өсімдік пигменттерін органикалық еріткішпен бөліп алу.", sample: "кептірілген шпинат жапырағы", mSample: 5, solvent: "этанол", bp: 78, cycles: 6, product: "пигменттер", percent: 3.2, color: "#16a34a", conclusion: "Этанол жасыл хлорофилл мен сары каротиноидтарды ерітіп алды — ерітінді қою жасыл болды, жапырақ ағарды." }),
  soxRun({ id: "sox_caffeine", title: "Шай жапырағынан кофеин бөлу (дихлорметан)", level: "11-сынып", goal: "Табиғи шикізаттан алкалоидты экстракциялау.", sample: "қара шай", mSample: 10, solvent: "дихлорметан", bp: 40, cycles: 10, product: "кофеин", percent: 2.5, color: "#a16207", conclusion: "Дихлорметан кофеинді жақсы ерітеді және төмен температурада қайнайды — қыздырғышты қатты қыздырудың қажеті жоқ." }),
];

/* ============================ 7. УФ-СПЕКТРОФОТОМЕТР ============================ */
// Кюветаны басу → оны жарық жолына қою және өлшеу. Белгісіз ерітінді әр жолы кездейсоқ.
const noise = (a) => a * (1 + (Math.random() - 0.5) * 0.03);
const uvCalib = ({ id, title, level, goal, eq, nm, eps, unit, stds, unkRange, unitK = 1, blank, conclusion, massOf }) => ({
  id,
  apparatus: "uv_vis",
  title,
  level,
  goal,
  eq,
  chart: {
    x: `c, ${unit}`,
    y: "A",
    // стандарттар + градуирлеу түзуі + белгісіз ерітінді
    points(v) {
      const pts = v.pts.filter(Boolean).map((p) => [p.c, p.A]);
      if (!pts.length) return null;
      const k = pts.reduce((a, p) => a + p[0] * p[1], 0) / pts.reduce((a, p) => a + p[0] * p[0], 0);
      const cMax = Math.max(...stds) * 1.15;
      return { pts, line: pts.length > 1 ? [[0, 0], [cMax, k * cMax]] : null, mark: v.unkA != null && pts.length > 1 ? [v.unkA / k, v.unkA] : null };
    },
  },
  setup(M, h, v) {
    M.uvIndex = 0;
    v.unkC = unkRange[0] + Math.random() * (unkRange[1] - unkRange[0]);
    v.pts = [];
    v.unkA = null;
    Object.assign(M.p, { uvNm: nm, uvLive: "0.000" });
  },
  steps: [
    { dur: 3, text: `λ = ${nm} нм. ${blank} құйылған кювета салынып, аспап нөлге келтірілді (A = 0).`, do: click(T.uvCuv, "Салыстыру (бос) кюветасын басып, нөлге келтіріңіз"), start: (M, h) => { h.moveCarriage(0); M.p.uvLive = "0.000"; } },
    ...stds.map((c, i) => ({
      dur: 3,
      text: (v) => `Стандарт №${i + 1}: c = ${c} ${unit} → A = ${v.pts[i] ? f(v.pts[i].A, 3) : "…"}`,
      do: click(T.uvCuv, `Стандарт №${i + 1} кюветасын басып, жарық жолына қойыңыз`),
      start: (M, h, v) => {
        M.uvIndex = i + 1;
        h.moveCarriage(i + 1);
        const A = noise(eps * c * unitK);
        v.pts[i] = { c, A };
        M.p.uvLive = f(A, 3);
      },
    })),
    {
      dur: 4,
      text: (v) => `Белгісіз ерітінді: A = ${v.unkA != null ? f(v.unkA, 3) : "…"}`,
      do: click(T.uvCuv, "Белгісіз ерітінді кюветасын басып, өлшеңіз"),
      start: (M, h, v) => {
        M.uvIndex = 0;
        h.moveCarriage(0);
        v.unkA = noise(eps * v.unkC * unitK);
        M.p.uvLive = f(v.unkA, 3);
      },
    },
  ],
  readings(M, v) {
    return [
      ["λ", `${M.p.uvNm} нм`],
      ["A", M.p.uvLive],
      ["Өлшенген стандарттар", `${v.pts.filter(Boolean).length} / ${stds.length}`],
      ["Белгісіз", v.unkA != null ? `A = ${f(v.unkA, 3)}` : "өлшенбеді"],
    ];
  },
  result(v) {
    const pts = v.pts.filter(Boolean);
    // нүктелер арқылы координат басынан өтетін түзу (ең кіші квадраттар): k = Σ(cA)/Σ(c²)
    const k = pts.reduce((a, p) => a + p.c * p.A, 0) / Math.max(1e-12, pts.reduce((a, p) => a + p.c * p.c, 0));
    const cx = v.unkA / k;
    const err = ((cx - v.unkC) / v.unkC) * 100;
    return {
      rows: [
        ["Стандарттар", pts.map((p) => `${p.c} → ${f(p.A, 3)}`).join(";  ")],
        ["Градуирлеу түзуі", `A = ${f(k, 3)} · c`],
        ["Белгісіз ерітінді", `c = A / k = ${f(v.unkA, 3)} / ${f(k, 3)} = ${f(cx, 4)} ${unit}`],
        ...(massOf ? [["Масса", massOf(cx)]] : []),
        ["Дұрыс мәні (тексеру)", `${f(v.unkC, 4)} ${unit} · қателік ${f(err, 1)} %`],
      ],
      conclusion,
    };
  },
});

const UV = [
  uvCalib({
    id: "uv_kmno4_calib",
    title: "KMnO₄ концентрациясын Бугер–Ламберт–Бер заңымен анықтау",
    level: "10–11-сынып",
    goal: "Стандарттарды өзіңіз өлшеп, градуирлеу түзуін тұрғызып, белгісіз ерітіндінің концентрациясын табу.",
    eq: "A = ε·l·c  (ε₅₂₅ = 2455 л/(моль·см), l = 1 см)",
    nm: 525,
    eps: 2.455,
    unit: "ммоль/л",
    stds: [0.04, 0.08, 0.12],
    unkRange: [0.05, 0.13],
    blank: "Таза су",
    conclusion: "Оптикалық тығыздық концентрацияға тура пропорционал. Градуирлеу түзуі арқылы кез келген KMnO₄ ерітіндісінің концентрациясын бір өлшеммен табуға болады. Шағын қателік — өлшеу шуылы.",
  }),
  {
    id: "uv_kmno4_spectrum",
    apparatus: "uv_vis",
    title: "KMnO₄ жұтылу спектрін алу: λmax-ты өзіңіз табыңыз",
    level: "11-сынып",
    goal: "Толқын ұзындығын өзгертіп, заттың қай жарықты көп жұтатынын (λmax) анықтау.",
    eq: "A(λ) = ε(λ)·l·c",
    params: [{ key: "nm", label: "Толқын ұзындығы λ", min: 400, max: 700, step: 1, def: 400, unit: "нм", live: true }],
    chart: { x: "λ, нм", y: "A", sortX: true, sample: (M, v) => (v.scanned ? [v.P.nm, Math.round(uvAbs(v.P.nm) * 1000) / 1000] : null) },
    setup(M, h, v) {
      M.uvIndex = 2;
      v.max = null;
      v.scanned = new Set();
      Object.assign(M.p, { uvNm: v.P.nm, uvLive: "0.010" });
    },
    onParam(M, h, v, key, val) {
      if (key === "nm") M.p.uvNm = val;
    },
    steps: [
      { dur: 3, text: "Кюветаға 0.10 ммоль/л KMnO₄ ерітіндісі құйылды.", do: click(T.uvCuv, "KMnO₄ кюветасын басып, жарық жолына қойыңыз"), start: (M, h) => h.moveCarriage(2) },
      {
        dur: 16,
        text: (v) => `λ = ${v.P.nm} нм → A = ${f(uvAbs(v.P.nm), 3)}. Әзірге ең үлкені: ${v.max ? `${f(v.max.A, 3)} (${v.max.nm} нм)` : "—"}`,
        do: until(T.uvLcd, "λ сырғытпасын 400→700 нм жылжытып, A-ның ең үлкен мәнін іздеңіз. Тапқанда дисплейді басыңыз", 10),
        tick: (M, h, v, p) => {
          if (!v.manual) v.P.nm = Math.round(lerp(400, 700, p));
          const nm = v.P.nm;
          M.p.uvNm = nm;
          const A = uvAbs(nm);
          M.p.uvLive = f(A, 3);
          v.scanned.add(Math.round(nm / 10));
          if (!v.max || A > v.max.A) v.max = { nm, A };
        },
        finish: (M, h, v) => {
          if (v.scanned.size < 8) h.warn(v, "Спектр тым тар аралықта өлшенді — λmax-тан өтіп кеткеніңізге көз жеткізу үшін кеңірек сканерлеңіз.");
          if (v.max && Math.abs(v.max.nm - 525) > 15) h.warn(v, `Сіз тапқан максимум (${v.max.nm} нм) нағыз λmax емес — шың әлі табылмады.`);
        },
      },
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
          ["Сіз тапқан λmax", `${v.max?.nm ?? "—"} нм`],
          ["A(λmax)", f(v.max?.A ?? 0, 3)],
          ["Анықтамалық мән", "525 нм (жасыл жарық)"],
          ["Ерітінді түсі", "күлгін — жасыл жарықты жұтып, қызыл мен көкті өткізеді"],
        ],
        conclusion: "KMnO₄ жасыл жарықты (≈525 нм) ең көп жұтады, сондықтан көзге оның қосымша түсі — күлгін көрінеді. Концентрацияны дәл анықтау үшін өлшеу λmax-та жүргізіледі.",
      };
    },
  },
  uvCalib({
    id: "uv_copper",
    title: "Мыс аммиакатын анықтау (610 нм)",
    level: "11-сынып",
    goal: "[Cu(NH₃)₄]²⁺ кешенінің ашық көк түсі бойынша қорытпадағы мыс мөлшерін табу.",
    eq: "Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺;  ε₆₁₀ ≈ 52 л/(моль·см)",
    nm: 610,
    eps: 52,
    unit: "моль/л",
    stds: [0.005, 0.01, 0.02],
    unkRange: [0.006, 0.018],
    blank: "Аммиак ерітіндісі",
    massOf: (c) => `m(Cu) = c·V·M = ${f(c, 4)} · 0.1 · 63.55 = ${f(c * 0.1 * 63.55, 4)} г (100 мл-де)`,
    conclusion: "Аммиакпен түзілген кешеннің түсі қанық, сондықтан мысты аз мөлшерде де фотометриялық әдіспен анықтауға болады.",
  }),
];
function uvAbs(nm) {
  const g = (c, w, a) => a * Math.exp(-(((nm - c) / w) ** 2));
  return 0.01 + g(525, 22, 0.245) + g(545, 14, 0.06) + g(507, 12, 0.05) + g(570, 14, 0.04);
}

/* ============================ 8. ЦЕНТРИФУГА ============================ */
const RCF = (rpm, rCm = 10) => 1.118e-5 * rCm * rpm * rpm;
const centRun = ({ id, title, level, goal, eq, defRpm, needSep, ppt, sup, imbalance, conclusion }) => ({
  id,
  apparatus: "centrifuge",
  title,
  level,
  goal,
  eq,
  params: [
    { key: "rpm", label: "Айналу жылдамдығы", min: 500, max: 4000, step: 100, def: defRpm, unit: "айн/мин" },
    { key: "bal", label: "Сынауықтар қарама-қарсы (теңгерілген)", type: "toggle", def: !imbalance },
  ],
  chart: { x: "t, мин", y: "Бөліну, %", sample: (M, v) => [Math.round((v.t / 60) * 100) / 100, Math.round(Math.min(1, v.sep) * 100)] },
  setup(M, h, v) {
    M.centrifugeOn = false;
    M.centrifugeOpen = true;
    v.sep = 0;
    v.t = 0;
    Object.assign(M.p, { centRpm: v.P.rpm, centImbalance: !v.P.bal });
    h.colorAll(/Supernatant_\d/, ppt);
    h.lid(true);
  },
  steps: [
    { dur: 3, text: (v) => (v.P.bal ? "Екі сынауық ротордың ҚАРАМА-ҚАРСЫ ұяларына салынды (массалары тең)." : "Ротордың БІР ұясына ғана сынауық салынды (қарсы ұя бос)!") },
    { dur: 2, text: "Қақпақ жабылды.", do: click(T.centLid, "Қақпақты басып жабыңыз"), start: (M, h, v) => { M.centrifugeOpen = false; h.lid(false); M.p.centRpm = v.P.rpm; M.p.centImbalance = !v.P.bal; } },
    {
      dur: 10,
      text: (v) => (v.stopped ? "⚠ IMBALANCE! Апаттық тоқтату." : `${v.P.rpm} айн/мин · ${f(v.t / 60, 1)} мин · бөліну ${f(Math.min(1, v.sep) * 100, 0)} %`),
      do: until(T.centConsole, "Пульт: қосылды. Тұнба жиналғанда пультті басып тоқтатыңыз", 3),
      start: (M) => (M.centrifugeOn = true),
      tick: (M, h, v, p, dt) => {
        if (v.stopped) return;
        v.t += dt * 30; // 10 с ≈ 5 мин
        if (!v.P.bal && (M.centrifugeRpm || v.P.rpm) > 800) {
          v.stopped = true;
          M.centrifugeOn = false;
          h.warn(v, "Ротор теңгерілмеген: аспап қатты дірілдеп, апаттық тежеу іске қосылды. Қарсы ұяға массасы тең сынауық (немесе су құйылған сынауық) салыңыз.");
          return;
        }
        v.sep += (RCF(M.centrifugeRpm || v.P.rpm) * dt * 30) / needSep;
        h.mixAll(/Supernatant_\d/, ppt, sup, Math.min(1, v.sep));
      },
      finish: (M, h, v) => {
        M.centrifugeOn = false;
        if (!v.stopped && v.sep < 0.85) h.warn(v, "Тым ерте тоқтатылды немесе жылдамдық аз — тұнба толық тұнбады, супернатант әлі лай.");
      },
    },
    { dur: 3, text: "Тежеу: ротор тоқтады." },
    { dur: 2, text: "Қақпақ ашылды.", do: click(T.centLid, "Ротор тоқтаған соң қақпақты басып ашыңыз"), start: (M, h) => { M.centrifugeOpen = true; h.lid(true); } },
  ],
  readings(M, v) {
    const r = Math.round(M.centrifugeRpm || 0);
    return [
      ["Айналу", `${r} айн/мин`],
      ["RCF", `${f(RCF(r), 0)} g`],
      ["Уақыт", `${f(v.t / 60, 1)} мин`],
      ["Бөліну", v.stopped ? "апаттық тоқтатылды" : `${f(Math.min(1, v.sep) * 100, 0)} %`],
    ];
  },
  result(v) {
    return {
      rows: v.stopped
        ? [
            ["Қате", "сынауықтар теңгерілмеген"],
            ["Салдары", "діріл, ротор мен подшипник бұзылуы, сынауық сынуы"],
            ["Дұрысы", "тең массалы сынауықтарды қарама-қарсы салу"],
          ]
        : [
            ["RCF", `1.118·10⁻⁵ · 10 см · ${v.P.rpm}² = ${f(RCF(v.P.rpm), 0)} g`],
            ["Уақыт", `${f(v.t / 60, 1)} мин`],
            ["Нәтиже", v.sep >= 0.85 ? "тұнба түбінде, супернатант мөлдір" : `бөліну толық емес (${f(Math.min(1, v.sep) * 100, 0)} %)`],
          ],
      conclusion,
    };
  },
});

const CENTRIFUGE = [
  centRun({ id: "cent_baso4", title: "BaSO₄ суспензиясын тұндыру", level: "9-сынып", goal: "Ұсақ тұнбаны сүзгісіз, центрден тепкіш күшпен бөлу; жылдамдық пен уақыттың әсерін көру.", eq: "BaCl₂ + H₂SO₄ → BaSO₄↓ + 2HCl", defRpm: 3000, needSep: 300000, ppt: "#e5e7eb", sup: "#f8fafc", conclusion: "Центрифугадағы күш ауырлық күшінен ~1000 есе көп, сондықтан ұсақ тұнба бірнеше минутта түбіне жиналды. Жылдамдық 2 есе азайса, RCF 4 есе азаяды — уақытты ұзарту керек." }),
  centRun({ id: "cent_cuoh2", title: "Cu(OH)₂ тұнбасын бөлу", level: "8-сынып", goal: "Түсті тұнбаны ерітіндіден тез бөлу.", eq: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄", defRpm: 2000, needSep: 120000, ppt: "#7dd3fc", sup: "#f0f9ff", conclusion: "Көк тұнба түбіне жиналып, үстіңгі ерітінді түссізденді — ерітіндіде мыс иондары қалмады." }),
  centRun({ id: "cent_imbalance", title: "Қауіпсіздік: ротордың теңгерімі", level: "7–11-сынып", goal: "Сынауықтарды дұрыс орналастырудың маңызын көрсету: алдымен теңгерімсіз, сосын түзетіп көріңіз.", eq: "F = m·ω²·r", defRpm: 3000, needSep: 300000, ppt: "#e5e7eb", sup: "#f8fafc", imbalance: true, conclusion: "Центрифугаға сынауықтарды әрқашан жұптап, қарама-қарсы ұяларға салыңыз. Теңгерілмеген ротор аспапты бұзады және қауіпті." }),
];

/* ============================ 9. БОМБАЛЫҚ КАЛОРИМЕТР ============================ */
const C_CAL = 10.0; // кДж/К
const calRun = ({ id, title, level, goal, eq, sample, defM, qPerG, molar, calib, conclusion }) => {
  const Qof = (v) => v.P.m * qPerG * (v.P.m > 1.2 ? 0.95 : 1); // артық үлгі толық жанбайды
  return {
    id,
    apparatus: "calorimeter",
    title,
    level,
    goal,
    eq,
    params: [{ key: "m", label: `${sample} массасы`, min: 0.3, max: 1.5, step: 0.05, def: defM, unit: "г" }],
    chart: { x: "t, с", y: "T, °C", sample: (M) => Math.round(M.calorimeterTemp * 1000) / 1000 },
    setup(M, h, v) {
      M.calorimeterFired = false;
      M.calorimeterTemp = 22.0;
      v.stirred = false;
      Object.assign(M.p, { calTarget: 22.0, calStart: 22.0, calRate: 0.9 });
    },
    steps: [
      { dur: 3, text: (v) => `${f(v.P.m, 3)} г ${sample} таблетка күйінде бомбаға салынып, 30 атм оттек толтырылды; бомба 2000 г суы бар калориметрге батырылды.`, do: click(T.calLid, "Калориметр қақпағын басып жабыңыз") },
      { dur: 3, text: "Араластырғыш қосылды — су температурасы біркелкі. T₀ = 22.000 °C.", do: click(T.calStir, "Араластырғышты басып қосыңыз"), start: (M, h, v) => (v.stirred = true) },
      {
        dur: 12,
        text: "Электр ұшқынымен тұтандырылды: зат оттекте жанып, бөлінген жылу суды қыздыруда.",
        do: click(T.calIgn, "Тұтандыру түймесін (электродтар/дисплей) басыңыз"),
        start: (M, h, v) => {
          M.calorimeterFired = true;
          M.p.calTarget = 22.0 + Qof(v) / C_CAL;
          if (v.P.m > 1.2) h.warn(v, "Үлгі тым көп: оттек жетпей, жану толық болмады (≈5 % жылу жоғалды) — бомбада күйе қалды.");
        },
      },
      { dur: 3, text: (v) => `Температура тұрақтанды: ΔT = ${f(Qof(v) / C_CAL, 3)} K.`, start: (M, h, v) => (M.calorimeterTemp = 22.0 + Qof(v) / C_CAL) },
    ],
    readings(M, v) {
      return [
        ["Үлгі", `${f(v.P.m, 3)} г`],
        ["Температура", `${f(M.calorimeterTemp, 3)} °C`],
        ["ΔT", `${f(M.calorimeterTemp - 22, 3)} K`],
        ["Бөлінген жылу", `Q = C·ΔT = ${f(C_CAL * (M.calorimeterTemp - 22), 2)} кДж`],
      ];
    },
    result(v) {
      const dT = Qof(v) / C_CAL;
      const Q = C_CAL * dT;
      const n = molar ? v.P.m / molar : null;
      return {
        rows: calib
          ? [
              ["Белгілі жылу", `Q = ${f(v.P.m, 2)} г · ${qPerG} кДж/г = ${f(v.P.m * qPerG, 2)} кДж`],
              ["Өлшенген ΔT", `${f(dT, 3)} K`],
              ["Калориметр тұрақтысы", `C = Q / ΔT = ${f((v.P.m * qPerG) / dT, 2)} кДж/К`],
            ]
          : [
              ["Q = C·ΔT", `${f(C_CAL, 1)} · ${f(dT, 3)} = ${f(Q, 2)} кДж`],
              ["n", `${f(v.P.m, 2)} / ${molar} = ${f(n * 1000, 2)} ммоль`],
              ["ΔcH = −Q / n", `${f(-Q / n, 0)} кДж/моль`],
              ["Үлгіге тәуелсіз ме?", v.P.m > 1.2 ? "жоқ — жану толық болмады" : "иә: m өзгерсе ΔT өзгереді, ал ΔcH тұрақты"],
            ],
        conclusion,
      };
    },
  };
};

const CALORIMETER = [
  calRun({ id: "cal_benzoic", title: "Калориметрді бензой қышқылымен градуирлеу", level: "10–11-сынып", goal: "Калориметрдің жылу сыйымдылығын (C) жану жылуы белгілі стандарт бойынша табу.", eq: "C₆H₅COOH + 7.5O₂ → 7CO₂ + 3H₂O", sample: "бензой қышқылы", defM: 1.0, qPerG: 26.43, calib: true, conclusion: "Калориметр тұрақтысы C ≈ 10.0 кДж/К. Енді осы мән бойынша кез келген заттың жану жылуын есептеуге болады." }),
  calRun({ id: "cal_graphite", title: "Көміртектің (графит) жану энтальпиясы", level: "10-сынып", goal: "ΔcH(C) мәнін тәжірибе жүзінде анықтау.", eq: "C(графит) + O₂ → CO₂;  ΔH° = −393.5 кДж/моль", sample: "графит", defM: 0.3, qPerG: 393.5 / 12.011, molar: 12.011, conclusion: "Тәжірибеден ΔcH ≈ −393.5 кДж/моль шықты — анықтамалық мәнмен сәйкес. Реакция экзотермиялық." }),
  calRun({ id: "cal_sucrose", title: "Қанттың (сахароза) энергиялық құндылығы", level: "9-сынып", goal: "Тағам өнімінің жанғанда қанша энергия беретінін анықтау.", eq: "C₁₂H₂₂O₁₁ + 12O₂ → 12CO₂ + 11H₂O", sample: "сахароза", defM: 1.0, qPerG: 16.49, molar: 342.3, conclusion: "1 г қант жанғанда ~16.5 кДж (≈3.9 ккал) бөлінеді. Тағамның «калориясы» осылай анықталады." }),
];

/* ============================ 10. КЕЛІ-КЕЛСАП ЖӘНЕ ТИГЕЛЬ ============================ */
// Қыздыру → өлшеу → қайта қыздыру → өлшеу: масса тұрақты болғанша (нағыз гравиметрия тәртібі)
const heatRun = ({ id, title, level, goal, eq, m0, crucible, lossMax, colorA, colorB, temp, calc, conclusion }) => {
  const mass = (v) => crucible + m0 - m0 * lossMax * (1 - Math.exp(-6 * v.heat));
  const heatStep = (n) => ({
    dur: 6,
    text: (v) => `${n}-қыздыру (${temp}): ${f(mass(v), 4)} г.`,
    do: until(T.crucible, "Тигельді қыздыруда. Жеткілікті деп ойласаңыз, тигельді басып қыздыруды тоқтатыңыз", 3, 1.3),
    start: (M, h, v) => {
      v.h0 = v.heat;
      M.crucibleHeated = true;
      h.lift(M.refs.mortar?.crucibleLid, 0.03);
    },
    tick: (M, h, v, p) => {
      v.heat = v.h0 + p;
      const k = 1 - Math.exp(-6 * v.heat);
      if (colorA !== colorB) h.mix(M.refs.mortar?.powder, colorA, colorB, k);
      h.glow(M.refs.mortar?.crucible, 0.15 + Math.min(1, p) * 0.45);
    },
    finish: (M, h) => {
      M.crucibleHeated = false;
      h.glow(M.refs.mortar?.crucible, 0);
      h.lift(M.refs.mortar?.crucibleLid, 0);
    },
  });
  const weighStep = (n) => ({
    dur: 3,
    text: (v) => `Эксикаторда суытылып, ${n}-өлшеу: ${f(v.w[n - 1] ?? mass(v), 4)} г.`,
    do: click(T.tongs, "Қысқышты басып, тигельді таразыға апарыңыз"),
    start: (M, h, v) => (v.w[n - 1] = mass(v)),
  });
  return {
    id,
    apparatus: "mortar",
    title,
    level,
    goal,
    eq,
    chart: { x: "Қыздыру уақыты (сал.)", y: "Тигель + зат, г", sortX: true, sample: (M, v) => [Math.round(v.heat * 100) / 100, Math.round(mass(v) * 10000) / 10000] },
    setup(M, h, v) {
      M.crucibleHeated = false;
      v.heat = 0;
      v.w = [];
      h.color(M.refs.mortar?.powder, colorA);
    },
    steps: [
      { dur: 3, text: `Бос тигель: ${f(crucible, 4)} г. Затпен бірге: ${f(crucible + m0, 4)} г (үлгі ${f(m0, 4)} г).` },
      heatStep(1),
      weighStep(1),
      heatStep(2),
      weighStep(2),
      {
        dur: 2,
        text: (v) => (Math.abs(v.w[1] - v.w[0]) <= 0.003 ? "Екі өлшеу сәйкес келді — масса тұрақты." : `Екі өлшеудің айырмасы ${f(Math.abs(v.w[1] - v.w[0]) * 1000, 1)} мг — масса әлі тұрақты емес!`),
        start: (M, h, v) => {
          if (Math.abs(v.w[1] - v.w[0]) > 0.003) h.warn(v, "Масса тұрақты болмады: қыздыру жеткіліксіз. Нәтиже дәл емес — тағы қыздыру керек еді.");
        },
      },
    ],
    readings(M, v) {
      return [
        ["Тигель + зат (қазір)", `${f(mass(v), 4)} г`],
        ["Жоғалған масса", `${f(crucible + m0 - mass(v), 4)} г`],
        ["Өлшеулер", v.w.length ? v.w.map((x) => f(x, 4)).join(" → ") : "—"],
      ];
    },
    result(v) {
      const last = v.w[1] ?? mass(v);
      return { rows: calc(crucible, m0, last), conclusion };
    },
  };
};

const MORTAR = [
  {
    id: "mortar_grind",
    apparatus: "mortar",
    title: "Кристалдарды ұнтақтау және жанасу беті",
    level: "8-сынып",
    goal: "Келсаппен өзіңіз үгітіп, бөлшек кішірейгенде бет ауданы мен еру жылдамдығы қалай өзгеретінін көру.",
    eq: "S ~ 1 / d (бөлшек өлшемі кішірейсе, беті артады)",
    chart: { x: "Үгіту, %", y: "d, мм", sortX: true, sample: (M, v) => [Math.round(Math.min(1.5, v.g) * 100), Math.round(2 * Math.exp(-3 * v.g) * 100) / 100] },
    setup(M, h, v) {
      M.mortarGrinding = 0;
      v.g = 0;
      h.color(M.refs.mortar?.powder, "#2563eb");
    },
    steps: [
      { dur: 3, text: "Келіге 5 г ірі CuSO₄·5H₂O кристалдары (≈2 мм) салынды." },
      {
        dur: 6,
        text: (v) => `Үгітілуде: d ≈ ${f(2 * Math.exp(-3 * v.g), 2)} мм`,
        do: { type: "shake", target: T.mortar, hint: "Келсапты ұстап, оңға-солға айналдыра сүйреп үгітіңіз", max: 1.5 },
        tick: (M, h, v, p) => {
          v.g = Math.min(1.5, p);
          M.mortarGrinding = 0.3;
          h.mix(M.refs.mortar?.powder, "#2563eb", "#7dd3fc", Math.min(1, v.g));
        },
        finish: (M, h, v) => {
          if (v.g < 0.7) h.warn(v, "Аз үгітілді — ірі кристалдар қалды, ерігіштік аз өзгереді.");
        },
      },
      { dur: 3, text: (v) => `Ұнтақ суға салынды — ірі кристалдардан ~${f(1 / Math.exp(-3 * v.g), 0)} есе тез еріді.` },
    ],
    readings(M, v) {
      const d = 2 * Math.exp(-3 * v.g);
      return [
        ["Бөлшек өлшемі", `${f(d, 2)} мм`],
        ["Беттің ұлғаюы", `×${f(2 / d, 1)}`],
      ];
    },
    result(v) {
      const d = 2 * Math.exp(-3 * v.g);
      return {
        rows: [
          ["Бастапқы", "d = 2 мм"],
          ["Ұнтақталғаннан кейін", `d ≈ ${f(d, 2)} мм`],
          ["Жанасу беті", `≈ ${f(2 / d, 0)} есе ұлғайды`],
        ],
        conclusion: "Ұнтақтау химиялық құрамды өзгертпейді (физикалық құбылыс), бірақ жанасу бетін ұлғайтып, еру мен реакция жылдамдығын арттырады.",
      };
    },
  },
  heatRun({
    id: "mortar_hydrate",
    title: "Мыс купоросының кристаллогидрат формуласын анықтау",
    level: "9-сынып",
    goal: "Масса тұрақты болғанша қыздырып, бөлінген су бойынша CuSO₄·xH₂O-дағы x-ті табу.",
    eq: "CuSO₄·xH₂O —(t)→ CuSO₄ + xH₂O↑",
    m0: 2.497,
    crucible: 25.412,
    lossMax: 0.9010 / 2.497,
    colorA: "#2563eb",
    colorB: "#f1f5f9",
    temp: "250 °C",
    calc: (cr, m0, last) => {
      const w = cr + m0 - last;
      const nW = w / 18.015;
      const nS = (last - cr) / 159.61;
      return [
        ["m(H₂O)", `${f(cr + m0, 4)} − ${f(last, 4)} = ${f(w, 4)} г → n = ${f(nW, 5)} моль`],
        ["m(CuSO₄)", `${f(last, 4)} − ${f(cr, 4)} = ${f(last - cr, 4)} г → n = ${f(nS, 5)} моль`],
        ["x = n(H₂O) / n(CuSO₄)", `${f(nW / nS, 2)} → CuSO₄·${Math.round(nW / nS)}H₂O`],
      ];
    },
    conclusion: "Толық қыздырғанда x = 5: формуласы CuSO₄·5H₂O. Қыздыру жеткіліксіз болса, су толық кетпейді де x кіші шығады. Көк түс кристалдағы су молекулаларына байланысты, сусыз CuSO₄ — ақ.",
  }),
  heatRun({
    id: "mortar_caco3",
    title: "Әктасты күйдіру: CaCO₃ → CaO + CO₂",
    level: "9-сынып",
    goal: "Масса тұрақты болғанша күйдіріп, массаның кемуін теориялық мәнмен салыстыру.",
    eq: "CaCO₃ —(900 °C)→ CaO + CO₂↑",
    m0: 2.0,
    crucible: 25.412,
    lossMax: 0.4397,
    colorA: "#f5f5f4",
    colorB: "#f5f5f4",
    temp: "900 °C",
    calc: (cr, m0, last) => {
      const loss = cr + m0 - last;
      return [
        ["Теория", "M(CO₂)/M(CaCO₃) = 44.01 / 100.09 = 44.0 %"],
        ["Тәжірибе", `${f(loss, 4)} / ${f(m0, 4)} = ${f((loss / m0) * 100, 1)} %`],
        ["Айырылу дәрежесі", `${f((loss / m0 / 0.4397) * 100, 0)} %`],
      ];
    },
    conclusion: "Толық күйдіргенде массаның кемуі теориялық мәнге (44 %) тең. Аз болса — әктас толық айырылмаған. Сөндірілмеген әк құрылыста және әк суын алуда қолданылады.",
  }),
];

/* ============================ 11. ДЬЮАР ЫДЫСЫ ============================ */
const dewarOpen = (M, h, open) => {
  M.dewarOpen = open;
  h.lift(M.refs.dewar?.dewarStopper, open ? 0.14 : 0);
};
const DEWAR = [
  {
    id: "dewar_balloon",
    apparatus: "dewar",
    title: "Шарль заңы: шар сұйық азотта кішірейеді",
    level: "8–10-сынып",
    goal: "Шарды өзіңіз батырып, тұрақты қысымда газ көлемі абсолют температураға тура пропорционал екенін көру.",
    eq: "V₁ / T₁ = V₂ / T₂",
    chart: { x: "T, K", y: "V, л", sample: (M, v) => [Math.round(v.T), Math.round(((2 * v.T) / 293) * 100) / 100] },
    setup(M, h, v) {
      M.dewarOpen = false;
      v.T = 293;
      v.Tmin = 293;
      h.balloon(1);
    },
    steps: [
      { dur: 3, text: "Ауа толтырылған шар: V₁ = 2.00 л, T₁ = 293 K (20 °C)." },
      { dur: 2, text: "Тығын ашылды: сұйық азот −196 °C-та қайнап, ақ тұман бөлінуде.", do: click(T.dewarStop, "Дьюар тығынын басып ашыңыз"), start: (M, h) => dewarOpen(M, h, true) },
      {
        dur: 8,
        text: (v) => `Шар азотта: T = ${f(v.T, 0)} K, V = ${f((2 * v.T) / 293, 2)} л`,
        do: { type: "hold", target: /Exp_Balloon|Insulated_Stopper|Neck_Collar|Dewar_/, free: true, max: 2, hint: "Шарды басып тұрыңыз — ол азотқа батады. Жібергенде шығады" },
        onHold: (M, h, v, down) => h.balloonDip(down),
        start: (M, h, v) => !v.manual && h.balloonDip(true),
        tick: (M, h, v, p) => {
          v.T = 77 + 216 * Math.exp(-5 * p);
          v.Tmin = Math.min(v.Tmin, v.T);
          h.balloon(v.T / 293);
        },
        finish: (M, h, v) => {
          h.balloonDip(false);
          if (v.Tmin > 120) h.warn(v, "Шар азотта аз ұсталды — ішіндегі ауа толық суымады.");
        },
      },
      {
        dur: 7,
        text: (v) => `Шар шығарылды — ауа жылынып, кеңеюде: T = ${f(v.T, 0)} K`,
        start: (M, h, v) => (v.T0 = v.T),
        tick: (M, h, v, p) => {
          v.T = lerp(v.T0, 293, p);
          h.balloon(v.T / 293);
        },
      },
      { dur: 2, text: "Тығын жабылды.", do: click(T.dewarStop, "Тығынды басып жабыңыз (азот буланып кетпесін)"), start: (M, h) => dewarOpen(M, h, false) },
    ],
    readings(M, v) {
      return [
        ["Ауа температурасы", `${f(v.T, 0)} K (${f(v.T - 273, 0)} °C)`],
        ["Шар көлемі", `${f((2 * v.T) / 293, 2)} л`],
        ["Ең төмен T", `${f(v.Tmin, 0)} K`],
      ];
    },
    result(v) {
      return {
        rows: [
          ["V₂ = V₁·T₂ / T₁", `2.00 · ${f(v.Tmin, 0)} / 293 = ${f((2 * v.Tmin) / 293, 2)} л`],
          ["Көлем кемуі", `≈ ${f(293 / v.Tmin, 1)} есе (ең көбі 3.8 есе, 77 K-де)`],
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
    goal: "Тығын ашық тұрғанда қанша азот буланатынын өлшеп, жұтылған жылуды есептеу.",
    eq: "N₂(с) → N₂(г);  ΔHбул = 199 Дж/г, tқайн = −196 °C",
    chart: { x: "t, мин", y: "Буланған N₂, г", sample: (M, v) => [Math.round((v.t / 60) * 100) / 100, Math.round(v.lost * 10) / 10] },
    setup(M, h, v) {
      M.dewarOpen = false;
      v.lost = 0;
      v.t = 0;
      h.balloon(0);
    },
    steps: [
      { dur: 3, text: "Дьюар таразыда тұр: ішінде 200 г сұйық азот." },
      { dur: 2, text: "Тығын ашылды: азот қатты қайнап, ауадағы су буы конденсацияланып ақ тұман түзді.", do: click(T.dewarStop, "Дьюар тығынын басып ашыңыз"), start: (M, h) => dewarOpen(M, h, true) },
      {
        dur: 12,
        text: (v) => `Тығын ашық: ${f(v.t / 60, 1)} мин · буланды ${f(v.lost, 1)} г`,
        do: until(T.dewarStop, "Азот буланып жатыр. Жеткілікті уақыт өткенде тығынды басып жабыңыз", 3),
        tick: (M, h, v, p, dt) => {
          v.t += dt * 50; // 12 с ≈ 10 мин
          v.lost = (v.t / 60) * 4;
        },
        finish: (M, h, v) => {
          dewarOpen(M, h, false);
          if (v.t < 120) h.warn(v, "Өлшеу уақыты тым қысқа — масса өзгерісі аз, салыстырмалы қателік үлкен.");
        },
      },
    ],
    readings(M, v) {
      return [
        ["Тығын", M.dewarOpen ? "ашық" : "жабық"],
        ["Уақыт", `${f(v.t / 60, 1)} мин`],
        ["Буланған азот", `${f(v.lost, 1)} г`],
        ["Жұтылған жылу", `Q = m·ΔH = ${f((v.lost * 199) / 1000, 2)} кДж`],
      ];
    },
    result(v) {
      const Q = v.lost * 199;
      return {
        rows: [
          [`${f(v.t / 60, 1)} минутта буланды`, `${f(v.lost, 1)} г`],
          ["Жұтылған жылу", `${f(v.lost, 1)} · 199 = ${f(Q / 1000, 2)} кДж`],
          ["Жылу ағыны", `${f(Q / 1000, 2)} кДж / ${f(v.t, 0)} с ≈ ${f(Q / Math.max(1, v.t), 1)} Вт`],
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
    chart: { x: "t, с", y: "Көрсеткіш, г", sample: (M) => Math.round((M.balanceMass || 0) * 10000) / 10000 },
    setup(M, h, v) {
      M.balanceMass = 0;
      M.balanceOpen = false;
      v.mass = 0;
      v.tared = false;
      h.door(false);
      h.crystals(0);
    },
    steps: [
      { dur: 2, text: "Сағат әйнегі табақшаға қойылды. «TARE» басылды — көрсеткіш 0.0000 г.", do: click(T.balTare, "Таразы пультіндегі «TARE»-ні басыңыз"), start: (M, h, v) => { M.balanceMass = 0; v.tared = true; } },
      { dur: 2, text: "Шыны есік ашылды.", do: click(T.balDoor, "Шыны есікті басып ашыңыз"), start: (M, h) => { M.balanceOpen = true; h.door(true); } },
      {
        dur: 6,
        text: (v) => `Шпательмен ${salt} салынуда: ${f(v.mass, 4)} г (мақсат ${f(m, 4)} г)`,
        do: { type: "hold", target: T.balPan, end: T.balDoor, max: 1.5, hint: `Әйнекті басып тұрыңыз — ${salt} салынады. ${f(m, 4)} г-ға жеткенде жіберіп, есікті басып жабыңыз` },
        tick: (M, h, v, p) => {
          v.mass = v.manual ? m * p : m * (1 - (1 - p) ** 3);
          M.balanceMass = v.mass;
          h.crystals(Math.min(1, v.mass / m));
        },
        finish: (M, h) => {
          M.balanceOpen = false;
          h.door(false);
        },
      },
      { dur: 3, text: (v) => `Есік жабылды — көрсеткіш тұрақтанды: ${f(v.mass, 4)} г.`, start: (M, h, v) => { if (v.mass > m * 1.02) h.warn(v, "Зат артық салынды! Артығын шпательмен алу керек еді (оны қайта құтыға салмайды)."); if (v.mass < m * 0.98) h.warn(v, "Зат жетпейді — ерітінді концентрациясы мақсаттан төмен болады."); } },
      { dur: 3, text: `Өлшенген ${salt} ${V} мл өлшеуіш колбаға ауыстырылып, белгіге дейін сумен толтырылды.`, do: click(T.balPan, "Әйнекті басып, затты колбаға ауыстырыңыз") },
    ],
    readings(M, v) {
      return [
        ["Көрсеткіш", `${f(M.balanceMass, 4)} г`],
        ["Мақсат", `${f(m, 4)} г`],
        ["Айырма", `${f((v.mass - m) * 1000, 1)} мг`],
        ["Есік", M.balanceOpen ? "ашық — көрсеткіш тербеледі" : "жабық — тұрақты"],
      ];
    },
    result(v) {
      const cReal = v.mass / molar / (V / 1000);
      return {
        rows: [
          ["Есептеу", `m = c·V·M = ${c} моль/л · ${V / 1000} л · ${molar} г/моль = ${f(m, 4)} г`],
          ["Сіз өлшедіңіз", `${f(v.mass, 4)} г ${salt}`],
          ["Нақты концентрация", `c = ${f(v.mass, 4)} / ${molar} / ${V / 1000} = ${f(cReal, 4)} моль/л`],
          ["Салыстырмалы қателік", `${f(((cReal - c) / c) * 100, 2)} %`],
        ],
        conclusion: "Аналитикалық таразы 0.1 мг дәлдікпен өлшейді. Дәл өлшеу үшін таразыны «TARE» арқылы нөлдеу, мақсатқа жақындағанда затты өте аз-аздан салу және есікті жауып оқу керек.",
      };
    },
  };
};

const BALANCE = [
  balRun({ id: "bal_cuso4", title: "0.05 М CuSO₄ ерітіндісін дайындау (100 мл)", level: "9-сынып", goal: "Берілген концентрациялы ерітінді үшін затты өзіңіз дәл өлшеу.", salt: "CuSO₄·5H₂O", molar: 249.68, c: 0.05, V: 100 }),
  balRun({ id: "bal_nacl", title: "0.1 М NaCl стандарт ерітіндісін дайындау (250 мл)", level: "8-сынып", goal: "Стандарт ерітінді дайындаудың толық тәртібі.", salt: "NaCl", molar: 58.44, c: 0.1, V: 250 }),
];

/* ============================ 13. ЛИБИХ АЙДАУ ============================ */
const distReset = (M, h, boil, pure) => {
  M.distillOn = false;
  M.distillProgress = 0;
  M.p.distRate = 0;
  const r = M.refs.distill || {};
  h.color(r.distBoil, boil);
  h.color(r.distPure, pure);
};
// бу құрамы (этанолдың көлемдік үлесі, %) бу температурасына қарай
const xEt = (T) => (T <= 78.4 ? 95 : T <= 82 ? lerp(95, 85, (T - 78.4) / 3.6) : T <= 92 ? lerp(85, 40, (T - 82) / 10) : lerp(40, 0, (T - 92) / 8));
const ethT = (q) => (q < 0.2 ? 78.4 : q < 0.8 ? lerp(78.4, 82, (q - 0.2) / 0.6) : q < 1.1 ? lerp(82, 99, (q - 0.8) / 0.3) : 100);
const LIEBIG = [
  {
    id: "liebig_water",
    apparatus: "liebig",
    title: "Тұзды судан таза су алу (айдау)",
    level: "8-сынып",
    goal: "Ерітіндіден еріткішті айдап, колбаны құрғатпай уақытында тоқтату және дистилляттың тазалығын тексеру.",
    eq: "H₂O(с, тұзды) —(100 °C)→ H₂O(бу) → H₂O(с, таза)",
    chart: { x: "t, с", y: "Бу температурасы, °C", sample: (M, v) => Math.round(v.T * 10) / 10 },
    setup(M, h, v) {
      distReset(M, h, "#60a5fa", "#f8fafc");
      v.T = 22;
      v.V = 0;
      v.p = 0;
    },
    steps: [
      { dur: 3, text: "Колбаға 100 мл көгілдір ерітінді (CuSO₄ + NaCl) және қайнату тастары салынды. Тоңазытқышқа су төменнен жоғары жіберілді." },
      {
        dur: 14,
        text: (v) => (v.T < 99.9 ? `Қызуда: ${f(v.T, 1)} °C` : `100.0 °C: қабылдағышқа мөлдір тамшылар ағуда — ${f(v.V, 0)} мл`),
        do: until(T.lieHeat, "Колбақыздырғыш қосулы. ~60 мл жиналғанда (колба құрғамай тұрып) қыздырғышты басып өшіріңіз", 1.3, 0.95),
        start: (M) => (M.distillOn = true),
        tick: (M, h, v, p) => {
          v.p = p;
          v.T = p < 0.25 ? lerp(22, 100, p / 0.25) : 100;
          v.V = p < 0.25 ? 0 : (60 * (p - 0.25)) / 0.75;
          M.distillProgress = Math.min(1, v.V / 80);
          h.mix(M.refs.distill?.distBoil, "#60a5fa", "#1d4ed8", v.V / 80);
          if (p > 1.0) h.warn(v, "Колбада ерітінді өте аз қалды — құрғатып айдауға болмайды: тұз шашырап, дистиллятқа түседі, колба жарылуы мүмкін.");
        },
        finish: (M, h, v) => {
          M.distillOn = false;
          if (v.V < 30) h.warn(v, "Тым ерте тоқтатылды — таза су аз алынды.");
        },
      },
      { dur: 3, text: (v) => (v.p > 1.1 ? "AgNO₃ тамыздық — АҚ ЛАЙ пайда болды: колба құрғап, тұз дистиллятқа түскен!" : "Дистиллятқа AgNO₃ тамыздық — лайлану жоқ: Cl⁻ иондары жоқ, су таза."), do: click(T.lieRec, "Қабылдағыш колбаны басып, AgNO₃ сынағын жасаңыз"), start: (M, h, v) => { v.test = true; if (v.p > 1.1) h.color(M.refs.distill?.distPure, "#e5e7eb"); } },
    ],
    readings(M, v) {
      return [
        ["Бу температурасы", `${f(v.T, 1)} °C`],
        ["Дистиллят", `${f(v.V, 0)} мл`],
        ["Колбада қалды", `${f(Math.max(0, 100 - v.V), 0)} мл`],
        ["AgNO₃ сынағы", v.test ? (v.p > 1.1 ? "лайланды — ластанған" : "лайланбады — таза") : "—"],
      ];
    },
    result(v) {
      return {
        rows: [
          ["Қайнау температурасы", "100.0 °C (101.3 кПа)"],
          ["Алынған су", `${f(v.V, 0)} мл`],
          ["Тазалығы", v.p > 1.1 ? "ластанған (колба құрғап кетті)" : "AgNO₃ → лайлану жоқ, түссіз — таза"],
        ],
        conclusion: "Тұздар ұшпайды, сондықтан колбада қалды; ал су буланып, таза күйінде конденсацияланды. Колбаны ешқашан құрғатып айдамайды.",
      };
    },
  },
  {
    id: "liebig_ethanol",
    apparatus: "liebig",
    title: "Этанол мен суды айдау арқылы бөлу",
    level: "10-сынып",
    goal: "Термометрді бақылап, қабылдағышты өзіңіз дер кезінде ауыстырып, екі фракцияны бөлу.",
    eq: "t(C₂H₅OH) = 78.4 °C,  t(H₂O) = 100 °C",
    // айдау қисығы: жиналған дистиллят көлеміне қарай бу температурасы
    chart: { x: "Дистиллят, мл", y: "T, °C", sample: (M, v) => [Math.round((v.V1 + v.V2) * 10) / 10, Math.round(v.T * 10) / 10] },
    setup(M, h, v) {
      distReset(M, h, "#fde68a", "#fef9c3");
      Object.assign(v, { T: 22, V1: 0, E1: 0, V2: 0, E2: 0, tp: 0 });
    },
    steps: [
      { dur: 3, text: "Колбаға 100 мл 40 % этанол ерітіндісі құйылды.", do: click(T.lieHeat, "Колбақыздырғышты басып қосыңыз"), start: (M) => (M.distillOn = true) },
      {
        dur: 12,
        text: (v) => `1-фракция: бу ${f(v.T, 1)} °C · ${f(v.V1, 0)} мл · этанол ${f(v.V1 ? (v.E1 / v.V1) * 100 : 0, 0)} %`,
        do: until(T.lieRec, "Термометрді бақылаңыз: 78–82 °C — этанол. Температура көтеріле бастағанда қабылдағышты басып ауыстырыңыз", 2, 0.8),
        tick: (M, h, v, p) => {
          const dq = Math.max(0, p - v.tp);
          v.tp = p;
          v.q2 = p;
          v.T = ethT(p);
          const dV = dq * 40;
          const dE = Math.min((dV * xEt(v.T)) / 100, Math.max(0, 40 - v.E1 - v.E2));
          v.V1 += dV;
          v.E1 += dE;
          M.distillProgress = Math.min(1, (v.V1 + v.V2) / 80);
        },
        finish: (M, h, v) => {
          const pur = v.V1 ? (v.E1 / v.V1) * 100 : 0;
          if (pur < 80) h.warn(v, `Қабылдағыш кеш ауыстырылды — 1-фракцияға су көп араласты (этанол ${f(pur, 0)} %).`);
          if (v.V1 < 25) h.warn(v, "Қабылдағыш ерте ауыстырылды — этанолдың едәуір бөлігі 2-фракцияға кетті.");
        },
      },
      {
        dur: 6,
        text: (v) => `2-фракция: бу ${f(v.T, 1)} °C · ${f(v.V2, 0)} мл`,
        do: until(T.lieHeat, "Енді су айдалуда. Жеткілікті болғанда қыздырғышты басып өшіріңіз", 2),
        start: (M, h, v) => (v.tp = 0),
        tick: (M, h, v, p) => {
          const dq = Math.max(0, p - v.tp) * 0.6;
          v.tp = p;
          v.T = ethT((v.q2 || 0) + p * 0.6);
          const dV = dq * 40;
          const dE = Math.min((dV * xEt(v.T)) / 100, Math.max(0, 40 - v.E1 - v.E2));
          v.V2 += dV;
          v.E2 += dE;
          M.distillProgress = Math.min(1, (v.V1 + v.V2) / 80);
        },
        finish: (M) => (M.distillOn = false),
      },
    ],
    readings(M, v) {
      return [
        ["Бу температурасы", `${f(v.T, 1)} °C`],
        ["1-фракция", `${f(v.V1, 0)} мл · ${f(v.V1 ? (v.E1 / v.V1) * 100 : 0, 0)} % этанол`],
        ["2-фракция", `${f(v.V2, 0)} мл · ${f(v.V2 ? (v.E2 / v.V2) * 100 : 0, 0)} % этанол`],
      ];
    },
    result(v) {
      const p1 = v.V1 ? (v.E1 / v.V1) * 100 : 0;
      return {
        rows: [
          ["1-фракция", `${f(v.V1, 0)} мл, этанол ${f(p1, 0)} %`],
          ["Бөлінген этанол", `${f(v.E1, 1)} мл / 40 мл (${f((v.E1 / 40) * 100, 0)} %)`],
          ["2-фракция", `${f(v.V2, 0)} мл, этанол ${f(v.V2 ? (v.E2 / v.V2) * 100 : 0, 0)} %`],
          ["Неге 100 % емес", "этанол сумен азеотроп түзеді (95.6 %)"],
        ],
        conclusion: "Қайнау температурасы төмен сұйық бірінші айдалады. Термометрдің көрсеткіші көтеріле бастаған сәтте қабылдағышты ауыстырсаңыз — фракциялар таза бөлінеді.",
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
