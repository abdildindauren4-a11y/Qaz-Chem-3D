import Topics from "./Topics";
import { initial, act } from "./topicLogic";
import React, { useEffect, useRef, useState, useEffectEvent } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Scan,
  Check,
  BookOpen,
  Maximize,
} from "lucide-react";
import { instruments } from "./instruments";
import plan from "./plan.json";
const blank = {
  ...initial,
  grams: 0,
  zero: false,
  run: false,
  black: false,
  red: false,
  bridge: false,
};
export default function Station({ lab: l }) {
  const wrap = useRef(),
    canvas = useRef(),
    app = useRef();
  const [s, set] = useState(blank),
    [status, ready] = useState(null),
    [info, show] = useState(false),
    [phase, step] = useState(0);
  const scale = l.id === "weigh",
    gas = l.id === "gasrig",
    live = s.black && s.red && s.bridge;
  const tap = useEffectEvent((n) => {
    if (!status) return;
    if (l.topicLab) {
      set(act(s, l.id, n));
      return;
    }
    if (scale) {
      if (n === "Zero" && !s.grams) set({ ...s, zero: true });
      if (s.zero && ["Spoon", "Jar"].includes(n))
        set({ ...s, grams: Math.min(10, s.grams + 1) });
    } else if (gas) {
      if (!s.run) set({ ...s, run: true });
    } else {
      const k =
        n === "SaltBridge"
          ? "bridge"
          : n === "Black" || n === "Cell"
            ? "black"
            : "red";
      set({ ...s, [k]: !s[k] });
    }
  });
  useEffect(() => {
    try {
      app.current = instruments(canvas.current, l.id, (n) => tap(n), ready);
    } catch {
      queueMicrotask(() => ready(false));
    }
    return () => app.current?.dispose();
  }, [l.id]);
  useEffect(() => {
    app.current?.update(s);
  }, [s]);
  useEffect(() => {
    if (!s.run) return;
    const timers = [650, 1500, 5000].map((t, i) =>
      setTimeout(() => step(i + 1), t),
    );
    return () => timers.forEach(clearTimeout);
  }, [s.run]);
  function reset() {
    set({ ...blank });
    step(0);
    app.current.reset();
  }
  return (
    <div className="qwrap" ref={wrap}>
      <header>
        <a href="#q3">
          <ArrowLeft />
          Зертхана
        </a>
        <button onClick={() => show(!info)}>
          <BookOpen />
          Оқу мақсаты
        </button>
        <button
          aria-label="Толық экран"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : wrap.current.requestFullscreen?.()
          }
        >
          <Maximize />
        </button>
      </header>
      {info && (
        <div className="qinfo">
          {plan[l.grade][l.index].objectives.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
      )}
      <div className="qgrid">
        <div className="qview instrument">
          <canvas ref={canvas} aria-label={l.title} />
          {status !== true && (
            <div role="status">
              {status === false
                ? "WebGL 2 жүктелмеді"
                : "3D құралдар жүктелуде…"}
            </div>
          )}
          <div className="qzoom">
            <button onClick={() => app.current?.reset()}>
              <Scan />
              Ракурс
            </button>
            <button onClick={reset} disabled={!status}>
              <RotateCcw />
              Қайталау
            </button>
          </div>
        </div>
        <aside>
          <small>{parseInt(l.grade)}-сынып　 /　 III ТОҚСАН</small>
          <h1>{l.title}</h1>
          <fieldset disabled={!status} className="controls3">
            {l.topicLab ? (
              <Topics id={l.id} s={s} set={set} />
            ) : scale ? (
              <>
                <p>
                  50 г ерітінді дайындауға 10% тұз қажет. Бос ыдыс 12 г тартады.
                  Таразыны нөлдеп, қалақшамен тұз салыңыз.
                </p>
                <div className="qitem">
                  <strong>{((s.zero ? 0 : 12) + s.grams).toFixed(2)} г</strong>
                </div>
                <button
                  className="qact"
                  disabled={s.zero}
                  onClick={() => set({ ...s, zero: true })}
                >
                  {s.zero ? "Таразы нөлденді" : "T · Ыдыс массасын шегеру"}
                </button>
                <div className="qmedia">
                  {[-1, 1].map((v) => (
                    <button
                      key={v}
                      disabled={!s.zero || s.grams + v < 0 || s.grams + v > 10}
                      onClick={() => set({ ...s, grams: s.grams + v })}
                    >
                      {v < 0 ? "− 1 г" : "+ 1 г"}
                    </button>
                  ))}
                </div>
                {s.zero && (
                  <div className="qnote">
                    <b>
                      {s.grams === 5
                        ? "Дәл өлшедіңіз!"
                        : s.grams < 5
                          ? "Тұз қосыңыз"
                          : "Артық тұзды алыңыз"}
                    </b>
                    <p>
                      Ерітіндіні 50 г-ға жеткізсеңіз, тұздың үлесі {2 * s.grams}
                      % болады.
                    </p>
                    {s.grams === 5 && (
                      <p>5 г NaCl + 45 г су = 50 г ерітінді.</p>
                    )}
                  </div>
                )}
              </>
            ) : gas ? (
              <>
                <p>
                  Колбадағы бор сұйылтылған қышқылға түскенде қандай газ
                  бөлінеді?
                </p>
                <button
                  className="qact"
                  disabled={s.run}
                  onClick={() => set({ ...s, run: true })}
                >
                  {s.run ? "Бор салынды" : "Борды колбаға түсіру"}
                </button>
                <ol className="trace">
                  {[
                    "Колбада газ бөлінеді",
                    "Газ түтік арқылы әк суына өтеді",
                    "Әк суы лайланады",
                  ].map((x, i) => (
                    <li key={x} className={phase > i ? "seen" : ""}>
                      {x}
                    </li>
                  ))}
                </ol>
                {phase > 0 && (
                  <div className="qnote">
                    <b>CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O</b>
                    {phase === 3 && (
                      <p>
                        CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O
                        <br />
                        Ақ тұнба — кальций карбонаты.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <p>
                  Сымдарды электродтарға жалғап, тұз көпірін ерітінділерге
                  түсіріңіз. Сосын көпірді қайта көтеріп көріңіз.
                </p>
                {["black", "red", "bridge"].map((k, i) => (
                  <button
                    key={k}
                    className="connection"
                    aria-pressed={s[k]}
                    onClick={() => set({ ...s, [k]: !s[k] })}
                  >
                    {
                      [
                        "Zn (−) · Қара сым",
                        "Cu (+) · Қызыл сым",
                        "KNO₃ · Тұз көпірі",
                      ][i]
                    }
                    {s[k] ? <Check /> : "＋"}
                  </button>
                ))}
                <div className="qnote" aria-live="polite">
                  <strong>{live ? "1,10 В" : "Тізбек ашық"}</strong>
                  <p>
                    {live
                      ? "Стандартты ЭҚК ≈ 0,34 − (−0,76) = 1,10 В. Мырыш тотығады, мыс иондары тотықсызданады."
                      : s.black && s.red
                        ? "Көпір иондардың өтуіне мүмкіндік береді. Онсыз тұрақты ток жүрмейді."
                        : "Қара сымды мырышқа, қызыл сымды мысқа қосыңыз."}
                  </p>
                  {live && <b>Zn + Cu²⁺ → Zn²⁺ + Cu</b>}
                </div>
              </>
            )}
          </fieldset>
          <footer>
            3D үлгіні бұру үшін сүйреңіз, жақындату үшін екі саусақты
            алшақтатыңыз.{" "}
            {l.topicLab
              ? "Оқу моделі."
              : gas
                ? "Процесс уақыты шартты."
                : scale
                  ? "Үлгідегі қалақша бір ретте 1 г тұз салады."
                  : "Стандартты жағдайдың оқу үлгісі, 25 °C."}
          </footer>
        </aside>
      </div>
    </div>
  );
}
