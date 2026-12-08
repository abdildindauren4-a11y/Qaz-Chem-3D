// StudyFetch-Style Organic Stereoisomers, Functional Group Classifier, IUPAC Walkthrough & Dynamic Quiz Generator

export const EXTRA_ORGANIC_MOLECULES = [
  {
    id: "mol_r_5_methylhexan_3_ol",
    formula: "C₇H₁₆O",
    name_kk: "(R)-5-метилгексан-3-ол",
    iupac_en: "(3R)-5-methylhexan-3-ol",
    category_kk: "Органикалық",
    classHeader_kk: "СПИРТТЕР & СТЕРЕОИЗОМЕРЛЕР",
    molar_mass: 116.20,
    point_group: "C₁ (Хиралды)",
    geometry_kk: "sp³ тетраэдрлік тармақталған тізбек, C3 хиралды стереоорталық",
    hybridization: "sp³",
    bond_angle_deg: 109.5,
    dipole_debye: 1.68,
    stereocenter_kk: "C3 атомы — (R)-конфигурация (басымдық: –OH > –CH₂CH(CH₃)₂ > –CH₂CH₃ > –H)",
    functional_groups_kk: ["Екіншілік спирт (–OH)", "Изобутил тармағы (–CH₃)"],
    description_kk:
      "Алты көміртекті негізгі тізбектің 3-ші көміртегінде гидроксил (–OH) тобы, ал 5-ші көміртегінде метил (–CH₃) орынбасушысы орналасқан оптикалық белсенді екіншілік спирт.",
    applications_kk: "Стереохимияда Кан–Ингольд–Прелог (R/S) ережесін және IUPAC номенклатурасын үйретудің эталондық үлгісі.",
    parentChain: [0, 1, 2, 3, 4, 5],
    substituentIndices: [6, 7],
    namingSteps_kk: [
      {
        title: "1. Ең ұзын көміртек тізбегін табу",
        detail: "Гидроксил тобы (–OH) жалғанған ең ұзын үздіксіз тізбекте 6 көміртек атомы бар → негізгі түбір: «гексан».",
        highlightAtoms: [0, 1, 2, 3, 4, 5],
      },
      {
        title: "2. Негізгі функционалдық топқа ең кіші нөмір беру",
        detail: "Тізбекті –OH тобы жақын шеттен бастап нөмірлейміз (C1 → C6): сонда –OH тобы C3 атомына түседі → жұрнақ: «-3-ол».",
        highlightAtoms: [2, 7],
      },
      {
        title: "3. Орынбасушыларды анықтау",
        detail: "C5 көміртегінде бір көміртекті метил (–CH₃) тармағы тұр → алдыңғы қосымша: «5-метил».",
        highlightAtoms: [4, 6],
      },
      {
        title: "4. Хиралды орталықтың (R/S) конфигурациясы",
        detail: "C3 атомы төрт түрлі топпен байланысқан: –OH (1) > –CH₂CH(CH₃)₂ (2) > –CH₂CH₃ (3) > –H (4). Сағат тілімен → (R)-5-метилгексан-3-ол.",
        highlightAtoms: [2, 7, 1, 3],
      },
    ],
    // Heavy atoms 0..7 + Hydrogens 8..23 (Realistic zig-zag 3D sp3 geometry)
    atoms: [
      { el: "C", x: -3.15, y: -0.35, z: 0.12, charge_partial: -0.18 }, // C1
      { el: "C", x: -1.88, y: 0.42, z: -0.15, charge_partial: -0.12 }, // C2
      { el: "C", x: -0.62, y: -0.36, z: 0.18, charge_partial: 0.14, chiral: "R" }, // C3*
      { el: "C", x: 0.65, y: 0.42, z: -0.16, charge_partial: -0.12 }, // C4
      { el: "C", x: 1.92, y: -0.35, z: 0.16, charge_partial: -0.06 }, // C5
      { el: "C", x: 3.18, y: 0.44, z: -0.18, charge_partial: -0.18 }, // C6
      { el: "C", x: 1.95, y: -1.68, z: -0.58, charge_partial: -0.18 }, // C7 (5-methyl)
      { el: "O", x: -0.64, y: -1.58, z: -0.56, charge_partial: -0.68 }, // O8 (3-OH)
      // Hydrogens
      { el: "H", x: -4.02, y: 0.22, z: -0.12 },
      { el: "H", x: -3.21, y: -1.26, z: -0.46 },
      { el: "H", x: -3.22, y: -0.62, z: 1.17 },
      { el: "H", x: -1.86, y: 1.34, z: 0.42 },
      { el: "H", x: -1.85, y: 0.69, z: -1.20 },
      { el: "H", x: -0.60, y: -0.62, z: 1.24 }, // chiral H on C3
      { el: "H", x: 0.65, y: 1.35, z: 0.40 },
      { el: "H", x: 0.66, y: 0.68, z: -1.21 },
      { el: "H", x: 1.92, y: -0.56, z: 1.23 },
      { el: "H", x: 4.06, y: -0.12, z: 0.08 },
      { el: "H", x: 3.22, y: 1.38, z: 0.36 },
      { el: "H", x: 3.22, y: 0.66, z: -1.24 },
      { el: "H", x: 2.84, y: -2.24, z: -0.34 },
      { el: "H", x: 1.08, y: -2.26, z: -0.32 },
      { el: "H", x: 1.96, y: -1.52, z: -1.65 },
      { el: "H", x: -1.42, y: -2.08, z: -0.36, charge_partial: 0.42 }, // H of OH
    ],
    bonds: [
      [0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1],
      [4, 6, 1], [2, 7, 1],
      [0, 8, 1], [0, 9, 1], [0, 10, 1],
      [1, 11, 1], [1, 12, 1],
      [2, 13, 1],
      [3, 14, 1], [3, 15, 1],
      [4, 16, 1],
      [5, 17, 1], [5, 18, 1], [5, 19, 1],
      [6, 20, 1], [6, 21, 1], [6, 22, 1],
      [7, 23, 1],
    ],
  },
  {
    id: "mol_2_methylbutane",
    formula: "C₅H₁₂",
    name_kk: "2-метилбутан (Изопентан)",
    iupac_en: "2-methylbutane",
    category_kk: "Органикалық",
    classHeader_kk: "АЛКАНДАР",
    molar_mass: 72.15,
    point_group: "Cₛ",
    geometry_kk: "Тармақталған sp³ тетраэдрлік көмірсутек",
    hybridization: "sp³",
    bond_angle_deg: 109.5,
    dipole_debye: 0.13,
    functional_groups_kk: ["Қаныққан алкан (тек C–C және C–H σ-байланыстары)", "Метил тармағы (–CH₃)"],
    description_kk: "Пентанның құрылымдық изомері: 4 көміртекті бутан тізбегінің 2-ші көміртегінде метил тобы орналасқан.",
    applications_kk: "Жоғары октанды бензин компоненті және төмен температуралы еріткіш.",
    parentChain: [0, 1, 2, 3],
    atoms: [
      { el: "C", x: -1.92, y: -0.32, z: 0.08 },
      { el: "C", x: -0.64, y: 0.44, z: -0.12 },
      { el: "C", x: 0.64, y: -0.34, z: 0.14 },
      { el: "C", x: 1.92, y: 0.42, z: -0.10 },
      { el: "C", x: -0.66, y: 1.78, z: 0.62 },
      { el: "H", x: -2.78, y: 0.25, z: -0.15 },
      { el: "H", x: -1.98, y: -1.22, z: -0.52 },
      { el: "H", x: -2.01, y: -0.62, z: 1.12 },
      { el: "H", x: -0.64, y: 0.66, z: -1.19 },
      { el: "H", x: 0.64, y: -1.26, z: -0.44 },
      { el: "H", x: 0.64, y: -0.62, z: 1.19 },
      { el: "H", x: 2.80, y: -0.14, z: 0.12 },
      { el: "H", x: 1.98, y: 1.32, z: 0.50 },
      { el: "H", x: 1.99, y: 0.72, z: -1.14 },
      { el: "H", x: -1.54, y: 2.36, z: 0.38 },
      { el: "H", x: 0.22, y: 2.36, z: 0.38 },
      { el: "H", x: -0.68, y: 1.62, z: 1.70 },
    ],
    bonds: [
      [0, 1, 1], [1, 2, 1], [2, 3, 1], [1, 4, 1],
      [0, 5, 1], [0, 6, 1], [0, 7, 1],
      [1, 8, 1],
      [2, 9, 1], [2, 10, 1],
      [3, 11, 1], [3, 12, 1], [3, 13, 1],
      [4, 14, 1], [4, 15, 1], [4, 16, 1],
    ],
  },
  {
    id: "mol_cyclohexane_chair",
    formula: "C₆H₁₂",
    name_kk: "Циклогексан («кресло» конформациясы)",
    iupac_en: "Cyclohexane",
    category_kk: "Органикалық",
    classHeader_kk: "ЦИКЛОАЛКАНДАР",
    molar_mass: 84.16,
    point_group: "D₃d",
    geometry_kk: "Бұрыштық кернеусіз «кресло» конформациясы (аксиалды & экваториалды C–H)",
    hybridization: "sp³",
    bond_angle_deg: 109.5,
    dipole_debye: 0.0,
    functional_groups_kk: ["Тұйық 6-мүшелі алициклді сақина"],
    description_kk: "Алты көміртек атомы жазық емес «кресло» пішінінде орналасып, барлық C–C–C бұрыштары идеал 109.5° сақтайды.",
    applications_kk: "Нейлон-6 және нейлон-6,6 полимерлерін өндірудегі бастапқы шикізат және полюссіз еріткіш.",
    parentChain: [0, 1, 2, 3, 4, 5],
    atoms: [
      { el: "C", x: 1.26, y: 0.72, z: 0.25 },
      { el: "C", x: 0.0, y: 1.45, z: -0.25 },
      { el: "C", x: -1.26, y: 0.72, z: 0.25 },
      { el: "C", x: -1.26, y: -0.72, z: -0.25 },
      { el: "C", x: 0.0, y: -1.45, z: 0.25 },
      { el: "C", x: 1.26, y: -0.72, z: -0.25 },
      { el: "H", x: 1.26, y: 0.72, z: 1.34 },
      { el: "H", x: 2.16, y: 1.24, z: -0.08 },
      { el: "H", x: 0.0, y: 1.45, z: -1.34 },
      { el: "H", x: 0.0, y: 2.49, z: 0.08 },
      { el: "H", x: -1.26, y: 0.72, z: 1.34 },
      { el: "H", x: -2.16, y: 1.24, z: -0.08 },
      { el: "H", x: -1.26, y: -0.72, z: -1.34 },
      { el: "H", x: -2.16, y: -1.24, z: 0.08 },
      { el: "H", x: 0.0, y: -1.45, z: 1.34 },
      { el: "H", x: 0.0, y: -2.49, z: -0.08 },
      { el: "H", x: 1.26, y: -0.72, z: -1.34 },
      { el: "H", x: 2.16, y: -1.24, z: 0.08 },
    ],
    bonds: [
      [0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1],
      [0, 6, 1], [0, 7, 1], [1, 8, 1], [1, 9, 1], [2, 10, 1], [2, 11, 1],
      [3, 12, 1], [3, 13, 1], [4, 14, 1], [4, 15, 1], [5, 16, 1], [5, 17, 1],
    ],
  },
  {
    id: "mol_s_alanine",
    formula: "C₃H₇NO₂",
    name_kk: "(S)-Аланин (L-2-аминопропан қышқылы)",
    iupac_en: "(2S)-2-aminopropanoic acid",
    category_kk: "Биомолекула",
    classHeader_kk: "АМИНҚЫШҚЫЛДАР & СТЕРЕОИЗОМЕРЛЕР",
    molar_mass: 89.09,
    point_group: "C₁ (Хиралды)",
    geometry_kk: "α-көміртектегі (S)-конфигурациялы хиралды аминқышқыл",
    hybridization: "sp³ / sp²",
    bond_angle_deg: 109.5,
    dipole_debye: 2.4,
    stereocenter_kk: "C2 (Cα) хиралды орталығы — табиғи L / (S)-конфигурация",
    functional_groups_kk: ["Карбоксил тобы (–COOH)", "Біріншілік амин тобы (–NH₂)"],
    description_kk: "Ақуыздардың құрамына кіретін ең қарапайым хиралды α-аминқышқыл; екідайлы қасиет көрсетеді.",
    applications_kk: "Биохимия, пептидтік синтез және стереоизомерияны зерттеу.",
    parentChain: [0, 1, 2],
    atoms: [
      { el: "C", x: -1.18, y: 0.12, z: 0.0, charge_partial: 0.55 }, // C1 (COOH)
      { el: "C", x: 0.28, y: -0.28, z: 0.14, chiral: "S" }, // C2*
      { el: "C", x: 1.16, y: 0.94, z: 0.36 }, // C3 (CH3)
      { el: "O", x: -1.62, y: 1.25, z: -0.14, charge_partial: -0.52 }, // =O
      { el: "O", x: -1.96, y: -0.96, z: 0.08, charge_partial: -0.62 }, // -OH
      { el: "N", x: 0.72, y: -1.08, z: -1.02, charge_partial: -0.75 }, // -NH2
      { el: "H", x: 0.38, y: -0.92, z: 1.02 },
      { el: "H", x: 2.20, y: 0.64, z: 0.46 },
      { el: "H", x: 0.86, y: 1.48, z: 1.26 },
      { el: "H", x: 1.06, y: 1.62, z: -0.48 },
      { el: "H", x: -2.88, y: -0.68, z: -0.02, charge_partial: 0.43 },
      { el: "H", x: 1.68, y: -1.38, z: -0.92, charge_partial: 0.34 },
      { el: "H", x: 0.14, y: -1.90, z: -1.12, charge_partial: 0.34 },
    ],
    bonds: [
      [0, 1, 1], [1, 2, 1], [0, 3, 2], [0, 4, 1], [1, 5, 1],
      [1, 6, 1], [2, 7, 1], [2, 8, 1], [2, 9, 1], [4, 10, 1], [5, 11, 1], [5, 12, 1],
    ],
  },
];

// Find longest simple carbon chain for automatic IUPAC parent-chain highlighting!
function findLongestCarbonChain(atoms, bonds) {
  const cIndices = atoms
    .map((a, idx) => (a.el === "C" ? idx : -1))
    .filter((i) => i >= 0);
  if (cIndices.length === 0) {
    return atoms.slice(0, Math.min(4, atoms.length)).map((_, i) => i);
  }
  const adj = new Map(cIndices.map((i) => [i, []]));
  for (const [u, v] of bonds || []) {
    if (adj.has(u) && adj.has(v)) {
      adj.get(u).push(v);
      adj.get(v).push(u);
    }
  }
  let best = [cIndices[0]];
  const dfs = (curr, visited, path) => {
    if (path.length > best.length) best = [...path];
    if (path.length >= 10) return;
    for (const nxt of adj.get(curr) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        path.push(nxt);
        dfs(nxt, visited, path);
        path.pop();
        visited.delete(nxt);
      }
    }
  };
  for (const start of cIndices.slice(0, 12)) {
    dfs(start, new Set([start]), [start]);
  }
  return best;
}

function inferClassAndGroups(mol) {
  const f = String(mol.formula || "");
  const name = String(mol.name_kk || "").toLowerCase();
  const atoms = mol.atoms || [];
  const bonds = mol.bonds || [];
  const hasC = atoms.some((a) => a.el === "C");
  const hasO = atoms.some((a) => a.el === "O");
  const hasN = atoms.some((a) => a.el === "N");
  const hasDoubleCC = bonds.some(
    ([i, j, o]) => o === 2 && atoms[i]?.el === "C" && atoms[j]?.el === "C"
  );
  const hasTripleCC = bonds.some(
    ([i, j, o]) => o === 3 && atoms[i]?.el === "C" && atoms[j]?.el === "C"
  );
  const hasCOdouble = bonds.some(
    ([i, j, o]) =>
      o === 2 &&
      ((atoms[i]?.el === "C" && atoms[j]?.el === "O") ||
        (atoms[i]?.el === "O" && atoms[j]?.el === "C"))
  );
  const hasOH = bonds.some(
    ([i, j]) =>
      (atoms[i]?.el === "O" && atoms[j]?.el === "H") ||
      (atoms[i]?.el === "H" && atoms[j]?.el === "O")
  );

  let classHeader = mol.classHeader_kk || "";
  const groups = [...(mol.functional_groups_kk || [])];

  if (!classHeader) {
    if (mol.category_kk?.includes("Кристалл") || name.includes("тор")) {
      classHeader = "КРИСТАЛДЫҚ ТОРЛАР";
    } else if (!hasC || f === "CO₂" || f === "CO" || f.includes("CO₃")) {
      classHeader = "БЕЙОРГАНИКАЛЫҚ МОЛЕКУЛАЛАР";
    } else if (name.includes("бензол") || name.includes("толуол") || name.includes("фенол")) {
      classHeader = "АРОМАТТЫ КӨМІРСУТЕКТЕР";
    } else if (hasCOdouble && hasOH) {
      classHeader = "КАРБОН ҚЫШҚЫЛДАРЫ & ТУЫНДЫЛАР";
    } else if (hasCOdouble) {
      classHeader = "АЛЬДЕГИДТЕР & КЕТОНДАР";
    } else if (hasOH) {
      classHeader = "СПИРТТЕР & СТЕРЕОИЗОМЕРЛЕР";
    } else if (hasN) {
      classHeader = "АМИНДЕР & БИОМОЛЕКУЛАЛАР";
    } else if (hasTripleCC) {
      classHeader = "АЛКИНДЕР";
    } else if (hasDoubleCC) {
      classHeader = "АЛКЕНДЕР";
    } else if (name.includes("цикло")) {
      classHeader = "ЦИКЛОАЛКАНДАР";
    } else {
      classHeader = "АЛКАНДАР";
    }
  }

  if (groups.length === 0) {
    if (hasCOdouble && hasOH) groups.push("Карбоксил тобы (–COOH)");
    else if (hasCOdouble) groups.push("Карбонил тобы (C=O)");
    else if (hasOH && hasC) groups.push("Гидроксил тобы (–OH)");
    if (hasTripleCC) groups.push("Үш еселі байланыс (C≡C)");
    else if (hasDoubleCC) groups.push("Қос байланыс (C=C)");
    if (hasN && hasC) groups.push("Амин / Азотты функционалдық топ");
    if (groups.length === 0) {
      groups.push(hasC ? "Қаныққан көмірсутек қаңқасы (σ-байланыстар)" : `${mol.geometry_kk || "Коваленттік құрылым"}`);
    }
  }

  return { classHeader, groups };
}

export function enrichMoleculeMetadata(mol) {
  const { classHeader, groups } = inferClassAndGroups(mol);
  const parentChain = mol.parentChain || findLongestCarbonChain(mol.atoms || [], mol.bonds || []);

  const namingSteps =
    mol.namingSteps_kk ||
    [
      {
        title: "1. Құрам мен негізгі қаңқаны анықтау",
        detail: `${mol.name_kk} (${mol.formula}) молекуласында ${parentChain.length} негізгі қаңқа атомы ерекшеленген. Молярлық массасы: ${mol.molar_mass} г/моль.`,
        highlightAtoms: parentChain,
      },
      {
        title: "2. Функционалдық топ пен байланыс еселігі",
        detail: `Негізгі құрылымдық ерекшелігі: ${groups.join(", ")}. Орталық атом гибридтенуі: ${mol.hybridization || "sp³"}.`,
        highlightAtoms: (mol.atoms || [])
          .map((a, idx) => (a.el !== "C" && a.el !== "H" ? idx : -1))
          .filter((i) => i >= 0),
      },
      {
        title: "3. Кеңістіктік геометриясы және симметриясы",
        detail: `VSEPR моделі бойынша пішіні: ${mol.geometry_kk || "Тетраэдрлік"} (валенттік бұрышы ≈ ${mol.bond_angle_deg || 109.5}°).`,
        highlightAtoms: parentChain.slice(0, 3),
      },
      {
        title: "4. Халықаралық IUPAC атауы",
        detail: `Қазақша жүйелік атауы: «${mol.name_kk}» (ағылш. IUPAC: ${mol.iupac_en || mol.formula}).`,
        highlightAtoms: parentChain,
      },
    ];

  const quizQuestions = [
    {
      q: `«${mol.name_kk}» затының молекулалық формуласы қандай?`,
      options: [
        mol.formula,
        mol.formula === "H₂O" ? "H₂O₂" : "C₄H₁₀O",
        mol.formula === "CH₄" ? "C₂H₆" : "C₆H₁₂O₆",
        "NH₄Cl",
      ],
      correct: 0,
      explain: `${mol.name_kk} формуласы — ${mol.formula} (M = ${mol.molar_mass} г/моль).`,
    },
    {
      q: `${mol.name_kk} құрамындағы орталық/қаңқа атомдарының гибридтену түрі қандай?`,
      options: [
        mol.hybridization || "sp³",
        mol.hybridization === "sp²" ? "sp³" : "sp²",
        mol.hybridization === "sp" ? "sp³d" : "sp",
        "d²sp³",
      ],
      correct: 0,
      explain: `Кеңістіктік бұрышы ${mol.bond_angle_deg || 109.5}° болатын бұл құрылым ${mol.hybridization || "sp³"} гибридтенуге сәйкес келеді.`,
    },
    {
      q: `Бұл молекула қандай химиялық класқа немесе функционалдық топқа жатады?`,
      options: [
        groups[0],
        "Сілтілік металл гидриді",
        "Пероксидтік радикал",
        "Асыл газ клатраты",
      ],
      correct: 0,
      explain: `Құрылымындағы ерекшелік: ${groups.join(", ")}.`,
    },
  ];

  return {
    ...mol,
    classHeader_kk: classHeader,
    functional_groups_kk: groups,
    parentChain,
    namingSteps_kk: namingSteps,
    quizQuestions,
  };
}
