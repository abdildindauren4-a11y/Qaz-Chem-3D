import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SHELF, SLOTS } from "../../lab/bench/catalog.js";
import { createBench } from "../../lab/bench/benchStore.js";
import { substance } from "../../lab/engine/index.js";
import BenchStage2D from "./BenchStage2D.jsx";
import { playFx, readSoundOn, setFizz, writeSoundOn } from "./benchSound.js";
import "../../styles/bench.css";

/* WebGL2 бар ма — three.js-ті жүктемей тексереміз (3D chunk тек керек болса жүктеледі) */
function detectWebGL2() {
  try {
    if (new URLSearchParams(window.location.search).get("render") === "2d") return false;
    return Boolean(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

const fmt = (x, d = 1) => x.toLocaleString("kk-KZ", { maximumFractionDigits: d, minimumFractionDigits: 0 });

export default function BenchHost() {
  const bench = useMemo(() => createBench(), []);
  const snap = useSyncExternalStore(bench.subscribe, bench.getSnapshot);
  const [category, setCategory] = useState(SHELF[0].id);
  const [want3d] = useState(detectWebGL2);
  const [mode, setMode] = useState(want3d ? "3d-loading" : "2d");
  const [soundOn, setSoundOn] = useState(readSoundOn);
  const stageRef = useRef(null);
  const fxSeqRef = useRef(0);
  const sceneRef = useRef(null);

  // 3D сахна: динамикалық import — three.js осы бетке кіргенде ғана жүктеледі
  useEffect(() => {
    if (!want3d) return undefined;
    let alive = true;
    import("./benchScene3D.js")
      .then(({ mountBenchScene }) => {
        if (!alive || !stageRef.current) return;
        const scene = mountBenchScene(stageRef.current, { slots: SLOTS, onSelect: (id) => bench.select(id) });
        if (!scene) return setMode("2d");
        sceneRef.current = scene;
        const s = bench.getSnapshot();
        scene.update(s.views, s.selected, s.fx);
        setMode("3d");
      })
      .catch(() => alive && setMode("2d"));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [want3d, bench]);

  useEffect(() => {
    sceneRef.current?.update(snap.views, snap.selected, snap.fx);
  }, [snap]);

  // Дыбыс: әр жаңа эффект бір рет; көпіршік шуы газ бөлініп жатқанда
  useEffect(() => {
    if (snap.fx && snap.fx.seq !== fxSeqRef.current) {
      fxSeqRef.current = snap.fx.seq;
      if (soundOn && snap.fx.kind === "pop") {
        // «пуф» сіріңке пробирка ауызына жеткенде естіледі (3D анимациямен бірге)
        playFx("match");
        setTimeout(() => playFx("pop"), 380);
      } else if (soundOn) playFx(snap.fx.kind);
    }
  }, [snap.fx, soundOn]);
  const gassingCount = snap.views.filter((v) => v.gassing).length;
  useEffect(() => {
    setFizz(soundOn ? gassingCount / 3 : 0);
  }, [gassingCount, soundOn]);
  useEffect(() => () => setFizz(0), []);

  // Нақты уақыт: тек үстелде бір нәрсе жүріп жатса
  useEffect(() => {
    if (!snap.busy) return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      bench.advance(Math.min(1, (now - last) / 1000));
      last = now;
    }, 100);
    return () => clearInterval(id);
  }, [snap.busy, bench]);

  const sel = snap.views.find((v) => v.id === snap.selected);
  const cat = SHELF.find((c) => c.id === category);
  const ev = snap.status;

  return (
    <section className="bench" aria-label="Жарық үстел">
      <header className="bench-head">
        <div>
          <h1 className="bench-title">Жарық үстел</h1>
          <p className="bench-sub">Пробирканы таңдап, сөреден затты басыңыз. Әр басу — бір өлшем.</p>
        </div>
        <div className="bench-actions">
          <button
            type="button"
            className="btn-ghost"
            aria-pressed={soundOn}
            onClick={() => {
              writeSoundOn(!soundOn);
              setSoundOn(!soundOn);
            }}
          >
            {soundOn ? "Дыбыс: қосулы" : "Дыбыс: өшірулі"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => bench.undo()} disabled={!snap.canUndo}>
            Болдырмау
          </button>
          <button type="button" className="btn-ghost" onClick={() => bench.reset()} disabled={!snap.canUndo}>
            Қайта бастау
          </button>
        </div>
      </header>

      <div className="bench-layout">
        <div className="bench-stage-wrap">
          <div className="bench-stage" ref={stageRef} data-mode={mode}>
            {mode === "2d" && <BenchStage2D views={snap.views} selected={snap.selected} onSelect={(id) => bench.select(id)} />}
            {mode === "3d-loading" && <p className="bench-loading">3D жүктелуде…</p>}
          </div>
          <div className="bench-slots" role="radiogroup" aria-label="Ыдыс">
            {snap.views.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={v.id === snap.selected}
                className={`bench-slot ${v.id === snap.selected ? "is-active" : ""}`}
                onClick={() => bench.select(v.id)}
              >
                <span>{v.name_kk}</span>
                <small>{v.empty ? "бос" : `${fmt(v.volume_mL)} мл · ${fmt(v.T, 0)} °C`}</small>
              </button>
            ))}
          </div>
          <p className={`bench-status ${ev?.rejected ? "is-warning" : ""} ${ev?.kind === "reaction" ? "is-reaction" : ""}`} role="status" aria-live="polite">
            {ev ? ev.text_kk : "Үстел бос. Алдымен пробирканы таңдаңыз."}
          </p>
        </div>

        <div className="bench-shelf">
          <div className="bench-tabs" role="tablist" aria-label="Сөре">
            {SHELF.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                id={`bench-tab-${c.id}`}
                aria-selected={c.id === category}
                aria-controls="bench-shelf-panel"
                className={`bench-tab ${c.id === category ? "is-active" : ""}`}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="bench-items" role="tabpanel" id="bench-shelf-panel" aria-labelledby={`bench-tab-${category}`}>
            {cat.items.map((it) => {
              const key = it.tool ? `tool:${it.tool}` : it.id;
              return (
                <button key={key} type="button" className="bench-item" data-key={key} onClick={() => bench.place(key)}>
                  <strong>{it.label}</strong>
                  <span className="bench-item-formula">{it.tool === "heat" ? "t°" : it.tool === "match" ? "жалын" : (substance(it.id)?.display ?? it.id)}</span>
                  <small>{it.note}</small>
                </button>
              );
            })}
          </div>

          <div className="bench-contents">
            <h2 className="bench-h2">{sel?.name_kk} ішінде</h2>
            {sel && !sel.empty ? (
              <ul>
                {sel.volume_mL > 0.01 && <li>Ерітінді: {fmt(sel.volume_mL)} мл</li>}
                {sel.solids.map((s) => (
                  <li key={s.id}>
                    {s.display}: {fmt(s.g, 3)} г
                  </li>
                ))}
                <li>Температура: {fmt(sel.T, 0)} °C</li>
                {sel.gassing && <li className="is-reaction">Газ бөлініп жатыр</li>}
              </ul>
            ) : (
              <p className="bench-empty">Бос.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
