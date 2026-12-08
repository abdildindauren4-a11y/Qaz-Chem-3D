import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Flame, Play, RotateCcw, Timer, XCircle } from "lucide-react";
import Game3DVisual from "../three/Game3DVisual.jsx";
import { playSoundEffect } from "../../engines/gameSoundEngine.js";

const TILE_THEMES = [
  { symbol: "▲", bg: "#be3428", border: "#f26b5e", label: "A" },
  { symbol: "◆", bg: "#155e95", border: "#4da8e8", label: "B" },
  { symbol: "●", bg: "#b86b11", border: "#f6ad3c", label: "C" },
  { symbol: "■", bg: "#0f7358", border: "#34d399", label: "D" },
];

export default function KahootBlitzGame({
  questions = [],
  packTitle = "",
  teams = [],
  activeTeamIdx = 0,
  onAwardPoints,
  onAdvanceTeam,
  muted = false,
}) {
  const [roundDuration, setRoundDuration] = useState(20);
  const [qIdx, setQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [pickedIdx, setPickedIdx] = useState(null);
  const [streak, setStreak] = useState(0);
  const [soloScore, setSoloScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setQIdx(0);
    setSecondsLeft(roundDuration);
    setPickedIdx(null);
    setStreak(0);
    setSoloScore(0);
    setFinished(false);
  }, [questions, roundDuration]);

  useEffect(() => {
    if (finished || pickedIdx !== null || !questions.length) return undefined;
    if (secondsLeft <= 0) {
      setPickedIdx(-1);
      setStreak(0);
      playSoundEffect("wrong", muted);
      return undefined;
    }
    const id = window.setTimeout(() => {
      if (secondsLeft <= 5) playSoundEffect("tick", muted);
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft, pickedIdx, finished, questions.length, muted]);

  const currentQ = questions[qIdx];
  if (!currentQ) return null;

  const handleAnswer = (optIdx) => {
    if (pickedIdx !== null) return;
    setPickedIdx(optIdx);
    const isRight = optIdx === currentQ.correct_index;
    if (isRight) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const speedFactor = 0.5 + 0.5 * (secondsLeft / Math.max(1, roundDuration));
      const mult = Math.min(2.0, 1 + (nextStreak - 1) * 0.2);
      const pts = Math.round((currentQ.points || 1000) * speedFactor * mult);
      setSoloScore((s) => s + pts);
      if (onAwardPoints) onAwardPoints(activeTeamIdx, pts);
      playSoundEffect(nextStreak >= 2 ? "streak" : "correct", muted);
    } else {
      setStreak(0);
      playSoundEffect("wrong", muted);
    }
  };

  const handleNext = () => {
    if (onAdvanceTeam) onAdvanceTeam();
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      playSoundEffect("victory", muted);
    } else {
      setQIdx((i) => i + 1);
      setPickedIdx(null);
      setSecondsLeft(roundDuration);
    }
  };

  const handleRestart = () => {
    setQIdx(0);
    setPickedIdx(null);
    setSecondsLeft(roundDuration);
    setStreak(0);
    setSoloScore(0);
    setFinished(false);
  };

  if (finished) {
    const sortedTeams = [...teams].sort((a, b) => b.score - a.score);
    return (
      <div className="surface-panel" style={{ textAlign: "center", padding: "32px 24px" }}>
        <Award size={48} style={{ color: "var(--accent-amber)", margin: "0 auto 12px" }} />
        <h2 style={{ fontSize: "1.8rem" }}>ChemKahoot! Блиц Аяқталды</h2>
        <p style={{ marginTop: "6px" }}>{packTitle} · Жиналған ұпай: <strong className="chem-mono">{soloScore}</strong></p>

        {sortedTeams.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", maxWidth: "760px", margin: "24px auto" }}>
            {sortedTeams.map((tm, rank) => (
              <div
                key={tm.id}
                style={{
                  padding: "16px",
                  borderRadius: "var(--radius-md)",
                  backgroundColor: rank === 0 ? "var(--accent-amber-soft)" : "var(--bg-elevated)",
                  border: `2px solid ${rank === 0 ? "var(--accent-amber)" : "var(--border-strong)"}`,
                }}
              >
                <div className="chem-mono" style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  #{rank + 1} ОРЫН
                </div>
                <div style={{ fontSize: "1.15rem", fontWeight: 700, marginTop: "4px" }}>{tm.name}</div>
                <div className="chem-mono" style={{ fontSize: "1.45rem", fontWeight: 700, color: "var(--accent-primary)", marginTop: "6px" }}>
                  {tm.score} ұпай
                </div>
              </div>
            ))}
          </div>
        )}

        <button type="button" className="btn-primary" onClick={handleRestart}>
          <RotateCcw size={18} />
          Қайтадан ойнату
        </button>
      </div>
    );
  }

  const timerPct = Math.max(0, (secondsLeft / roundDuration) * 100);
  const activeTeam = teams[activeTeamIdx];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Top Smartboard Status Bar */}
      <div className="surface-panel" style={{ padding: "14px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <span className="tag-badge teal chem-mono" style={{ fontSize: "0.88rem", padding: "6px 12px" }}>
              РАУНД {qIdx + 1} / {questions.length}
            </span>
            {activeTeam && (
              <span className="tag-badge amber" style={{ fontSize: "0.88rem", padding: "6px 12px" }}>
                Кезекте: {activeTeam.name}
              </span>
            )}
            {streak >= 2 && (
              <span className="tag-badge coral chem-mono" style={{ fontSize: "0.88rem", padding: "6px 12px" }}>
                <Flame size={15} /> СЕРИЯ ×{Math.min(2.0, 1 + (streak - 1) * 0.2).toFixed(1)}
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", gap: "4px" }}>
              {[15, 20, 35].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`btn-ghost chem-mono ${roundDuration === sec ? "is-active" : ""}`}
                  style={{ padding: "4px 8px", fontSize: "0.78rem", border: "1px solid var(--border-subtle)" }}
                  onClick={() => setRoundDuration(sec)}
                >
                  {sec}с
                </button>
              ))}
            </div>
            <div className="chem-mono" style={{ fontSize: "1.3rem", fontWeight: 700, color: secondsLeft <= 5 ? "var(--accent-coral)" : "var(--accent-primary)", display: "flex", alignItems: "center", gap: "6px" }}>
              <Timer size={20} />
              {secondsLeft} с
            </div>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div style={{ height: "8px", backgroundColor: "var(--bg-input)", borderRadius: "4px", overflow: "hidden", marginTop: "12px" }}>
          <div
            style={{
              width: `${timerPct}%`,
              height: "100%",
              backgroundColor: secondsLeft <= 5 ? "var(--accent-coral)" : "var(--accent-primary)",
              transition: "width 0.9s linear",
            }}
          />
        </div>

        {/* Giant Smartboard Question Prompt */}
        <div className="game-q-with-3d" style={{ marginTop: "18px" }}>
          <h2 style={{ fontSize: "clamp(1.3rem, 2.3vw, 1.85rem)", lineHeight: 1.35, textAlign: "center", padding: "10px 8px" }}>
            {currentQ.question_kk}
          </h2>
          <Game3DVisual
            questionText={currentQ.question_kk}
            answerText={currentQ.options?.[currentQ.correct_index]}
            revealed={pickedIdx !== null}
          />
        </div>
      </div>

      {/* 4 Signature Geometric Smartboard Touch Tiles */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "14px" }}>
        {(currentQ.options || []).map((opt, idx) => {
          const theme = TILE_THEMES[idx % 4];
          const revealed = pickedIdx !== null;
          const isRight = idx === currentQ.correct_index;
          const isChosen = pickedIdx === idx;
          const dim = revealed && !isRight && !isChosen;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleAnswer(idx)}
              disabled={revealed}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                minHeight: "96px",
                padding: "18px 20px",
                borderRadius: "var(--radius-md)",
                border: `3px solid ${revealed && isRight ? "#34d399" : theme.border}`,
                backgroundColor: theme.bg,
                color: "#f9fbfa",
                opacity: dim ? 0.35 : 1,
                textAlign: "left",
                fontSize: "clamp(1.02rem, 1.4vw, 1.22rem)",
                fontWeight: 700,
                cursor: revealed ? "default" : "pointer",
                transition: "opacity 160ms ease, transform 140ms ease",
              }}
            >
              <span
                className="chem-mono"
                style={{
                  fontSize: "1.65rem",
                  width: "42px",
                  height: "42px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(0,0,0,0.24)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {theme.symbol}
              </span>
              <span style={{ flex: 1, lineHeight: 1.3 }}>{opt}</span>
              {revealed && isRight && <CheckCircle2 size={28} style={{ flexShrink: 0 }} />}
              {revealed && isChosen && !isRight && <XCircle size={28} style={{ flexShrink: 0 }} />}
            </button>
          );
        })}
      </div>

      {/* Instant Scientific Explanation & Next Round Button */}
      {pickedIdx !== null && (
        <div
          className="surface-panel"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            flexWrap: "wrap",
            borderColor: pickedIdx === currentQ.correct_index ? "var(--accent-emerald)" : "var(--accent-coral)",
          }}
        >
          <div style={{ flex: 1, minWidth: "240px" }}>
            <div style={{ fontWeight: 700, fontSize: "1.05rem", color: pickedIdx === currentQ.correct_index ? "var(--accent-emerald)" : "var(--accent-coral)" }}>
              {pickedIdx === currentQ.correct_index
                ? "Тамаша! Дұрыс жауап!"
                : pickedIdx === -1
                ? "Уақыт аяқталды!"
                : "Қате жауап!"}
            </div>
            <p style={{ marginTop: "4px", fontSize: "0.95rem" }}>{currentQ.hint_kk}</p>
          </div>
          <button type="button" className="btn-primary" style={{ padding: "12px 22px", fontSize: "1rem" }} onClick={handleNext}>
            <Play size={18} />
            {qIdx + 1 >= questions.length ? "Қорытынды пьедестал" : "Келесі раунд"}
          </button>
        </div>
      )}
    </div>
  );
}
