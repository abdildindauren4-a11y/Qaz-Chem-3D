import React, { useEffect, useState } from "react";
import { RotateCcw, Sparkles, Zap } from "lucide-react";
import Game3DVisual from "../three/Game3DVisual.jsx";
import { playSoundEffect } from "../../engines/gameSoundEngine.js";

export default function JeopardySmartboardGame({
  categories = [],
  grade = 8,
  teams = [],
  activeTeamIdx = 0,
  onAwardPoints,
  onStealPoints,
  onAdvanceTeam,
  muted = false,
}) {
  const [openedSet, setOpenedSet] = useState({});
  const [activeTile, setActiveTile] = useState(null);
  const [pickedOpt, setPickedOpt] = useState(null);

  useEffect(() => {
    setOpenedSet({});
    setActiveTile(null);
    setPickedOpt(null);
  }, [grade, categories]);

  const totalTiles = categories.reduce((acc, c) => acc + (c.tiles?.length || 0), 0);
  const usedCount = Object.keys(openedSet).length;
  const activeTeam = teams[activeTeamIdx];

  const handleOpenTile = (catTitle, tile) => {
    if (openedSet[tile.tile_id]) return;
    if (tile.powerup?.type === "gift") {
      playSoundEffect("powerup", muted);
      if (onAwardPoints) onAwardPoints(activeTeamIdx, 250);
    } else if (tile.powerup) {
      playSoundEffect("powerup", muted);
    }
    setActiveTile({ ...tile, catTitle });
    setPickedOpt(null);
  };

  const handlePickOption = (idx) => {
    if (!activeTile || pickedOpt !== null) return;
    setPickedOpt(idx);
    const isRight = idx === activeTile.correct_index;
    let pts = activeTile.points;
    if (activeTile.powerup?.type === "double") pts *= 2;

    if (isRight) {
      playSoundEffect("correct", muted);
      if (onAwardPoints) onAwardPoints(activeTeamIdx, pts);
      if (activeTile.powerup?.type === "steal" && onStealPoints) {
        onStealPoints(activeTeamIdx, 200);
      }
    } else {
      playSoundEffect("wrong", muted);
    }
  };

  const handleCloseModal = () => {
    if (activeTile) {
      setOpenedSet((prev) => ({ ...prev, [activeTile.tile_id]: true }));
    }
    setActiveTile(null);
    setPickedOpt(null);
    if (onAdvanceTeam) onAdvanceTeam();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="surface-panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", padding: "12px 16px" }}>
        <div>
          <strong style={{ fontSize: "1.06rem" }}>
            «Алтын Ұяшық» Jeopardy & Baamboozle Тақтасы ({grade}-сынып курсы)
          </strong>
          <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)", marginTop: "2px" }}>
            Оқушы тақтаға шығып тақырып пен ұпай ұяшығын таңдайды · Жасырын ⚡ бонус ұяшықтары бар!
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {activeTeam && (
            <span className="tag-badge amber" style={{ fontSize: "0.88rem", padding: "6px 12px" }}>
              Таңдау кезегі: {activeTeam.name}
            </span>
          )}
          <span className="tag-badge teal chem-mono">
            {usedCount} / {totalTiles} ашылды
          </span>
          <button type="button" className="btn-secondary" onClick={() => setOpenedSet({})}>
            <RotateCcw size={15} />
            Тақтаны жаңарту
          </button>
        </div>
      </div>

      {/* Jeopardy Smartboard Grid */}
      <div className="surface-panel" style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(1, categories.length)}, minmax(190px, 1fr))`, gap: "10px" }}>
          {categories.map((cat) => (
            <div key={cat.category_title} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div
                style={{
                  minHeight: "64px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "var(--bg-elevated)",
                  border: "1px solid var(--border-strong)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  lineHeight: 1.3,
                }}
              >
                {cat.category_title}
              </div>

              {(cat.tiles || []).map((tile) => {
                const used = Boolean(openedSet[tile.tile_id]);
                return (
                  <button
                    key={tile.tile_id}
                    type="button"
                    disabled={used}
                    onClick={() => handleOpenTile(cat.category_title, tile)}
                    className="chem-mono"
                    style={{
                      height: "74px",
                      borderRadius: "var(--radius-sm)",
                      border: used ? "1px dashed var(--border-subtle)" : "2px solid var(--accent-primary)",
                      backgroundColor: used ? "var(--bg-input)" : "var(--accent-primary-soft)",
                      color: used ? "var(--ink-muted)" : "var(--accent-primary)",
                      fontSize: "1.45rem",
                      fontWeight: 700,
                      cursor: used ? "default" : "pointer",
                    }}
                  >
                    {used ? "✓" : tile.points}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Active Tile Question Modal */}
      {activeTile && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            backgroundColor: "var(--bg-overlay)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div className="surface-panel" style={{ maxWidth: "820px", width: "100%", padding: "28px", border: "2px solid var(--accent-primary)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span className="tag-badge teal">{activeTile.catTitle}</span>
              <span className="tag-badge amber chem-mono" style={{ fontSize: "1rem", padding: "6px 12px" }}>
                {activeTile.points} ҰПАЙ
              </span>
            </div>

            {activeTile.powerup && (
              <div
                style={{
                  marginTop: "14px",
                  padding: "12px 16px",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "var(--accent-amber-soft)",
                  border: "1px solid var(--accent-amber)",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <Sparkles size={22} style={{ color: "var(--accent-amber)", flexShrink: 0 }} />
                <div>
                  <strong style={{ color: "var(--accent-amber)" }}>{activeTile.powerup.title_kk}</strong>
                  <div style={{ fontSize: "0.88rem" }}>{activeTile.powerup.desc_kk}</div>
                </div>
              </div>
            )}

            {activeTile.powerup?.type === "gift" ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <Zap size={44} style={{ color: "var(--accent-emerald)", margin: "0 auto 10px" }} />
                <h3>Командаңызға сұрақсыз +250 бонус ұпай жазылды!</h3>
                <button type="button" className="btn-primary" style={{ marginTop: "18px" }} onClick={handleCloseModal}>
                  Тақтаға оралу
                </button>
              </div>
            ) : (
              <>
                <div className="game-q-with-3d" style={{ marginTop: "18px", marginBottom: "18px" }}>
                  <h2 style={{ fontSize: "clamp(1.25rem, 2vw, 1.65rem)", lineHeight: 1.4 }}>
                    {activeTile.question_kk}
                  </h2>
                  <Game3DVisual
                    questionText={activeTile.question_kk}
                    answerText={activeTile.options?.[activeTile.correct_index]}
                    revealed={pickedOpt !== null}
                    height={220}
                  />
                </div>

                <div className="mobile-stack" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  {(activeTile.options || []).map((opt, idx) => {
                    const done = pickedOpt !== null;
                    const isRight = idx === activeTile.correct_index;
                    const isChosen = pickedOpt === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={done}
                        onClick={() => handlePickOption(idx)}
                        className="btn-secondary"
                        style={{
                          minHeight: "68px",
                          justifyContent: "flex-start",
                          textAlign: "left",
                          fontSize: "1rem",
                          padding: "14px 16px",
                          borderColor: done ? (isRight ? "var(--accent-emerald)" : isChosen ? "var(--accent-coral)" : undefined) : undefined,
                          backgroundColor: done ? (isRight ? "var(--accent-emerald-soft)" : isChosen ? "var(--accent-coral-soft)" : undefined) : undefined,
                        }}
                      >
                        <strong className="chem-mono" style={{ marginRight: "8px" }}>{String.fromCharCode(65 + idx)})</strong>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {pickedOpt !== null && (
                  <div style={{ marginTop: "18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", flexWrap: "wrap", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)" }}>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: pickedOpt === activeTile.correct_index ? "var(--accent-emerald)" : "var(--accent-coral)" }}>
                        {pickedOpt === activeTile.correct_index ? "Дұрыс! Ұпай командаға қосылды!" : "Қате жауап!"}
                      </strong>
                      <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginTop: "4px" }}>{activeTile.hint_kk}</div>
                    </div>
                    <button type="button" className="btn-primary" onClick={handleCloseModal}>
                      Тақтаға оралу
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
