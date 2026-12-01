import React, { useEffect, useState } from "react";
import {
  Atom,
  BookOpenCheck,
  Calculator,
  FlaskConical,
  Gamepad2,
  Home,
  Menu,
  Moon,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  TestTubes,
  X,
  Zap,
} from "lucide-react";

import PlatformOverviewPage from "./pages/PlatformOverviewPage.jsx";
import PeriodicEncyclopediaPage from "./pages/PeriodicEncyclopediaPage.jsx";
import VirtualLabRoomPage from "./pages/VirtualLabRoomPage.jsx";
import ReferenceAndCalculatorsPage from "./pages/ReferenceAndCalculatorsPage.jsx";
import CurriculumAndOlympiadPage from "./pages/CurriculumAndOlympiadPage.jsx";
import SmartboardGameArenaPage from "./pages/SmartboardGameArenaPage.jsx";
import Molecule3DStudio from "./components/three/Molecule3DStudio.jsx";
import ApparatusStudio from "./components/three/ApparatusStudio.jsx";
import LottieBadge from "./components/common/LottieBadge.jsx";
import AppErrorBoundary from "./components/common/AppErrorBoundary.jsx";

import {
  ELEMENTS_118,
  ELEMENTS_BY_SYMBOL,
  LITERATURE_SOURCES,
} from "./data/elementsEncyclopedia118.js";
import {
  ISOTOPES_BY_Z,
  NIST_SPECTRA_BY_Z,
} from "./data/isotopesAndSpectra118.js";
import {
  LAB_REAGENTS,
  CHEMICAL_REACTIONS_DB,
  resolveReagentMixture,
  GUIDED_EXPERIMENTS_3D,
  TITRATION_SYSTEMS,
  computeTitrationCurve,
  GALVANIC_CELLS_DB,
  computeNernstPotential,
} from "./data/reactionsAndLabEngineData.js";
import { MOLECULES_3D_CATALOG } from "./data/moleculesAndCrystalsData.js";
import {
  SOLUBILITY_TABLE,
  ELECTROCHEMICAL_SERIES,
  ACID_BASE_INDICATORS,
  UNT_OLYMPIAD_BANK,
} from "./data/referenceTablesAndCurriculum.js";
import {
  GRADE_PATHWAYS,
  FULL_LESSONS_7_TO_11,
  JEOPARDY_BOARDS_BY_GRADE,
} from "./data/fullCurriculum7to11AndGames.js";
import {
  loadProgressState,
  playSoundEffect,
  saveProgressState,
} from "./engines/gameSoundEngine.js";

/* Бүйір панель навигациясы: бөлімдер мағынасы бойынша топтастырылған */
const NAV_GROUPS = [
  {
    title: null,
    items: [{ id: "overview", label: "Басты бет", icon: Home }],
  },
  {
    title: "Оқу",
    items: [
      { id: "curriculum", label: "Сабақтар 7–11", icon: BookOpenCheck },
      { id: "games", label: "Тақта ойындары", icon: Gamepad2 },
    ],
  },
  {
    title: "Зертхана",
    items: [
      { id: "lab", label: "3D Зертхана", icon: FlaskConical },
      { id: "molecules", label: "Молекулалар", icon: Orbit },
      { id: "apparatus", label: "3D Құралдар", icon: TestTubes },
    ],
  },
  {
    title: "Анықтамалық",
    items: [
      { id: "periodic", label: "Менделеев 118", icon: Atom },
      { id: "reference", label: "Кесте & Есеп", icon: Calculator },
    ],
  },
];

const SIDEBAR_KEY = "qazchem.sidebarCollapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

export default function App() {
  const [route, setRoute] = useState("overview");
  const [labSubMode, setLabSubMode] = useState("room"); // "room" | "molecules" | "apparatus"
  const [labStationJump, setLabStationJump] = useState("");
  const [theme, setTheme] = useState("light");
  const [labProtocolJumpId, setLabProtocolJumpId] = useState("");
  const [gameLessonJumpId, setGameLessonJumpId] = useState("");
  const [curriculumGradeJump, setCurriculumGradeJump] = useState("8");
  const [curriculumTabJump, setCurriculumTabJump] = useState("curriculum");
  const [progress, setProgress] = useState(() => loadProgressState());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readCollapsed);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Сайт іске қосылды — index.html-дегі «QazChem 3D жүктелуде…» экранын алып тастаймыз
  useEffect(() => {
    const boot = document.getElementById("boot");
    if (boot) boot.remove();
    window.__qazchemStarted = true;
  }, []);

  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, sidebarCollapsed ? "1" : "0");
    } catch {
      /* localStorage қолжетімсіз болса — елемейміз */
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  const activeNavId = route === "lab" && labSubMode !== "room" ? labSubMode : route;
  const totalLessons = FULL_LESSONS_7_TO_11.length;
  const doneLessons = progress.completedLessons.length;
  const donePct = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;

  const handleNavigate = (nextRoute) => {
    setMobileNavOpen(false);
    if (nextRoute === "molecules" || nextRoute === "apparatus") {
      setLabSubMode(nextRoute);
      setRoute("lab");
    } else if (nextRoute === "unt_quiz") {
      setCurriculumTabJump("unt_quiz");
      setRoute("curriculum");
    } else {
      if (nextRoute === "lab") {
        setLabSubMode("room");
        setLabStationJump("");
      }
      if (nextRoute === "curriculum") setCurriculumTabJump("curriculum");
      if (nextRoute === "games") setGameLessonJumpId("");
      setRoute(nextRoute);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // «3D Құралдар» → «3D зертханада қолдану»: зертхана бөлмесін сол жұмыс орнында ашу
  const handleOpenStation = (stationId) => {
    setLabProtocolJumpId("");
    setLabStationJump(stationId || "");
    setLabSubMode("room");
    setRoute("lab");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenGrade = (grade) => {
    setCurriculumGradeJump(String(grade));
    setCurriculumTabJump("curriculum");
    setRoute("curriculum");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenLabProtocol = (protocolId) => {
    setLabProtocolJumpId(protocolId || "");
    setLabSubMode("room");
    setRoute("lab");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenLessonGame = (lessonId) => {
    setGameLessonJumpId(lessonId || "");
    setRoute("games");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleCompleteLesson = (lessonId) => {
    setProgress((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      if (exists) return prev;
      playSoundEffect("correct", false);
      return {
        ...prev,
        xp: prev.xp + 50,
        completedLessons: [...prev.completedLessons, lessonId],
      };
    });
  };

  const handleEarnXp = (pts) => {
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + pts,
      gamesPlayed: prev.gamesPlayed + 1,
    }));
  };

  return (
    <div className={`app-shell ${sidebarCollapsed ? "is-collapsed" : ""} ${mobileNavOpen ? "is-nav-open" : ""}`}>
      <aside className="side-nav" aria-label="Негізгі бөлімдер">
        <div className="side-nav-head">
          <button
            type="button"
            className="brand-cluster"
            onClick={() => handleNavigate("overview")}
            aria-label="QazChem 3D басты бетке өту"
          >
            <LottieBadge src="/lottie/orbital_spin.json" size={32} />
            <div className="brand-text">
              <div className="brand-title">QazChem 3D</div>
              <div className="brand-subtitle">Цифрлық химия платформасы</div>
            </div>
          </button>
          <button
            type="button"
            className="btn-icon side-nav-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Мәзірді жабу"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="side-nav-body">
          {NAV_GROUPS.map((group, gi) => (
            <div className="side-nav-group" key={group.title || gi}>
              {group.title && <div className="side-nav-group-title">{group.title}</div>}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`side-nav-item ${active ? "is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={18} />
                    <span className="side-nav-label">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="side-nav-foot">
          <div className="progress-card" title="Оқушы жинаған білім тәжірибесі (XP)">
            <div className="progress-card-row">
              <span className="progress-xp chem-mono">
                <Zap size={14} /> {progress.xp} XP
              </span>
              <span className="progress-card-meta side-nav-label">
                {doneLessons}/{totalLessons} сабақ
              </span>
            </div>
            <div className="progress-bar side-nav-label" aria-hidden="true">
              <span style={{ width: `${donePct}%` }} />
            </div>
          </div>

          <div className="side-nav-tools">
            <button
              type="button"
              className="side-nav-item"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "Күндізгі режим" : "Түнгі режим"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <span className="side-nav-label">{theme === "dark" ? "Күндізгі режим" : "Түнгі режим"}</span>
            </button>
            <button
              type="button"
              className="side-nav-item side-nav-collapse"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? "Панельді ашу" : "Панельді жию"}
              aria-label={sidebarCollapsed ? "Панельді ашу" : "Панельді жию"}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              <span className="side-nav-label">Панельді жию</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="side-nav-backdrop" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />

      <div className="app-main">
        <header className="mobile-topbar">
          <button
            type="button"
            className="btn-icon"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Мәзірді ашу"
            aria-expanded={mobileNavOpen}
          >
            <Menu size={20} />
          </button>
          <span className="brand-title">QazChem 3D</span>
          <span className="tag-badge amber chem-mono">
            <Zap size={13} /> {progress.xp}
          </span>
        </header>

        <main className="page-container">
          <AppErrorBoundary key={`${route}-${labSubMode}`}>
            {route === "overview" && (
              <PlatformOverviewPage
                onNavigate={handleNavigate}
                onOpenGrade={handleOpenGrade}
                gradePathways={GRADE_PATHWAYS}
                elementCount={ELEMENTS_118.length}
                reactionCount={CHEMICAL_REACTIONS_DB.length}
                moleculeCount={MOLECULES_3D_CATALOG.length}
                lessonCount={FULL_LESSONS_7_TO_11.length}
                quizCount={UNT_OLYMPIAD_BANK.length}
              />
            )}

            {route === "periodic" && (
              <PeriodicEncyclopediaPage
                elements={ELEMENTS_118}
                isotopesByZ={ISOTOPES_BY_Z}
                spectraByZ={NIST_SPECTRA_BY_Z}
                literatureSources={LITERATURE_SOURCES}
              />
            )}

            {route === "lab" && (
              <>
                {labSubMode === "room" ? (
                  <VirtualLabRoomPage
                    key={labProtocolJumpId || labStationJump || "default-lab"}
                    reagents={LAB_REAGENTS}
                    reactionsDb={CHEMICAL_REACTIONS_DB}
                    resolveMixture={resolveReagentMixture}
                    guidedExperiments={GUIDED_EXPERIMENTS_3D}
                    titrationSystems={TITRATION_SYSTEMS}
                    computeTitration={computeTitrationCurve}
                    galvanicCells={GALVANIC_CELLS_DB}
                    computeNernst={computeNernstPotential}
                    initialProtocolId={labProtocolJumpId}
                    initialStation={labStationJump}
                  />
                ) : labSubMode === "apparatus" ? (
                  <div>
                    <header className="section-mast">
                      <div>
                        <h1>3D Зертханалық Құралдар</h1>
                        <p>
                          Blender-де нақты өлшемде жасалған 12 құрал: боросиликат шыны, мениск, металл және қазақша GHS затбелгілері. Айналдырып, жақындатып қараңыз.
                        </p>
                      </div>
                      <span className="tag-badge teal chem-mono">PBR · Нақты өлшем · GLB</span>
                    </header>
                    <ApparatusStudio onOpenStation={handleOpenStation} />
                  </div>
                ) : (
                  <div>
                    <header className="section-mast">
                      <div>
                        <h1>3D Молекулалар мен Кристалдық Торлар Студиясы</h1>
                        <p>
                          NIST CCCBDB және рентгендік кристаллография деректері бойынша Å дәлдігімен құрылған {MOLECULES_3D_CATALOG.length} кеңістіктік модель.
                        </p>
                      </div>
                      <span className="tag-badge teal chem-mono">
                        CPK · Қаңқалық · Диполь δ+δ−
                      </span>
                    </header>
                    <Molecule3DStudio molecules={MOLECULES_3D_CATALOG} />
                  </div>
                )}
              </>
            )}

            {route === "curriculum" && (
              <CurriculumAndOlympiadPage
                key={`${curriculumGradeJump}-${curriculumTabJump}`}
                curriculumModules={FULL_LESSONS_7_TO_11}
                gradePathways={GRADE_PATHWAYS}
                quizBank={UNT_OLYMPIAD_BANK}
                literatureSources={LITERATURE_SOURCES}
                initialGrade={curriculumGradeJump}
                initialTab={curriculumTabJump}
                completedLessons={progress.completedLessons}
                onToggleCompleteLesson={handleToggleCompleteLesson}
                onOpenLabProtocol={handleOpenLabProtocol}
                onOpenLessonGame={handleOpenLessonGame}
              />
            )}

            {route === "games" && (
              <SmartboardGameArenaPage
                key={gameLessonJumpId || "default-arena"}
                lessons={FULL_LESSONS_7_TO_11}
                jeopardyByGrade={JEOPARDY_BOARDS_BY_GRADE}
                initialLessonId={gameLessonJumpId}
                onEarnXp={handleEarnXp}
              />
            )}

            {route === "reference" && (
              <ReferenceAndCalculatorsPage
                elementsBySymbol={ELEMENTS_BY_SYMBOL}
                solubilityTable={SOLUBILITY_TABLE}
                electrochemSeries={ELECTROCHEMICAL_SERIES}
                indicators={ACID_BASE_INDICATORS}
              />
            )}
          </AppErrorBoundary>
        </main>

        <footer className="site-footer">
          <div className="site-footer-inner">
            <div>
              <strong style={{ color: "var(--ink-primary)" }}>QazChem 3D</strong> — 7–11 сынып оқушылары мен мұғалімдеріне арналған цифрлық 3D химия платформасы.
            </div>
            <div className="chem-mono" style={{ fontSize: "0.78rem" }}>
              IUPAC 2021 · NIST ASD · CODATA 2022 · ҚР ОАМ № 130 ҚМЖ ({LITERATURE_SOURCES.length} ғылыми дереккөз)
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
