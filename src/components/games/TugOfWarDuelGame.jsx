import React, { useEffect, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import Game3DVisual from "../three/Game3DVisual.jsx";
import { playSoundEffect } from "../../engines/gameSoundEngine.js";

export default function TugOfWarDuelGame({
  prompts = [],
  teams = [],
  onAwardPoints,
  muted = false,
}) {
  const [ropeStep, setRopeStep] = useState(0); // -5 (Left/Blue wins) .. +5 (Right/Coral wins)
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(1);
  const [winnerSide, setWinnerSide] = useState(null);

  useEffect(() => {
    setRopeStep(0);
    setLeftIdx(0);
    setRightIdx(prompts.length > 1 ? 1 : 0);
    setWinnerSide(null);
  }, [prompts]);

  if (!prompts.length) return null;

  const leftTeamName = teams[0]?.name || "1-Топ (Көк)";
  const rightTeamName = teams[1]?.name || "2-Топ (Қызыл)";

  const handleSideAnswer = (side, chosenOpt) => {
    if (winnerSide) return;
    const item = prompts[side === "left" ? leftIdx % prompts.length : rightIdx % prompts.length];
    const isRight = chosenOpt === item.correct_index;

    if (isRight) {
      playSoundEffect("correct", muted);
      const delta = side === "left" ? -1 : 1;
      const nextStep = Math.max(-5, Math.min(5, ropeStep + delta));
      setRopeStep(nextStep);
      if (nextStep <= -5) {
        setWinnerSide("left");
        playSoundEffect("victory", muted);
        if (onAwardPoints) onAwardPoints(0, 500);
      } else if (nextStep >= 5) {
        setWinnerSide("right");
        playSoundEffect("victory", muted);
        if (onAwardPoints) onAwardPoints(1, 500);
      }
    } else {
      playSoundEffect("wrong", muted);
      // Wrong tap pushes rope 1 step toward opponent!
      const penalty = side === "left" ? 1 : -1;
      const nextStep = Math.max(-5, Math.min(5, ropeStep + penalty));
      setRopeStep(nextStep);
    }

    if (side === "left") setLeftIdx((i) => i + 1);
    else setRightIdx((i) => i + 1);
  };

  const resetDuel = () => {
    setRopeStep(0);
    setLeftIdx((i) => i + 1);
    setRightIdx((i) => i + 2);
    setWinnerSide(null);
  };

  const markerPct = 50 + (ropeStep / 5) * 42;
  const leftQ = prompts[leftIdx % prompts.length];
  const rightQ = prompts[rightIdx % prompts.length];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Visual Smartboard Tug-of-War Rope Arena */}
      <div className="surface-panel" style={{ padding: "18px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", fontWeight: 700 }}>
          <span style={{ color: "#38bdf8", fontSize: "1.05rem" }}>◀ {leftTeamName} (Сол жақ тақта)</span>
          <span className="chem-mono" style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
            АРҚАН ТАРТЫС · ±5 қадам жеңіс
          </span>
          <span style={{ color: "var(--accent-coral)", fontSize: "1.05rem" }}>{rightTeamName} (Оң жақ тақта) ▶</span>
        </div>

        <div
          style={{
            position: "relative",
            height: "36px",
            borderRadius: "18px",
            background: "linear-gradient(90deg, rgba(2,132,199,0.28) 0%, var(--bg-input) 50%, rgba(225,91,69,0.28) 100%)",
            border: "2px solid var(--border-strong)",
          }}
        >
          {/* Center line */}
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "2px", backgroundColor: "var(--ink-muted)" }} />
          {/* Rope Knot Trophy Marker */}
          <div
            style={{
              position: "absolute",
              left: `${markerPct}%`,
              top: "50%",
              transform: "translate(-50%, -50%)",
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              backgroundColor: "var(--accent-amber)",
              color: "#0b1017",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              boxShadow: "0 0 18px rgba(245,158,11,0.5)",
              transition: "left 220ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <Trophy size={22} />
          </div>
        </div>

        {winnerSide && (
          <div style={{ textAlign: "center", marginTop: "16px" }}>
            <h3 style={{ fontSize: "1.4rem", color: "var(--accent-emerald)" }}>
              Жеңімпаз: {winnerSide === "left" ? leftTeamName : rightTeamName}! (+500 командалық ұпай)
            </h3>
            <button type="button" className="btn-primary" style={{ marginTop: "10px" }} onClick={resetDuel}>
              <RotateCcw size={16} />
              Жаңа дуэль бастау
            </button>
          </div>
        )}
      </div>

      {/* Split-Screen Simultaneous 2-Student Smartboard Touch Panels */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
        {/* Left Student Panel */}
        <div className="surface-panel" style={{ borderTop: "4px solid #0284c7", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <strong style={{ color: "#38bdf8" }}>{leftTeamName}</strong>
            <span className="chem-mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>Сұрақ #{leftIdx + 1}</span>
          </div>
          <div style={{ fontSize: "1.05rem", fontWeight: 600, minHeight: "56px" }}>{leftQ.prompt_kk}</div>
          <Game3DVisual questionText={leftQ.prompt_kk} height={170} compact />
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {leftQ.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={Boolean(winnerSide)}
                className="btn-secondary"
                style={{ justifyContent: "flex-start", textAlign: "left", minHeight: "54px", fontSize: "0.95rem" }}
                onClick={() => handleSideAnswer("left", idx)}
              >
                <strong className="chem-mono" style={{ marginRight: "8px", color: "#38bdf8" }}>{String.fromCharCode(65 + idx)})</strong>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Student Panel */}
        <div className="surface-panel" style={{ borderTop: "4px solid var(--accent-coral)", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <strong style={{ color: "var(--accent-coral)" }}>{rightTeamName}</strong>
            <span className="chem-mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>Сұрақ #{rightIdx + 1}</span>
          </div>
          <div style={{ fontSize: "1.05rem", fontWeight: 600, minHeight: "56px" }}>{rightQ.prompt_kk}</div>
          <Game3DVisual questionText={rightQ.prompt_kk} height={170} compact />
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {rightQ.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={Boolean(winnerSide)}
                className="btn-secondary"
                style={{ justifyContent: "flex-start", textAlign: "left", minHeight: "54px", fontSize: "0.95rem" }}
                onClick={() => handleSideAnswer("right", idx)}
              >
                <strong className="chem-mono" style={{ marginRight: "8px", color: "var(--accent-coral)" }}>{String.fromCharCode(65 + idx)})</strong>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
