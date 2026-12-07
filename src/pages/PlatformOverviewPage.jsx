import React from "react";
import {
  ArrowRight,
  Atom,
  BookOpenCheck,
  Calculator,
  Download,
  FlaskConical,
  Gamepad2,
  Orbit,
} from "lucide-react";
import LabRoom3DStage from "../components/three/LabRoom3DStage.jsx";

export default function PlatformOverviewPage({
  onNavigate,
  onOpenGrade,
  gradePathways = [],
  elementCount = 118,
  reactionCount = 147,
  moleculeCount = 65,
  lessonCount = 32,
  quizCount = 160,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
      {/* 1. Clean 2-Column Hero: Clear Message + 2 Primary Actions + Uncluttered 3D Lab */}
      <section className="hero-split-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <span className="tag-badge teal">
              ҚР 7–11 сынып оқу бағдарламасы · 3D Зертхана & Ойындар
            </span>
          </div>

          <h1 style={{ fontSize: "clamp(2rem, 3.2vw, 2.85rem)", lineHeight: 1.14 }}>
            Химияны 3D зертхана, дайын сабақтар мен тақта ойындары арқылы меңгеріңіз
          </h1>

          <p style={{ fontSize: "1.04rem", maxWidth: "54ch" }}>
            Әр тақырыпқа ғылыми кітаптар негізінде жасалған 10 слайдтық көрнекі презентация (PPTX жүктеумен), 3D тәжірибелер, № 130 ҚМЖ және 5 тақта ойыны.
          </p>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "4px" }}>
            <button type="button" className="btn-primary" onClick={() => onNavigate("curriculum")}>
              <BookOpenCheck size={18} />
              Сабақтар мен Презентациялар (7–11)
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate("lab")}>
              <FlaskConical size={18} />
              3D Зертхананы ашу
            </button>
            <a
              href="/QazChem_3D_Platform.zip"
              download="QazChem_3D_Platform.zip"
              className="btn-secondary"
              style={{ textDecoration: "none" }}
            >
              <Download size={17} />
              Сайттың ZIP файлын жүктеу (67.4 МБ)
            </a>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: "14px",
              paddingTop: "18px",
              marginTop: "4px",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <div>
              <div className="chem-mono" style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--accent-primary)" }}>
                {lessonCount * 10} слайд
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                32 сабақ × 10 слайд PPTX
              </div>
            </div>
            <div>
              <div className="chem-mono" style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--accent-secondary)" }}>
                5 формат
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                Тақта ойындары
              </div>
            </div>
            <div>
              <div className="chem-mono" style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--accent-amber)" }}>
                {reactionCount}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                3D Реакциялар
              </div>
            </div>
            <div>
              <div className="chem-mono" style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--accent-emerald)" }}>
                {elementCount}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                IUPAC Элемент
              </div>
            </div>
          </div>
        </div>

        {/* Clean Uncluttered Interactive 3D Lab Window */}
        <div>
          <LabRoom3DStage
            activeStation="overview"
            onSelectStation={() => onNavigate("lab")}
            labVisualState={{
              reactionColor: "#10b981",
              titrationColor: "#f472b6",
              flameColor: "#38bdf8",
            }}
            showLabels={false}
            compactHud={true}
          />
        </div>
      </section>

      {/* 2. Grades 7–11 Course Cards (Entire card clickable — zero redundant button boxes) */}
      {gradePathways.length > 0 && (
        <section aria-label="7–11 сынып оқу курстары">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "18px", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h2 style={{ fontSize: "1.45rem" }}>Сыныбыңызды таңдаңыз (7–11 сынып)</h2>
              <p style={{ fontSize: "0.94rem", marginTop: "4px" }}>
                І–ІV тоқсан бойынша жүйеленген тақырыптар, есептер шығару үлгісі, ҚМЖ және әр сабаққа бекітілген ойындар.
              </p>
            </div>
            <button type="button" className="btn-ghost" onClick={() => onNavigate("curriculum")}>
              Барлық 32 сабақты көру <ArrowRight size={16} />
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
                  style={{ width: "100%", height: "120px", objectFit: "cover", display: "block" }}
                />
                <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
                  <div>
                    <span className={`tag-badge ${gp.accent}`}>{gp.grade}-сынып · І–ІV тоқсан</span>
                  </div>
                  <h3 style={{ fontSize: "1.04rem", lineHeight: 1.32 }}>
                    {gp.title_kk.split(":")[1]?.trim() || gp.title_kk}
                  </h3>
                  <p style={{ fontSize: "0.82rem", lineHeight: 1.48, marginBottom: "8px" }}>
                    {gp.subtitle_kk}
                  </p>
                  <span className="card-link-cta">
                    Курсты ашу <ArrowRight size={15} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Core Platform Studios (Clean 2x2 Visual Grid) */}
      <section aria-label="Интерактивті бөлімдер">
        <div style={{ marginBottom: "18px" }}>
          <h2 style={{ fontSize: "1.45rem" }}>Интерактивті зертхана, ойындар мен анықтамалықтар</h2>
          <p style={{ fontSize: "0.94rem", marginTop: "4px" }}>
            Сабақта интерактивті тақтада қолдануға және өз бетінше зерттеуге арналған негізгі құралдар.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "18px" }}>
          <button
            type="button"
            className="interactive-card"
            style={{ padding: 0, display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) 150px" }}
            onClick={() => onNavigate("games")}
          >
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div>
                <span className="tag-badge amber">Сынып тақтасына арналған</span>
              </div>
              <h3 style={{ fontSize: "1.18rem" }}>5 Интерактивті Тақта Ойыны</h3>
              <p style={{ fontSize: "0.86rem" }}>
                ChemKahoot! Блиц, Алтын Ұяшық (Jeopardy), Арқан Тартыс, Wordwall Жұбын Тап және Химия Миллионері.
              </p>
              <span className="card-link-cta" style={{ paddingTop: "6px" }}>
                <Gamepad2 size={16} /> Ойын таңдау <ArrowRight size={15} />
              </span>
            </div>
            <img
              src="/illustrations/smartboard_arena.jpg"
              alt="Тақта ойындары"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </button>

          <button
            type="button"
            className="interactive-card"
            style={{ padding: 0, display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) 150px" }}
            onClick={() => onNavigate("apparatus")}
          >
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div>
                <span className="tag-badge teal">Blender 4.0 · PBR Атлас</span>
              </div>
              <h3 style={{ fontSize: "1.18rem" }}>23 Зертханалық 3D Модель & Химик</h3>
              <p style={{ fontSize: "0.86rem" }}>
                Халаттағы 3D зертханашы кейіпкері, Гофман электролизері, Сокслет, Ротавапор, Спектрофотометр мен Кипп аппаратын 360° зерттеу.
              </p>
              <span className="card-link-cta" style={{ paddingTop: "6px" }}>
                3D Атласты ашу <ArrowRight size={15} />
              </span>
            </div>
            <img
              src="/models/apparatus/renders/lab_chemist_character.png"
              alt="23 3D Құрал-жабдықтар мен Зертханашы"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </button>

          <button
            type="button"
            className="interactive-card"
            style={{ padding: 0, display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) 150px" }}
            onClick={() => onNavigate("molecules")}
          >
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div>
                <span className="tag-badge teal">Кеңістіктік кристаллография</span>
              </div>
              <h3 style={{ fontSize: "1.18rem" }}>{moleculeCount} Молекула мен Кристалл 3D</h3>
              <p style={{ fontSize: "0.86rem" }}>
                Органикалық, бейорганикалық молекулалар мен кристалдық торлардың байланыс бұрыштарын 3D өлшеу.
              </p>
              <span className="card-link-cta" style={{ paddingTop: "6px" }}>
                <Orbit size={16} /> 3D Молекулаларды көру <ArrowRight size={15} />
              </span>
            </div>
            <img
              src="/illustrations/hero_chemlab.jpg"
              alt="3D Молекулалар"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </button>

          <button
            type="button"
            className="interactive-card"
            style={{ padding: "22px", display: "flex", flexDirection: "column", gap: "10px" }}
            onClick={() => onNavigate("periodic")}
          >
            <div style={{ width: "42px", height: "42px", borderRadius: "12px", backgroundColor: "var(--accent-primary-soft)", color: "var(--accent-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Atom size={22} />
            </div>
            <h3 style={{ fontSize: "1.16rem" }}>Менделеев Энциклопедиясы (118 элемент)</h3>
            <p style={{ fontSize: "0.88rem" }}>
              Кванттық ұяшықтар, 0–5500 K фазалық симулятор, 696 изотоп, NIST спектрлері және әр элементтің 3D үлгісі.
            </p>
            <span className="card-link-cta" style={{ paddingTop: "4px" }}>
              Энциклопедияны ашу <ArrowRight size={15} />
            </span>
          </button>

          <button
            type="button"
            className="interactive-card"
            style={{ padding: "22px", display: "flex", flexDirection: "column", gap: "10px" }}
            onClick={() => onNavigate("reference")}
          >
            <div style={{ width: "42px", height: "42px", borderRadius: "12px", backgroundColor: "var(--accent-secondary-soft)", color: "var(--accent-secondary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Calculator size={22} />
            </div>
            <h3 style={{ fontSize: "1.16rem" }}>Ерігіштік кестесі, Калькуляторлар & {quizCount} ҰБТ сұрақ</h3>
            <p style={{ fontSize: "0.88rem" }}>
              24×18 ерігіштік матрицасы, Бекетов қатары, химиялық теңдеу теңестіргіш және молярлық/газ есептегіштер.
            </p>
            <span className="card-link-cta" style={{ paddingTop: "4px" }}>
              Анықтама мен есептегіштер <ArrowRight size={15} />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
