import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SHELF, SLOTS } from "../../lab/bench/catalog.js";
import { createBench } from "../../lab/bench/benchStore.js";
import { substance } from "../../lab/engine/index.js";
import BenchStage2D from "./BenchStage2D.jsx";
import { playFx, readSoundOn, setFizz, writeSoundOn } from "./benchSound.js";
import { AmountSheet, EquationChips, ParticleInset, ProtocolPanel } from "./BenchInsight.jsx";
import { boardHash, readBoardHash } from "../../lab/bench/boardState.js";
import "../../styles/bench.css";

/* WebGL2 бар ма — three.js-ті жүктемей тексереміз (3D chunk тек керек болса жүктеледі) */
function detectWebGL2() {
  try {
    return Boolean(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

const readParam = (name) => {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
};

// URL-ді тарихқа жаңа жазба қоспай ауыстыру («Артқа» басқа бетке апарады, үстелдің әр басуына емес)
const replaceUrl = (search, hash) => {
  try {
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search}${hash}`);
  } catch {
    /* ескі браузер: күй сақталмайды, бірақ үстел жұмыс істейді */
  }
};

const INFO_TABS = [
  { id: "protocol", label: "Тәжірибе" },
  { id: "sheet", label: "Мөлшер" },
  { id: "particles", label: "Бөлшектер" },
];

const fmt = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d).replace(".", ",");

export default function BenchHost() {
  // Тақта күйі: URL-дің #kuy= бөлігінде болса, үстел сол жерден жалғасады
  const bench = useMemo(() => {
    const b = createBench();
    try {
      const st = readBoardHash(window.location.hash);
      if (st) b.importState(st);
    } catch {
      /* бұзылған сілтеме — бос үстел */
    }
    return b;
  }, []);
  const snap = useSyncExternalStore(bench.subscribe, bench.getSnapshot);
  const [category, setCategory] = useState(SHELF[0].id);
  const [webgl, setWebgl] = useState(detectWebGL2);
  // ?render=2d — 3D бар құрылғыда да 2D (әлсіз тақта, баяу компьютер)
  const [prefer2d, setPrefer2d] = useState(() => readParam("render") === "2d");
  const want3d = webgl && !prefer2d;
  const [ready3d, setReady3d] = useState(false);
  const mode = !want3d ? "2d" : ready3d ? "3d" : "3d-loading";
  const [soundOn, setSoundOn] = useState(readSoundOn);
  const [board, setBoard] = useState(() => readParam("taqta") === "1");
  const [info, setInfo] = useState("protocol");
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
        if (!scene) {
          // рендерер жасалмады (драйвер бұғатталған т.б.) — 2D-ге өтеміз
          stageRef.current.innerHTML = "";
          setWebgl(false);
          return;
        }
        sceneRef.current = scene;
        const s = bench.getSnapshot();
        scene.update(s.views, s.selected, s.fx);
        setReady3d(true);
      })
      .catch(() => alive && setWebgl(false));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setReady3d(false);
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

  // Күйді URL-ге жазу: жиі емес (400 мс-та бір рет), реакция жүріп жатса да (күй әр қадамда өзгереді)
  // Оқушы әрекеті (зат қосу, ыдыс таңдау, жауап) бірден жазылады; реакцияның уақыт қадамдары —
  // 400 мс-та бір реттен жиі емес (күй әр қадамда өзгереді)
  const urlTimer = useRef(0);
  const lastKey = useRef("");
  useEffect(() => {
    const write = () => {
      urlTimer.current = 0;
      const st = bench.exportState();
      const empty = !st.actions.length && !Object.keys(st.answers).length;
      replaceUrl(window.location.search, empty ? "" : boardHash(st));
    };
    const st = bench.journal.getState();
    const key = `${st.actions.filter((x) => x.type !== "tick").length}|${snap.selected}|${JSON.stringify(snap.protocol.predict.answer)}|${snap.protocol.explain.answer}|${snap.fx?.seq ?? 0}`;
    if (key !== lastKey.current) {
      lastKey.current = key;
      clearTimeout(urlTimer.current);
      write();
    } else if (!urlTimer.current) urlTimer.current = setTimeout(write, 400);
  }, [snap, bench]);
  useEffect(() => () => clearTimeout(urlTimer.current), []);

  const toggle2d = () => {
    const next = !prefer2d;
    setPrefer2d(next);
    const q = new URLSearchParams(window.location.search);
    if (next) q.set("render", "2d");
    else q.delete("render");
    const qs = q.toString();
    replaceUrl(qs ? `?${qs}` : "", window.location.hash);
  };

  const toggleBoard = () => {
    const next = !board;
    setBoard(next);
    const q = new URLSearchParams(window.location.search);
    if (next) q.set("taqta", "1");
    else q.delete("taqta");
    const qs = q.toString();
    replaceUrl(qs ? `?${qs}` : "", window.location.hash);
  };

  const sel = snap.views.find((v) => v.id === snap.selected);
  const cat = SHELF.find((c) => c.id === category);
  const ev = snap.status;

  return (
    <section className={`bench ${board ? "is-board" : ""}`} aria-label="Жарық үстел">
      <header className="bench-head">
        <div>
          <h1 className="bench-title">Жарық үстел</h1>
          <p className="bench-sub">Пробирканы таңдап, сөреден затты басыңыз. Әр басу — бір өлшем.</p>
        </div>
        <div className="bench-actions">
          {webgl && (
            <button type="button" className="btn-ghost" onClick={toggle2d}>
              {prefer2d ? "3D көрініс" : "2D көрініс"}
            </button>
          )}
          <button type="button" className="btn-ghost" aria-pressed={board} onClick={toggleBoard}>
            {board ? "Тақта режимі: қосулы" : "Тақта режимі"}
          </button>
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
          <div className="bench-stage" data-mode={mode}>
            {/* 3D кенепті React басқармайды — бөлек түйін (three.js өзі салады/алып тастайды) */}
            <div className="bench-3d-host" ref={stageRef} hidden={mode === "2d"} />
            {mode === "2d" && <BenchStage2D views={snap.views} selected={snap.selected} fx={snap.fx} onSelect={(id) => bench.select(id)} />}
            {mode === "3d-loading" && <p className="bench-loading">3D жүктелуде…</p>}
            {mode === "2d" && <span className="bench-mode-note">{webgl ? "2D көрініс" : "2D көрініс: бұл құрылғыда 3D (WebGL) жоқ"}</span>}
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
          <EquationChips equations={snap.equations} verdicts={snap.verdicts} />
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

          <div className="bench-info">
            <div className="bench-tabs" role="tablist" aria-label="Түсіндірме">
              {INFO_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`bench-info-${t.id}`}
                  aria-selected={t.id === info}
                  aria-controls="bench-info-panel"
                  className={`bench-tab ${t.id === info ? "is-active" : ""}`}
                  onClick={() => setInfo(t.id)}
                >
                  {t.label}
                  {t.id === "protocol" && snap.protocol.finished ? " ✓" : ""}
                </button>
              ))}
            </div>
            <div className="bench-info-panel" role="tabpanel" id="bench-info-panel" aria-labelledby={`bench-info-${info}`}>
              {info === "protocol" && <ProtocolPanel p={snap.protocol} onAnswer={(stage, id) => bench.answer(stage, id)} />}
              {info === "sheet" && <AmountSheet sheet={snap.sheet} name={sel?.name_kk ?? ""} />}
              {info === "particles" && <ParticleInset particles={snap.particles} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
