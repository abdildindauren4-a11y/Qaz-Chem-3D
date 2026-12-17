import React, { useState as S, useRef, useEffect } from "react";
import {
  FlaskConical,
  LayoutGrid,
  Maximize,
  Minimize,
  X,
  Search,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  BookOpen,
  Boxes,
  SlidersHorizontal,
  Check,
  RotateCcw,
} from "lucide-react";
import Structure, { structures } from "./structure";
import "../q3/desk/desk.css";
import Table from "./Table";
import topics from "./topics.json";
import { legacy, fmt } from "./chem";
import { series, evidence } from "./research";
import Quarter from "../q3/Quarter";
import { experiments, materials } from "../data/lab/studyIndex";
import ExperimentBench from "../components/lab/ExperimentBench";
import "../styles/labGallery.css";
import "./studio.css";
const level = (g) =>
  g.replace("h", "") +
  "-сынып" +
  (g.includes("h") ? " · ҚГБ" : +g >= 10 ? " · ЖМБ" : "");
const kind = (p) =>
  structures[p]
    ? "Молекула және тор"
    : legacy[p]
      ? "3D модуль"
      : series[p]
        ? "Деректер"
        : evidence[p]
          ? "Сәйкестендіру"
          : "3D үстел";
const paired = {
  8: ["kipp_h2", "Сутек · Кипп аппараты"],
  9: ["kipp_co2", "CO₂ · Кипп аппараты"],
  23: ["buch_cuoh2", "Сүзу"],
  25: ["bal_nacl", "Аналитикалық таразы"],
  26: ["bal_nacl", "Стандартты ерітінді"],
  33: ["buch_baso4", "BaSO₄ сүзу"],
  34: ["buch_baso4", "Гравиметрия"],
  48: ["hoff_water", "Электролизбен салыстыру"],
  62: ["cal_graphite", "Калориметр"],
  85: ["uv_copper", "Cu²⁺ спектрі"],
  88: ["cent_cuoh2", "Центрифуга"],
  92: ["liebig_ethanol", "Этанолды айдау"],
};
const more = {
  7: "colour",
  9: "carbon",
  25: "weigh",
  26: "dilute",
  48: "celllab",
  73: "acid",
  74: "buffer",
  83: "hard",
  85: "copper",
  87: "iron",
  93: "vinegar",
  95: "starch",
  24: "soluble",
  49: "halogen",
  17: "address",
  11: "address",
  18: "address",
  77: "zinc",
  76: "radii",
};
function Study({ p }) {
  const data = series[p],
    list = evidence[p],
    [i, I] = S(0),
    [v, V] = S(data?.[4]),
    [history, H] = S([]),
    [bad, B] = S(null);
  if (data) {
    const [title, min, max, step, , fn, note] = data,
      vals = fn(v),
      den = Math.max(1, ...vals.map((x) => Math.abs(x[1])));
    return (
      <div className="lab-grid lab-study">
        <section>
          <h2>
            {title} · {v}
          </h2>
          <input
            aria-label={title}
            type="range"
            {...{ min, max, step }}
            value={v}
            onChange={(e) => V(+e.target.value)}
          />
          {vals.map(([x, y, u]) => (
            <div className="lab-bar" key={x}>
              {x}　
              <b>
                {fmt(y)} {u}
              </b>
              <div>
                <i
                  style={{
                    width: (Math.abs(y) / den) * 50 + "%",
                    left: y < 0 ? 50 + (y / den) * 50 + "%" : "50%",
                    background: y < 0 ? "#cc6938" : "#008073",
                  }}
                />
              </div>
            </div>
          ))}
          <p>{note}</p>
          <button
            className="accent"
            onClick={() => H([...history.filter((a) => a[0] !== v), [v, vals]])}
          >
            Өлшемді жазу
          </button>
        </section>
        <aside>
          <h3>Салыстыру · {history.length}</h3>
          {!history.length &&
            "Жүгірткімен екі мәнді таңдап, әр өлшемді жазыңыз."}
          {history.map(([x, rows]) => (
            <div className="lab-note" key={x}>
              <b>
                {title} · {x}
              </b>
              {rows.map(([l, y, u]) => (
                <div key={l}>
                  {l}　{fmt(y)} {u}
                </div>
              ))}
            </div>
          ))}
          <button onClick={() => H([])}>Тазалау</button>
        </aside>
      </div>
    );
  }
  let [title, ...pairs] = list,
    rows = pairs.map((x) => x.split("|")),
    opts = rows.map((_, k) => (k + 1 + (p % 2)) % rows.length),
    done = i === rows.length;
  return (
    <div className="lab-grid lab-study">
      <section>
        <h2>{title}</h2>
        {done ? (
          <h2>✓ Барлық жұп табылды</h2>
        ) : (
          <>
            <div className="lab-card">{rows[i][0]}</div>
            <div className="lab-options">
              {opts
                .filter((k) => k >= i)
                .map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      if (i === k) {
                        I(i + 1);
                        B(null);
                      } else B(k);
                    }}
                  >
                    {rows[k][1]}
                  </button>
                ))}
            </div>
            {bad !== null && (
              <p role="status">
                Сәйкес келмеді. Қалған деректерді салыстырыңыз.
              </p>
            )}
          </>
        )}
      </section>
      <aside>
        <h3>
          Табылған жұптар · {i} / {rows.length}
        </h3>
        {rows.slice(0, i).map(([x, y]) => (
          <div className="lab-note" key={x}>
            {x}
            <br />
            <b>{y}</b>
          </div>
        ))}
        <button
          onClick={() => {
            I(0);
            B(null);
          }}
        >
          <RotateCcw />
          Қайталау
        </button>
      </aside>
    </div>
  );
}
const clean = (s) =>
  s.toLowerCase().replace(/[₀-₉]/g, (x) => x.charCodeAt() - 8320);
export default function Studio({ id = "48", offline = false }) {
  const [q, Q] = S(""),
    [g, G] = S(""),
    [type, K] = S(""),
    [lab, L] = S(false),
    [full, F] = S(false),
    [alt, A] = S(false);
  const dlg = useRef(),
    host = useRef();
  const exp = experiments.find((e) => e.id === id),
    topic = topics.find((t) => t.p === +id) || topics.find((t) => t.p === 48),
    p = topic.p;
  useEffect(() => {
    const f = () => F(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  useEffect(() => {
    A(false);
    dlg.current?.close();
    document.title = (exp || topic).title + " · QazChem";
  }, [id]);
  useEffect(()=>{window.scrollTo(0,0);host.current?.scrollTo(0,0)},[id,alt])
  function go(x) {
    A(false);
    dlg.current.close();
    location.hash = "lab/studio/" + x;
  }
  const vis = (lab ? experiments : topics).filter(
    (x) =>
      (lab || ((!g || x.g === g) && (!type || kind(x.p) === type))) &&
      clean(
        x.title +
          " " +
          (lab ? materials[x.apparatus]?.title_kk || "" : level(x.g)),
      ).includes(clean(q)),
  );
  let related = (
    <>
      {more[p] && (
        <button onClick={() => A(true)}>
          {p === 48
            ? "Аккумулятор және ойын"
            : p === 7
              ? "Бейтараптану және ойын"
              : "Қосымша зерттеу"}{" "}
          <ArrowRight />
        </button>
      )}
      {paired[p] && (
        <button onClick={() => go(paired[p][0])}>
          {paired[p][1]} <ArrowRight />
        </button>
      )}
    </>
  );
  const isTable=!exp && kind(p)==="3D үстел";
  let module = alt ? more[p] || legacy[p] : structures[p] ? null : legacy[p];
  return (
    <main className="studio-app" ref={host}>
      <header className="lab-head">
        {!offline && (
          <a href="#overview" aria-label="Басты бет">
            <ArrowLeft />
          </a>
        )}
        <b className="lab-logo">
          <FlaskConical /> QazChem
        </b>
        <button
          className="accent"
          onClick={() => {
            Q("");
            dlg.current.showModal();
          }}
        >
          <LayoutGrid /> Каталог
        </button>
        <div className="lab-name">
          <span>
            {exp
              ? "АСПАПТАР"
              : level(topic.g) + "　/　III тоқсан　/　№" + topic.no}
          </span>
          <h1>{(exp || topic).title}</h1>
        </div>
        {alt && <button onClick={() => A(false)}>Үстелге оралу</button>}
        {!offline && (
          <a className="lab-ext" href="#lab/library">
            Қор
          </a>
        )}
        <button
          aria-label="Толық экран"
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen();
            else if (host.current.requestFullscreen)
              host.current.requestFullscreen().catch(() => F(!full));
            else F(!full);
          }}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </header>
      <div className="lab-body" key={id}>
        {isTable&&<div hidden={alt}><Table key={p} topic={topic} related={related}/></div>}
        {exp ? (
          <div className="study-shell studio-previous">
            <ExperimentBench
              exp={exp}
              finish={(x) => {
                try {
                  localStorage.setItem("qc.done." + x, "1");
                } catch {}
              }}
            />
          </div>
        ) : structures[p] && !alt ? (
          <div className="lab-structure">
            <Structure p={p} />
            <div className="lab-row">
              {legacy[p] && (
                <button onClick={() => A(true)}>Қосымша модель</button>
              )}
              {evidence[p] && <button onClick={() => A(true)}>Тапсырма</button>}
            </div>
          </div>
        ) : module ? (
          <div
            className="lab-module"
            onClickCapture={(e) => {
              const href = e.target.closest("a")?.getAttribute("href");
              if (href === "#q3") {
                e.preventDefault();
                if (alt) A(false);
                else dlg.current.showModal();
              }
            }}
          >
            <Quarter key={module} id={module} />
            {paired[p] && (
              <button onClick={() => go(paired[p][0])}>{paired[p][1]}</button>
            )}
          </div>
        ) : series[p] || evidence[p] ? (
          <>
            <Study key={p} p={p} />
            {related}
          </>
        ) : null}
      </div>
      <dialog
        className="lab-drawer"
        ref={dlg}
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current.close();
        }}
      >
        <div className="lab-dinner">
          <div className="lab-row">
            <h2>Зертхана</h2>
            <button aria-label="Жабу" onClick={() => dlg.current.close()}>
              <X />
            </button>
          </div>
          <div className="lab-row lab-tabs">
            <button
              aria-pressed={!lab}
              onClick={() => {
                L(false);
                Q("");
              }}
            >
              III тоқсан · 83
            </button>
            <button
              aria-pressed={lab}
              onClick={() => {
                L(true);
                Q("");
              }}
            >
              Тәжірибелер · {experiments.length}
            </button>
          </div>
          <label className="lab-find">
            <Search />
            <input
              value={q}
              type="search"
              placeholder="Тақырып, аспап…"
              aria-label="Іздеу"
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          {!lab && (
            <div className="lab-row">
              <select
                aria-label="Сынып"
                value={g}
                onChange={(e) => G(e.target.value)}
              >
                <option value="">Барлық сынып</option>
                {["7", "8", "9", "10", "11", "10h", "11h"].map((x) => (
                  <option value={x} key={x}>
                    {level(x)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Жұмыс түрі"
                value={type}
                onChange={(e) => K(e.target.value)}
              >
                <option value="">Барлық жұмыс</option>
                {[
                  "3D үстел",
                  "3D модуль",
                  "Молекула және тор",
                  "Деректер",
                  "Сәйкестендіру",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          )}
          <div className="lab-list">
            {!vis.length && <p>Сүзгіні өзгертіңіз.</p>}
            {vis.map((x) => (
              <button
                key={x.id || x.p}
                onClick={() => go(x.id || x.p)}
                aria-pressed={lab ? exp?.id === x.id : !exp && x.p === p}
              >
                <div>
                  <small>
                    {lab
                      ? materials[x.apparatus]?.title_kk || "3D тәжірибе"
                      : level(x.g) + " · №" + x.no + "　" + kind(x.p)}
                  </small>
                  {x.title}
                </div>
                <ArrowRight />
              </button>
            ))}
          </div>
          {!offline && (
            <div className="lab-row">
              <a href="#lab/room">3D зал</a>
              <a href="#lab/free">Еркін зертхана</a>
              <a href="#q3">Сабақтар</a>
            </div>
          )}
        </div>
      </dialog>
    </main>
  );
}
