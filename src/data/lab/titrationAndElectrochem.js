// Acid-Base & Redox Titration Curves (8 Systems) and Galvanic Cells Nernst Engine (10 Cells)

export const TITRATION_SYSTEMS = [
  {
    id: "tit_hcl_naoh",
    title_kk: "Күшті қышқыл (HCl) + Күшті негіз (NaOH)",
    type: "strong_acid_strong_base",
    analyte_formula: "HCl",
    titrant_formula: "NaOH",
    stoich_ratio_titrant_to_analyte: 1,
    pka_values: [],
    pkb_values: [],
    equivalence_ph_nominal: 7,
    half_equivalence_ph_nominal: null,
    indicator_kk: "Фенолфталеин (pH 8.2–10.0) немесе Метилоранж (pH 3.1–4.4)",
    indicator_type: "phenolphthalein",
  },
  {
    id: "tit_ch3cooh_naoh",
    title_kk: "Әлсіз қышқыл (CH₃COOH, pKa = 4.76) + Күшті негіз (NaOH)",
    type: "weak_acid_strong_base",
    analyte_formula: "CH₃COOH",
    titrant_formula: "NaOH",
    stoich_ratio_titrant_to_analyte: 1,
    pka_values: [4.756],
    pkb_values: [],
    equivalence_ph_nominal: 8.72,
    half_equivalence_ph_nominal: 4.76,
    indicator_kk: "Тек Фенолфталеин (pH 8.2–10.0; метилоранж жарамайды!)",
    indicator_type: "phenolphthalein",
  },
  {
    id: "tit_nh4oh_hcl",
    title_kk: "Әлсіз негіз (NH₃·H₂O, pKb = 4.75) + Күшті қышқыл (HCl)",
    type: "weak_base_strong_acid",
    analyte_formula: "NH₃·H₂O",
    titrant_formula: "HCl",
    stoich_ratio_titrant_to_analyte: 1,
    pka_values: [],
    pkb_values: [4.75],
    equivalence_ph_nominal: 5.28,
    half_equivalence_ph_nominal: 9.25,
    indicator_kk: "Метилоранж (pH 3.1–4.4) немесе Метил қызылы (pH 4.4–6.2)",
    indicator_type: "methyl_orange",
  },
  {
    id: "tit_h2so4_naoh",
    title_kk: "Күшті екі негізді қышқыл (H₂SO₄) + Күшті негіз (NaOH)",
    type: "diprotic_strong_acid_strong_base",
    analyte_formula: "H₂SO₄",
    titrant_formula: "NaOH",
    stoich_ratio_titrant_to_analyte: 2,
    pka_values: [-3, 1.99],
    pkb_values: [],
    equivalence_ph_nominal: 7,
    half_equivalence_ph_nominal: 1.99,
    indicator_kk: "Фенолфталеин немесе Бромтимол көгі (pH 6.0–7.6)",
    indicator_type: "phenolphthalein",
  },
  {
    id: "tit_na2co3_hcl",
    title_kk: "Натрий карбонаты (Na₂CO₃) + Тұз қышқылы (HCl, екі сатылы)",
    type: "carbonate_diprotic_base_strong_acid",
    analyte_formula: "Na₂CO₃",
    titrant_formula: "HCl",
    stoich_ratio_titrant_to_analyte: 2,
    pka_values: [6.35, 10.33],
    pkb_values: [3.67, 7.65],
    equivalence_ph_nominal: 3.85,
    half_equivalence_ph_nominal: 10.33,
    indicator_kk: "1-нүкте (pH 8.3): Фенолфталеин; 2-нүкте (pH 3.85): Метилоранж",
    indicator_type: "methyl_orange",
  },
  {
    id: "tit_h3po4_naoh",
    title_kk: "Ортофосфор қышқылы (H₃PO₄, полипротонды) + NaOH (1 және 2 саты)",
    type: "polyprotic_acid_strong_base",
    analyte_formula: "H₃PO₄",
    titrant_formula: "NaOH",
    stoich_ratio_titrant_to_analyte: 2,
    pka_values: [2.15, 7.2, 12.35],
    pkb_values: [],
    equivalence_ph_nominal: 9.77,
    half_equivalence_ph_nominal: 7.2,
    indicator_kk: "1-эквивалент (pH 4.68): Метилоранж; 2-эквивалент (pH 9.77): Тимолфталеин / Фенолфталеин",
    indicator_type: "phenolphthalein",
  },
  {
    id: "tit_naoh_hcl_reverse",
    title_kk: "Күшті негіз (NaOH) + Күшті қышқыл титранты (HCl)",
    type: "strong_base_strong_acid",
    analyte_formula: "NaOH",
    titrant_formula: "HCl",
    stoich_ratio_titrant_to_analyte: 1,
    pka_values: [],
    pkb_values: [],
    equivalence_ph_nominal: 7,
    half_equivalence_ph_nominal: null,
    indicator_kk: "Фенолфталеин (таңқурай → түссіз) немесе Метилоранж (сары → қызғылт)",
    indicator_type: "phenolphthalein",
  },
  {
    id: "tit_feso4_kmno4_redox",
    title_kk: "Перманганатометрия (FeSO₄ + KMnO₄ қышқылдық ортада, потенциал/шартты pE шкаласы)",
    type: "redox_permanganatometry",
    analyte_formula: "FeSO₄ (H₂SO₄ ортасында)",
    titrant_formula: "KMnO₄",
    stoich_ratio_titrant_to_analyte: 0.2,
    pka_values: [],
    pkb_values: [],
    equivalence_ph_nominal: 13.86,
    half_equivalence_ph_nominal: 7.71,
    indicator_kk: "Индикаторсыз — KMnO₄ артық тамшысының өзіндік нәзік қызғылт түсі (Eэквив = 1.39 В)",
    indicator_type: "permanganate_self",
  },
];

export const GALVANIC_CELLS_DB = [
  {
    id: "cell_daniell_zn_cu",
    title_kk: "Якоби–Даниэль элементі (Zn | Zn²⁺ || Cu²⁺ | Cu)",
    scheme_iupac: "(-) Zn(қ) | ZnSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)",
    anode: {
      metal: "Zn",
      ion: "Zn²⁺",
      half_reaction: "Zn⁰ → Zn²⁺ + 2e⁻",
      e0_volts: -0.7618,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "Cu²⁺ + 2e⁻ → Cu⁰",
      e0_volts: 0.3419,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 1.1037,
    salt_bridge_kk: "KNO₃ немесе KCl (агар-агар гелінде)",
    application_kk: "Классикалық оқу-эталондық гальваникалық элемент, телеграф желілерінің алғашқы ток көзі.",
  },
  {
    id: "cell_cu_ag",
    title_kk: "Мыс–Күміс гальваникалық элементі (Cu | Cu²⁺ || Ag⁺ | Ag)",
    scheme_iupac: "(-) Cu(қ) | Cu(NO₃)₂(сулы) || AgNO₃(сулы) | Ag(қ) (+)",
    anode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "Cu⁰ → Cu²⁺ + 2e⁻",
      e0_volts: 0.3419,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Ag",
      ion: "Ag⁺",
      half_reaction: "2Ag⁺ + 2e⁻ → 2Ag⁰",
      e0_volts: 0.7996,
      stoich_ion: 2,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.4577,
    salt_bridge_kk: "KNO₃ (KCl қолдануға болмайды — AgCl↓ тұнбасы түседі!)",
    application_kk: "Нернст теңдеуіндегі стехиометриялық дәреже көрсеткішін ([Ag⁺]²) зерттеуге арналған элемент.",
  },
  {
    id: "cell_mg_cu",
    title_kk: "Жоғары вольтты Магний–Мыс элементі (Mg | Mg²⁺ || Cu²⁺ | Cu)",
    scheme_iupac: "(-) Mg(қ) | MgSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)",
    anode: {
      metal: "Mg",
      ion: "Mg²⁺",
      half_reaction: "Mg⁰ → Mg²⁺ + 2e⁻",
      e0_volts: -2.372,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "Cu²⁺ + 2e⁻ → Cu⁰",
      e0_volts: 0.3419,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 2.7139,
    salt_bridge_kk: "Na₂SO₄ немесе KNO₃",
    application_kk: "Жарықдиодты (LED) тікелей жағуға жететін жоғары ЭҚК-ті резервтік сулы батарея моделі.",
  },
  {
    id: "cell_zn_ag",
    title_kk: "Мырыш–Күміс элементі (Zn | Zn²⁺ || Ag⁺ | Ag)",
    scheme_iupac: "(-) Zn(қ) | Zn(NO₃)₂(сулы) || AgNO₃(сулы) | Ag(қ) (+)",
    anode: {
      metal: "Zn",
      ion: "Zn²⁺",
      half_reaction: "Zn⁰ → Zn²⁺ + 2e⁻",
      e0_volts: -0.7618,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Ag",
      ion: "Ag⁺",
      half_reaction: "2Ag⁺ + 2e⁻ → 2Ag⁰",
      e0_volts: 0.7996,
      stoich_ion: 2,
    },
    electrons_transferred: 2,
    e0_cell_volts: 1.5614,
    salt_bridge_kk: "KNO₃ тұз көпірі",
    application_kk: "Сағаттар мен аэроғарыш техникасындағы күміс-мырыш аккумуляторларының прототипі.",
  },
  {
    id: "cell_fe_cu",
    title_kk: "Темір–Мыс гальваникалық жұбы (Коррозия моделі)",
    scheme_iupac: "(-) Fe(қ) | FeSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)",
    anode: {
      metal: "Fe",
      ion: "Fe²⁺",
      half_reaction: "Fe⁰ → Fe²⁺ + 2e⁻",
      e0_volts: -0.447,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "Cu²⁺ + 2e⁻ → Cu⁰",
      e0_volts: 0.3419,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.7889,
    salt_bridge_kk: "KCl немесе Na₂SO₄",
    application_kk: "Мыспен қапталған болаттың ылғалда тез жемірілуін (контактілі электрохимиялық коррозия) түсіндіреді.",
  },
  {
    id: "cell_zn_fe",
    title_kk: "Мырыш–Темір протекторлық жұбы (Гальванизацияланған болат)",
    scheme_iupac: "(-) Zn(қ) | ZnSO₄(сулы) || FeSO₄(сулы) | Fe(қ) (+)",
    anode: {
      metal: "Zn",
      ion: "Zn²⁺",
      half_reaction: "Zn⁰ → Zn²⁺ + 2e⁻",
      e0_volts: -0.7618,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Fe",
      ion: "Fe²⁺",
      half_reaction: "Fe²⁺ + 2e⁻ → Fe⁰",
      e0_volts: -0.447,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.3148,
    salt_bridge_kk: "KCl тұз көпірі",
    application_kk: "Мырыш анод ретінде өзі құрбан болып тотығып, болат құбырлар мен шатырларды тоттанудан қорғайды.",
  },
  {
    id: "cell_ni_cu",
    title_kk: "Никель–Мыс гальваникалық элементі (Ni | Ni²⁺ || Cu²⁺ | Cu)",
    scheme_iupac: "(-) Ni(қ) | NiCl₂(сулы) || CuSO₄(сулы) | Cu(қ) (+)",
    anode: {
      metal: "Ni",
      ion: "Ni²⁺",
      half_reaction: "Ni⁰ → Ni²⁺ + 2e⁻",
      e0_volts: -0.257,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "Cu²⁺ + 2e⁻ → Cu⁰",
      e0_volts: 0.3419,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.5989,
    salt_bridge_kk: "KCl тұз көпірі",
    application_kk: "Ауыспалы 3d-металдардың стандартты потенциалдар айырмасын өлшеуге арналған ұяшық.",
  },
  {
    id: "cell_zn_pb",
    title_kk: "Мырыш–Қорғасын элементі (Zn | Zn²⁺ || Pb²⁺ | Pb)",
    scheme_iupac: "(-) Zn(қ) | Zn(NO₃)₂(сулы) || Pb(NO₃)₂(сулы) | Pb(қ) (+)",
    anode: {
      metal: "Zn",
      ion: "Zn²⁺",
      half_reaction: "Zn⁰ → Zn²⁺ + 2e⁻",
      e0_volts: -0.7618,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Pb",
      ion: "Pb²⁺",
      half_reaction: "Pb²⁺ + 2e⁻ → Pb⁰",
      e0_volts: -0.1262,
      stoich_ion: 1,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.6356,
    salt_bridge_kk: "KNO₃ тұз көпірі (SO₄²⁻ және Cl⁻ қолданбаңыз — Pb тұнба береді!)",
    application_kk: "Тұз көпірі электролитін таңдаудың маңызын көрсететін классикалық аналитикалық жұп.",
  },
  {
    id: "cell_al_cu",
    title_kk: "Алюминий–Мыс элементі (Al | Al³⁺ || Cu²⁺ | Cu, 6 электрондық)",
    scheme_iupac: "(-) Al(қ) | AlCl₃(сулы) || CuSO₄(сулы) | Cu(қ) (+)",
    anode: {
      metal: "Al",
      ion: "Al³⁺",
      half_reaction: "2Al⁰ → 2Al³⁺ + 6e⁻",
      e0_volts: -1.662,
      stoich_ion: 2,
    },
    cathode: {
      metal: "Cu",
      ion: "Cu²⁺",
      half_reaction: "3Cu²⁺ + 6e⁻ → 3Cu⁰",
      e0_volts: 0.3419,
      stoich_ion: 3,
    },
    electrons_transferred: 6,
    e0_cell_volts: 2.0039,
    salt_bridge_kk: "KCl немесе NH₄NO₃",
    application_kk: "Алюминий мен мыс сымдарын тікелей бұрап жалғауға тыйым салынуының электрохимиялық себебін көрсетеді.",
  },
  {
    id: "cell_zn_she_standard",
    title_kk: "Мырыш электроды және Стандартты сутек электроды (Zn | Zn²⁺ || H⁺ | H₂, Pt)",
    scheme_iupac: "(-) Zn(қ) | ZnSO₄(1 M) || HCl(1 M) | H₂(1 атм), Pt (+)",
    anode: {
      metal: "Zn",
      ion: "Zn²⁺",
      half_reaction: "Zn⁰ → Zn²⁺ + 2e⁻",
      e0_volts: -0.7618,
      stoich_ion: 1,
    },
    cathode: {
      metal: "Pt(H₂)",
      ion: "H⁺",
      half_reaction: "2H⁺ + 2e⁻ → H₂↑",
      e0_volts: 0,
      stoich_ion: 2,
    },
    electrons_transferred: 2,
    e0_cell_volts: 0.7618,
    salt_bridge_kk: "KCl тұз көпірі",
    application_kk: "Кестедегі стандартты электродтық потенциалдарды (E° = 0.00 В салыстырмалы шкаласы) анықтаудың іргелі эталоны.",
  },
];

function indicatorColorAtPh(indicatorType, ph) {
  if (indicatorType === 'permanganate_self') {
    if (ph < 13.5) return '#fef9c3';
    if (ph < 14.2) return '#f9a8d4';
    return '#9333ea';
  }
  if (indicatorType === 'methyl_orange') {
    if (ph <= 3.1) return '#ef4444';
    if (ph < 4.4) return '#fb923c';
    return '#eab308';
  }
  // phenolphthalein default
  if (ph < 8.2) return '#f8fafc';
  if (ph < 10.0) return '#f472b6';
  return '#db2777';
}

export function computeTitrationCurve(
  systemId,
  analyteMl = 25.0,
  analyteM = 0.1,
  titrantM = 0.1
) {
  const sys = TITRATION_SYSTEMS.find((s) => s.id === systemId) || TITRATION_SYSTEMS[0];
  const vA = Math.max(1.0, Number(analyteMl) || 25.0);
  const cA = Math.max(1e-4, Number(analyteM) || 0.1);
  const cT = Math.max(1e-4, Number(titrantM) || 0.1);
  const ratio = sys.stoich_ratio_titrant_to_analyte || 1;
  const eqVol = (vA * cA * ratio) / cT;
  const maxVol = Math.max(eqVol * 1.8, eqVol + 10.0);
  const stepCount = 72;

  // Build dense volume grid including sharp equivalence neighborhood
  const volSet = new Set();
  for (let i = 0; i <= stepCount; i++) {
    volSet.add(Number(((maxVol * i) / stepCount).toFixed(3)));
  }
  for (const delta of [-0.5, -0.2, -0.08, -0.02, 0.0, 0.02, 0.08, 0.2, 0.5]) {
    const vNear = eqVol + delta;
    if (vNear >= 0 && vNear <= maxVol) {
      volSet.add(Number(vNear.toFixed(3)));
    }
  }
  if (ratio === 2) {
    const halfStepEq = eqVol * 0.5;
    for (const delta of [-0.2, -0.05, 0.0, 0.05, 0.2]) {
      if (halfStepEq + delta >= 0) volSet.add(Number((halfStepEq + delta).toFixed(3)));
    }
  }
  const volumes = [...volSet].sort((a, b) => a - b);

  const kw = 1e-14;
  let eqPhCalc = sys.equivalence_ph_nominal;
  let halfEqPhCalc = sys.half_equivalence_ph_nominal;

  function calcPointPh(vT) {
    const totalV = vA + vT;
    const f = eqVol > 0 ? vT / eqVol : 0; // fraction of full neutralization (0 -> 1 -> >1)

    if (sys.type === 'strong_acid_strong_base' || sys.type === 'diprotic_strong_acid_strong_base') {
      const molesH0 = vA * cA * ratio;
      const molesOH = vT * cT;
      if (Math.abs(molesH0 - molesOH) < 1e-9) return 7.0;
      if (molesH0 > molesOH) {
        const h = (molesH0 - molesOH) / totalV;
        return Math.max(0.0, -Math.log10(h));
      }
      const oh = (molesOH - molesH0) / totalV;
      return Math.min(14.0, 14.0 + Math.log10(oh));
    }

    if (sys.type === 'strong_base_strong_acid') {
      const molesOH0 = vA * cA;
      const molesH = vT * cT;
      if (Math.abs(molesOH0 - molesH) < 1e-9) return 7.0;
      if (molesOH0 > molesH) {
        const oh = (molesOH0 - molesH) / totalV;
        return Math.min(14.0, 14.0 + Math.log10(oh));
      }
      const h = (molesH - molesOH0) / totalV;
      return Math.max(0.0, -Math.log10(h));
    }

    if (sys.type === 'weak_acid_strong_base') {
      const pka = sys.pka_values[0] || 4.756;
      const ka = Math.pow(10, -pka);
      const molesHA0 = vA * cA;
      const molesOH = vT * cT;
      if (vT <= 1e-7) {
        const h = (-ka + Math.sqrt(ka * ka + 4 * ka * cA)) / 2;
        return -Math.log10(h);
      }
      if (Math.abs(molesHA0 - molesOH) < 1e-7) {
        const cSalt = molesHA0 / totalV;
        const kb = kw / ka;
        const oh = Math.sqrt(kb * cSalt);
        return 14.0 + Math.log10(oh);
      }
      if (molesOH < molesHA0) {
        const ratioBuf = molesOH / (molesHA0 - molesOH);
        return pka + Math.log10(ratioBuf);
      }
      const oh = (molesOH - molesHA0) / totalV;
      return Math.min(14.0, 14.0 + Math.log10(oh));
    }

    if (sys.type === 'weak_base_strong_acid') {
      const pkb = sys.pkb_values[0] || 4.75;
      const kb = Math.pow(10, -pkb);
      const pkaConj = 14.0 - pkb;
      const molesB0 = vA * cA;
      const molesH = vT * cT;
      if (vT <= 1e-7) {
        const oh = (-kb + Math.sqrt(kb * kb + 4 * kb * cA)) / 2;
        return 14.0 + Math.log10(oh);
      }
      if (Math.abs(molesB0 - molesH) < 1e-7) {
        const cSalt = molesB0 / totalV;
        const kaConj = kw / kb;
        const h = Math.sqrt(kaConj * cSalt);
        return -Math.log10(h);
      }
      if (molesH < molesB0) {
        return pkaConj + Math.log10((molesB0 - molesH) / molesH);
      }
      const h = (molesH - molesB0) / totalV;
      return Math.max(0.0, -Math.log10(h));
    }

    if (sys.type === 'carbonate_diprotic_base_strong_acid') {
      const pka1 = 6.35;
      const pka2 = 10.33;
      const stepFrac = f * 2.0; // 0 -> 1 (HCO3-) -> 2 (H2CO3/CO2) -> >2
      if (stepFrac <= 0.001) {
        const kb1 = kw / Math.pow(10, -pka2);
        const oh = Math.sqrt(kb1 * cA);
        return 14.0 + Math.log10(oh);
      }
      if (stepFrac < 0.995) {
        return pka2 + Math.log10((1.0 - stepFrac) / stepFrac);
      }
      if (Math.abs(stepFrac - 1.0) <= 0.005) {
        return 0.5 * (pka1 + pka2);
      }
      if (stepFrac < 1.995) {
        const s2 = stepFrac - 1.0;
        return pka1 + Math.log10((1.0 - s2) / s2);
      }
      if (Math.abs(stepFrac - 2.0) <= 0.005) {
        const cH2CO3 = (vA * cA) / totalV;
        const h = Math.sqrt(Math.pow(10, -pka1) * cH2CO3);
        return -Math.log10(h);
      }
      const excessH = (vT * cT - 2 * vA * cA) / totalV;
      return Math.max(0.2, -Math.log10(excessH));
    }

    if (sys.type === 'polyprotic_acid_strong_base') {
      const [pka1, pka2, pka3] = sys.pka_values;
      const stepFrac = f * 2.0; // 0 -> 1 (H2PO4-) -> 2 (HPO4^2-) -> >2
      if (stepFrac <= 0.001) {
        const ka1 = Math.pow(10, -pka1);
        const h = (-ka1 + Math.sqrt(ka1 * ka1 + 4 * ka1 * cA)) / 2;
        return -Math.log10(h);
      }
      if (stepFrac < 0.995) {
        return pka1 + Math.log10(stepFrac / (1.0 - stepFrac));
      }
      if (Math.abs(stepFrac - 1.0) <= 0.005) {
        return 0.5 * (pka1 + pka2);
      }
      if (stepFrac < 1.995) {
        const s2 = stepFrac - 1.0;
        return pka2 + Math.log10(s2 / (1.0 - s2));
      }
      if (Math.abs(stepFrac - 2.0) <= 0.005) {
        return 0.5 * (pka2 + pka3);
      }
      const excessOH = (vT * cT - 2 * vA * cA) / totalV;
      return Math.min(13.6, 14.0 + Math.log10(Math.max(1e-5, excessOH)));
    }

    // Redox permanganatometry mapped onto 10*E(volts) scale (7.71 -> 13.86 -> 15.1)
    if (f <= 0.002) return 6.2;
    if (f < 0.998) {
      const eVolts = 0.771 + 0.05916 * Math.log10(f / (1.0 - f));
      return eVolts * 10.0;
    }
    if (Math.abs(f - 1.0) <= 0.002) {
      return ((0.771 + 5 * 1.51) / 6.0) * 10.0;
    }
    const excessRatio = Math.max(1e-4, f - 1.0);
    const eAfter = 1.51 + (0.05916 / 5.0) * Math.log10(excessRatio);
    return eAfter * 10.0;
  }

  eqPhCalc = Number(calcPointPh(eqVol).toFixed(2));
  if (halfEqPhCalc !== null) {
    halfEqPhCalc = Number(calcPointPh(eqVol * 0.5).toFixed(2));
  }

  const points = volumes.map((volMl) => {
    const phVal = Number(calcPointPh(volMl).toFixed(3));
    return {
      volMl,
      ph: phVal,
      color_hex: indicatorColorAtPh(sys.indicator_type, phVal),
    };
  });

  return {
    points,
    equivalenceVolMl: Number(eqVol.toFixed(2)),
    equivalencePh: eqPhCalc,
    halfEquivalencePh: halfEqPhCalc,
    indicator_kk: sys.indicator_kk,
  };
}

export function computeNernstPotential(
  cellId,
  concAnode = 1.0,
  concCathode = 1.0,
  tempK = 298.15
) {
  const cell = GALVANIC_CELLS_DB.find((c) => c.id === cellId) || GALVANIC_CELLS_DB[0];
  const R = 8.314462618;
  const F = 96485.33212;
  const cAn = Math.max(1e-8, Number(concAnode) || 1.0);
  const cCat = Math.max(1e-8, Number(concCathode) || 1.0);
  const T = Math.max(250.0, Math.min(400.0, Number(tempK) || 298.15));

  const n = cell.electrons_transferred;
  const vAn = cell.anode.stoich_ion || 1;
  const vCat = cell.cathode.stoich_ion || 1;

  const reactionQuotientQ = Math.pow(cAn, vAn) / Math.pow(cCat, vCat);
  const nernstShift = ((R * T) / (n * F)) * Math.log(reactionQuotientQ);
  const eCell = cell.e0_cell_volts - nernstShift;
  const deltaG_kj = (-n * F * eCell) / 1000.0;

  const eAnode = cell.anode.e0_volts + ((R * T) / (n * F)) * Math.log(Math.pow(cAn, vAn));
  const eCathode = cell.cathode.e0_volts + ((R * T) / (n * F)) * Math.log(Math.pow(cCat, vCat));

  return {
    cell_id: cell.id,
    title_kk: cell.title_kk,
    scheme_iupac: cell.scheme_iupac,
    e0_cell_volts: Number(cell.e0_cell_volts.toFixed(4)),
    e_cell_volts: Number(eCell.toFixed(4)),
    emf_volts: Number(eCell.toFixed(4)),
    e_cell: Number(eCell.toFixed(4)),
    overall_equation: `${cell.anode.half_reaction}  ||  ${cell.cathode.half_reaction}  (ΔG = ${deltaG_kj.toFixed(1)} кДж/моль)`,
    e_anode_volts: Number(eAnode.toFixed(4)),
    e_cathode_volts: Number(eCathode.toFixed(4)),
    reaction_quotient_q: Number(reactionQuotientQ.toExponential(4)),
    delta_g_kj: Number(deltaG_kj.toFixed(2)),
    is_spontaneous: eCell > 0,
    temp_k: T,
  };
}
