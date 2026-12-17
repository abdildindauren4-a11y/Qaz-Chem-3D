import React, { useState, useRef, useEffect } from "react";
import {
  RotateCcw,
  Focus,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  ArrowRight,
  FlaskConical,
  AudioLines,
  Check,
  BookOpen,
  Download,
  Microscope,
  Undo2,
  Volume2,
  VolumeX,
  Save,
} from "lucide-react";
import {
  assays,
  emf,
  closed,
  sol,
  fmt,
  info,
  initial,
  actions,
  step,
} from "./chem";
import { make, url } from "./view";
function preview(p) {
  let s = initial();
  if (p === 48) {
    s.set.fill(true);
    s.preview = true;
  }
  return s;
}
function read(p) {
  try {
    return JSON.parse(localStorage.getItem("qc-runs-" + p)) || [];
  } catch {
    return [];
  }
}
function record(p, data) {
  try {
    localStorage.setItem("qc-runs-" + p, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
function signal(ctx, type) {
  if (!ctx) return;
  for (let i = 0; i < (type ? 5 : 1); i++) {
    let o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + 0.064 * i;
    o.connect(g);
    g.connect(ctx.destination);
    o.frequency.setValueAtTime(type ? 420 + 74 * i : 1400, t);
    o.frequency.exponentialRampToValueAtTime(
      type ? 880 + 87 * i : 500,
      t + 0.04,
    );
    g.gain.setValueAtTime(0.048, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.start(t);
    o.stop(t + 0.1);
  }
}
export default function Table({ topic, related }) {
  const p = topic.p,
    a = assays[p],
    cell = p === 48;
  const [s, S] = useState(() => preview(p)),
    [status, ready] = useState("wait"),
    [version, retry] = useState(0),
    [drag, Drag] = useState(null),
    [runs, R] = useState(() => read(p)),
    [tab, T] = useState(false),
    [sound, Sound] = useState(false),
    [saved, notice] = useState("");
  let canvas = useRef(),
    app = useRef(),
    stack = useRef([]),
    latest = useRef(),
    audio = useRef(),
    last = useRef(null);
  const current = useRef(s);
  current.current = s;
  const [hint, value, done] = info(p, s);
  function commit(t) {
    const prev = current.current;
    if (t.history !== prev.history)
      stack.current = [...stack.current.slice(-59), prev];
    current.current = t;
    S(t);
    notice("");
  }
  function act(i) {
    let t = step(p, { ...current.current, preview: false }, i);
    commit(t);
    if (!t.note && sound)
      signal(audio.current, a || p === 26 || (cell && [2, 3].includes(i)));
  }
  latest.current = act;
  useEffect(() => {
    ready("wait");
    try {
      app.current = make(canvas.current, p, (i) => latest.current(i), ready);
      app.current.update(s);
    } catch (err) {
      console.error(err);
      ready("fail");
    }
    return () => app.current?.dispose();
  }, [version, p]);
  useEffect(() => {
    app.current?.update(s);
  }, [s]);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  function reset() {
    stack.current = [];
    S(initial());
    notice("");
    T(false);
  }
  function dragStart(e, i) {
    if (status !== "ready" || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY, i };
  }
  function track(e) {
    let d = last.current;
    if (!d || (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && !d.moved))
      return;
    d.moved = true;
    Drag({
      ...d,
      x: e.clientX,
      y: e.clientY,
      pos: app.current.target(a ? d.i : cell ? d.i : 0),
    });
  }
  function release(e) {
    let d = last.current;
    last.current = null;
    Drag(null);
    if (!d) return;
    if (!d.moved) {
      act(d.i);
      return;
    }
    let k = app.current.drop(e.clientX, e.clientY, d.i);
    if (k < 0)
      S({
        ...s,
        note: "Белгіленген жерге апарыңыз немесе құралды бір рет басыңыз.",
      });
    else act(k);
  }
  function save() {
    let arr = [
      {
        time: new Date().toLocaleTimeString("kk-KZ"),
        value,
        label: cell
          ? "Zn " + s.zn + " М · Cu " + s.cu + " М"
          : p === 24
            ? 20 + 10 * s.temp + " °C"
            : p === 26
              ? 50 + s.dose + " мл"
              : p === 73
                ? ["Су", "HCl", "NaOH"][s.kind]
                : a
                  ? a[1][s.r]
                  : topic.title,
        steps: s.history,
      },
      ...runs,
    ].slice(0, 40);
    R(arr);
    notice(record(p, arr) ? "Сақталды" : "Осы сессияда сақталды");
  }
  function csv() {
    const data = runs.flatMap((x) =>
      (x.steps.length ? x.steps : [["Бастапқы күй", x.value]]).map((y) =>
        [topic.title, x.time, x.label, ...y]
          .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
          .join(";"),
      ),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        ["\ufeffТақырып;Уақыт;Сынама;Әрекет;Нәтиже\n" + data.join("\n")],
        { type: "text/csv" },
      ),
    );
    a.download = "QazChem-" + p + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const tools = actions(p, s);
  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <div
          className="lab-world"
          style={{ backgroundImage: "url(" + url("/studio/room.webp") + ")" }}
        >
          <canvas
            ref={canvas}
            key={version}
            aria-label={topic.title + " · 3D"}
          />
          <div className="lab-caption">
            <span />
            {cell
              ? s.preview
                ? "Даниель элементі"
                : closed(s)
                  ? "Тізбек тұйық"
                  : "Тізбек ашық"
              : a
                ? a[1][s.r]
                : "3D тәжірибе"}
          </div>
          <div className="lab-zoom">
            {[
              [ZoomIn, "Жақындату", () => app.current.zoom(0.81)],
              [ZoomOut, "Алыстату", () => app.current.zoom(1.22)],
              [Focus, "Бастапқы ракурс", () => app.current.home()],
            ].map(([Icon, l, f]) => (
              <button
                key={l}
                title={l}
                aria-label={l}
                onClick={f}
                disabled={status !== "ready"}
              >
                <Icon />
              </button>
            ))}
          </div>
          {drag && (
            <>
              <i
                className="dropzone"
                style={{ left: drag.pos[0] + "%", top: drag.pos[1] + "%" }}
              />
              <b className="dragtool" style={{ left: drag.x, top: drag.y }}>
                {tools[drag.i].label}
              </b>
            </>
          )}
          {status !== "ready" && (
            <div className="lab-load" role="status">
              {status === "wait" ? (
                "Аспаптар жүктелуде…"
              ) : (
                <button onClick={() => retry(version + 1)}>
                  WebGL 2 · қайта жүктеу
                </button>
              )}
            </div>
          )}
          {cell && s.micro && closed(s) && (
            <div className="lab-micro">
              🟠 e⁻ · Zn → Cu　 🟣 NO₃⁻ → Zn　 🟢 K⁺ → Cu
            </div>
          )}
        </div>
        <div className="lab-tray">
          <div className="lab-hint" role="status" data-warn={!!s.note}>
            {s.note ||
              (s.preview
                ? "Электродты зерттеңіз немесе құрылғыны өзіңіз жинаңыз."
                : hint)}
          </div>
          <div className="lab-tools">
            {tools.map(({ label, active }, i) => (
              <button
                key={i}
                disabled={status !== "ready"}
                aria-pressed={!!active}
                onPointerDown={(e) => dragStart(e, i)}
                onPointerMove={track}
                onPointerUp={release}
                onPointerCancel={() => {
                  last.current = null;
                  Drag(null);
                }}
                onClick={(e) => {
                  if (!e.detail) act(i);
                }}
              >
                <span>{active ? <Check size={14} /> : i + 1}</span>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <aside>
        <div className="lab-row lab-tabs">
          <button aria-pressed={!tab} onClick={() => T(false)}>
            <FlaskConical /> Зерттеу
          </button>
          <button aria-pressed={tab} onClick={() => T(true)}>
            <BookOpen /> Журнал {runs.length || ""}
          </button>
        </div>
        {tab ? (
          <>
            <h3>Әрекеттер · {s.history.length}</h3>
            {[...s.history].reverse().map(([x, y], j) => (
              <div key={j} className="lab-record">
                {x}
                <b>{y}</b>
              </div>
            ))}
            <h3>Өлшемдер</h3>
            {runs.map((x, j) => (
              <div key={j} className="lab-record">
                {x.time} · {x.label}
                <b>{x.value}</b>
              </div>
            ))}
            {!runs.length ? (
              <p>«Сақтау» батырмасымен нәтижелерді осында жинаңыз.</p>
            ) : (
              <button onClick={csv}>
                <Download /> CSV жүктеу
              </button>
            )}
          </>
        ) : (
          <>
            <div className="lab-read">
              <small>
                {cell
                  ? "ЕСЕПТІК ЭҚК · 25 °C"
                  : a
                    ? "СЫНАМАЛАР"
                    : p === 24
                      ? "ЕРІМЕГЕН KNO₃"
                      : "ӨЛШЕМ"}
              </small>
              <strong>{value}</strong>
              {done && !s.preview && <small>✓ Бақылау аяқталды</small>}
            </div>
            {cell && (
              <>
                {s.preview && (
                  <button className="accent" onClick={reset}>
                    Өзім жинаймын <ArrowRight />
                  </button>
                )}
                <div className="lab-row">
                  <button
                    aria-pressed={s.micro}
                    onClick={() =>
                      S({
                        ...s,
                        micro: !s.micro,
                        note: closed(s)
                          ? ""
                          : "Бөлшектерді көру үшін тізбекті тұйықтаңыз.",
                      })
                    }
                  >
                    <Microscope /> Бөлшектер
                  </button>
                  <button
                    aria-pressed={s.rev}
                    onClick={() => {
                      let t = { ...s, rev: !s.rev, note: "" };
                      commit({
                        ...t,
                        history: [...s.history, ["Щуптар", info(p, t)[1]]],
                      });
                    }}
                  >
                    ± Щуптар
                  </button>
                </div>
                {[
                  ["zn", "Zn²⁺"],
                  ["cu", "Cu²⁺"],
                ].map(([k, label]) => (
                  <label key={k}>
                    {label}　{fmt(s[k])} М
                    <input
                      aria-label={label}
                      type="range"
                      min="-2"
                      max="0"
                      step="1"
                      value={Math.log10(s[k])}
                      onChange={(e) => {
                        let v = 10 ** Number(e.target.value),
                          t = { ...s, [k]: v, note: "" };
                        commit({
                          ...t,
                          history: [
                            ...s.history,
                            [label + " " + v + " М", info(p, t)[1]],
                          ],
                        });
                      }}
                    />
                  </label>
                ))}
                <div className="lab-note">
                  {s.micro
                    ? "Zn → Zn²⁺ + 2e⁻　·　Cu²⁺ + 2e⁻ → Cu"
                    : "E° = 1,10 В. Идеал ерітінді моделі."}
                  <br />
                  {!closed(s)
                    ? "Ток тоқтады. Ашық тізбек 0 В дегенді білдірмейді."
                    : s.rev
                      ? "Өлшеуіштің полярлығы ауысты. Реакция бағыты сақталды."
                      : "Сыртқы тізбекте электрондар Zn-нан Cu-ға өтеді."}
                </div>
              </>
            )}
            {a && (
              <>
                <div className="lab-row">
                  {a[1].map((x, j) => (
                    <button
                      key={j}
                      aria-pressed={s.r === j}
                      onClick={() => S({ ...s, r: j, note: "" })}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {a[0].map((x, j) => (
                  <div className="lab-record" key={j}>
                    {x}
                    <b>{s.seen[s.r + "-" + j]?.text || "—"}</b>
                  </div>
                ))}
                <p>
                  {p === 74
                    ? "Ацетат пен сірке қышқылының бастапқы мөлшері 2,50 ммольден."
                    : p === 87
                      ? "Екінші сынақ ауада тотығудың соңғы күйін көрсетеді."
                      : "Әр сынаққа жеке үлгі алынады. Түстер шартты."}
                </p>
              </>
            )}
            {p === 19 && (
              <>
                <p>3 В · бақылау моделі. Жарық күші шартты.</p>
                {["Мыс", "Графит", "Күкірт"].map((x, j) => (
                  <div className="lab-record" key={x}>
                    {x}
                    <b>
                      {!s.seen[j]
                        ? "—"
                        : j === 2
                          ? "Нашар өткізеді"
                          : "Өткізеді"}
                    </b>
                  </div>
                ))}
                {done && (
                  <p className="lab-note">
                    Графит — бейметалл. Оның қабатында қозғалатын электрондар
                    бар.
                  </p>
                )}
              </>
            )}
            {p === 24 && (
              <>
                {sol.map((x, j) => (
                  <div className="lab-record" key={j}>
                    {20 + j * 10} °C{" "}
                    <meter
                      min={0}
                      max={60}
                      value={s.seen[j] ? Math.min(60, x) : 0}
                    />
                    <b>{s.seen[j] ? fmt(Math.min(x, 60), 1) + " г" : "—"}</b>
                  </div>
                ))}
                <p>
                  Еріген тұз массасы · 100 г су, 60 г KNO₃. Кестелік ерігіштік
                  жуықталған.
                </p>
              </>
            )}
            {p === 25 && (
              <>
                <h3>
                  NaCl · {s.m} г　Су · {s.w} г
                </h3>
                <p>ω = m(тұз) / m(ерітінді) × 100%</p>
                <strong>
                  {s.w ? fmt((100 * s.m) / (s.m + s.w)) + " %" : "—"}
                </strong>
              </>
            )}
            {p === 26 && (
              <>
                <h3>{50 + s.dose} мл · 5 ммоль</h3>
                <p>
                  c₂ = c₁V₁ / V₂. Екі бөлек үлгі. «−» судың соңғы мөлшерін
                  түзетеді.
                </p>
              </>
            )}
            {p === 73 && (
              <p>
                25 °C · pH + pOH = 14
                <br />
                {s.kind
                  ? "c = 10⁻" +
                    ["", "¹", "²", "³", "⁴", "⁵"][s.power] +
                    " М · pOH " +
                    (s.kind === 1 ? 14 - s.power : s.power)
                  : "Бейтарап су · pH 7"}
              </p>
            )}
            {[9, 52].includes(p) && (
              <p>
                {s.control
                  ? "Шыны — бақылау үлгісі."
                  : s.extra
                    ? "CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂"
                    : "CO₂ + Ca(OH)₂ → CaCO₃ ↓ + H₂O"}
              </p>
            )}
            <div className="lab-row">
              <button onClick={save}>
                <Save />
                {saved || "Сақтау"}
              </button>
              <button
                disabled={!stack.current.length}
                onClick={() => {
                  S(stack.current.pop());
                  notice("");
                }}
                aria-label="Кері"
              >
                <Undo2 />
              </button>
              <button onClick={reset} aria-label="Тазалау">
                <RotateCcw />
              </button>
              <button
                aria-label="Дыбыс"
                aria-pressed={sound}
                onClick={() => {
                  if (!audio.current) audio.current = new AudioContext();
                  if (sound) audio.current.suspend();
                  else {
                    audio.current.resume();
                    signal(audio.current, false);
                  }
                  Sound(!sound);
                }}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
            </div>
            {related}
          </>
        )}
      </aside>
    </div>
  );
}
