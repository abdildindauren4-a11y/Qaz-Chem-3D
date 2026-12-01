// Web Audio API Synthesizer for Smartboard Classroom Games + Student Mastery Persistence

let audioCtx = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(freq, startOffset, duration, type = "triangle", gainPeak = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playSoundEffect(kind, muted = false) {
  if (muted) return;
  try {
    if (kind === "correct") {
      tone(523.25, 0, 0.14, "triangle", 0.16);
      tone(659.25, 0.09, 0.16, "triangle", 0.16);
      tone(783.99, 0.18, 0.28, "sine", 0.18);
    } else if (kind === "streak") {
      tone(523.25, 0, 0.11, "triangle", 0.15);
      tone(659.25, 0.08, 0.11, "triangle", 0.15);
      tone(783.99, 0.16, 0.12, "triangle", 0.16);
      tone(1046.5, 0.24, 0.34, "sine", 0.20);
    } else if (kind === "wrong") {
      tone(220.0, 0, 0.18, "sawtooth", 0.09);
      tone(174.61, 0.14, 0.26, "sawtooth", 0.09);
    } else if (kind === "powerup") {
      tone(440, 0, 0.09, "sine", 0.15);
      tone(587.33, 0.08, 0.09, "sine", 0.15);
      tone(880, 0.16, 0.28, "triangle", 0.18);
    } else if (kind === "victory") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone(f, idx * 0.11, 0.36, "triangle", 0.18);
      });
    } else if (kind === "tick") {
      tone(880, 0, 0.04, "sine", 0.05);
    }
  } catch {
    // Audio blocked prior to user gesture — safely ignore
  }
}

const STORAGE_KEY = "qazchem_v3_progress";

export function loadProgressState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { xp: 120, completedLessons: ["les_7_01"], gamesPlayed: 0 };
    const parsed = JSON.parse(raw);
    return {
      xp: Number(parsed.xp) || 0,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
    };
  } catch {
    return { xp: 120, completedLessons: ["les_7_01"], gamesPlayed: 0 };
  }
}

export function saveProgressState(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
