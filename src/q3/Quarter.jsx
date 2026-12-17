import Address from "./address/Lesson.jsx";
import Halogen from "./halogen/Lesson.jsx";
import Relay from "./relay/Lesson.jsx";
import Detective from "./detective/Lesson.jsx";
import Radii from "./radii/Lesson.jsx";
import Chlorine from "./chlorine/Lesson.jsx";
import Celllab from "./celllab/Lesson.jsx";
import Oxidation from "./oxidation/Lesson.jsx";
import Carbon from "./carbon/Carbon.jsx";
import Metals from "./metals/Metals.jsx";
import First from "./first/First.jsx";
import Station from "./Station.jsx";
import React, { useMemo, useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Maximize,
  Minus,
  Plus,
  Pipette,
  Orbit,
  FlaskConical,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { stage } from "./stage";
import { labs, value } from "./catalog";
import plan from "./plan.json";
import "./quarter.css";
const grades = ["7", "8", "9", "10", "11", "10h", "11h"];
const title = (g) =>
  parseInt(g) +
  "-сынып" +
  (parseInt(g) > 9 ? (String(g).includes("h") ? " · ҚГБ" : " · ЖМБ") : "");
const categories = {station:"Қондырғы",
  model: "Құрылым",
  ph: "pH",
  dilution: "Ерітінді",
  precip: "Тұнба",
  gas: "Газ",
  metal: "Тотығу",
  tint: "Индикатор",
};
export default function Quarter({ id }) {
  const selected = labs.find((l) => l.id === id);
  const [g, choose] = useState(
    String(selected?.grade || sessionStorage.getItem("q3grade") || "new"),
  );
  const list = labs.filter((l) => g==="new"?l.topicLab:String(l.grade) === g);
  if(id==="address")return <Address/>;
  if(id==="halogen")return <Halogen/>;
  if(id==="relay")return <Relay/>;
  if(id==="detective")return <Detective/>;
  if(id==="radii")return <Radii/>;
  if(id==="chlorine")return <Chlorine/>;
  if(id==="celllab")return <Celllab/>;
  if(id==="oxidation")return <Oxidation/>;
  if(["carbon","chalk","gasrig"].includes(id))return <Carbon/>;
  if(id==="zinc"||id==="metal")return <Metals/>;
  if(id==="colour")return <First/>;
  return (
    <div className="q3">
      {selected ? (
        selected.kind==="station"?<Station lab={selected} key={id}/>:<Work key={id} lab={selected} />
      ) : (
        <>
          <a href="#lab">
            <ArrowLeft /> Барлық зертхана
          </a>
          <h1>III тоқсан зертханасы</h1>
          {g!=="new"&&<div className="stationNav">{labs.filter(x=>x.kind==="station"&&!x.topicLab).map(x=><a href={"#q3/"+x.id} key={x.id}><img src={"/q3/"+x.id+".webp"} alt=""/><span><small>{x.grade}-сынып</small>{x.title}</span></a>)}</div>}
          <div className="qgrades">
            {["new",...grades].map((a) => (
              <button
                key={a}
                aria-pressed={a === g}
                onClick={() => {
                  choose(a);
                  sessionStorage.setItem("q3grade", a);
                }}
              >
                {a==="new"?"Жаңа жұмыстар":title(a)}
              </button>
            ))}
          </div>
          <div className="qlist">
            {(g==="new"||g==="7")&&<a href="#q3/colour"><div className="qthumb"><img src="/q3/litmus.webp" alt=""/></div><div><small>7-сынып · №1</small><h2>Индикаторлар мен бейтараптану</h2><p>№7 және №8 · Түс құпиясы</p></div><ArrowRight/></a>}
            {(g==="new"||g==="7")&&<a href="#q3/zinc"><div className="qthumb"><img src="/q3/metal.webp" alt=""/></div><div><small>7-сынып · №2</small><h2>Қышқылдар және металдар</h2><p>№9 және №10 · Газдың ізі</p></div><ArrowRight/></a>}
            {(g==="new"||g==="7")&&<a href="#q3/carbon"><div className="qthumb"><img src="/q3/gasrig.webp" alt=""/></div><div><small>7-сынып · №3</small><h2>Карбонаттар және көмірқышқыл газы</h2><p>Практикум · Түтік қайда жалғанады?</p></div><ArrowRight/></a>}
            {(g==="new"||g==="8")&&<a href="#q3/address"><div className="qthumb"><img src="/q3/isotopes.webp" alt=""/></div><div><small>8-сынып · №01</small><h2>Периодтық жүйенің физикалық негізі</h2><p>Атомның мекенжайы</p></div><ArrowRight/></a>}
            {(g==="new"||g==="9")&&<a href="#q3/halogen"><div className="qthumb"><img src="/q3/isotopes.webp" alt=""/></div><div><small>9-сынып · №01</small><h2>Галогендердің құрылысы</h2><p>Топ бойымен</p></div><ArrowRight/></a>}
            {(g==="new"||g==="10")&&<a href="#q3/relay"><div className="qthumb"><img src="/q3/redox.webp" alt=""/></div><div><small>10-сынып · №01</small><h2>Тотығу-тотықсыздану балансы</h2><p>Электрон эстафетасы</p></div><ArrowRight/></a>}
            {(g==="new"||g==="11")&&<a href="#q3/detective"><div className="qthumb"><img src="/q3/spectra.webp" alt=""/></div><div><small>11-сынып · №01</small><h2>Функционалдық топтарды тану</h2><p>Спектр детективі</p></div><ArrowRight/></a>}
            {(g==="new"||g==="8")&&<a href="#q3/radii"><div className="qthumb"><img src="/q3/isotopes.webp" alt=""/></div><div><small>8-сынып · №02</small><h2>Атом қасиеттерінің өзгеруі</h2><p>Бағытты тап</p></div><ArrowRight/></a>}
            {(g==="new"||g==="9")&&<a href="#q3/chlorine"><div className="qthumb"><img src="/q3/chloride.webp" alt=""/></div><div><small>9-сынып · №02</small><h2>Хлордың химиялық қасиеттері</h2><p>Жоғалған электрон</p></div><ArrowRight/></a>}
            {(g==="new"||g==="10")&&<a href="#q3/celllab"><div className="qthumb"><img src="/q3/battery.webp" alt=""/></div><div><small>10-сынып · №02</small><h2>Гальваникалық элемент және аккумулятор</h2><p>Тізбектегі ақау</p></div><ArrowRight/></a>}
            {(g==="new"||g==="11")&&<a href="#q3/oxidation"><div className="qthumb"><img src="/q3/ethanol.webp" alt=""/></div><div><small>11-сынып · №02</small><h2>Органикалық заттардың байланысы</h2><p>Екі қадам</p></div><ArrowRight/></a>}
            {list.filter(l=>!["metal","chalk","gasrig"].includes(l.id)).map((l, i) => (
              <a key={l.id} href={"#q3/" + l.id}>
                <div className="qthumb">
                  <img src={"/q3/" + l.id + ".webp"} alt="" />
                </div>
                <div>
                  <small>
                    {g==="new"?title(String(l.grade)):"0" + (i + 1)}　{categories[l.kind]}
                  </small>
                  <h2>{l.title}</h2>
                  <p>{l.kind === "model" ? l.formula : l.base}</p>
                </div>
                <ArrowRight />
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Work({ lab: l }) {
  const canvas = useRef(null),
    api = useRef(null),
    wrap = useRef(null);
  const [medium, pick] = useState("sample");
  const [n, set] = useState(0),
    [dense, pack] = useState(false),
    [zoom, z] = useState(1),
    [status, ready] = useState(null),
    [rev, reload] = useState(0),
    [info, show] = useState(false),
    [busy, lock] = useState(false);
  const model = l.kind === "model",
    data = plan[l.grade][l.index];
  const indicator = ["litmus", "phenol"].includes(l.id);
  const sample = useMemo(()=>
    medium === "sample"
      ? l
      : {
          ...l,
          base: medium === "water" ? "Су" : "NaOH ерітіндісі",
          formula: medium === "water" ? "pH ≈ 7" : "pH ≈ 11",
          color:
            medium === "water"
              ? l.id === "phenol"
                ? l.start
                : "#8153b8"
              : "#1450db",
          reason:
            medium === "water"
              ? l.id === "phenol"
                ? "Бейтарап ортада фенолфталеин түссіз қалады."
                : "Бейтарап ортада лакмус күлгін түсті."
              : "Сілтілік ортада лакмус көгереді.",
        },[medium,l]);
  useEffect(() => {
    try {
      api.current = stage(canvas.current, sample, set, ready, lock);
    } catch {
      queueMicrotask(() => ready(false));
    }
    return () => api.current?.dispose();
  }, [sample, rev]);
  function reset() {
    set(0);
    z(1);
    pack(false);
    ready(null);
    lock(false);
    reload((r) => r + 1);
  }
  const metric = value(l.id, n * 5);
  return (
    <div className="qwrap" ref={wrap}>
      <header>
        <a href="#q3">
          <ArrowLeft /> {title(l.grade)}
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
          <b>{data.topic}</b>
          {data.objectives.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
      )}
      <div className="qgrid">
        <div className={"qview " + (model ? "molecule" : "")}>
          <canvas key={rev} ref={canvas} aria-label={l.title} />
          {status !== true && (
            <div role="status">
              {status === false
                ? "3D көрініс жүктелмеді. WebGL 2 қолдауын тексеріңіз."
                : "Құралдар жүктелуде…"}
            </div>
          )}
          <div className="qzoom">
            {[-1, 1].map((i) => (
              <button
                aria-label={i < 0 ? "Кішірейту" : "Үлкейту"}
                key={i}
                onClick={() => {
                  const v = Math.min(
                    1.9,
                    Math.max(model ? 0.8 : 1, zoom + 0.15 * i),
                  );
                  z(v);
                  api.current?.zoom(v);
                }}
              >
                {i < 0 ? <Minus /> : <Plus />}
              </button>
            ))}
            <button onClick={reset} aria-label="Қайта бастау">
              <RotateCcw />
            </button>
          </div>
        </div>
        <aside>
          <small>III ТОҚСАН　 /　 {categories[l.kind]}</small>
          <h1>{l.title}</h1>
          {model ? (
            <>
              <strong>{l.formula}</strong>
              <p>
                Модельді саусақпен айналдырыңыз. Екі саусақпен жақындатып,
                атомдардың орналасуын салыстырыңыз.
              </p>
              <button
                className="qact"
                disabled={!status}
                onClick={() => {
                  api.current.change(!dense);
                  pack(!dense);
                }}
              >
                <Orbit />
                {dense ? "Бастапқы үлгі" : "Тығыз үлгі"}
              </button>
              <p>
                {l.id === "salt"
                  ? "Күлгін — Na⁺, жасыл — Cl⁻."
                  : Object.entries({ H: "Ақ", O: "Қызыл", N: "Көк", C: "Қара" })
                      .filter(([k]) => l.formula.includes(k))
                      .map(([k, v]) => v + " — " + k)
                      .join(" · ")}
              </p>
            </>
          ) : (
            <>
              {indicator && (
                <div className="qmedia">
                  {(l.id === "phenol"
                    ? ["sample", "water"]
                    : ["sample", "water", "base"]
                  ).map((m) => (
                    <button
                      key={m}
                      aria-pressed={m === medium}
                      onClick={() => {
                        if (m !== medium) {
                          pick(m);
                          reset();
                        }
                      }}
                    >
                      {m === "water"
                        ? "Су"
                        : m === "base" || l.id === "phenol"
                          ? "Сілті"
                          : "Қышқыл"}
                    </button>
                  ))}
                </div>
              )}
              <div className="qitem">
                <FlaskConical />
                <div>
                  <small>Стақанда</small>
                  <b>{sample.base}</b>
                </div>
              </div>
              <div className="qitem">
                <Pipette />
                <div>
                  <small>Қосылатын зат</small>
                  <b>{l.agent}</b>
                </div>
              </div>
              <div className="qmeter" aria-live="polite">
                <strong>
                  {l.id === "mass"
                    ? 50 + n * 5 + " г"
                    : l.kind === "tint"
                      ? (50 + n * 0.05).toFixed(2).replace(".", ",") + " мл"
                      : 50 + n * 5 + " мл"}
                </strong>
                <b>{metric || n + " / 5"}</b>
              </div>
              <button
                className="qact"
                disabled={busy || !status}
                onClick={() => (n === 5 ? reset() : api.current.dose())}
              >
                {n === 5 ? <RotateCcw /> : <Pipette />}
                {n === 5
                  ? "Қайта бастау"
                  : busy
                    ? "Қосылуда…"
                    : l.kind === "tint"
                      ? "1 тамшы қосу"
                      : "5 мл қосу"}
              </button>
              <p>Тамшуырды стақанға қарай сүйреңіз немесе батырманы басыңыз.</p>
            </>
          )}
          {(n > 0 || model) && (
            <div className="qnote">
              {!model && <b>{sample.formula}</b>}
              <p>{sample.reason}</p>
            </div>
          )}
          {metric && (
            <details className="qlog">
              <summary>Өлшеу кестесі</summary>
              <table>
                <thead>
                  <tr>
                    <th>Қосылды</th>
                    {l.kind === "ph" ? (
                      <>
                        <th>Су</th>
                        <th>Буфер</th>
                      </>
                    ) : (
                      <th>Нәтиже</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: n + 1 }, (_, i) => (
                    <tr key={i}>
                      <td>{i * 5} мл</td>
                      {(l.kind === "ph" ? ["acid", "buffer"] : [l.id]).map(
                        (id) => (
                          <td key={id}>{value(id, i * 5)}</td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          {["buffer", "acid"].includes(l.id) && (
            <a href={l.id === "acid" ? "#q3/buffer" : "#q3/acid"}>
              Салыстыру <ArrowRight />
            </a>
          )}
          <footer>
            {model
              ? "Атом өлшемдері шартты."
              : "Виртуалды үлгі. Түс пен реакция жылдамдығы шартты. Көлемдер қосылады деп алынды."}
          </footer>
        </aside>
      </div>
    </div>
  );
}
