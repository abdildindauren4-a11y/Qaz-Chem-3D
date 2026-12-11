import React, { Suspense, lazy } from "react";
import {
  ArrowRight,
  Atom,
  BookOpenCheck,
  Calculator,
  FlaskConical,
  Gamepad2,
  Layers,
  Orbit,
} from "lucide-react";
// 3D алдын ала көрініс (three.js) бет мәтіні шыққаннан кейін бөлек жүктеледі
const LabRoom3DStage = lazy(() => import("../components/three/LabRoom3DStage.jsx"));

export default function PlatformOverviewPage({
  onNavigate,
  onOpenGrade,
  gradePathways = [],
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Clean Minimalist Hero + Live 3D Preview */}
      <section className="hero-split-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", justifyContent: "center" }}>
          <h1 style={{ fontSize: "clamp(1.9rem, 3vw, 2.55rem)", lineHeight: 1.15 }}>
            Интерактивті 3D Химия Платформасы
          </h1>

          <p style={{ fontSize: "0.98rem", maxWidth: "46ch", color: "var(--ink-secondary)" }}>
            Шынайы 3D құралдармен тәжірибе жасаңыз, молекулаларды 3D кеңістікте құрастырыңыз және 7–11 сынып сабақтарын ашыңыз.
          </p>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "4px" }}>
            <button type="button" className="btn-primary" onClick={() => onNavigate("lab", "workbench")}>
              <FlaskConical size={17} />
              3D Конструктор
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate("lab", "beaker")}>
              <FlaskConical size={17} />
              BEAKER 3D
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate("molecules")}>
              <Orbit size={17} />
              3D Молекулалар
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate("lab", "room")}>
              <Layers size={17} />
              3D Зал
            </button>
          </div>
        </div>

        <div>
          <Suspense fallback={<div className="stage-3d-frame" style={{ height: "450px" }} aria-busy="true" />}>
          <LabRoom3DStage
            activeStation="overview"
            onSelectStation={() => onNavigate("lab", "room")}
            labVisualState={{
              reactionColor: "#10b981",
              titrationColor: "#f472b6",
              flameColor: "#38bdf8",
            }}
            showLabels={false}
            compactHud={true}
          />
          </Suspense>
        </div>
      </section>

      {/* Clean 4-Card Section Grid */}
      <section className="clean-overview-4grid">
        <button type="button" className="interactive-card clean-nav-card" onClick={() => onNavigate("curriculum")}>
          <div className="clean-card-icon teal"><BookOpenCheck size={20} /></div>
          <div>
            <h3>Сабақтар 7–11</h3>
            <p>Презентациялар, ҚМЖ және ҰБТ есептері</p>
          </div>
          <ArrowRight size={16} />
        </button>

        <button type="button" className="interactive-card clean-nav-card" onClick={() => onNavigate("periodic")}>
          <div className="clean-card-icon blue"><Atom size={20} /></div>
          <div>
            <h3>Менделеев кестесі</h3>
            <p>118 элемент, 3D атом және орбитальдар</p>
          </div>
          <ArrowRight size={16} />
        </button>

        <button type="button" className="interactive-card clean-nav-card" onClick={() => onNavigate("games")}>
          <div className="clean-card-icon amber"><Gamepad2 size={20} /></div>
          <div>
            <h3>Тақта ойындары</h3>
            <p>Kahoot, Алтын ұяшық, Арқан тартыс</p>
          </div>
          <ArrowRight size={16} />
        </button>

        <button type="button" className="interactive-card clean-nav-card" onClick={() => onNavigate("reference")}>
          <div className="clean-card-icon emerald"><Calculator size={20} /></div>
          <div>
            <h3>Кесте & Есептегіш</h3>
            <p>Ерігіштік кестесі мен 4 калькулятор</p>
          </div>
          <ArrowRight size={16} />
        </button>
      </section>

      {/* Compact 7–11 Grade Strip */}
      {gradePathways.length > 0 && (
        <section>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h2 style={{ fontSize: "1.18rem" }}>Сыныптар (7–11)</h2>
            <button type="button" className="btn-ghost" onClick={() => onNavigate("curriculum")}>
              Барлығы <ArrowRight size={15} />
            </button>
          </div>

          <div className="grades-5-grid">
            {gradePathways.map((gp) => (
              <button
                key={gp.grade}
                type="button"
                className="interactive-card"
                style={{ padding: 0, display: "flex", flexDirection: "column" }}
                onClick={() => (onOpenGrade ? onOpenGrade(gp.grade) : onNavigate("curriculum"))}
              >
                <img
                  src={gp.banner}
                  alt={gp.title_kk}
                  style={{ width: "100%", height: "104px", objectFit: "cover", display: "block" }}
                />
                <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  <span className={`tag-badge ${gp.accent}`} style={{ alignSelf: "flex-start" }}>
                    {gp.grade}-сынып
                  </span>
                  <h3 style={{ fontSize: "0.94rem", lineHeight: 1.3 }}>
                    {gp.title_kk.split(":")[1]?.trim() || gp.title_kk}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
