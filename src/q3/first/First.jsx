import React, { useRef, useEffect, useState } from "react";
import {
  FlaskConical,
  RotateCcw,
  Scan,
  Check,
  BookOpen,
  ArrowRight,
  QrCode,
  Droplet,
  Trophy,
} from "lucide-react";
import { inks, samples, media, levels, ph, quiz } from "./science.js";
import { bench } from "./bench.js";
import "./first.css";
const labels = ["№7 · Индикаторлар", "№8 · Бейтараптану", "Түс құпиясы"];
const palette = [
  "#921829",
  "#ba1c34",
  "#ed372c",
  "#f16823",
  "#ff9e00",
  "#ffce20",
  "#c9ce28",
  "#50b847",
  "#009f73",
  "#00889e",
  "#1660cf",
  "#4638b9",
  "#583590",
  "#632574",
  "#451041",
];
function Results({ seen }) {
  return (
    <div className="record">
      <div>
        <b>Индикатор</b>
        {["А · Лимон", "Ә · Су", "Б · Сабын"].map((x) => (
          <b key={x}>{x}</b>
        ))}
      </div>
      {inks.map(([label, words, colors], j) => (
        <div key={label}>
          <b>{label}</b>
          {words.map((w, i) => (
            <span key={i}>
              {seen[j] & (1 << i) ? (
                <>
                  <i style={{ background: colors[i] || "white" }} />
                  {w}
                </>
              ) : (
                "—"
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
function Ions({ v }) {
  const [open, set] = useState(false);
  const consumed = Math.min(1000, v);
  const mol = (n) => (n / 10000).toFixed(4).replace(".", ",");
  return (
    <div className="ions">
      <button aria-expanded={open} onClick={() => set(!open)}>
        {open ? "Бөлшектерді жасыру" : "Бөлшектерді көру"}
      </button>
      {open && (
        <>
          <h3>H⁺ + OH⁻ → H₂O</h3>
          {[
            [1000 - consumed, "H⁺", "#c53141"],
            [v - consumed, "OH⁻", "#106ec1"],
            [consumed, "H₂O", "#008271"],
          ].map(([n, x, c]) => (
            <div key={x} className="ion">
              <b>{x}</b>
              <div>
                {Array.from({ length: Math.ceil(n / 100) }, (_, i) => (
                  <i
                    style={{
                      background: c,
                      transform:
                        "scale(" +
                        Math.sqrt(Math.min(1, (n - i * 100) / 100)) +
                        ")",
                    }}
                    key={i}
                  />
                ))}
              </div>
              <span>{mol(n)} ммоль</span>
            </div>
          ))}
          <p>
            Бір толық нүкте — 0,0100 ммоль. Қалған артық иондар мен реакциядан
            түзілген су көрсетілді. Еріткіш, Na⁺, Cl⁻ және судың өздігінен
            иондануы сызбада берілмеген.
          </p>
        </>
      )}
    </div>
  );
}
function Mystery() {
  const [idx, set] = useState(() => Math.floor(Math.random() * 3)),
    [tests, add] = useState([]),
    [guess, pick] = useState(-1),
    [hint, H] = useState("");
  const options = [0, 1, 2].filter((i) =>
    tests.every((j) => inks[j][1][i] === inks[j][1][idx]),
  );
  return (
    <div className="mystery">
      <small>ЗЕРТТЕУ ОЙЫНЫ</small>
      <h2>Белгісіз үлгі</h2>
      <p>
        Үш үлгінің бірі жасырылды. Индикаторларды таңдап, ең аз сынақпен ортаны
        дәлелде. Әр жолы жаңа үлес беріледі.
      </p>
      <div className="probes">
        {inks.slice(0, 3).map(([n, w, c], j) => (
          <button
            key={j}
            disabled={tests.includes(j) || guess >= 0}
            onClick={() => {
              add([...tests, j]);
              H("");
            }}
          >
            <span
              style={{
                background: tests.includes(j) ? c[idx] || "#fff" : "#d7e4ea",
              }}
            ></span>
            {n}
            <b>{tests.includes(j) ? w[idx] : "?"}</b>
          </button>
        ))}
      </div>
      <div className="choose">
        {media.map((n, i) => (
          <button
            key={i}
            disabled={guess >= 0}
            onClick={() => {
              if (options.length > 1)
                H("Әзірге дәлел аз. Басқа индикатормен де тексер.");
              else if (i !== idx)
                H("Түс пен орта сәйкес келмеді. Кестені қайта қара.");
              else {
                pick(i);
                H(
                  "Дұрыс! " +
                    samples[i] +
                    " · pH ≈ " +
                    levels[i] +
                    ". Сынақ саны — " +
                    tests.length +
                    ".",
                );
              }
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="notice" role="status">
        {hint || "Алдымен индикаторды таңда."}
      </p>
      {guess >= 0 && (
        <button
          onClick={() => {
            set((idx + 1 + Math.floor(Math.random() * 2)) % 3);
            add([]);
            pick(-1);
            H("");
          }}
        >
          Тағы бір үлгі
        </button>
      )}
    </div>
  );
}
function Content({ solo }) {
  const [mystery, mode] = useState(false);
  const [tab, T] = useState(0),
    [m, M] = useState(0),
    [rows, S] = useState([0, 0, 0, 0]),
    [fill, F] = useState([]),
    [err, E] = useState(""),
    [history, V] = useState([]),
    [dose, L] = useState(100),
    [busy, B] = useState(false),
    [fail, D] = useState(false),
    [retry, R] = useState(0);
  const [answers, A] = useState([]),
    [q, Q] = useState(0),
    [view, W] = useState(false);
  const canvas = useRef(),
    api = useRef(),
    layer = useRef(),
    dispatch = useRef(),
    first = useRef(),
    key = useRef();
  const done = fill.length === 3,
    playing = tab === 2,
    gameOver = q === quiz.length,
    score = answers.filter((a, i) => a === quiz[i][2]).length;
  const v = history.at(-1) || 0,
    filled = history.length > 0,
    hit = history.includes(1000),
    p = ph(v),
    mask = rows[m],
    all = rows.every((r) => r === 7);
  const fmt = (n) => (n / 100).toFixed(2).replace(".", ",");
  useEffect(() => {
    if (playing) return;
    try {
      const setup = bench(canvas.current, tab === 1, layer.current, (i) =>
        dispatch.current(i),
      );
      api.current = setup;
      setup.update(m, v, false, mask, -1, filled);
      D(false);
    } catch (e) {
      console.error(e);
      D(true);
    }
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [tab, retry]);
  function act(a, n, mask, i, ready, fn) {
    if (busy || !api.current) return;
    E("");
    B(true);
    api.current.update(
      a,
      n,
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
      mask,
      i,
      ready,
      () => {
        fn();
        B(false);
      },
    );
  }
  function select(i) {
    if (busy) return;
    M(i);
    E("");
    api.current?.update(i, 0, false, rows[i]);
  }
  function test(i) {
    if (busy) return;
    if (i < 0) {
      E("Құралды сынауыққа апар немесе сынауық атауын түрт.");
      return;
    }
    if (mask & (1 << i)) {
      E(samples[i] + " тексерілді. " + inks[m][1][i] + " түс байқалды.");
      return;
    }
    const next = mask | (1 << i);
    act(m, 0, next, i, false, () => {
      S(rows.map((r, j) => (j === m ? next : r)));
      E(
        samples[i] +
          " · " +
          inks[m][1][i] +
          ". " +
          (next === 7 ? "Үш үлгі тексерілді." : ""),
      );
    });
  }
  function add() {
    if (!filled) {
      act(0, 0, 0, -1, true, () => V([0]));
      return;
    }
    if (v + dose > 2500) {
      E("Бюреткада ерітінді жеткіліксіз. Қадамды кішірейт.");
      return;
    }
    act(0, v + dose, 0, -1, true, () => V([...history, v + dose]));
  }
  dispatch.current = tab === 1 ? add : test;
  function change(i) {
    if (!busy && i !== tab) {
      T(i);
      E("");
      window.scrollTo(0, 0);
    }
  }
  function back() {
    if (busy) return;
    E("");
    const h = history.slice(0, -1);
    V(h);
    api.current?.update(0, h.at(-1) || 0, false, 0, -1, h.length > 0);
  }
  function reset() {
    if (busy) return;
    E("");
    if (tab === 0) {
      M(0);
      S([0, 0, 0, 0]);
      F([]);
      api.current?.update(0, 0, false, 0);
    } else if (tab === 1) {
      V([]);
      L(100);
      api.current?.update(0, 0, false, 0, -1, false);
    } else {
      A([]);
      Q(0);
      W(false);
    }
  }
  return (
    <main className="ic1" ref={first}>
      <header>
        <div>
          <strong>
            <FlaskConical />
            QazChem
          </strong>
          <span>7-сынып　 /　 III тоқсан　 /　 01</span>
        </div>
        <div>
          {!solo && <a href="#q3">Каталог</a>}
          <button onClick={() => key.current.showModal()}>
            <BookOpen />
            Жауап кілті
          </button>
        </div>
      </header>
      <h1>Индикаторлар мен бейтараптану</h1>
      <nav>
        {labels.map((x, i) => (
          <button
            key={x}
            disabled={busy}
            aria-pressed={tab === i}
            onClick={() => change(i)}
          >
            {[done, hit, gameOver][i] && <Check />}
            {x}
          </button>
        ))}
      </nav>
      {!playing ? (
        <section className="work">
          <article>
            <div className="task" aria-live="polite">
              <b>{tab ? "08" : "07"}</b>
              {busy
                ? "Өзгерісті бақыла…"
                : tab
                  ? !filled
                    ? "HCl құтысын түртіп, колбаға құй."
                    : v === 1000
                      ? "Бейтарап ортаға жеттің!"
                      : v > 1000
                        ? "Сілті артық. Соңғы әрекетті қайтар."
                        : "Мөлшерді таңда да, шүмекті түрт."
                  : done
                    ? "Үш ортаны анықтадың!"
                    : all
                      ? "Қағаз түсін pH шкаласымен салыстыр."
                      : mask === 7
                        ? "Келесі индикаторды таңда."
                        : m === 3
                          ? "Әр сынауыққа жаңа қағазды батыр."
                          : "Тамшуырды сүйре немесе сынауықты түрт."}
            </div>
            <div className="window" ref={layer}>
              <canvas
                ref={canvas}
                aria-label={
                  tab
                    ? "Бюретка, штатив және колба"
                    : "Үш сынауық пен индикатор"
                }
              />
              {fail && (
                <button className="fail" onClick={() => R(retry + 1)}>
                  WebGL 2 ашылмады. Қайта жүктеу
                </button>
              )}
              <div className="hud">
                <b className="readout">
                  {tab
                    ? filled
                      ? "NaOH · " + fmt(2500 - v) + " мл"
                      : "HCl · 10,00 мл"
                    : inks[m][0]}
                </b>
                <button
                  aria-label="Камераны түзету"
                  title="Камераны түзету"
                  onClick={() => api.current?.home()}
                >
                  <Scan />
                </button>
              </div>
              <button
                className={"grip " + (!tab && m === 3 ? "strip" : "")}
                aria-label={
                  tab ? (filled ? "Шүмекті бұру" : "Құю") : "Құралды таңдау"
                }
                disabled={busy}
                onClick={(e) => {
                  if (!e.detail) dispatch.current(-1);
                }}
              >
                {!tab && m === 3 ? "▥" : tab ? (filled ? "↻" : "↶") : "↔"}
              </button>
              {!tab
                ? samples.map((s, i) => (
                    <button
                      key={i}
                      disabled={busy}
                      className="pin"
                      aria-label={s}
                      onClick={() => test(i)}
                    >
                      <span>{["Лимон", "Су", "Сабын"][i]}</span>
                      <em>{"АӘБ"[i]}</em>
                      {!!(mask & (1 << i)) && <small>{inks[m][1][i]}</small>}
                    </button>
                  ))
                : filled && (
                    <div
                      className="sensor"
                      style={{ borderColor: palette[Math.round(p)] }}
                    >
                      pH<b>{p.toFixed(2).replace(".", ",")}</b>
                      {media[Math.sign(v - 1000) + 1]}
                    </div>
                  )}
            </div>
            {tab === 0 ? (
              <div className="tools">
                {inks.map(([s], i) => (
                  <button
                    key={i}
                    disabled={busy}
                    aria-pressed={i === m}
                    onClick={() => select(i)}
                  >
                    {s}
                    <small>
                      {rows[i] === 7
                        ? "✓"
                        : rows[i].toString(2).split("1").length - 1 + " / 3"}
                    </small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="tools tit">
                {filled && (
                  <div className="doses">
                    {[500, 100, 10, 1].map((n) => (
                      <button
                        key={n}
                        aria-pressed={n === dose}
                        onClick={() => {
                          L(n);
                          E("");
                        }}
                        disabled={busy}
                      >
                        {String(n / 100).replace(".", ",")} мл
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className="primary"
                  disabled={busy || fail || (filled && v === 2500)}
                  onClick={add}
                >
                  {filled
                    ? v === 2500
                      ? "Бюретка бос"
                      : "+ " + fmt(dose) + " мл қосу"
                    : "10,00 мл HCl құю"}
                </button>
                {filled && (
                  <button disabled={busy} onClick={back}>
                    ↶ Кері
                  </button>
                )}
              </div>
            )}
            {!tab && all && !done && (
              <button
                className="jump"
                onClick={() =>
                  first.current
                    .querySelector("aside")
                    .scrollIntoView({ block: "start" })
                }
              >
                pH мәнін таңда ↓
              </button>
            )}
            <footer>
              <span>Бос жерді сүйреп бұр. Екі саусақпен үлкейт.</span>
              <button disabled={busy} onClick={reset}>
                <RotateCcw />
                Қайта бастау
              </button>
            </footer>
          </article>
          <aside aria-live="polite">
            {tab === 0 ? (
              <>
                <small>
                  №7 ЗЕРТХАНА　 /　 {rows.filter((n) => n === 7).length} / 4
                </small>
                <h2>
                  {done
                    ? "Қорытынды"
                    : all
                      ? "pH мәнін анықта"
                      : "Орта қандай?"}
                </h2>
                {!all ? (
                  <>
                    <p>
                      Лимон шырыны қышқыл, ал сабын ерітіндісі тайғанақ болуы
                      мүмкін. Затты татпа, қолмен ұстама. Әр индикатор үшін жаңа
                      үлестер алынады.
                    </p>
                    <div className="notice">
                      <b>{inks[m][0]}</b>
                      <br />
                      {err ||
                        "Алдымен қай түс шығатынын болжа. Үш үлгіні де тексер."}
                    </div>
                    {mask === 7 && (
                      <button
                        className="primary"
                        onClick={() => select(rows.findIndex((n) => n !== 7))}
                      >
                        Келесі индикатор <ArrowRight />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      25 °C-та pH 7-ден төмен болса орта қышқыл, дәл 7 болса
                      бейтарап, 7-ден жоғары болса сілтілік.
                    </p>
                    {!done ? (
                      <>
                        <h3>
                          {samples[fill.length]} ·{" "}
                          {inks[3][1][fill.length].toLowerCase()} қағаз
                        </h3>
                        <div className="chips">
                          {[2, 5, 7, 10, 12].map((n) => (
                            <button
                              key={n}
                              style={{ borderTop: "10px solid " + palette[n] }}
                              onClick={() => {
                                if (n === levels[fill.length]) {
                                  F([...fill, n]);
                                  E("");
                                } else
                                  E("Қағаз бен шкала түсін қайта салыстыр.");
                              }}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                        <p>{err}</p>
                      </>
                    ) : (
                      <>
                        <div className="notice">
                          Түссіз фенолфталеин қышқыл мен бейтарап ортаны
                          ажыратпайды. Лакмус осы үш үлгіде үш түрлі түс берді.
                        </div>
                        <button className="primary" onClick={() => change(1)}>
                          №8 тәжірибеге өту <ArrowRight />
                        </button>
                      </>
                    )}
                    {fill.map((n, i) => (
                      <b key={n}>
                        {samples[i]} · pH ≈ {n} · {media[i].toLowerCase()}
                      </b>
                    ))}
                  </>
                )}
                <div className="phline">
                  {palette.map((c, i) => (
                    <span key={i} style={{ background: c }}>
                      {[0, 7, 14, ...fill].includes(i) ? i : ""}
                    </span>
                  ))}
                </div>
                <small>БАҚЫЛАУ КЕСТЕСІ</small>
                <Results seen={rows} />
              </>
            ) : (
              <>
                <small>№8 ЗЕРТХАНА　 /　 25 °C</small>
                <h2>pH 7-ге жеткіз</h2>
                <p>
                  HCl және NaOH концентрациясы бірдей, 0,010 моль/л. Қышқылға
                  сілтіні аздап қос. Нүктеге жақындағанда қадамды кішірейт.
                </p>
                {filled && (
                  <>
                    <div className="meter">
                      NaOH қосылды <b>{fmt(v)} мл</b>
                    </div>
                    <div className="phline">
                      {palette.map((c, i) => (
                        <span key={i} style={{ background: c }}>
                          {i === Math.round(p)
                            ? "▲"
                            : [0, 7, 14].includes(i)
                              ? i
                              : ""}
                        </span>
                      ))}
                    </div>
                    <p>
                      Колбада {fmt(1000 + v)} мл · Бюреткада {fmt(2500 - v)} мл
                    </p>
                    <div className="notice">
                      {err ||
                        (v === 1000
                          ? "Екі заттың мөлшері тең. Бейтараптану нүктесін таптың."
                          : v > 1000
                            ? "OH⁻ артық. «Кері» батырмасы модельдің алдыңғы күйін қайтарады."
                            : "H⁺ артық. pH қалай өзгергенін бақыла.")}
                    </div>
                    <Ions v={v} />
                    {history.length > 1 && (
                      <details>
                        <summary>Өлшеу журналы · {history.length}</summary>
                        {history.map((n) => (
                          <div key={n}>
                            {fmt(n)} мл NaOH　·　pH{" "}
                            {ph(n).toFixed(2).replace(".", ",")}
                          </div>
                        ))}
                      </details>
                    )}
                  </>
                )}
                <h3>HCl + NaOH → NaCl + H₂O</h3>
                <p>
                  HCl мен NaOH 1∶1 қатынаста әрекеттеседі. Екі ерітінді де
                  түссіз. Көк реңк сұйықтық деңгейін көрсетеді.
                </p>
                {hit && (
                  <>
                    <p>
                      <b>Антацид қалай әсер етеді?</b> Магний гидроксиді
                      асқазандағы артық қышқылдың бір бөлігін бейтараптайды. pH
                      жоғарылайды.
                    </p>
                    <button className="primary" onClick={() => change(2)}>
                      Түс құпиясы <ArrowRight />
                    </button>
                  </>
                )}
              </>
            )}
          </aside>
        </section>
      ) : (
        <section className="game">
          <article>
            <div className="choose">
              <button aria-pressed={!mystery} onClick={() => mode(false)}>
                8 сұрақ
              </button>
              <button aria-pressed={mystery} onClick={() => mode(true)}>
                Белгісіз үлгі
              </button>
            </div>
            {mystery ? (
              <Mystery />
            ) : (
              <>
                <small>
                  ТҮС ҚҰПИЯСЫ　 /　 {gameOver ? "НӘТИЖЕ" : q + 1 + " / 8"}
                </small>
                {gameOver ? (
                  <>
                    <h2>
                      {score} / 8 · {Math.round(score * 12.5)}%
                    </h2>
                    <p>
                      {score === 8
                        ? "Барлық дәлелді дұрыс талдадың!"
                        : "Қате жауаптардың түсіндірмесін оқып, қайталап көр."}
                    </p>
                    {quiz.map(([s, a, k, r], i) => (
                      <details key={s}>
                        <summary>
                          {answers[i] === k ? "✓" : "✗"}　{s}
                        </summary>
                        Сенің таңдауың — {a[answers[i]]}. Дұрыс жауап — {a[k]}.{" "}
                        {r}
                      </details>
                    ))}
                    <button className="primary" onClick={reset}>
                      Қайта ойнау
                    </button>
                  </>
                ) : (
                  <>
                    <h2>{quiz[q][0]}</h2>
                    <div className="choose">
                      {quiz[q][1].map((x, i) => (
                        <button
                          key={q + "-" + i}
                          className={
                            view
                              ? quiz[q][2] === i
                                ? "right"
                                : answers[q] === i
                                  ? "wrong"
                                  : ""
                              : ""
                          }
                          disabled={view}
                          onClick={() => {
                            A([...answers, i]);
                            W(true);
                          }}
                        >
                          {"АӘБВ"[i]}　{x}
                        </button>
                      ))}
                    </div>
                    {view && (
                      <div aria-live="polite">
                        <p className="notice">
                          <b>
                            {answers[q] === quiz[q][2]
                              ? "Дұрыс!"
                              : "Дұрыс жауап — " + quiz[q][1][quiz[q][2]] + "."}
                          </b>{" "}
                          {quiz[q][3]}
                        </p>
                        <button
                          className="primary"
                          onClick={() => {
                            Q(q + 1);
                            W(false);
                          }}
                        >
                          {q === 7 ? "Нәтижені көру" : "Келесі сұрақ"}{" "}
                          <ArrowRight />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </article>
          <aside>
            {!mystery && (
              <>
                <Trophy />
                <h2>{score} ұпай</h2>
                <p>
                  Алдымен үш түсті болжа. Содан кейін белгісіз үлгілерді
                  анықтап, бейтараптануды түсіндір. Әр дұрыс жауапқа 1 ұпай
                  беріледі.
                </p>
              </>
            )}
            {mystery && (
              <>
                <h2>Түстер кестесі</h2>
                <Results seen={[7, 7, 7, 7]} />
              </>
            )}
            {!solo && (
              <a className="primary" href="#live/colour">
                <QrCode />
                QR викторина · 8 сұрақ
              </a>
            )}
          </aside>
        </section>
      )}
      <dialog ref={key}>
        <button onClick={() => key.current.close()}>Жабу ×</button>
        <h2>Жауап кілті</h2>
        <p>
          7.3.4.1–7.3.4.4 · 25 °C-тағы оқу моделі. Лакмус ерітіндісі қолданылды.
          Әмбебап қағаздың түстері шартты.
        </p>
        <Results seen={[7, 7, 7, 7]} />
        <p>
          Лимон ≈ 2, таза су ≈ 7, сабын ≈ 10. Көк лакмус қағазы қышқылда
          қызарады. Метилоранж бен фенолфталеиннің әрқайсысы жеке қолданылғанда
          үш ортаны толық ажыратпайды.
        </p>
        <p>
          «Белгісіз үлгі» ойынында қызыл лакмус лимон шырынын, күлгін түс таза
          суды, көк түс осы сабын ерітіндісін көрсетеді. Қызғылт фенолфталеин
          осы үш үлгінің ішінен сабын ерітіндісін анықтайды.
        </p>
        <p>
          №8. 10,00 мл NaOH қосқанда екі реагент те 0,100 ммоль болады. Идеал
          ерітіндіде pH = 7. Артық сілті pH-ты 7-ден жоғарылатады. Бюретка
          шкаласы үлкейтіліп көрсетілген.
        </p>
        {quiz.map(([s, a, k, r], i) => (
          <p key={s}>
            <b>
              {i + 1}. {s} — {a[k]}.
            </b>{" "}
            {r}
          </p>
        ))}
      </dialog>
    </main>
  );
}
export default Content;
