import React, { useEffect, useMemo, useRef, useState } from "react";
import { BatteryCharging, Droplets, Eye, Flame, FlaskConical, Hand, Info, ListChecks, Pause, PersonStanding, Play, RotateCcw } from "lucide-react";
import LabRoom3DStage from "../components/three/LabRoom3DStage.jsx";
import { hasWebGL2 } from "../components/three/safeRenderer.js";
import LottieBadge from "../components/common/LottieBadge.jsx";
import QualitativeDetectivePanel from "../components/lab/QualitativeDetectivePanel.jsx";
import { LAB_STATIONS } from "../components/three/labStations.js";
import { LAB_TOOLS, LAB_TOOL_IDS, MODE_TOOL_REQUIREMENTS, toolTitle } from "../data/lab/labTools.js";
import { guidedPourFor, resolveGuidedVisualState, stationForGuidedStep } from "../data/lab/guidedVisualStates.js";

const FLAME_IONS = [
  { id: "Li", ion: "Li⁺ (Литий хлориді)", nm: "670.8 нм", hex: "#ff2a55", label_kk: "Қанық таңқурай-қызыл" },
  { id: "Na", ion: "Na⁺ (Натрий хлориді)", nm: "589.0 / 589.6 нм", hex: "#ffb703", label_kk: "Интенсивті алтын-сары (D-дублет)" },
  { id: "K", ion: "K⁺ (Калий нитраты)", nm: "766.5 / 404.4 нм", hex: "#b565f7", label_kk: "Күлгін-лаванда" },
  { id: "Ca", ion: "Ca²⁺ (Кальций хлориді)", nm: "622.0 нм", hex: "#fb5607", label_kk: "Кірпіш-қызғылт сары" },
  { id: "Sr", ion: "Sr²⁺ (Стронций нитраты)", nm: "606.0 / 460.7 нм", hex: "#e6194b", label_kk: "Алқызыл-кармин" },
  { id: "Ba", ion: "Ba²⁺ (Барий хлориді)", nm: "553.5 нм", hex: "#70e000", label_kk: "Сары-жасыл (алма түстес)" },
  { id: "Cu", ion: "Cu²⁺ (Мыс(II) сульфаты)", nm: "510.6 / 515.3 нм", hex: "#00d492", label_kk: "Изумруд көк-жасыл" },
];

/* Гальваникалық ұяшықтағы иондар ерітіндісінің түсі */
const ION_SOLUTION_COLORS = {
  "Cu²⁺": "#38bdf8",
  "Ni²⁺": "#4ade80",
  "Fe²⁺": "#bbf7d0",
  "Fe³⁺": "#fbbf24",
  "Co²⁺": "#f9a8d4",
};
const ionColor = (ion) => ION_SOLUTION_COLORS[ion] || "#eef2f7";

/* Газ түтігі стақандағы лакмусқа жалғанғанда: қышқылдық газ — қызыл, негіздік (NH₃) — көк */
const LITMUS_NEUTRAL = "#8b5cf6";
const BASIC_GASES = /NH₃|NH3/;
const NEUTRAL_GASES = /^(H₂|O₂|N₂|CH₄|C₂H₂|C₂H₄)$/;
function litmusColor(connected, gas) {
  if (!connected || !gas?.present || !gas.formula) return LITMUS_NEUTRAL;
  if (BASIC_GASES.test(gas.formula)) return "#2563eb";
  if (NEUTRAL_GASES.test(gas.formula)) return LITMUS_NEUTRAL;
  return "#ef4444"; // CO₂, SO₂, NO₂, HCl, Cl₂, H₂S — қышқылдық
}

/* Жұмыс режимдері: әрқайсысының 3D-дегі орны мен «не істеу керек» нұсқауы */
const LAB_MODES = [
  {
    id: "mixer",
    label: "Реакция",
    sub: "Реактивтерді араластыру",
    icon: FlaskConical,
    station: "Station_FumeHood",
    steps: [
      "Тізімнен 2–3 реактив таңдаңыз — олар 3D сөредегі сынауықтарда бірден пайда болады.",
      "Қажет болса, «Қыздыру» белгісін қосыңыз — 3D плита қызады.",
      "«Реакцияны жүргізу» батырмасын басыңыз: реактивтер колбаға құйылып, нәтиже 3D-де көрінеді.",
    ],
    stepsManual: [
      "Тізімнен 2–3 реактив таңдаңыз — олар 3D сөредегі сынауықтарда тұрады.",
      "Сынауықты саусақпен (тінтуірмен) ұстап, колбаның үстіне апарыңыз — ол еңкейіп құяды. Жібергенде орнына оралады.",
      "Колбаны ұстап оңға-солға тез жылжытыңыз — шайқалады, реакция тездейді.",
      "Плитаны түртсеңіз — қызады / сөнеді. «Колбаны тазалау» — жаңа тәжірибе.",
      "Газ бөлінетін реакцияда: колба тығынынан түтікті стақанға тартып жалғаңыз — газ лакмусқа барып, түсін өзгертеді.",
    ],
  },
  {
    id: "titration",
    label: "Титрлеу",
    sub: "pH және бюретка",
    icon: Droplets,
    station: "Station_Titration",
    steps: [
      "Титрлеу жүйесін таңдаңыз.",
      "«+ мл» батырмаларымен немесе «Автоматты тамшылату» арқылы титрант қосыңыз — 3D бюреткадан тамшылар тамады.",
      "Колба түсі өзгерген сәтте тоқтаңыз: бұл — эквиваленттік нүкте. pH мәні 3D pH-метрдің үстінде көрінеді.",
      "Сенсорлы тақтада: 3D бюретканың шүмегін саусақпен басып тұрсаңыз — тамшылайды, жіберсеңіз — тоқтайды.",
    ],
  },
  {
    id: "flame",
    label: "Жалын",
    sub: "Катиондар сынағы",
    icon: Flame,
    station: "Station_FlameBunsen",
    steps: [
      "Жанарғының табанын түртіңіз — жалын жанады / сөнеді.",
      "Катионды таңдаңыз — 3D Бунзен жалыны соның түсіне боялады.",
      "Сфералық колбаны саусақпен штативке қойыңыз — қызып, қайнайды; үстелге алсаңыз — суиды.",
    ],
  },
  {
    id: "galvanic",
    label: "Гальваника",
    sub: "ЭҚК және Нернст",
    icon: BatteryCharging,
    station: "Station_Electrochem",
    steps: [
      "Гальваникалық элементті таңдаңыз — 3D стақандардағы ерітінділер боялады.",
      "Zn электродынан сымды вольтметрдің қара «−», Cu электродынан қызыл «+» клеммасына тартып жалғаңыз.",
      "Тұз көпірін түртіп қойыңыз/алыңыз: тізбек толық тұйықталғанда ғана ЭҚК пайда болады, сымдармен электрон ағады.",
      "Иондар концентрациясын өзгертіңіз — вольтметр ЭҚК-ті бірден көрсетеді.",
    ],
  },
  {
    id: "guided",
    label: "Хаттамалар",
    sub: "14 дайын тәжірибе",
    icon: ListChecks,
    station: null,
    steps: [
      "Тәжірибені таңдаңыз.",
      "«Келесі қадам» басқан сайын 3D зертхана сол қадамды көрсетеді: камера керекті құралға барады.",
    ],
  },
];

/* 147 реакцияны мұғалімге түсінікті топтарға бөлу (бір реакция бірнеше топта болуы мүмкін) */
const REACTION_GROUPS = [
  { id: "all", label: "Барлығы", test: () => true },
  { id: "ppt", label: "Тұнба ↓", test: (r) => Boolean(r.visuals?.precipitate?.present) },
  { id: "gas", label: "Газ ↑", test: (r) => Boolean(r.visuals?.gas?.present) },
  { id: "neutral", label: "Бейтараптану", test: (r) => /бейтарап|Қышқыл-сілтілік|титрлеу|тепе-теңдік/i.test(r.category_kk) },
  { id: "redox", label: "Тотығу-тотықсыздану", test: (r) => /Тотығу|диспропорция/i.test(r.category_kk) },
  { id: "metal", label: "Металдар", test: (r, solidIds) => r.reactants.some((id) => solidIds.has(id)) || /металл|Орынбасу/i.test(r.category_kk) },
  { id: "complex", label: "Кешен", test: (r) => /кешен/i.test(r.category_kk) },
  { id: "indicator", label: "Индикатор", test: (r) => /Индикатор|гидролиз/i.test(r.category_kk) },
];

/* 3D-дегі жұмыс орнын басқанда қай режим ашылады */
const MODE_BY_STATION = {
  Station_FumeHood: "mixer",
  Station_Titration: "titration",
  Station_FlameBunsen: "flame",
  Station_Electrochem: "galvanic",
};

const stationLabel = (id) => LAB_STATIONS.find((s) => s.id === id)?.short_kk || "";

const nowTime = () => new Date().toLocaleTimeString("kk-KZ", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function VirtualLabRoomPage({
  reagents = [],
  reactionsDb = [],
  resolveMixture,
  guidedExperiments = [],
  titrationSystems = [],
  computeTitration,
  galvanicCells = [],
  computeNernst,
  initialProtocolId = "",
  initialStation = "",
}) {
  const [workbenchTab, setWorkbenchTab] = useState(
    initialProtocolId ? "guided" : MODE_BY_STATION[initialStation] || "mixer"
  );
  const [activeStation, setActiveStation] = useState(initialProtocolId ? "Station_FumeHood" : initialStation || "overview");
  const [showHotspots, setShowHotspots] = useState(true);

  // 1. Реактивтерді араластыру
  const [selectedReagents, setSelectedReagents] = useState(["CuSO4", "NaOH"]);
  const [heatEnabled, setHeatEnabled] = useState(false);
  const [lastReaction, setLastReaction] = useState(null);
  const [pourEvent, setPourEvent] = useState(null);
  const [isPouring, setIsPouring] = useState(false);
  const pourTimer = useRef(0);
  const pendingReaction = useRef(null);
  const pourSeq = useRef(0);
  const [rxnQuery, setRxnQuery] = useState("");
  // Қолмен (сенсорлы) режим: колбадағы реактивтер құйылу ретімен
  const [manualMode, setManualMode] = useState(false);
  const [flaskContents, setFlaskContents] = useState([]);
  const [manualResetId, setManualResetId] = useState(0);
  // Апараттарды жалғау
  const [gasTube, setGasTube] = useState(false);
  // «Зертханашы» режимі: бөлмеде 3D химик болып жүру
  const [chemistMode, setChemistMode] = useState(false);
  // Құралдар шкафы: үстелде тұрған құралдар. Әдепкіде үстел бос — керегін шкафтан шығарады.
  // Хаттамадан келсе — бәрі орнында; «3D Құралдар» бетінен келсе — сол жұмыс орнының құралдары.
  const [deployedTools, setDeployedTools] = useState(() =>
    initialProtocolId ? LAB_TOOL_IDS : initialStation ? LAB_TOOLS.filter((t) => t.station === initialStation).map((t) => t.id) : []
  );
  const [toolCommand, setToolCommand] = useState(null);
  const toolSeq = useRef(0);
  const hasTool = (id) => deployedTools.includes(id);
  const titrationReady = deployedTools.includes("burette") && deployedTools.includes("titration_flask");
  const [chemistNote, setChemistNote] = useState("");
  const noteTimer = useRef(0);
  const [burnerOn, setBurnerOn] = useState(true);
  const [florenceOnTripod, setFlorenceOnTripod] = useState(true);
  const [galvanicWires, setGalvanicWires] = useState({ zn: false, cu: false });
  const [saltBridge, setSaltBridge] = useState(true);
  const [rxnGroup, setRxnGroup] = useState("all");

  // 2. Титрлеу
  const [titrationSysId, setTitrationSysId] = useState(titrationSystems[0]?.id || "");
  const [addedTitrantMl, setAddedTitrantMl] = useState(0);
  const [analyteMolarity, setAnalyteMolarity] = useState(0.1);
  const [titrantMolarity, setTitrantMolarity] = useState(0.1);
  const [autoDrip, setAutoDrip] = useState(false);

  // 3–4. Жалын және гальваника
  const [activeFlameIon, setActiveFlameIon] = useState(FLAME_IONS[6]); // Cu²⁺
  const [activeCellId, setActiveCellId] = useState(galvanicCells[0]?.id || "");
  const [concAnode, setConcAnode] = useState(1.0);
  const [concCathode, setConcCathode] = useState(1.0);

  // 5. Хаттамалар
  const [selectedExpId, setSelectedExpId] = useState(initialProtocolId || guidedExperiments[0]?.id || "");
  const [expStepIdx, setExpStepIdx] = useState(0);
  const [journalLog, setJournalLog] = useState([]);

  useEffect(() => () => clearTimeout(pourTimer.current), []);

  const reagentById = useMemo(() => Object.fromEntries(reagents.map((r) => [r.id, r])), [reagents]);
  const activeMode = LAB_MODES.find((m) => m.id === workbenchTab) || LAB_MODES[0];

  // Дайын реакциялар: топ + іздеу (атауы, формуласы, теңдеуі бойынша)
  const solidIds = useMemo(() => new Set(reagents.filter((r) => /solid/.test(r.state || "")).map((r) => r.id)), [reagents]);
  const formulaOf = (id) => reagentById[id]?.formula || id;
  const groupCounts = useMemo(
    () => Object.fromEntries(REACTION_GROUPS.map((g) => [g.id, reactionsDb.filter((r) => g.test(r, solidIds)).length])),
    [reactionsDb, solidIds]
  );
  const filteredReactions = useMemo(() => {
    const group = REACTION_GROUPS.find((g) => g.id === rxnGroup) || REACTION_GROUPS[0];
    const q = rxnQuery.trim().toLowerCase().replace(/\s+/g, "");
    const norm = (str) => String(str || "").toLowerCase().replace(/\s+/g, "").replace(/[₀-₉]/g, (d) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(d)));
    return reactionsDb.filter((r) => {
      if (!group.test(r, solidIds)) return false;
      if (!q) return true;
      const hay = [r.title_kk, r.category_kk, r.equation_molecular, ...r.reactants, ...r.reactants.map((id) => reagentById[id]?.formula)].map(norm).join("|");
      return hay.includes(norm(q));
    });
  }, [reactionsDb, rxnGroup, rxnQuery, solidIds, reagentById]);

  // Титрлеу қисығы және ағымдағы нүкте
  const titrationData = useMemo(() => {
    if (!computeTitration || !titrationSysId) return null;
    return computeTitration(titrationSysId, 25.0, analyteMolarity, titrantMolarity);
  }, [computeTitration, titrationSysId, analyteMolarity, titrantMolarity]);

  const currentTitrationPoint = useMemo(() => {
    if (!titrationData?.points?.length) return { ph: 1.3, color_hex: "#e2e8f0" };
    let best = titrationData.points[0];
    for (const pt of titrationData.points) {
      if (Math.abs(pt.volMl - addedTitrantMl) < Math.abs(best.volMl - addedTitrantMl)) best = pt;
    }
    return best;
  }, [titrationData, addedTitrantMl]);

  // Автоматты тамшылату: эквиваленттік нүктеден сәл өткенде өзі тоқтайды
  const eqVol = titrationData?.equivalenceVolMl;
  useEffect(() => {
    if (!autoDrip) return undefined;
    const id = setInterval(() => {
      setAddedTitrantMl((v) => {
        const next = Math.min(50, Number((v + 0.2).toFixed(2)));
        if (next >= 50 || (eqVol && v < eqVol + 0.4 && next >= eqVol + 0.4)) setAutoDrip(false);
        return next;
      });
    }, 260);
    return () => clearInterval(id);
  }, [autoDrip, eqVol]);

  const nernstResult = useMemo(() => {
    if (!computeNernst || !activeCellId) return null;
    return computeNernst(activeCellId, concAnode, concCathode, 298.15);
  }, [computeNernst, activeCellId, concAnode, concCathode]);
  const emf = nernstResult ? Number(nernstResult.emf_volts ?? nernstResult.e_cell ?? 1.1) : null;
  const activeCell = galvanicCells.find((c) => c.id === activeCellId);

  const activeExperiment = useMemo(
    () => guidedExperiments.find((x) => x.id === selectedExpId) || guidedExperiments[0],
    [guidedExperiments, selectedExpId]
  );

  /* 3D сахнаға берілетін МАҚСАТТЫ күй — оң жақтағы әрбір әрекет бірден осында көрінеді */
  const labVisualState = useMemo(() => {
    const tubeColors = [0, 1, 2, 3, 4, 5].map((i) => {
      const rg = reagentById[selectedReagents[i]];
      return rg ? rg.color_hex || "#e0f2fe" : null;
    });
    const state = {
      reactionColor: lastReaction?.visuals?.final_color || "#e0f2fe",
      reactionLevel: 0.75,
      precipitate: lastReaction?.visuals?.precipitate || { present: false },
      gas: lastReaction?.visuals?.gas || { present: false },
      tubeColors,
      hotplateC: heatEnabled ? 92 : 0,
      titrationColor: currentTitrationPoint.color_hex || "#f8fafc",
      buretteRemainingRatio: Math.max(0.04, 1 - addedTitrantMl / 50.0),
      buretteColor: "#eef6fb", // титрант (HCl/NaOH) түссіз; хаттама KMnO₄ болса өзі ауыстырады
      phValue: currentTitrationPoint.ph,
      flameOn: workbenchTab === "flame" && burnerOn && deployedTools.includes("bunsen"),
      burnerOn: workbenchTab === "flame" && burnerOn && deployedTools.includes("bunsen"),
      florenceOnTripod,
      gasTube,
      gasTubeAvailable: workbenchTab === "mixer",
      // құйылып жатқан (немесе соңғы) реакцияның газы стақанға жеткенде лакмус қандай түске боялады
      litmusGasColor: litmusColor(true, pourEvent?.gas?.present ? pourEvent.gas : lastReaction?.visuals?.gas),
      beakerColor: litmusColor(gasTube, workbenchTab === "mixer" ? (manualMode && flaskContents.length < 2 ? null : lastReaction?.visuals?.gas) : null),
      galvanicWires,
      saltBridge,
      flameColor: activeFlameIon?.hex || "#38bdf8",
      galvanicColors: activeCell ? [ionColor(activeCell.anode?.ion), ionColor(activeCell.cathode?.ion)] : null,
      // ЭҚК тек тізбек толық тұйықталғанда (екі сым + тұз көпірі)
      voltage: deployedTools.includes("daniell") && galvanicWires.zn && galvanicWires.cu && saltBridge ? emf : 0,
    };
    if (workbenchTab === "mixer" && manualMode) {
      // Колбаның түсі мен күйін тек саусақпен құйылғандар анықтайды; деңгейді 3D сахнаның өзі есептейді
      const first = reagentById[flaskContents[0]];
      const vis = flaskContents.length >= 2 ? lastReaction?.visuals : null;
      Object.assign(state, {
        reactionColor: vis?.final_color || first?.color_hex || "#e0f2fe",
        precipitate: vis?.precipitate || { present: false },
        gas: vis?.gas || { present: false },
        tubeInfo: selectedReagents.map((id) => {
          const rg = reagentById[id];
          return {
            color: rg?.color_hex,
            formula: rg?.formula || id,
            solid: rg?.state === "solid_metal" ? "metal" : rg?.state === "solid_powder" ? "powder" : null,
            floats: id === "Na_metal" || id === "K_metal",
          };
        }),
      });
      delete state.reactionLevel;
    }
    if (workbenchTab === "guided" && activeExperiment) {
      // сөреде тек хаттаманың өз сынауықтары тұрады (Реакция режимінде таңдалғандар емес)
      Object.assign(state, {
        precipitate: { present: false },
        gas: { present: false },
        hotplateC: 0,
        flameOn: false,
        burnerOn: false,
        gasTube: false,
        gasTubeAvailable: false,
        florenceOnTripod: true,
        tubeColors: [null, null, null, null, null, null],
      });
      const gs = resolveGuidedVisualState(activeExperiment, expStepIdx);
      Object.assign(state, gs);
      // хаттаманың гальваника қадамдары: кернеу бар болса — сымдар жалғанған, > 0 болса — тұз көпірі де бар
      if ("voltage" in gs) {
        state.galvanicWires = { zn: gs.voltage != null, cu: gs.voltage != null };
        state.saltBridge = Boolean(gs.voltage);
        state.voltage = gs.voltage ?? 0;
      }
      if (gs.flameOn) state.burnerOn = true;
    }
    return state;
  }, [
    deployedTools,
    reagentById,
    selectedReagents,
    lastReaction,
    manualMode,
    burnerOn,
    florenceOnTripod,
    gasTube,
    pourEvent,
    galvanicWires,
    saltBridge,
    flaskContents,
    heatEnabled,
    currentTitrationPoint,
    addedTitrantMl,
    workbenchTab,
    activeFlameIon,
    activeCell,
    emf,
    activeExperiment,
    expStepIdx,
  ]);

  /* 3D астындағы түсіндірме жазуы — қазір не болып жатыр */
  const stageCaption = useMemo(() => {
    if (workbenchTab === "mixer" && manualMode) {
      if (flaskContents.length === 0) return "Сынауықты ұстап, колбаның үстіне апарыңыз";
      const names = flaskContents.map((id) => reagentById[id]?.formula || id).join(" + ");
      return lastReaction && flaskContents.length >= 2 ? `Колбада: ${names} → ${lastReaction.title_kk}` : `Колбада: ${names} — келесі реактивті құйыңыз`;
    }
    if (workbenchTab === "mixer") {
      if (isPouring) return "";
      if (lastReaction) return `Нәтиже: ${lastReaction.title_kk}`;
      const names = selectedReagents.map((id) => reagentById[id]?.formula || id);
      return names.length ? `Сынауықтарда: ${names.join(", ")} — «Реакцияны жүргізу» басыңыз` : "Тізімнен реактив таңдаңыз";
    }
    if (workbenchTab === "titration") {
      const eq = eqVol && Math.abs(addedTitrantMl - eqVol) <= 0.6 ? " · Эквиваленттік нүкте!" : "";
      return `${autoDrip ? "Тамшылап жатыр… " : ""}V = ${addedTitrantMl.toFixed(1)} мл · pH = ${currentTitrationPoint.ph?.toFixed(2)}${eq}`;
    }
    if (workbenchTab === "flame" && !burnerOn) return "Жанарғы сөнген — табанын түртіп жағыңыз";
    if (workbenchTab === "flame") return `${activeFlameIon.ion}: ${activeFlameIon.label_kk} жалын (${activeFlameIon.nm})`;
    if (workbenchTab === "galvanic") {
      if (!galvanicWires.zn || !galvanicWires.cu) return "Тізбек ашық: электродтардан вольтметрге сымдарды жалғаңыз";
      if (!saltBridge) return "Тұз көпірі жоқ — иондар өтпейді, ток жоқ (0.000 В). Тұз көпірін түртіп қойыңыз";
      return emf != null ? `Тізбек тұйық: ЭҚК = ${emf.toFixed(3)} В · электрондар Zn → Cu ағады` : "";
    }
    if (workbenchTab === "guided") {
      const st = activeExperiment?.steps?.[expStepIdx];
      return st ? `Қадам ${expStepIdx + 1}/${activeExperiment.steps.length}: ${st.title_kk}` : "";
    }
    return "";
  }, [workbenchTab, burnerOn, galvanicWires, saltBridge, manualMode, flaskContents, isPouring, lastReaction, selectedReagents, reagentById, eqVol, addedTitrantMl, autoDrip, currentTitrationPoint, activeFlameIon, emf, activeExperiment, expStepIdx]);

  /* ---------- Әрекеттер ---------- */

  /* ---------- Құралдар шкафы ---------- */
  const requestTools = (ids, deploy = true) => {
    toolSeq.current += 1;
    setToolCommand({ seq: toolSeq.current, items: ids.map((id) => ({ id, deploy })) });
  };
  const handleToolChange = (id, deployed) => {
    setDeployedTools((prev) => (deployed ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));
    if (!deployed && id === "daniell") setGalvanicWires({ zn: false, cu: false });
    if (!deployed && (id === "reaction_flask" || id === "scrubber_beaker")) setGasTube(false);
    if (!deployed && id === "reaction_flask") setLastReaction(null);
  };
  const deployAllNow = () => setDeployedTools(LAB_TOOL_IDS);
  const storeAllNow = () => {
    setDeployedTools([]);
    setGalvanicWires({ zn: false, cu: false });
    setGasTube(false);
  };

  const switchMode = (modeId) => {
    const mode = LAB_MODES.find((m) => m.id === modeId);
    // хаттамалар дайын құралдармен жүреді
    if (modeId === "guided") setDeployedTools(LAB_TOOL_IDS);
    setWorkbenchTab(modeId);
    if (modeId !== "titration") setAutoDrip(false);
    if (modeId === "guided") {
      const step = activeExperiment?.steps?.[expStepIdx];
      setActiveStation(stationForGuidedStep(step));
    } else if (mode?.station) {
      setActiveStation(mode.station);
    }
  };

  // 3D-дегі жұмыс орнын басқанда — сәйкес режим де ашылады
  const handleSelectStation = (stationId) => {
    setActiveStation(stationId);
    const mode = MODE_BY_STATION[stationId];
    if (mode && workbenchTab !== "guided" && mode !== workbenchTab) {
      setWorkbenchTab(mode);
      if (mode !== "titration") setAutoDrip(false);
    }
  };

  const handleToggleReagent = (id) => {
    setActiveStation("Station_FumeHood");
    if (!manualMode) setLastReaction(null);
    setSelectedReagents((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  /* ---------- Қолмен (сенсорлы) жұмыс ---------- */

  // Колбадағы қоспаны қайта есептеу (жаңа реактив құйылғанда немесе қыздыру ауысқанда)
  const recomputeManual = (contents, heated) => {
    if (contents.length < 2 || !resolveMixture) {
      setLastReaction(null);
      return;
    }
    const res = resolveMixture(contents.slice(-3), { heated });
    setLastReaction(res);
    return res;
  };

  const handleManualPour = (tubeIdx) => {
    const id = selectedReagents[tubeIdx];
    if (!id) return;
    if (flaskContents.includes(id)) return;
    const next = [...flaskContents, id];
    setFlaskContents(next);
    const res = recomputeManual(next, heatEnabled);
    if (res) setJournalLog((log) => [{ time: nowTime(), title: res.title_kk, eq: res.equation_molecular }, ...log.slice(0, 9)]);
  };

  const handleToggleHeat = () => {
    const next = !heatEnabled;
    setHeatEnabled(next);
    recomputeManual(flaskContents, next);
  };

  // Бюретка шүмегін басып тұру — тамшылау (саусақ көтерілгенде тоқтайды)
  const handleStopcockHold = (down) => {
    if (down && !titrationReady) return;
    if (down) {
      if (workbenchTab !== "titration") switchMode("titration");
      setAutoDrip(true);
    } else {
      setAutoDrip(false);
    }
  };

  // 3D-де (немесе батырмамен) апаратты жалғау/ажырату
  const handleConnect = (kind, value) => {
    if (kind === "gasTube") {
      setGasTube(Boolean(value));
      if (workbenchTab !== "mixer") switchMode("mixer");
    } else if (kind === "wireZn" || kind === "wireCu") {
      setGalvanicWires((w) => ({ ...w, [kind === "wireZn" ? "zn" : "cu"]: Boolean(value) }));
      if (workbenchTab !== "galvanic" && workbenchTab !== "guided") switchMode("galvanic");
    } else if (kind === "saltBridge") {
      setSaltBridge(Boolean(value));
      if (workbenchTab !== "galvanic" && workbenchTab !== "guided") switchMode("galvanic");
    } else if (kind === "burner") {
      setBurnerOn(Boolean(value));
      if (workbenchTab !== "flame" && workbenchTab !== "guided") switchMode("flame");
    } else if (kind === "florenceOnTripod") {
      setFlorenceOnTripod(Boolean(value));
    }
  };

  const resetFlask = () => {
    setFlaskContents([]);
    setLastReaction(null);
    setManualResetId((n) => n + 1);
  };

  const setMixerManual = (on) => {
    setManualMode(on);
    setActiveStation("Station_FumeHood");
    resetFlask();
  };

  /* Сөредегі реактивтерден 3D құю тізімін жасау (түсі, формуласы, қатты зат па) */
  const makePours = (ids) =>
    ids.map((id) => {
      const rg = reagentById[id];
      const solid = rg?.state === "solid_metal" ? "metal" : rg?.state === "solid_powder" ? "powder" : null;
      return {
        color: rg?.color_hex || "#e0f2fe",
        formula: rg?.formula || id,
        solid,
        floats: id === "Na_metal" || id === "K_metal", // сілтілік металдар су бетінде жүзеді
        label: solid ? `${rg?.formula || id} колбаға салынуда…` : `${rg?.formula || id} колбаға құйылуда…`,
      };
    });

  const startPourTimer = () => {
    setIsPouring(true);
    // Нәтиже 3D анимация біткенде шығады (onPourDone). WebGL2 жоқ құрылғыда анимация жоқ —
    // бірден; 3D бар болса, баяу тақтада тұрып қалмас үшін ғана 40 с сақтандыру.
    clearTimeout(pourTimer.current);
    pourTimer.current = setTimeout(handlePourDone, hasWebGL2() ? 40000 : 0);
  };

  /* Хаттама қадамында нақты құю болса — сынауықтар қозғалып, колбаға құяды */
  const playGuidedStep = (exp, idx) => {
    const step = exp?.steps?.[idx];
    const spec = guidedPourFor(step);
    if (!spec) return;
    const st = resolveGuidedVisualState(exp, idx);
    pendingReaction.current = null;
    pourSeq.current += 1;
    setPourEvent({
      id: pourSeq.current,
      pours: makePours(spec.pours),
      keepContents: spec.keep,
      mixLabel: "Араластырылуда…",
      resultLabel: step.title_kk,
      finalColor: st.reactionColor,
      precipitate: st.precipitate,
      gas: st.gas,
    });
    setActiveStation("Station_FumeHood");
    startPourTimer();
  };

  /* Реакцияны 3D-де «ойнату»: реактивтерді кезекпен құю → араластыру → нәтиже */
  const playReaction = (res, reactantIds, opts = {}) => {
    const vis = res.visuals || {};
    const pours = makePours(reactantIds);
    let resultLabel = "Көрінетін өзгеріс жоқ — ион алмасу реакциясы жүрмейді";
    if (vis.precipitate?.present) {
      resultLabel = `${vis.precipitate.formula}↓ тұнбасы түзілді — ${vis.precipitate.morphology_kk || vis.precipitate.name_kk || ""}`;
    } else if (vis.gas?.present) {
      resultLabel = `${vis.gas.formula}↑ газы бөлінуде — ${vis.gas.name_kk || ""}`;
    } else if (vis.final_color && vis.initial_color && vis.final_color !== vis.initial_color) {
      resultLabel = "Ерітінді түсі өзгерді";
    }
    pourSeq.current += 1;
    setPourEvent({
      id: pourSeq.current,
      pours,
      mixLabel: heatEnabled ? "Қыздырылып, араластырылуда…" : "Ерітінділер араласуда…",
      resultLabel,
      finalColor: vis.final_color,
      precipitate: vis.precipitate,
      gas: vis.gas,
      fromChemist: Boolean(opts.fromChemist), // зертханашы өз колбасынан құяды
    });
    pendingReaction.current = res;
    // Колба тартпа шкафта тұр — камераны сонда апарамыз
    setActiveStation("Station_FumeHood");
    startPourTimer();
  };

  function handlePourDone() {
    clearTimeout(pourTimer.current);
    if (pendingReaction.current) setLastReaction(pendingReaction.current);
    pendingReaction.current = null;
    setIsPouring(false);
  }

  const showNote = (text) => {
    setChemistNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setChemistNote(""), 6000);
  };

  /* Зертханашының әрекеттері → бұрынғы химиялық логика */
  const handleChemistAction = (kind) => {
    const need = { pour: "reaction_flask", drip: "burette", burner: "bunsen", wires: "daniell", bridge: "daniell", weigh: "balance" }[kind];
    if (need && !hasTool(need)) {
      showNote(`${toolTitle(need)} шкафта тұр — алдымен «Шкаф» орнына барып, оны шығарыңыз.`);
      return;
    }
    if (kind === "pour") {
      if (!resolveMixture || selectedReagents.length < 2 || isPouring) {
        showNote("Колбаға кемінде 2 реактив керек — оң жақтағы тізімнен таңдаңыз");
        return;
      }
      if (workbenchTab !== "mixer") setWorkbenchTab("mixer");
      const res = resolveMixture(selectedReagents, { heated: heatEnabled });
      setLastReaction(null);
      playReaction(res, selectedReagents, { fromChemist: true });
      setJournalLog((prev) => [{ time: nowTime(), title: res.title_kk, eq: res.equation_molecular }, ...prev.slice(0, 9)]);
    } else if (kind === "drip") {
      if (workbenchTab !== "titration") setWorkbenchTab("titration");
      setAddedTitrantMl((v) => Math.min(50, Number((v + 1).toFixed(2))));
      showNote("Бюретка шүмегі ашылды: +1.0 мл титрант. Колбаны шайқап, түсін бақылаңыз.");
    } else if (kind === "burner") {
      if (workbenchTab !== "flame") setWorkbenchTab("flame");
      setBurnerOn((v) => !v);
    } else if (kind === "wires") {
      if (workbenchTab !== "galvanic") setWorkbenchTab("galvanic");
      setGalvanicWires((w) => (w.zn && w.cu ? { zn: false, cu: false } : { zn: true, cu: true }));
    } else if (kind === "bridge") {
      if (workbenchTab !== "galvanic") setWorkbenchTab("galvanic");
      setSaltBridge((v) => !v);
    } else if (kind === "inspect") {
      showNote("Мениск көз деңгейінде тексерілді: мөлдір ерітіндіде — төменгі жиегі, күңгірт ерітіндіде (KMnO₄) — жоғарғы жиегі бойынша оқылады.");
    } else if (kind === "weigh") {
      showNote("Таразы: есігі жабылып, «Tare» басылды (0.0000 г). Сағат әйнегіндегі кристалдар: 12.4805 г.");
    } else if (kind === "study") {
      const st = LAB_STATIONS.find((x) => x.id === activeStation);
      showNote(st ? `${st.title_kk}: ${st.desc_kk}` : "Құралдарды мұқият қарап шықтыңыз.");
    }
  };

  const handleExecuteReaction = () => {
    if (!resolveMixture || selectedReagents.length < 2 || isPouring || !hasTool("reaction_flask")) return;
    const res = resolveMixture(selectedReagents, { heated: heatEnabled });
    setLastReaction(null);
    playReaction(res, selectedReagents);
    setJournalLog((prev) => [{ time: nowTime(), title: res.title_kk, eq: res.equation_molecular }, ...prev.slice(0, 9)]);
  };

  const handleSelectQuickReaction = (rxn) => {
    if (isPouring) return;
    if (!hasTool("reaction_flask") && !manualMode) {
      // колба шкафта — алдымен реактивтерді сөреге қоямыз, колба шыққан соң жүргізуге болады
      setSelectedReagents(rxn.reactants.slice(0, 3));
      return;
    }
    const ids = rxn.reactants.slice(0, 3);
    setSelectedReagents(ids);
    if (manualMode) {
      // қолмен режимде — тек реактивтерді сөреге қоямыз, құюды оқушы өзі жасайды
      resetFlask();
      setActiveStation("Station_FumeHood");
      return;
    }
    setLastReaction(null);
    playReaction(rxn, ids);
  };

  const handleStepExperiment = (nextIdx) => {
    if (!activeExperiment?.steps) return;
    const clamped = Math.max(0, Math.min(activeExperiment.steps.length - 1, nextIdx));
    setExpStepIdx(clamped);
    setActiveStation(stationForGuidedStep(activeExperiment.steps[clamped]));
    // тек алға жылжығанда ойнатамыз («Алдыңғы қадам» — жай ғана күйге оралу)
    if (clamped > expStepIdx) playGuidedStep(activeExperiment, clamped);
  };

  return (
    <div>
      <header className="section-mast">
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <LottieBadge src="/lottie/titration_drop.json" size={44} />
          <div>
            <h1>3D Виртуалды Химия Зертханасы</h1>
            <p>Оң жақтан жұмыс түрін таңдаңыз — жасаған әрекетіңіз 3D зертханада сол сәтте көрінеді.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <div className="seg-track" role="tablist" aria-label="Зертханада жұмыс істеу тәсілі">
            <button
              type="button"
              role="tab"
              aria-selected={!chemistMode}
              className={`seg-btn ${!chemistMode ? "is-active" : ""}`}
              onClick={() => setChemistMode(false)}
            >
              <Eye size={15} /> Бақылаушы
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chemistMode}
              className={`seg-btn ${chemistMode ? "is-active" : ""}`}
              onClick={() => {
                setChemistMode(true);
                setManualMode(false);
              }}
            >
              <PersonStanding size={15} /> Зертханашы болу
            </button>
          </div>
          <button
            type="button"
            className={`btn-secondary ${showHotspots ? "is-active" : ""}`}
            onClick={() => setShowHotspots((v) => !v)}
          >
            {showHotspots ? "3D жазуларды жасыру" : "3D жазуларды көрсету"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setActiveStation("overview")}>
            Бүкіл зертханаға қарау
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => (deployedTools.length === LAB_TOOL_IDS.length ? storeAllNow() : deployAllNow())}
            title="Мұғалімге: барлық құралды бірден үстелге қою немесе шкафқа жинау"
          >
            {deployedTools.length === LAB_TOOL_IDS.length ? "Барлығын шкафқа жинау" : "Барлығын үстелге қою"}
          </button>
        </div>
      </header>

      <div className="lab-workbench-grid">
        {/* Сол жақ: 3D зертхана + нәтиже */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <LabRoom3DStage
            activeStation={activeStation}
            onSelectStation={handleSelectStation}
            labVisualState={labVisualState}
            pourEvent={pourEvent}
            onPourDone={handlePourDone}
            manualMode={workbenchTab === "mixer" && manualMode}
            manualResetId={manualResetId}
            onManualPour={handleManualPour}
            onToggleHeat={handleToggleHeat}
            onStopcockHold={handleStopcockHold}
            onConnect={handleConnect}
            chemistMode={chemistMode}
            onChemistAction={handleChemistAction}
            deployedTools={deployedTools}
            toolCommand={toolCommand}
            onToolChange={handleToolChange}
            caption={chemistNote || stageCaption}
            showLabels={showHotspots}
          />

          {/* Live Analytical Observation & Balanced Equations Panel */}
          {lastReaction && (
            <section className="surface-panel" aria-label="Жүргізілген реакция нәтижесі">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "1.12rem" }}>{lastReaction.title_kk}</h3>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <span className="tag-badge teal">{lastReaction.category_kk}</span>
                  {lastReaction.thermodynamics && (
                    <span className={`tag-badge ${lastReaction.thermodynamics.is_exothermic ? "coral" : "amber"}`}>
                      ΔH° = {lastReaction.thermodynamics.delta_h_kj} кДж/моль
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "12px" }}>
                <div className="chem-mono" style={{ padding: "9px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.88rem" }}>
                  <strong>Молекулалық:</strong> {lastReaction.equation_molecular}
                </div>
                {lastReaction.equation_ionic_full && (
                  <div className="chem-mono" style={{ padding: "8px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.84rem" }}>
                    <strong>Толық иондық:</strong> {lastReaction.equation_ionic_full}
                  </div>
                )}
                {lastReaction.equation_ionic_net && (
                  <div className="chem-mono" style={{ padding: "8px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.84rem", color: "var(--accent-primary)" }}>
                    <strong>Қысқартылған иондық:</strong> {lastReaction.equation_ionic_net}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
                {lastReaction.visuals?.precipitate?.present && (
                  <span className="tag-badge amber">
                    Тұнба ↓: {lastReaction.visuals.precipitate.formula} ({lastReaction.visuals.precipitate.morphology_kk || lastReaction.visuals.precipitate.name_kk})
                  </span>
                )}
                {lastReaction.visuals?.gas?.present && (
                  <span className="tag-badge teal">
                    Газ ↑: {lastReaction.visuals.gas.formula} ({lastReaction.visuals.gas.name_kk})
                  </span>
                )}
                {lastReaction.thermodynamics?.delta_g_kj != null && (
                  <span className="tag-badge chem-mono">
                    ΔG° = {lastReaction.thermodynamics.delta_g_kj} кДж/моль
                  </span>
                )}
              </div>

              <p style={{ marginTop: "10px", fontSize: "0.9rem" }}>{lastReaction.observation_kk}</p>
              {lastReaction.mechanism_kk && (
                <p style={{ marginTop: "6px", fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                  Механизм: {lastReaction.mechanism_kk}
                </p>
              )}
            </section>
          )}
        </div>

        {/* Right Column: Step-by-Step Control Console */}
        <aside className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="lab-mode-grid" role="tablist" aria-label="Зертханалық жұмыс түрлері">
            {LAB_MODES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={workbenchTab === m.id}
                  className={`lab-mode-btn ${workbenchTab === m.id ? "is-active" : ""}`}
                  onClick={() => switchMode(m.id)}
                >
                  <Icon size={18} />
                  <span className="lab-mode-label">{m.label}</span>
                  <span className="lab-mode-sub">{m.sub}</span>
                </button>
              );
            })}
          </div>

          {chemistMode && (
            <div className="lab-howto chemist-howto">
              <div className="lab-howto-title">
                <Info size={15} /> Зертханашы режимі
              </div>
              <ol>
                <li>Жүру: W A S D / бағыттауыш пернелер, 3D-дегі джойстик немесе еденді түрту.</li>
                <li>Жұмыс орнын (жоғарғы жолақ немесе 3D-дегі құрал) таңдасаңыз — зертханашы соның алдына өзі барады.</li>
                <li>«Колбаны алу» — колбаны қолына алады; тартпа шкафта «Колбадан құю» — таңдалған реактивтерді құйып, реакция жүреді.</li>
                <li>Әр жұмыс орнында өз әрекеттері бар: тамызу, жанарғы, сымдар, таразы. Камераны тінтуірмен айналдыруға болады.</li>
              </ol>
            </div>
          )}
          {(() => {
            const missing = (MODE_TOOL_REQUIREMENTS[workbenchTab] || []).filter((id) => !hasTool(id));
            if (!missing.length) return null;
            return (
              <div className="tool-missing" role="status">
                <strong>Бұл жұмысқа керек құралдар шкафта тұр: {missing.map(toolTitle).join(", ")}.</strong>
                <button type="button" className="btn-primary" onClick={() => requestTools(missing)}>
                  {chemistMode ? "Зертханашы әкелсін" : "Шкафтан шығару"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setDeployedTools((p) => [...new Set([...p, ...missing])])}>
                  Бірден қою
                </button>
              </div>
            );
          })()}
          <div className="lab-howto">
            <div className="lab-howto-title">
              <Info size={15} /> Не істеу керек
            </div>
            <ol>
              {(activeMode.id === "mixer" && manualMode ? activeMode.stepsManual : activeMode.steps).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>

          {/* TAB 1: Free Reagent Combiner */}
          {workbenchTab === "mixer" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="seg-track" role="tablist" aria-label="Реакцияны жүргізу тәсілі" style={{ alignSelf: "flex-start" }}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!manualMode}
                  className={`seg-btn ${!manualMode ? "is-active" : ""}`}
                  onClick={() => setMixerManual(false)}
                >
                  <Play size={14} /> Автоматты
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={manualMode}
                  className={`seg-btn ${manualMode ? "is-active" : ""}`}
                  onClick={() => setMixerManual(true)}
                >
                  <Hand size={14} /> Қолмен (сенсор)
                </button>
              </div>
              <div>
                <h3 style={{ fontSize: "1.02rem" }}>Сөреден 2 немесе 3 реактив таңдаңыз</h3>
                <p style={{ fontSize: "0.82rem", marginTop: "2px" }}>
                  Таңдалғандары:{" "}
                  <span className="chem-mono" style={{ color: "var(--accent-primary)", fontWeight: 600 }}>
                    {selectedReagents.join(" + ") || "таңдалмаған"}
                  </span>
                </p>
              </div>

              <div
                style={{
                  maxHeight: "250px",
                  overflowY: "auto",
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "6px",
                  paddingRight: "4px",
                }}
              >
                {reagents.map((rg) => {
                  const isPicked = selectedReagents.includes(rg.id);
                  return (
                    <button
                      key={rg.id}
                      type="button"
                      className={`btn-secondary ${isPicked ? "is-active" : ""}`}
                      style={{ justifyContent: "space-between", padding: "7px 9px", fontSize: "0.8rem", textAlign: "left" }}
                      onClick={() => handleToggleReagent(rg.id)}
                    >
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {rg.name_kk}
                      </span>
                      <span className="chem-mono" style={{ fontWeight: 700, marginLeft: "4px" }}>
                        {rg.formula}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={heatEnabled}
                    onChange={() => (manualMode ? handleToggleHeat() : setHeatEnabled((h) => !h))}
                  />
                  Қыздыру (Δ, 85–100 °C)
                </label>

                {manualMode ? (
                  <button type="button" className="btn-secondary" onClick={resetFlask}>
                    <RotateCcw size={16} />
                    Колбаны тазалау
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={selectedReagents.length < 2 || isPouring || !hasTool("reaction_flask")}
                    onClick={handleExecuteReaction}
                  >
                    <Play size={16} />
                    {isPouring ? "3D-де жүріп жатыр…" : "Реакцияны жүргізу"}
                  </button>
                )}
              </div>

              <div className="connect-status" aria-label="Газ түтігі">
                <button type="button" className={`connect-chip ${gasTube ? "is-on" : ""}`} onClick={() => handleConnect("gasTube", !gasTube)} aria-pressed={gasTube}>
                  <span className="connect-dot" aria-hidden="true" />
                  Газ түтігі → лакмусы бар стақан: {gasTube ? "жалғанған" : "жоқ"}
                </button>
              </div>

              <hr className="panel-divider" style={{ margin: "4px 0" }} />

              <div>
                <h4 style={{ fontSize: "0.9rem", marginBottom: "6px" }}>
                  {manualMode
                    ? "Немесе дайын реакцияны басыңыз — оның реактивтері сөреге қойылады"
                    : "Немесе дайын реакцияны басыңыз — ол 3D-де бірден көрсетіледі"}
                </h4>
                <input
                  type="search"
                  className="input-field"
                  placeholder="Іздеу: атауы немесе формуласы (мыс. Cu, HNO3, тұнба)"
                  value={rxnQuery}
                  onChange={(e) => setRxnQuery(e.target.value)}
                  aria-label="Реакцияларды іздеу"
                  style={{ marginBottom: "8px" }}
                />
                <div className="rxn-group-chips" role="tablist" aria-label="Реакция топтары">
                  {REACTION_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={rxnGroup === g.id}
                      className={`rxn-chip ${rxnGroup === g.id ? "is-active" : ""}`}
                      onClick={() => setRxnGroup(g.id)}
                    >
                      {g.label} <span className="rxn-chip-count">{groupCounts[g.id]}</span>
                    </button>
                  ))}
                </div>
                <div className="rxn-list-meta">
                  {filteredReactions.length} / {reactionsDb.length} реакция
                </div>
                <div style={{ maxHeight: "300px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "5px" }}>
                  {filteredReactions.length === 0 && (
                    <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)", padding: "6px 2px" }}>
                      Ештеңе табылмады. Іздеуді өзгертіп немесе «Барлығы» тобын таңдап көріңіз.
                    </p>
                  )}
                  {filteredReactions.map((rxn) => (
                    <button
                      key={rxn.id}
                      type="button"
                      className="btn-ghost"
                      style={{ justifyContent: "space-between", textAlign: "left", border: "1px solid var(--border-subtle)" }}
                      disabled={isPouring}
                      onClick={() => handleSelectQuickReaction(rxn)}
                    >
                      <span style={{ fontSize: "0.82rem", minWidth: 0 }}>{rxn.title_kk}</span>
                      <span className="chem-mono" style={{ fontSize: "0.75rem", color: "var(--accent-primary)", whiteSpace: "nowrap" }}>
                        {rxn.reactants.map(formulaOf).join(" + ")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Acid-Base Titration Simulator + Live pH S-Curve */}
          {workbenchTab === "titration" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <h3 style={{ fontSize: "1.02rem" }}>Қышқыл-сілтілік титрлеу бюреткасы (25.0 мл аналит)</h3>
                <p style={{ fontSize: "0.82rem", marginTop: "2px" }}>
                  Индикатор: {titrationData?.indicator_kk || "фенолфталеин"}. Эквиваленттік нүкте ≈ {eqVol ? Number(eqVol).toFixed(1) : "—"} мл.
                </p>
              </div>

              <select
                className="select-field"
                value={titrationSysId}
                onChange={(e) => {
                  setTitrationSysId(e.target.value);
                  setAddedTitrantMl(0);
                  setAutoDrip(false);
                  setActiveStation("Station_Titration");
                }}
                aria-label="Титрлеу жүйесі"
              >
                {titrationSystems.map((sys) => (
                  <option key={sys.id} value={sys.id}>
                    {sys.title_kk || `${sys.analyte_formula} + ${sys.titrant_formula}`}
                  </option>
                ))}
              </select>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Аналит C(M)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.02"
                    max="1.0"
                    className="input-field chem-mono"
                    value={analyteMolarity}
                    onChange={(e) => setAnalyteMolarity(Math.max(0.01, Number(e.target.value)))}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Титрант C(M)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.02"
                    max="1.0"
                    className="input-field chem-mono"
                    value={titrantMolarity}
                    onChange={(e) => setTitrantMolarity(Math.max(0.01, Number(e.target.value)))}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="tag-badge teal chem-mono" style={{ fontSize: "0.9rem" }}>
                  V = {addedTitrantMl.toFixed(1)} мл
                </span>
                <span className="tag-badge amber chem-mono" style={{ fontSize: "0.9rem" }}>
                  pH = {currentTitrationPoint.ph?.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="50"
                step="0.2"
                className="range-slider"
                value={addedTitrantMl}
                onChange={(e) => setAddedTitrantMl(Number(e.target.value))}
                aria-label="Қосылған титрант көлемі (мл)"
              />

              <button
                type="button"
                className={autoDrip ? "btn-secondary is-active" : "btn-primary"}
                disabled={addedTitrantMl >= 50 || !titrationReady}
                onClick={() => {
                  setActiveStation("Station_Titration");
                  setAutoDrip((v) => !v);
                }}
              >
                {autoDrip ? <Pause size={16} /> : <Play size={16} />}
                {autoDrip ? "Тоқтату" : "Автоматты тамшылату (эквиваленттік нүктеде өзі тоқтайды)"}
              </button>

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {[0.2, 1.0, 5.0].map((dv) => (
                  <button
                    key={dv}
                    type="button"
                    className="btn-secondary chem-mono"
                    style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                    disabled={!titrationReady}
                    onClick={() => setAddedTitrantMl((v) => Math.min(50, Number((v + dv).toFixed(2))))}
                  >
                    +{dv} мл
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: "0.8rem" }}
                  onClick={() => {
                    setAutoDrip(false);
                    setAddedTitrantMl(0);
                  }}
                >
                  <RotateCcw size={14} />
                  Бюретканы қайта толтыру
                </button>
              </div>

              {titrationData && (
                <TitrationCurveSVG
                  points={titrationData.points || []}
                  currentVol={addedTitrantMl}
                  eqVol={titrationData.equivalenceVolMl}
                  eqPh={titrationData.equivalencePh}
                />
              )}
            </div>
          )}

          {/* Жалын сынағы */}
          {workbenchTab === "flame" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="connect-row" aria-label="Бунзен жанарғысын басқару">
                <button type="button" className={`btn-secondary ${burnerOn ? "is-active" : ""}`} onClick={() => setBurnerOn((v) => !v)}>
                  <Flame size={15} /> {burnerOn ? "Жанарғы жанып тұр — сөндіру" : "Жанарғыны жағу"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setFlorenceOnTripod((v) => !v)}>
                  {florenceOnTripod ? "Колбаны штативтен алу" : "Колбаны штативке қою"}
                </button>
              </div>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>
                  Бунзен жанарғысындағы катиондардың жалындық сыны
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  {FLAME_IONS.map((ion) => (
                    <button
                      key={ion.id}
                      type="button"
                      className={`btn-secondary ${activeFlameIon.id === ion.id ? "is-active" : ""}`}
                      style={{ justifyContent: "flex-start", padding: "7px 9px", fontSize: "0.8rem" }}
                      onClick={() => {
                        setActiveFlameIon(ion);
                        setActiveStation("Station_FlameBunsen");
                      }}
                    >
                      <span
                        style={{
                          width: "11px",
                          height: "11px",
                          borderRadius: "3px",
                          backgroundColor: ion.hex,
                          flexShrink: 0,
                        }}
                      />
                      <span>{ion.ion}</span>
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: "8px", fontSize: "0.83rem", color: "var(--ink-secondary)" }}>
                  Спектрлік сызық: <span className="chem-mono">{activeFlameIon.nm}</span> — {activeFlameIon.label_kk}
                </div>
              </div>
            </div>
          )}

          {/* Гальваникалық элемент */}
          {workbenchTab === "galvanic" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="connect-status" aria-label="Тізбектің күйі">
                {[
                  ["wireZn", "Zn → «−» сымы", galvanicWires.zn],
                  ["wireCu", "Cu → «+» сымы", galvanicWires.cu],
                  ["saltBridge", "Тұз көпірі (KNO₃)", saltBridge],
                ].map(([kind, label, on]) => (
                  <button
                    key={kind}
                    type="button"
                    className={`connect-chip ${on ? "is-on" : ""}`}
                    onClick={() => handleConnect(kind, !on)}
                    aria-pressed={on}
                  >
                    <span className="connect-dot" aria-hidden="true" />
                    {label}: {on ? "жалғанған" : "жоқ"}
                  </button>
                ))}
              </div>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>
                  Гальваникалық элемент және Нернст ЭҚК калькуляторы
                </h3>
                <select
                  className="select-field"
                  value={activeCellId}
                  onChange={(e) => {
                    setActiveCellId(e.target.value);
                    setActiveStation("Station_Electrochem");
                  }}
                  aria-label="Гальваникалық ұяшық"
                >
                  {galvanicCells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title_kk || `${c.anode_symbol} | ${c.cathode_symbol} (E° = ${c.e0_cell} В)`}
                    </option>
                  ))}
                </select>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
                  <div>
                    <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>[Анод ионы], М</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.001"
                      max="5"
                      className="input-field chem-mono"
                      value={concAnode}
                      onChange={(e) => setConcAnode(Math.max(0.0001, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>[Катод ионы], М</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.001"
                      max="5"
                      className="input-field chem-mono"
                      value={concCathode}
                      onChange={(e) => setConcCathode(Math.max(0.0001, Number(e.target.value)))}
                    />
                  </div>
                </div>

                {nernstResult && (
                  <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                    <div className="chem-mono" style={{ fontSize: "1rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                      E(Нернст) = {emf.toFixed(4)} В
                    </div>
                    <div className="chem-mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: "3px" }}>
                      {nernstResult.overall_equation}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: 14 Step-by-Step School Lab Protocols */}
          {workbenchTab === "guided" && activeExperiment && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <select
                className="select-field"
                value={activeExperiment.id}
                onChange={(e) => {
                  const exp = guidedExperiments.find((x) => x.id === e.target.value);
                  setSelectedExpId(e.target.value);
                  setExpStepIdx(0);
                  setActiveStation(stationForGuidedStep(exp?.steps?.[0]));
                  playGuidedStep(exp, 0);
                }}
                aria-label="Зертханалық жұмыс хаттамасы"
              >
                {guidedExperiments.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.grade_level ? `${exp.grade_level} · ` : ""}
                    {exp.title_kk}
                  </option>
                ))}
              </select>

              <div style={{ fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
                <strong>Мақсаты:</strong> {activeExperiment.objective_kk}
              </div>

              {activeExperiment.steps?.[expStepIdx] && (
                <div style={{ padding: "12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent-primary)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <span className="tag-badge teal">
                      Қадам {expStepIdx + 1} / {activeExperiment.steps.length}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      3D: {stationLabel(stationForGuidedStep(activeExperiment.steps[expStepIdx]))}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.94rem", marginTop: "6px" }}>
                    {activeExperiment.steps[expStepIdx].title_kk}
                  </div>
                  <p style={{ fontSize: "0.86rem", marginTop: "4px" }}>
                    {activeExperiment.steps[expStepIdx].instruction_kk}
                  </p>
                  {activeExperiment.steps[expStepIdx].safety_tip_kk && (
                    <p style={{ fontSize: "0.79rem", color: "var(--accent-amber)", marginTop: "6px" }}>
                      Қауіпсіздік: {activeExperiment.steps[expStepIdx].safety_tip_kk}
                    </p>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={expStepIdx <= 0}
                  onClick={() => handleStepExperiment(expStepIdx - 1)}
                >
                  Алдыңғы қадам
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={isPouring || expStepIdx >= (activeExperiment.steps?.length || 1) - 1}
                  onClick={() => handleStepExperiment(expStepIdx + 1)}
                >
                  {isPouring ? "3D-де орындалуда…" : "Келесі қадамды орындау"}
                </button>
              </div>

              {activeExperiment.conclusion_kk && (
                <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  <strong>Қорытынды:</strong> {activeExperiment.conclusion_kk}
                </div>
              )}
            </div>
          )}

          {/* Student Lab Session Log */}
          {journalLog.length > 0 && (
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
              <div style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px" }}>
                Зертханалық журнал жазбалары ({journalLog.length})
              </div>
              {journalLog.slice(0, 3).map((item, idx) => (
                <div key={idx} style={{ fontSize: "0.77rem", color: "var(--ink-muted)", marginBottom: "4px" }}>
                  [{item.time}] {item.title}: <span className="chem-mono">{item.eq}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <QualitativeDetectivePanel />
    </div>
  );
}

function TitrationCurveSVG({ points, currentVol, eqVol, eqPh }) {
  const w = 360;
  const h = 175;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;

  const toX = (v) => padL + (Math.min(50, Math.max(0, v)) / 50) * (w - padL - padR);
  const toY = (ph) => padT + (1 - Math.min(14, Math.max(0, ph)) / 14) * (h - padT - padB);

  const revealed = points.filter((p) => p.volMl <= currentVol + 0.25);
  const fullPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.volMl).toFixed(1)} ${toY(p.ph).toFixed(1)}`)
    .join(" ");
  const activePath = revealed
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.volMl).toFixed(1)} ${toY(p.ph).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      role="img"
      aria-labelledby="tit-curve-title tit-curve-desc"
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <title id="tit-curve-title">Титрлеудің pH – көлем (мл) қисығы</title>
      <desc id="tit-curve-desc">Қосылған титрант көлеміне тәуелді ерітінді pH мәнінің өзгеруі.</desc>
      <rect x="0" y="0" width={w} height={h} rx="6" fill="var(--diag-paper)" stroke="var(--diag-rule)" />
      <line x1={padL} y1={toY(7)} x2={w - padR} y2={toY(7)} stroke="var(--diag-rule)" strokeDasharray="4,3" />
      {eqVol && (
        <line x1={toX(eqVol)} y1={padT} x2={toX(eqVol)} y2={h - padB} stroke="var(--diag-accent)" strokeDasharray="3,3" />
      )}
      {fullPath && <path d={fullPath} fill="none" stroke="var(--diag-rule)" strokeWidth="1.5" />}
      {activePath && <path d={activePath} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />}
      <text x="8" y={toY(13)} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">14</text>
      <text x="12" y={toY(7) + 3} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">7</text>
      <text x="12" y={toY(1)} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">0</text>
      <text x={w / 2} y={h - 6} textAnchor="middle" fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">
        V(титрант), 0 → 50 мл {eqVol ? `| V_экв = ${Number(eqVol).toFixed(1)} мл (pH ${Number(eqPh || 7).toFixed(1)})` : ""}
      </text>
    </svg>
  );
}
