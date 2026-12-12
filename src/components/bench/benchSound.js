// Үстелдің дыбыстары: Web Audio арқылы жасалады (файлсыз).
// «Шыны» сыңғыры chemistry-lab жобасындағы playLabImpactSound-тан (collide_clink, glass_metal) алынды;
// құю, көпіршік және «пуф» — осы үстелге жаңадан жазылды.

const KEY = "qazchem.bench.sound";
let ctx = null;
let fizz = null;

export function readSoundOn() {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeSoundOn(on) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* жеке режим: сақталмаса да жұмыс істейді */
  }
  if (!on) setFizz(0);
}

function audio() {
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) ctx = new Ctor();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function tone(a, { type = "sine", f0, f1 = f0, gain, dur, at = 0 }) {
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.01);
}

function noise(a, dur) {
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  return src;
}

function burst(a, { dur, freq, q = 1, gain, type = "bandpass" }) {
  const t = a.currentTime;
  const src = noise(a, dur);
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export function playFx(kind) {
  if (!readSoundOn()) return;
  const a = audio();
  if (!a) return;
  try {
    if (kind === "pour") {
      burst(a, { dur: 0.55, freq: 900, q: 0.8, gain: 0.08 });
      tone(a, { f0: 1780, f1: 1590, gain: 0.03, dur: 0.09 });
    } else if (kind === "drop") {
      tone(a, { f0: 1940, f1: 1820, gain: 0.07, dur: 0.13 });
      tone(a, { f0: 3180, gain: 0.04, dur: 0.09 });
    } else if (kind === "match") {
      burst(a, { dur: 0.35, freq: 2500, q: 0.6, gain: 0.07, type: "highpass" });
    } else if (kind === "pop") {
      burst(a, { dur: 0.35, freq: 2500, q: 0.6, gain: 0.05, type: "highpass" });
      burst(a, { dur: 0.22, freq: 380, q: 0.9, gain: 0.5, type: "lowpass" });
      tone(a, { type: "triangle", f0: 180, f1: 60, gain: 0.35, dur: 0.18, at: 0.01 });
    } else if (kind === "heat") {
      burst(a, { dur: 0.6, freq: 300, q: 0.5, gain: 0.05, type: "lowpass" });
    }
  } catch {
    /* дыбыс міндетті емес */
  }
}

// Көпіршік шуы: level 0..1 (0 — тоқтату). Тек пайдаланушы бір рет басқаннан кейін шығады (браузер ережесі).
export function setFizz(level) {
  const a = level > 0 && readSoundOn() ? audio() : ctx;
  if (!a) return;
  try {
    if (level > 0 && !fizz && readSoundOn()) {
      const src = noise(a, 2);
      src.loop = true;
      const f = a.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 3200;
      f.Q.value = 1.2;
      const g = a.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(a.destination);
      src.start();
      fizz = { src, g };
    }
    if (!fizz) return;
    const target = readSoundOn() ? Math.min(1, level) * 0.035 : 0;
    fizz.g.gain.setTargetAtTime(target, a.currentTime, 0.2);
    if (target === 0) {
      const f = fizz;
      fizz = null;
      setTimeout(() => {
        try {
          f.src.stop();
        } catch {
          /* бұрын тоқтаған */
        }
      }, 800);
    }
  } catch {
    /* дыбыс міндетті емес */
  }
}
