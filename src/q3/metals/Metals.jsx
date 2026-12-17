import React, { useState, useRef, useEffect } from "react";
import {
  FlaskConical,
  BookOpen,
  Scan,
  RotateCcw,
  ArrowRight,
  Pause,
  Play,
  StepForward,
  Check,
} from "lucide-react";
import { metal, names, marks, ml, fmt, quiz, records } from "./science.js";
import { stage } from "./stage.js";
import { Identify, Game } from "./Gas.jsx";
import "../first/first.css";
import "./metal.css";
function Chart({ t, readings }) {
  const poly = Array.from({ length: 61 }, (_, i) => Math.min(i, t))
    .map((s) => [32 + s * 4.8, 132 - ml(s) * 6].join(","))
    .join(" ");
  return (
    <div className="charts">
      <svg
        viewBox="0 0 350 166"
        role="img"
        aria-label="Уақытқа тәуелді газ көлемі. Мырыштың қисығы жоғарылайды, мыс нөлде қалады."
      >
        {[0, 5, 10, 15, 20].map((n) => (
          <g key={n}>
            <path d={"M32 " + (132 - n * 6) + "h288"} stroke="#d9e5e9" />
            <text x="5" y={137 - n * 6}>
              {n}
            </text>
          </g>
        ))}
        {marks.map((n) => (
          <text key={n} textAnchor="middle" x={32 + n * 4.8} y="153">
            {n}
          </text>
        ))}
        <polyline
          points={poly}
          fill="none"
          stroke="#007d75"
          strokeWidth="3.5"
        />
        <path
          d={"M32 132h" + t * 4.8}
          stroke="#c26a30"
          strokeWidth="4"
          strokeDasharray="7 3"
        />
        {readings.map((r) => (
          <circle
            key={r}
            cx={32 + r * 4.8}
            cy={132 - 6 * ml(r)}
            r="4.2"
            fill="#06675f"
          />
        ))}
      </svg>
      <div className="legend">
        <b>Zn · мырыш</b>
        <b>Cu · мыс</b>
        <span>Уақыт, с</span>
      </div>
    </div>
  );
}
function Lab({ model, change, next }) {
  const { slots, t, running, pick, forecast, readings, answer } =
    model;
  const [hint, H] = useState(""),
    [error, E] = useState(false),
    [rev, R] = useState(0);
  const layer = useRef(),
    canvas = useRef(),
    api = useRef(),
    ghost = useRef(),
    drag = useRef();
  const ready = slots.every((i) => i >= 0),
    started = t > 0 || running,
    end = t >= 60;
  const full = marks.every((n) => readings.includes(n));
  const update = (patch) => change((old) => ({ ...old, ...patch }));
  useEffect(() => {
    try {
      api.current = stage(canvas.current, [
        ...layer.current.querySelectorAll(".flaskTag"),
      ]);
      E(false);
    } catch (e) {
      E(true);
      console.error(e);
    }
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [rev]);
  useEffect(() => {
    api.current?.show(slots, t, started);
  }, [t, slots, started, rev]);
  useEffect(() => {
    if (!running) return;
    let frame,
      last = performance.now();
    function tick(now) {
      const delta = ((now - last) / 1000) * 4;
      if (delta >= 0.16) {
        last = now;
        change((prev) => {
          if (!prev.running) return prev;
          const n = Math.min(60, prev.t + delta);
          return {
            ...prev,
            t: n,
            running: n < 60,
            readings: marks.filter((x) => x <= n),
          };
        });
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);
  function put(i, z = pick) {
    if (started || z < 0) return;
    const a = [...slots];
    if (a[i] === z) {
      H("Бұл үлгі осында тұр. Екінші металды таңда.");
      return;
    }
    const other = a.indexOf(z);
    if (other >= 0) a[other] = a[i];
    a[i] = z;
    update({ slots: a, pick: 1 - z });
    H("");
  }
  function over(e) {
    const b = layer.current.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      return -1;
    return e.clientX < b.left + b.width / 2 ? 0 : 1;
  }
  function stop(e, drop) {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    const { m, moved } = drag.current;
    drag.current = null;
    ghost.current.hidden = true;
    layer.current.dataset.aim = "";
    if (drop && moved) {
      const i = over(e);
      if (i >= 0) put(i, m);
      else H("Үлгіні колбаға апар немесе колба атауын түрт.");
    }
  }
  function setTime(n) {
    update({
      running: false,
      t: n,
      readings: marks.filter((x) => x <= n),
      answer: -1,
    });
  }
  function start() {
    if (running) {
      update({ running: false });
      return;
    }
    if (end) return;
    update({ running: true, readings: marks.filter((x) => x <= t) });
  }
  const task = !ready
    ? "Металды сүйре немесе үлгі мен колбаны кезекпен түрт."
    : forecast < 0
      ? "Болжа. Қай үлгіден газ бөлінеді?"
      : !started
        ? "Екі үлгіні бір уақытта сына."
        : end
          ? "Көлемдерді салыстыр да, қорытындыны таңда."
          : running
            ? "Поршень мен көпіршіктерді бақыла."
            : "Уақытты жылжыт немесе бақылауды жалғастыр.";
  return (
    <section className="work">
      <article>
        <div className="task">
          <b>09</b>
          {task}
        </div>
        <div className="window" ref={layer}>
          <canvas
            ref={canvas}
            aria-label="Екі колба және оларға жалғанатын газ шприцтері"
          />
          <div className="hud">
            <b>25 °C　 /　 {Math.floor(t)} с</b>
            <button
              aria-label="Камераны түзету"
              onClick={() => api.current?.home()}
            >
              <Scan />
            </button>
          </div>
          {slots.map((z, i) => (
            <button
              key={i}
              className="flaskTag"
              disabled={started}
              onClick={() => put(i)}
            >
              <b>
                {z < 0
                  ? "＋ " + (i + 1) + "-колба"
                  : metal[z] + " · " + names[z]}
              </b>
              {started && <span>{fmt(ml(t, z))} мл</span>}
            </button>
          ))}
          {error && (
            <button className="fail" onClick={() => R(rev + 1)}>
              WebGL 2 ашылмады. Қайталау
            </button>
          )}
        </div>
        <div className="pad">
          {!started && (
            <div className="pair">
              {metal.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={pick === i}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || drag.current) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = {
                      m: i,
                      id: e.pointerId,
                      x: e.clientX,
                      y: e.clientY,
                    };
                    update({ pick: i });
                  }}
                  onPointerMove={(e) => {
                    let d = drag.current;
                    if (
                      !d ||
                      d.id !== e.pointerId ||
                      Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6
                    )
                      return;
                    d.moved = true;
                    const g = ghost.current;
                    g.hidden = false;
                    g.textContent = s;
                    g.style.left = e.clientX + "px";
                    g.style.top = e.clientY + "px";
                    layer.current.dataset.aim = String(over(e));
                  }}
                  onPointerUp={(e) => stop(e, true)}
                  onPointerCancel={(e) => stop(e, false)}
                  onLostPointerCapture={(e) => stop(e, false)}
                  onClick={(e) => {
                    if (!e.detail) update({ pick: i });
                  }}
                >
                  <b>{s}</b>
                  {names[i]}
                  {slots.includes(i) && <Check />}
                </button>
              ))}
            </div>
          )}
          <div className="ghost" hidden ref={ghost} />
          {ready && forecast < 0 && (
            <div className="pred">
              {["Zn", "Cu", "Екеуінен де"].map((s, i) => (
                <button key={s} onClick={() => update({ forecast: i })}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {forecast >= 0 && (
            <div className="transport">
              <button
                className="primary play"
                disabled={error}
                onClick={() => (end ? setTime(0) : start())}
              >
                {running ? <Pause /> : end ? <RotateCcw /> : <Play />}
                {running
                  ? "Кідірту"
                  : end
                    ? "Басына"
                    : t
                      ? "Жалғастыру"
                      : "Бастау"}
              </button>
              <button
                className="step"
                disabled={end || error}
                onClick={() => setTime(marks.find((n) => n > t))}
              >
                <StepForward />
                Келесі өлшем
              </button>
            </div>
          )}
          {started && (
            <div className="timeline">
              <input
                type="range"
                min="0"
                max="60"
                step="1"
                value={Math.floor(t)}
                aria-label="Модель уақыты"
                onChange={(e) => setTime(+e.target.value)}
              />
              <div>
                {marks.map((n) => (
                  <span key={n}>{n} с</span>
                ))}
              </div>
            </div>
          )}
          {hint && <p>{hint}</p>}
        </div>
        <footer>
          Бос жерді сүйреп бұр. Екі саусақпен үлкейт.
          <button
            onClick={() => {
              change(initial());
              H("");
              api.current?.home();
            }}
          >
            <RotateCcw />
            Қайта бастау
          </button>
        </footer>
      </article>
      <aside>
        <small>№9　 /　 {started ? "ӨЛШЕУ" : "САЛЫСТЫРУ"}</small>
        <h2>{started ? "Газ көлемі, мл" : "Екі металл, бірдей жағдай"}</h2>
        {!started ? (
          <>
            <p>
              Екі колбада да 10,0 мл 0,20 моль/л тұз қышқылы бар. Әр үлгінің
              массасы 0,050 г. Үлгілердің ашық бет ауданы бірдей деп алынды.
            </p>
            <div className="notice">
              <b>Қолданылуы мен қауіпсіздік</b>
              <br />
              Өндірісте тұз қышқылымен металл бетін оксидтерден тазартады.
              Қорғаныш көзілдірігін ки. Қышқыл теріге тисе, дереу мол сумен
              шайып, мұғалімге айт.
            </div>
            <p>
              Модельде металдар «Бастау» пәрменінен кейін ғана қышқылмен
              жанасады. Газ шприцінің поршені жиналған газ мөлшерін көрсетеді.
            </p>
            {forecast >= 0 && (
              <p>Болжамың — {["Zn", "Cu", "екі металл да"][forecast]}.</p>
            )}
          </>
        ) : (
          <>
            <Chart t={t} readings={readings} />
            <table>
              <thead>
                <tr>
                  <th>Уақыт, с</th>
                  <th>Zn, мл</th>
                  <th>Cu, мл</th>
                </tr>
              </thead>
              <tbody>
                {marks.map((n) => (
                  <tr key={n}>
                    <td>{n}</td>
                    {[0, 1].map((i) => (
                      <td key={i}>
                        {readings.includes(n) ? fmt(ml(n, i)) : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sub">
              Есептік модель · Уақыт 4 есе жылдамдатылған. Көлем әр 15 секунд
              сайын жазылады.
            </p>
            {full && (
              <>
                <h3>Қай үлгіде газ бөлінді?</h3>
                <div className="pred">
                  {["Zn", "Cu", "Екеуінде де"].map((s, i) => (
                    <button
                      key={s}
                      aria-pressed={answer === i}
                      onClick={() => update({ answer: i })}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {answer >= 0 && (
                  <div role="status" className="notice">
                    {answer ? (
                      "Кестедегі 60 с жолын қара. Қай мән нөлден үлкен?"
                    ) : (
                      <>
                        <b>
                          {forecast === 0
                            ? "Болжамың расталды."
                            : "Болжамды дерекпен түзеттің."}
                        </b>
                        <br />
                        Zn + 2HCl → ZnCl₂ + H₂↑
                        <br />
                        Мырыш сутектен белсендірек. Мыс бұл жағдайда сутекті
                        ығыстырмайды. Көпіршік газдың түрін өздігінен
                        дәлелдемейді.
                      </>
                    )}
                  </div>
                )}
                {answer === 0 && (
                  <button className="primary" onClick={next}>
                    Газды анықтау <ArrowRight />
                  </button>
                )}
              </>
            )}
          </>
        )}
      </aside>
    </section>
  );
}
function initial() {
  return {
    slots: [-1, -1],
    t: 0,
    running: false,
    pick: 0,
    forecast: -1,
    readings: [],
    answer: -1,
  };
}
export default function Metals({ solo }) {
  const [model, change] = useState(initial),
    [tab, T] = useState(0),
    key = useRef(null);
  function go(i) {
    change((s) => ({ ...s, running: false }));
    T(i);
    window.scrollTo(0, 0);
  }
  return (
    <main className="ic1 metals">
      <header>
        <div>
          <strong>
            <FlaskConical />
            QazChem
          </strong>
          <span>7-сынып　 /　 III тоқсан　 /　 02</span>
        </div>
        <div>
          {!solo && <a href="#q3">Каталог</a>}
          <button
            onClick={() => {
              change((s) => ({ ...s, running: false }));
              key.current.showModal();
            }}
          >
            <BookOpen />
            Жауап кілті
          </button>
        </div>
      </header>
      <h1>Қышқылдар және металдар</h1>
      <nav>
        {["№9 · Екі металл", "№10 · Газды таны", "Газдың ізі"].map((s, i) => (
          <button key={s} aria-pressed={tab === i} onClick={() => go(i)}>
            {s}
          </button>
        ))}
      </nav>
      {tab === 0 ? (
        <Lab model={model} change={change} next={() => go(1)} />
      ) : tab === 1 ? (
        <Identify next={() => go(2)} />
      ) : (
        <Game solo={solo} />
      )}
      <dialog ref={key}>
        <button onClick={() => key.current.close()}>Жабу ×</button>
        <h2>Жауап кілті</h2>
        <p>
          7.2.2.1 · 7.2.2.2. Тұз қышқылы металл оксидтерін кетіру үшін
          қолданылады. Көз бен теріні қорғау керек.
        </p>
        <h3>№9 · Zn + 2HCl → ZnCl₂ + H₂↑</h3>
        <p>
          Мырыш тотығады, сутек иондары тотықсызданады. Zn → Zn²⁺ + 2e⁻. 2H⁺ +
          2e⁻ → H₂. Мыс сұйылтылған HCl-ден сутекті ығыстырмайды.
        </p>
        <p>
          10,0 мл 0,20 моль/л HCl мөлшері 2,00 ммоль. 0,050 г Zn үшін 1,53 ммоль
          HCl қажет. Қышқыл артық. 25 °C және 1 атм кезінде құрғақ идеал газдың
          есептік көлемі ≈ {fmt(ml(60))} мл. Газдың еруі мен шығыны
          ескерілмейді.
        </p>
        <p>
          Уақыт қисығы оқу үшін таңдалды. V(t) = Vₘₐₓ · [1 − (1 − t/60)²]. 60
          секундта реакция аяқталады деп алынды. Бұл өлшенген кинетика емес. 0,
          15, 30, 45, 60 с үшін Zn көлемдері —{" "}
          {marks.map((t) => fmt(ml(t))).join(" · ")} мл. Cu — 0 мл.
        </p>
        <h3>№10 · Газдың ізі</h3>
        <p>
          Жазбалардың орны ауысады. Қысқа «поп» дыбысы мен Zn жұбына 2 ұпай, әр
          дұрыс бөлікке 1 ұпай беріледі.
        </p>
        {records.map(([a, b, c]) => (
          <p key={c}>
            <b>{c}</b> — {b}
          </p>
        ))}
        {quiz.map(([s, a, k, r], i) => (
          <p key={s}>
            {i + 1}. {s} <b>{a[k]}</b> {r}
          </p>
        ))}
      </dialog>
    </main>
  );
}
