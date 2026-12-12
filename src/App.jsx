import React, { Suspense, lazy, useEffect, useState } from "react";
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

import { Route, Switch, useLocation, useParams, useSearch } from "wouter";
import LottieBadge from "./components/common/LottieBadge.jsx";
import AppErrorBoundary from "./components/common/AppErrorBoundary.jsx";
import {
  ROUTE_BY_ID,
  curriculumPath,
  gamesPath,
  labPath,
  labViewForSlug,
  pathForNavigate,
  readCurriculumParams,
  readGamesParams,
  readLabParams,
  routeIdForPath,
} from "./routes/routeTable.js";
import {
  loadProgressState,
  playSoundEffect,
  saveProgressState,
} from "./engines/gameSoundEngine.js";

// Әр бөлім өз файлында: бет ашылғанда ғана жүктеледі
const OverviewRoute = lazy(() => import("./routes/OverviewRoute.jsx"));
const LabRoute = lazy(() => import("./routes/LabRoute.jsx"));
const LightBenchRoute = lazy(() => import("./routes/LightBenchRoute.jsx"));
const MoleculesRoute = lazy(() => import("./routes/MoleculesRoute.jsx"));
const PeriodicRoute = lazy(() => import("./routes/PeriodicRoute.jsx"));
const CurriculumRoute = lazy(() => import("./routes/CurriculumRoute.jsx"));
const GamesRoute = lazy(() => import("./routes/GamesRoute.jsx"));
const ReferenceRoute = lazy(() => import("./routes/ReferenceRoute.jsx"));
const NotFoundPage = lazy(() => import("./routes/NotFoundPage.jsx"));

const NAV_ICONS = { overview: Home, lab: FlaskConical, molecules: Orbit, periodic: Atom, curriculum: BookOpenCheck, games: Gamepad2, reference: Calculator };
const NAV_ITEMS = Object.keys(NAV_ICONS).map((id) => ({ id, label: ROUTE_BY_ID[id].label, icon: NAV_ICONS[id] }));

function PageLoading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Жүктелуде…
    </div>
  );
}

/* /zerthana және /zerthana/:korinis */
function LabScreen({ navigate }) {
  const { korinis } = useParams();
  const search = useSearch();
  const labView = labViewForSlug(korinis);
  if (!labView) return <NotFoundPage />;
  if (labView === "lightbench") return <LightBenchRoute />;
  const { protocol, station } = readLabParams(search);
  return <LabRoute labView={labView} protocolId={protocol} stationId={station} onSwitchView={(v) => navigate(labPath(v))} />;
}

const SIDEBAR_KEY = "qazchem.sidebarCollapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

export default function App() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const route = routeIdForPath(location);
  const [theme, setTheme] = useState("light");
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

  // Бетке өту: URL өзгереді (тарихқа жазылады, «Артқа» сайттың ішінде қалады)
  const navigate = (to) => {
    setMobileNavOpen(false);
    setLocation(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNavigate = (nextRoute, subView = null) => navigate(pathForNavigate(nextRoute, subView));
  const handleOpenGrade = (grade) => navigate(curriculumPath({ grade: String(grade) }));
  const handleOpenLabProtocol = (protocolId) => navigate(labPath("room", { protocol: protocolId || "" }));
  const handleOpenLessonGame = (lessonId) => navigate(gamesPath({ lesson: lessonId || "" }));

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
          <AppErrorBoundary key={location}>
            <Suspense fallback={<PageLoading />}>
              <Switch>
                <Route path="/">
                  <OverviewRoute onNavigate={handleNavigate} onOpenGrade={handleOpenGrade} />
                </Route>
                <Route path="/zerthana">
                  <LabScreen navigate={navigate} />
                </Route>
                <Route path="/zerthana/:korinis">
                  <LabScreen navigate={navigate} />
                </Route>
                <Route path="/molekulalar">
                  <MoleculesRoute />
                </Route>
                <Route path="/keste">
                  <PeriodicRoute />
                </Route>
                <Route path="/sabaqtar">
                  <CurriculumRoute
                    {...readCurriculumParams(search)}
                    completedLessons={progress.completedLessons}
                    onToggleCompleteLesson={handleToggleCompleteLesson}
                    onOpenLabProtocol={handleOpenLabProtocol}
                    onOpenLessonGame={handleOpenLessonGame}
                  />
                </Route>
                <Route path="/oiyndar">
                  <GamesRoute lessonId={readGamesParams(search).lesson} onEarnXp={handleEarnXp} />
                </Route>
                <Route path="/anyqtama">
                  <ReferenceRoute />
                </Route>
                <Route>
                  <NotFoundPage />
                </Route>
              </Switch>
            </Suspense>
          </AppErrorBoundary>
        </main>
      </div>
    </div>
  );
}
