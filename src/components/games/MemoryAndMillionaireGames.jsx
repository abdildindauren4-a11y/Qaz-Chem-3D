import React, { useEffect, useMemo, useRef, useState } from "react";
import { Eye, HelpCircle, Percent, RotateCcw, Trophy, Users } from "lucide-react";
import Game3DVisual from "../three/Game3DVisual.jsx";
import { playSoundEffect } from "../../engines/gameSoundEngine.js";

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function MemoryMatchSmartboardGame({
  pairs = [],
  activeTeamIdx = 0,
  onAwardPoints,
  muted = false,
}) {
  const [openMode, setOpenMode] = useState(true); // true = Wordwall open speed match; false = hidden memory flip
  const [cards, setCards] = useState(buildDeck);
  const mismatch = useRef(null);
  useEffect(() => () => window.clearTimeout(mismatch.current), []);
  const [selectedIds, setSelectedIds] = useState([]);
  const [matchedPairIds, setMatchedPairIds] = useState({});
  const [moves, setMoves] = useState(0);

  function buildDeck() {
    const built = [];
    pairs.slice(0, 6).forEach((p) => {
      built.push({ uid: `${p.id}_L`, pairId: p.id, text: p.left, kind: "Термин / Формула" });
      built.push({ uid: `${p.id}_R`, pairId: p.id, text: p.right, kind: "Анықтама / Қасиет" });
    });
    return shuffleArray(built);
  }
  const initDeck = () => {
    window.clearTimeout(mismatch.current);
    setCards(buildDeck());
    setSelectedIds([]);
    setMatchedPairIds({});
    setMoves(0);
  };


  const handleCardTap = (card) => {
    if (matchedPairIds[card.pairId]) return;
    if (selectedIds.some((c) => c.uid === card.uid) || selectedIds.length >= 2) return;

    const next = [...selectedIds, card];
    setSelectedIds(next);

    if (next.length === 2) {
      setMoves((m) => m + 1);
      if (next[0].pairId === next[1].pairId) {
        playSoundEffect("correct", muted);
        const updated = { ...matchedPairIds, [card.pairId]: true };
        setMatchedPairIds(updated);
        setSelectedIds([]);
        if (onAwardPoints) onAwardPoints(activeTeamIdx, 150);
        if (Object.keys(updated).length >= Math.min(6, pairs.length)) {
          playSoundEffect("victory", muted);
        }
      } else {
        playSoundEffect("wrong", muted);
        mismatch.current = window.setTimeout(() => setSelectedIds([]), 750);
      }
    }
  };

  const matchedCount = Object.keys(matchedPairIds).length;
  const totalPairs = Math.min(6, pairs.length);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="surface-panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", padding: "12px 16px" }}>
        <div className="seg-track" role="tablist">
          <button
            type="button"
            className={`seg-btn ${openMode ? "is-active" : ""}`}
            onClick={() => {if(openMode!==true){setOpenMode(true);initDeck()}}}
          >
            <Eye size={15} /> Ашық сәйкестендіру (Wordwall)
          </button>
          <button
            type="button"
            className={`seg-btn ${!openMode ? "is-active" : ""}`}
            onClick={() => {if(openMode!==false){setOpenMode(false);initDeck()}}}
          >
            Жабық жад карталары (Memory)
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="tag-badge emerald chem-mono">Жұптар: {matchedCount} / {totalPairs}</span>
          <span className="tag-badge chem-mono">Қадам: {moves}</span>
          <button type="button" className="btn-secondary" style={{ padding: "7px 12px" }} onClick={initDeck}>
            <RotateCcw size={15} /> Араластыру
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "12px" }}>
        {cards.map((card, idx) => {
          const isMatched = Boolean(matchedPairIds[card.pairId]);
          const isPicked = selectedIds.some((c) => c.uid === card.uid);
          const showFace = openMode || isMatched || isPicked;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardTap(card)}
              disabled={isMatched}
              className="surface-panel"
              style={{
                minHeight: "104px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
                cursor: isMatched ? "default" : "pointer",
                borderColor: isMatched
                  ? "var(--accent-emerald)"
                  : isPicked
                  ? "var(--accent-amber)"
                  : "var(--border-strong)",
                backgroundColor: isMatched
                  ? "var(--accent-emerald-soft)"
                  : isPicked
                  ? "var(--accent-amber-soft)"
                  : "var(--bg-surface)",
              }}
            >
              {showFace ? (
                <>
                  <span style={{ fontSize: "0.72rem", color: "var(--ink-muted)", marginBottom: "4px" }}>
                    {card.kind}
                  </span>
                  <strong style={{ fontSize: "1rem", lineHeight: 1.35, color: "var(--ink-primary)" }}>
                    {card.text}
                  </strong>
                </>
              ) : (
                <span className="chem-mono" style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                  #{idx + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PRIZE_LADDER = [500, 1000, 2500, 5000, 15000, 50000, 125000, 250000, 500000, 1000000];

export function MillionaireLadderGame({
  questions = [],
  activeTeamIdx = 0,
  onAwardPoints,
  muted = false,
}) {
  const [step, setStep] = useState(0);
  const [hiddenOpts, setHiddenOpts] = useState([]);
  const [used5050, setUsed5050] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [usedPoll, setUsedPoll] = useState(false);
  const [showHintText, setShowHintText] = useState(false);
  const [pollData, setPollData] = useState(null);
  const [status, setStatus] = useState("playing"); // "playing" | "won" | "lost"

  const deck = useMemo(() => {
    const out = [];
    for (let i = 0; i < 10; i++) {
      if (questions.length) out.push(questions[i % questions.length]);
    }
    return out;
  }, [questions]);


  const curQ = deck[step];
  if (!curQ) return null;

  const trigger5050 = () => {
    if (used5050 || status !== "playing") return;
    setUsed5050(true);
    playSoundEffect("powerup", muted);
    const wrongs = [0, 1, 2, 3].filter((i) => i !== curQ.correct_index);
    setHiddenOpts(wrongs.slice(0, 2));
  };

  const triggerHint = () => {
    if (usedHint || status !== "playing") return;
    setUsedHint(true);
    setShowHintText(true);
    playSoundEffect("powerup", muted);
  };

  const triggerPoll = () => {
    if (usedPoll || status !== "playing") return;
    setUsedPoll(true);
    playSoundEffect("powerup", muted);
    const bars = [12, 14, 10, 10];
    bars[curQ.correct_index] = 66;
    setPollData(bars);
  };

  const handleChoose = (idx) => {
    if (status !== "playing" || hiddenOpts.includes(idx)) return;
    if (idx === curQ.correct_index) {
      if (step + 1 >= PRIZE_LADDER.length) {
        setStatus("won");
        playSoundEffect("victory", muted);
        if (onAwardPoints) onAwardPoints(activeTeamIdx, 1000);
      } else {
        playSoundEffect("correct", muted);
        setStep((s) => s + 1);
        setHiddenOpts([]);
        setShowHintText(false);
        setPollData(null);
        if (onAwardPoints) onAwardPoints(activeTeamIdx, 150);
      }
    } else {
      playSoundEffect("wrong", muted);
      setStatus("lost");
    }
  };

  return (
    <div className="lab-workbench-grid">
      <div className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <span className="tag-badge amber chem-mono" style={{ fontSize: "0.95rem", padding: "6px 12px" }}>
            ДЕҢГЕЙ {step + 1} / 10 · {PRIZE_LADDER[step].toLocaleString()} ҰПАЙ
          </span>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="btn-secondary" disabled={used5050} onClick={trigger5050}>
              <Percent size={15} /> 50 : 50
            </button>
            <button type="button" className="btn-secondary" disabled={usedHint} onClick={triggerHint}>
              <HelpCircle size={15} /> Зертханашы кеңесі
            </button>
            <button type="button" className="btn-secondary" disabled={usedPoll} onClick={triggerPoll}>
              <Users size={15} /> Сынып дауысы
            </button>
          </div>
        </div>

        {status === "won" ? (
          <div style={{ textAlign: "center", padding: "28px 0" }}>
            <Trophy size={52} style={{ color: "var(--accent-amber)", margin: "0 auto 10px" }} />
            <h2>ҚҰТТЫҚТАЙМЫЗ! 1 000 000 ҒЫЛЫМИ ҰПАЙ ИЕГЕРІ!</h2>
            <button type="button" className="btn-primary" style={{ marginTop: "14px" }} onClick={() => { setStep(0); setStatus("playing"); setUsed5050(false); setUsedHint(false); setUsedPoll(false); }}>
              Жаңа ойын бастау
            </button>
          </div>
        ) : status === "lost" ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <h3 style={{ color: "var(--accent-coral)" }}>Қате жауап! Дұрыс нұсқа: {String.fromCharCode(65 + curQ.correct_index)}) {curQ.options[curQ.correct_index]}</h3>
            <p style={{ marginTop: "6px" }}>{curQ.hint_kk}</p>
            <div style={{ maxWidth: "320px", margin: "14px auto 0" }}>
              <Game3DVisual questionText={curQ.question_kk} answerText={curQ.options[curQ.correct_index]} revealed height={200} />
            </div>
            <button type="button" className="btn-primary" style={{ marginTop: "14px" }} onClick={() => { setStep(0); setStatus("playing"); setHiddenOpts([]); setUsed5050(false); setUsedHint(false); setUsedPoll(false); }}>
              <RotateCcw size={16} /> Қайтадан бастау
            </button>
          </div>
        ) : (
          <>
            <div className="game-q-with-3d">
              <h2 style={{ fontSize: "clamp(1.2rem, 1.9vw, 1.55rem)", lineHeight: 1.4 }}>{curQ.question_kk}</h2>
              <Game3DVisual questionText={curQ.question_kk} height={220} />
            </div>

            {showHintText && (
              <div style={{ padding: "12px 14px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--accent-primary-soft)", border: "1px solid var(--accent-primary)", fontSize: "0.92rem" }}>
                <strong>Зертханашы ишарасы:</strong> {curQ.hint_kk}
              </div>
            )}

            {pollData && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", padding: "10px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)" }}>
                {pollData.map((pct, i) => (
                  <div key={i} className="chem-mono" style={{ textAlign: "center", fontSize: "0.84rem" }}>
                    {String.fromCharCode(65 + i)}: <strong>{pct}%</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="mobile-stack" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {curQ.options.map((opt, idx) => {
                const hidden = hiddenOpts.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={hidden}
                    onClick={() => handleChoose(idx)}
                    className="btn-secondary"
                    style={{
                      minHeight: "64px",
                      justifyContent: "flex-start",
                      textAlign: "left",
                      opacity: hidden ? 0.15 : 1,
                      fontSize: "0.98rem",
                    }}
                  >
                    <strong className="chem-mono" style={{ color: "var(--accent-amber)", marginRight: "8px" }}>
                      {String.fromCharCode(65 + idx)}:
                    </strong>
                    <span>{hidden ? "—" : opt}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Escalating 10-Step Prize Ladder */}
      <aside className="surface-panel" style={{ display: "flex", flexDirection: "column-reverse", gap: "6px" }}>
        {PRIZE_LADDER.map((val, idx) => {
          const active = idx === step && status === "playing";
          const passed = idx < step || status === "won";
          return (
            <div
              key={val}
              className="chem-mono"
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "7px 12px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: active ? "var(--accent-amber-soft)" : passed ? "var(--accent-emerald-soft)" : "var(--bg-input)",
                border: `1px solid ${active ? "var(--accent-amber)" : passed ? "var(--accent-emerald)" : "var(--border-subtle)"}`,
                fontWeight: active || idx === 4 || idx === 9 ? 700 : 500,
                fontSize: "0.85rem",
              }}
            >
              <span>#{idx + 1}</span>
              <span>{val.toLocaleString()}</span>
            </div>
          );
        })}
      </aside>
    </div>
  );
}
