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
  X,
} from "lucide-react";

import PlatformOverviewPage from "./pages/PlatformOverviewPage.jsx";
import PeriodicEncyclopediaPage from "./pages/PeriodicEncyclopediaPage.jsx";
import VirtualLabRoomPage from "./pages/VirtualLabRoomPage.jsx";
import ReferenceAndCalculatorsPage from "./pages/ReferenceAndCalculatorsPage.jsx";
import CurriculumAndOlympiadPage from "./pages/CurriculumAndOlympiadPage.jsx";
import SmartboardGameArenaPage from "./pages/SmartboardGameArenaPage.jsx";
import InteractiveWorkbench3D from "./components/three/InteractiveWorkbench3D.jsx";
import Molecule3DStudio from "./components/three/Molecule3DStudio.jsx";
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

const NAV_ITEMS = [
  { id: "overview", label: "Басты бет", icon: Home },
  { id: "lab", label: "3D Зертхана", icon: FlaskConical },
  { id: "molecules", label: "3D Молекулалар", icon: Orbit },
  { id: "periodic", label: "Менделеев кестесі", icon: Atom },
  { id: "curriculum", label: "Сабақтар 7–11", icon: BookOpenCheck },
  { id: "games", label: "Ойындар", icon: Gamepad2 },
  { id: "reference", label: "Есеп & Кесте", icon: Calculator },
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
  const [labView, setLabView] = useState("workbench"); // "workbench" | "room"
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
      /* ignore */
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

  const handleNavigate = (nextRoute, subView = null) => {
    setMobileNavOpen(false);
    if (nextRoute === "unt_quiz") {
      setCurriculumTabJump("unt_quiz");
      setRoute("curriculum");
    } else if (nextRoute === "lab") {
      setLabView(subView || "workbench");
      setLabStationJump("");
      setRoute("lab");
    } else {
      if (nextRoute === "curriculum") setCurriculumTabJump("curriculum");
      if (nextRoute === "games") setGameLessonJumpId("");
      setRoute(nextRoute);
    }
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
    setLabView("room");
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
      if (prev.completedLessons.includes(lessonId)) return prev;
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

  const isImmersive3D = route === "lab" || route === "molecules";

  return (
    <div className={`app-shell ${sidebarCollapsed ? "is-collapsed" : ""} ${mobileNavOpen ? "is-nav-open" : ""}`}>
      <aside className="side-nav" aria-label="Негізгі бөлімдер">
        <div className="side-nav-head">
          <button
            type="button"
            className="brand-cluster"
            onClick={() => handleNavigate("overview")}
            aria-label="QazChem 3D"
          >
            <LottieBadge src="/lottie/orbital_spin.json" size={30} />
            <div className="brand-text">
              <div className="brand-title">QazChem 3D</div>
            </div>
          </button>
          <button
            type="button"
            className="btn-icon side-nav-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Жабу"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="side-nav-body">
          <div className="side-nav-group">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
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
        </nav>

        <div className="side-nav-foot">
          <div className="side-nav-tools">
            <button
              type="button"
              className="side-nav-item"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "Күндізгі режим" : "Түнгі режим"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <span className="side-nav-label">{theme === "dark" ? "Күндізгі" : "Түнгі"}</span>
            </button>
            <button
              type="button"
              className="side-nav-item side-nav-collapse"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? "Ашу" : "Жию"}
              aria-label={sidebarCollapsed ? "Ашу" : "Жию"}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              <span className="side-nav-label">Жию</span>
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
            aria-label="Мәзір"
          >
            <Menu size={20} />
          </button>
          <span className="brand-title">QazChem 3D</span>
          <span style={{ width: 28 }} />
        </header>

        <main className={`page-container ${isImmersive3D ? "is-immersive" : ""}`}>
          <AppErrorBoundary key={`${route}-${labView}`}>
            {route === "overview" && (
              <PlatformOverviewPage
                onNavigate={handleNavigate}
                onOpenGrade={handleOpenGrade}
                gradePathways={GRADE_PATHWAYS}
              />
            )}

            {route === "lab" && (
              <>
                {labView !== "room" ? (
                  <InteractiveWorkbench3D
                    key={labView}
                    initialStudioMode={labView === "beaker" ? "beaker" : "nobook"}
                    onSwitchToFullRoom={() => setLabView("room")}
                  />
                ) : (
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
                    onSwitchToWorkbench={() => setLabView("workbench")}
                  />
                )}
              </>
            )}

            {route === "molecules" && (
              <Molecule3DStudio molecules={MOLECULES_3D_CATALOG} />
            )}

            {route === "periodic" && (
              <PeriodicEncyclopediaPage
                elements={ELEMENTS_118}
                isotopesByZ={ISOTOPES_BY_Z}
                spectraByZ={NIST_SPECTRA_BY_Z}
                literatureSources={LITERATURE_SOURCES}
              />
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
      </div>
    </div>
  );
}
