import React, { useEffect, useState } from "react";
import {
  Atom,
  BookOpenCheck,
  Calculator,
  Download,
  FlaskConical,
  Gamepad2,
  Home,
  Moon,
  Orbit,
  Sun,
  Zap,
} from "lucide-react";

import PlatformOverviewPage from "./pages/PlatformOverviewPage.jsx";
import PeriodicEncyclopediaPage from "./pages/PeriodicEncyclopediaPage.jsx";
import VirtualLabRoomPage from "./pages/VirtualLabRoomPage.jsx";
import ReferenceAndCalculatorsPage from "./pages/ReferenceAndCalculatorsPage.jsx";
import CurriculumAndOlympiadPage from "./pages/CurriculumAndOlympiadPage.jsx";
import SmartboardGameArenaPage from "./pages/SmartboardGameArenaPage.jsx";
import Molecule3DStudio from "./components/three/Molecule3DStudio.jsx";
import Apparatus3DStudio from "./components/three/Apparatus3DStudio.jsx";
import LottieBadge from "./components/common/LottieBadge.jsx";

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
import { APPARATUS_3D_CATALOG } from "./data/apparatus3DCatalog.js";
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

/* 6 Clean, Unmistakable Top-Level Destinations (Never wraps onto 2 rows on desktop) */
const NAV_ROUTES = [
  { id: "overview", label: "Басты бет", icon: Home },
  { id: "curriculum", label: "Сабақтар 7–11", icon: BookOpenCheck },
  { id: "games", label: "Тақта ойындары", icon: Gamepad2 },
  { id: "lab", label: "3D Зертхана", icon: FlaskConical },
  { id: "periodic", label: "Менделеев 118", icon: Atom },
  { id: "reference", label: "Кесте & Есеп", icon: Calculator },
];

export default function App() {
  const [route, setRoute] = useState("overview");
  const [labSubMode, setLabSubMode] = useState("room"); // "room" | "apparatus" | "molecules"
  const [theme, setTheme] = useState("light");
  const [labProtocolJumpId, setLabProtocolJumpId] = useState("");
  const [labStationJumpId, setLabStationJumpId] = useState("");
  const [gameLessonJumpId, setGameLessonJumpId] = useState("");
  const [curriculumGradeJump, setCurriculumGradeJump] = useState("8");
  const [curriculumTabJump, setCurriculumTabJump] = useState("curriculum");
  const [progress, setProgress] = useState(() => loadProgressState());

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  const handleNavigate = (nextRoute) => {
    if (nextRoute === "molecules") {
      setLabSubMode("molecules");
      setRoute("lab");
    } else if (nextRoute === "apparatus") {
      setLabSubMode("apparatus");
      setRoute("lab");
    } else if (nextRoute === "unt_quiz") {
      setCurriculumTabJump("unt_quiz");
      setRoute("curriculum");
    } else {
      if (nextRoute === "lab") setLabSubMode("room");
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
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="brand-cluster"
            onClick={() => handleNavigate("overview")}
            aria-label="QazChem 3D басты бетке өту"
          >
            <LottieBadge src="/lottie/orbital_spin.json" size={32} />
            <div style={{ textAlign: "left" }}>
              <div className="brand-title">QazChem 3D</div>
              <div className="brand-subtitle">Цифрлық химия платформасы</div>
            </div>
          </button>

          <nav className="main-nav" aria-label="Негізгі бөлімдер">
            {NAV_ROUTES.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-tab ${active ? "is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => handleNavigate(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <a
              href="/QazChem_3D_Platform.zip"
              download="QazChem_3D_Platform.zip"
              className="btn-secondary"
              style={{ padding: "6px 11px", fontSize: "0.8rem", textDecoration: "none" }}
              title="Толық сайт жобасын ZIP архив ретінде жүктеп алу (67.4 МБ)"
            >
              <Download size={14} />
              <span>ZIP</span>
            </a>
            <span className="tag-badge amber chem-mono" title="Оқушы жинаған білім тәжірибесі (XP)">
              <Zap size={13} /> {progress.xp} XP
            </span>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "Күндізгі жарық режимге ауысу" : "Түнгі қараңғы режимге ауысу"}
              aria-label={theme === "dark" ? "Күндізгі режим" : "Түнгі режим"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      <main className="page-container">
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
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div className="seg-track" role="tablist" aria-label="3D Зертхана бөлімдері">
                <button
                  type="button"
                  role="tab"
                  aria-selected={labSubMode === "room"}
                  className={`seg-btn ${labSubMode === "room" ? "is-active" : ""}`}
                  onClick={() => setLabSubMode("room")}
                >
                  <FlaskConical size={16} />
                  3D Зертхана залы ({CHEMICAL_REACTIONS_DB.length} реакция)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={labSubMode === "apparatus"}
                  className={`seg-btn ${labSubMode === "apparatus" ? "is-active" : ""}`}
                  onClick={() => setLabSubMode("apparatus")}
                >
                  <Zap size={16} />
                  3D Құрал-жабдықтар ({APPARATUS_3D_CATALOG.length} PBR)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={labSubMode === "molecules"}
                  className={`seg-btn ${labSubMode === "molecules" ? "is-active" : ""}`}
                  onClick={() => setLabSubMode("molecules")}
                >
                  <Orbit size={16} />
                  3D Молекулалар & Кристалдар ({MOLECULES_3D_CATALOG.length})
                </button>
              </div>
            </div>

            {labSubMode === "room" ? (
              <VirtualLabRoomPage
                key={`${labProtocolJumpId || "default-lab"}-${labStationJumpId || "overview"}`}
                reagents={LAB_REAGENTS}
                reactionsDb={CHEMICAL_REACTIONS_DB}
                resolveMixture={resolveReagentMixture}
                guidedExperiments={GUIDED_EXPERIMENTS_3D}
                titrationSystems={TITRATION_SYSTEMS}
                computeTitration={computeTitrationCurve}
                galvanicCells={GALVANIC_CELLS_DB}
                computeNernst={computeNernstPotential}
                initialProtocolId={labProtocolJumpId}
                initialStation={labStationJumpId || "overview"}
              />
            ) : labSubMode === "apparatus" ? (
              <div>
                <header className="section-mast">
                  <div>
                    <h1>3D Зертханалық Құрал-Жабдықтар Атласы (Blender 4.0 PBR)</h1>
                    <p>
                      DIN / ISO стандарттары бойынша боросиликат шыны (IOR 1.47), сұйық мениск, ПТФЭ шүмектері және GHS қазақша таңбалауымен жасалған {APPARATUS_3D_CATALOG.length} фотореалистік 3D модель.
                    </p>
                  </div>
                  <span className="tag-badge teal chem-mono">
                    Cycles HDRI · Рентген · Бөлшектеу
                  </span>
                </header>
                <Apparatus3DStudio
                  items={APPARATUS_3D_CATALOG}
                  onJumpToStation={(st) => {
                    setLabStationJumpId(st);
                    setLabSubMode("room");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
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
          </div>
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
  );
}
