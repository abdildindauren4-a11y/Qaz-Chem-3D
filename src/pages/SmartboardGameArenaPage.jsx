import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Crown,
  Gamepad2,
  Grid,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";

import KahootBlitzGame from "../components/games/KahootBlitzGame.jsx";
import JeopardySmartboardGame from "../components/games/JeopardySmartboardGame.jsx";
import TugOfWarDuelGame from "../components/games/TugOfWarDuelGame.jsx";
import {
  MemoryMatchSmartboardGame,
  MillionaireLadderGame,
} from "../components/games/MemoryAndMillionaireGames.jsx";

const INITIAL_TEAMS = [
  { id: "t1", name: "1. Алхимиктер", score: 0 },
  { id: "t2", name: "2. Квант", score: 0 },
  { id: "t3", name: "3. Катализатор", score: 0 },
  { id: "t4", name: "4. Протон", score: 0 },
];

const GAME_CATALOG = [
  {
    id: "kahoot",
    label: "ChemKahoot! Блиц",
    badge: "Жылдамдық & Серия",
    desc: "Уақытпен жарысып 4 түсті геометриялық батырманың бірін таңдау. Жылдам жауапқа көбірек ұпай беріледі.",
    color: "#e11d48",
    bgSoft: "rgba(225, 29, 72, 0.10)",
    icon: Zap,
  },
  {
    id: "jeopardy",
    label: "Алтын Ұяшық (Jeopardy)",
    badge: "2–4 Команда",
    desc: "5 тақырыптық баған мен 100–400 ұпайлық ұяшықтар. Ішінде «×2 Еселеу» және «Ұпай тартып алу» бонустары бар.",
    color: "#2563eb",
    bgSoft: "rgba(37, 99, 235, 0.10)",
    icon: Grid,
  },
  {
    id: "tug",
    label: "Арқан Тартыс (2 Топ)",
    badge: "Тақтада 2 Оқушы",
    desc: "Тақтаның екі жағына шыққан екі оқушы бір уақытта есеп шешіп, арқанды өз тобына қарай тартады.",
    color: "#d97706",
    bgSoft: "rgba(217, 119, 6, 0.12)",
    icon: Swords,
  },
  {
    id: "memory",
    label: "Жұбын Тап (Wordwall)",
    badge: "Сәйкестендіру",
    desc: "Химиялық формулалар мен олардың атауын немесе қасиетін жылдам сәйкестендіру және жад карталарын ашу.",
    color: "#059669",
    bgSoft: "rgba(5, 150, 105, 0.11)",
    icon: Gamepad2,
  },
  {
    id: "millionaire",
    label: "Химия Миллионері",
    badge: "10 Деңгей + 3 Көмек",
    desc: "500-ден 1 000 000 ұпайға дейінгі білім сатысы. «50:50», «Зертханашы кеңесі» және «Сынып дауысы» көмектері бар.",
    color: "#0d9488",
    bgSoft: "rgba(13, 148, 136, 0.11)",
    icon: Crown,
  },
];

export default function SmartboardGameArenaPage({
  lessons = [],
  jeopardyByGrade = {},
  initialLessonId = "",
  onEarnXp,
}) {
  const initialLesson = lessons.find((l) => l.id === initialLessonId) || lessons[0];
  const [selectedGrade, setSelectedGrade] = useState(initialLesson?.grade || 8);
  const [selectedLessonId, setSelectedLessonId] = useState(initialLesson?.id || "");
  /* null = Clean Wordwall-style Game Picker Lobby; string = Focused Smartboard Play Stage */
  const [playingMode, setPlayingMode] = useState(null);
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [activeTeamIdx, setActiveTeamIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const arenaRef = useRef(null);

  const gradeLessons = useMemo(
    () => lessons.filter((l) => Number(l.grade) === Number(selectedGrade)),
    [lessons, selectedGrade]
  );

  const activeLesson = useMemo(
    () => gradeLessons.find((l) => l.id === selectedLessonId) || gradeLessons[0] || lessons[0],
    [gradeLessons, selectedLessonId, lessons]
  );

  const handleAwardPoints = (teamIdx, pts) => {
    setTeams((prev) =>
      prev.map((t, i) => (i === teamIdx ? { ...t, score: Math.max(0, t.score + pts) } : t))
    );
    if (onEarnXp) onEarnXp(Math.max(15, Math.round(pts / 20)));
  };

  const handleStealPoints = (winnerIdx, stealAmt) => {
    setTeams((prev) => {
      let maxIdx = 0;
      prev.forEach((t, idx) => {
        if (idx !== winnerIdx && t.score > prev[maxIdx].score) maxIdx = idx;
      });
      return prev.map((t, idx) => {
        if (idx === winnerIdx) return { ...t, score: t.score + stealAmt };
        if (idx === maxIdx && idx !== winnerIdx) return { ...t, score: Math.max(0, t.score - stealAmt) };
        return t;
      });
    });
  };

  const toggleSmartboardFullscreen = () => {
    const el = arenaRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const pack = activeLesson?.game_pack || {
    title_kk: "Жалпы химия",
    kahoot_questions: [],
    match_pairs: [],
    tug_prompts: [],
  };

  const activeGameMeta = GAME_CATALOG.find((g) => g.id === playingMode);

  /* ============================================================================
     SCREEN 1: CLEAN WORDWALL-STYLE LOBBY (Pick Grade + Topic -> Pick 1 of 5 Games)
     ============================================================================ */
  if (!playingMode) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <header className="section-mast" style={{ marginBottom: 0 }}>
          <div>
            <h1>Сынып Тақта Ойындары</h1>
            <p>
              Алдымен сынып пен сабақ тақырыбын таңдап, төмендегі 5 ойын форматының бірін интерактивті тақтада іске қосыңыз.
            </p>
          </div>
          <span className="tag-badge teal">Барлық 32 сабаққа дайын сұрақтар</span>
        </header>

        {/* Step 1: Clean Single-Row Grade + Topic Picker */}
        <section
          className="surface-panel mobile-stack"
          style={{
            display: "grid",
            gridTemplateColumns: "auto minmax(0, 1fr)",
            gap: "16px",
            alignItems: "center",
            padding: "16px 20px",
          }}
        >
          <div>
            <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--ink-muted)", marginBottom: "6px" }}>
              1. СЫНЫПТЫ ТАҢДАҢЫЗ
            </div>
            <div className="seg-track" role="tablist" aria-label="Сынып таңдау">
              {[7, 8, 9, 10, 11].map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={Number(selectedGrade) === g}
                  className={`seg-btn ${Number(selectedGrade) === g ? "is-active" : ""}`}
                  onClick={() => {
                    setSelectedGrade(g);
                    const first = lessons.find((l) => Number(l.grade) === g);
                    if (first) setSelectedLessonId(first.id);
                  }}
                >
                  {g}-сынып
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--ink-muted)", marginBottom: "6px" }}>
              2. САБАҚ ТАҚЫРЫБЫ ({gradeLessons.length} тақырып дайын)
            </div>
            <select
              className="select-field"
              value={activeLesson?.id || ""}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              aria-label="Ойын тақырыбын таңдау"
            >
              {gradeLessons.map((les) => (
                <option key={les.id} value={les.id}>
                  {les.quarter}-тоқсан ({les.unit_code}) · {les.title_kk}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Step 2: 5 Visual Wordwall-Style Game Mode Cards */}
        <section aria-label="Ойын форматын таңдау">
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ink-muted)", marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            3. ОЙЫН ФОРМАТЫН ТАҢДАП ІСКЕ ҚОСЫҢЫЗ
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
            {GAME_CATALOG.map((gm) => {
              const Icon = gm.icon;
              return (
                <button
                  key={gm.id}
                  type="button"
                  className="interactive-card"
                  style={{ padding: "22px", display: "flex", flexDirection: "column", gap: "12px" }}
                  onClick={() => setPlayingMode(gm.id)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "14px",
                        backgroundColor: gm.bgSoft,
                        color: gm.color,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={24} />
                    </div>
                    <span
                      className="tag-badge"
                      style={{ backgroundColor: gm.bgSoft, color: gm.color }}
                    >
                      {gm.badge}
                    </span>
                  </div>

                  <h2 style={{ fontSize: "1.2rem", marginTop: "2px" }}>{gm.label}</h2>
                  <p style={{ fontSize: "0.88rem", lineHeight: 1.52, marginBottom: "6px" }}>{gm.desc}</p>

                  <span className="card-link-cta" style={{ color: gm.color }}>
                    <Play size={15} fill="currentColor" /> Ойынды бастау
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  /* ============================================================================
     SCREEN 2: FOCUSED SMARTBOARD PLAY STAGE (Zero Setup Clutter!)
     ============================================================================ */
  return (
    <div
      ref={arenaRef}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        backgroundColor: isFullscreen ? "var(--bg-canvas)" : undefined,
        padding: isFullscreen ? "24px" : undefined,
        overflowY: isFullscreen ? "auto" : undefined,
      }}
    >
      {/* Sleek Single-Bar Smartboard Header + Inline Team Scoreboard */}
      <div
        className="surface-panel"
        style={{
          padding: "12px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "8px 13px" }}
            onClick={() => setPlayingMode(null)}
          >
            <ArrowLeft size={16} />
            Ойын ауыстыру
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--ink-primary)", whiteSpace: "nowrap" }}>
              {activeGameMeta?.label} · <span style={{ color: "var(--accent-primary)" }}>{selectedGrade}-сынып</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", maxWidth: "260px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {activeLesson?.title_kk}
            </div>
          </div>
        </div>

        {/* Compact Inline 4-Team Score Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {teams.map((tm, idx) => {
            const isTurn = idx === activeTeamIdx;
            return (
              <div
                key={tm.id}
                onClick={() => setActiveTeamIdx(idx)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "6px 11px",
                  borderRadius: "10px",
                  cursor: "pointer",
                  border: `1.5px solid ${isTurn ? "var(--accent-amber)" : "var(--border-subtle)"}`,
                  backgroundColor: isTurn ? "var(--accent-amber-soft)" : "var(--bg-input)",
                }}
                title="Кезекті осы командаға беру үшін басыңыз"
              >
                <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>{tm.name}</span>
                <span className="chem-mono" style={{ fontSize: "0.98rem", fontWeight: 800, color: "var(--accent-primary)" }}>
                  {tm.score}
                </span>
                <button
                  type="button"
                  style={{
                    border: "none",
                    background: "transparent",
                    padding: "2px",
                    color: "var(--ink-muted)",
                    display: "inline-flex",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAwardPoints(idx, 100);
                  }}
                  title="+100 ұпай"
                >
                  <Plus size={13} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Clean Icon Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setMuted((m) => !m)}
            title={muted ? "Дыбысты қосу" : "Дыбысты өшіру"}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setTeams(INITIAL_TEAMS)}
            title="Команда ұпайларын нөлдеу"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={toggleSmartboardFullscreen}
            title={isFullscreen ? "Толық экраннан шығу" : "Толық экран"}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Focused Game Board */}
      {playingMode === "kahoot" && (
        <KahootBlitzGame
          questions={pack.kahoot_questions}
          packTitle={pack.title_kk}
          teams={teams}
          activeTeamIdx={activeTeamIdx}
          onAwardPoints={handleAwardPoints}
          onAdvanceTeam={() => setActiveTeamIdx((i) => (i + 1) % teams.length)}
          muted={muted}
        />
      )}

      {playingMode === "jeopardy" && (
        <JeopardySmartboardGame
          categories={jeopardyByGrade[selectedGrade] || jeopardyByGrade[8] || []}
          grade={selectedGrade}
          teams={teams}
          activeTeamIdx={activeTeamIdx}
          onAwardPoints={handleAwardPoints}
          onStealPoints={handleStealPoints}
          onAdvanceTeam={() => setActiveTeamIdx((i) => (i + 1) % teams.length)}
          muted={muted}
        />
      )}

      {playingMode === "tug" && (
        <TugOfWarDuelGame
          prompts={pack.tug_prompts}
          teams={teams}
          onAwardPoints={handleAwardPoints}
          muted={muted}
        />
      )}

      {playingMode === "memory" && (
        <MemoryMatchSmartboardGame
          pairs={pack.match_pairs}
          activeTeamIdx={activeTeamIdx}
          onAwardPoints={handleAwardPoints}
          muted={muted}
        />
      )}

      {playingMode === "millionaire" && (
        <MillionaireLadderGame
          questions={pack.kahoot_questions}
          activeTeamIdx={activeTeamIdx}
          onAwardPoints={handleAwardPoints}
          muted={muted}
        />
      )}
    </div>
  );
}
