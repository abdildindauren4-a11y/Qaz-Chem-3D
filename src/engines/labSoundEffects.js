// Procedural WebAudio Laboratory Sound Synthesizer (Pouring, Solid Drop, Match Strike, Effervescence, Boiling, Glass Shatter Blast)

let labAudioCtx = null;

function ctx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!labAudioCtx) labAudioCtx = new Ctx();
  if (labAudioCtx.state === "suspended") labAudioCtx.resume().catch(() => {});
  return labAudioCtx;
}

function createNoiseBuffer(c, seconds = 0.5) {
  const len = Math.max(1, Math.floor(c.sampleRate * seconds));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 2.6;
  }
  return buf;
}

export function playLabSound(effect, muted = false, fillRatio = 0.3) {
  if (muted) return;
  try {
    const c = ctx();
    if (!c) return;
    const now = c.currentTime;

    if (effect === "pour") {
      const src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 0.24);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(420 + fillRatio * 520, now);
      bp.Q.setValueAtTime(3.2, now);
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      src.connect(bp);
      bp.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 0.24);
    } else if (effect === "drop_solid") {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.09);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (effect === "match_strike") {
      const src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 0.35);
      const hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1400, now);
      hp.frequency.exponentialRampToValueAtTime(280, now + 0.32);
      const g = c.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(hp);
      hp.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 0.35);
    } else if (effect === "fizz") {
      const src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 0.18);
      const hp = c.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(2400, now);
      hp.Q.setValueAtTime(1.4, now);
      const g = c.createGain();
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      src.connect(hp);
      hp.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 0.18);
    } else if (effect === "shatter_blast") {
      // Deep exothermic hydrogen thump + high-frequency borosilicate glass shards
      const sub = c.createOscillator();
      const subG = c.createGain();
      sub.type = "triangle";
      sub.frequency.setValueAtTime(145, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      subG.gain.setValueAtTime(0.42, now);
      subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      sub.connect(subG);
      subG.connect(c.destination);
      sub.start(now);
      sub.stop(now + 0.5);

      const noise = c.createBufferSource();
      noise.buffer = createNoiseBuffer(c, 0.55);
      const bp = c.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.setValueAtTime(1800, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.5);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(c.destination);
      noise.start(now);
      noise.stop(now + 0.55);

      // Crystalline glass tinkle chimes
      [2650, 3420, 4180, 1980, 3890].forEach((freq, idx) => {
        const o = c.createOscillator();
        const og = c.createGain();
        o.type = "sine";
        const tStart = now + 0.04 + idx * 0.045;
        o.frequency.setValueAtTime(freq, tStart);
        og.gain.setValueAtTime(0.09, tStart);
        og.gain.exponentialRampToValueAtTime(0.0001, tStart + 0.22);
        o.connect(og);
        og.connect(c.destination);
        o.start(tStart);
        o.stop(tStart + 0.24);
      });
    }
  } catch {
    // Ignore autoplay restrictions before user interaction
  }
}
