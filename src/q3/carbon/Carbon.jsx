import React, { useState, useEffect, useRef } from "react";
import {
  FlaskConical,
  BookOpen,
  Scan,
  RotateCcw,
  ArrowRight,
  Play,
  Pause,
  Check,
} from "lucide-react";
import { rig } from "./apparatus.js";
import { Repair } from "./Repair.jsx";
import { captions, observed, quiz } from "./science.js";
import "../first/first.css";
import "../metals/metal.css";
import "./carbon.css";
function blank() {
  return {
    sample: 0,
    connected: false,
    armed: false,
    t: 0,
    run: false,
    trace: true,
    picks: [null, null],
    saved: [false, false],
    message: "",
  };
}
function Practice({ s, set, game }) {
  const { sample, connected, armed, t, run, trace, picks, saved, message } = s;
  const canvas = useRef(),
    layer = useRef(),
    api = useRef(),
    drag = useRef(),
    line = useRef();
  const [ready, R] = useState(null),
    [rev, B] = useState(0);
  const finished = t >= 10,
    both = saved.every(Boolean);
  function patch(o) {
    set((prev) => ({ ...prev, ...o }));
  }
  useEffect(() => {
    try {
      api.current = rig(
        canvas.current,
        [...layer.current.querySelectorAll(".socket")],
        R,
      );
    } catch (e) {
      R(false);
    }
    return () => api.current?.dispose();
  }, [rev]);
  useEffect(() => {
    if (ready) api.current.update(sample, t, connected, trace);
  }, [ready, sample, t, connected, trace]);
  useEffect(() => {
    if (!run) return;
    let frame,
      last = performance.now();
    function tick(now) {
      const dt = (now - last) / 1000;
      if (dt > 0.048) {
        last = now;
        set((prev) => {
          if (!prev.run) return prev;
          const val = Math.min(10, prev.t + dt);
          return { ...prev, t: val, run: val < 10 };
        });
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run]);
  function choose(i) {
    patch({
      sample: i,
      t: 0,
      run: false,
      picks: [null, null],
      message: "",
      armed: false,
    });
  }
  function connect() {
    patch({ connected: true, armed: false, message: "" });
  }
  function finish(e) {
    if (drag.current?.id !== e.pointerId) return;
    const d = drag.current;
    drag.current = null;
    line.current.hidden = true;
    if (e.type !== "pointerup" || !d.moved) return;
    const rect = layer.current.querySelector(".out").getBoundingClientRect();
    if (
      Math.hypot(
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2,
      ) < 52
    )
      connect();
    else patch({ armed: true, message: "Түтіктің соңын 2-нүктеге апар." });
  }
  function record() {
    if (!observed(sample, picks)) {
      patch({
        message:
          picks[0] !== !sample
            ? "Колба түбін қайта бақыла. Алғашқы белгіні 2 с кезінде тексер."
            : "Әк суының соңғы түсін бастапқы күйімен салыстыр.",
      });
      return;
    }
    patch({
      saved: saved.map((v, i) => i === sample || v),
      message: "Бақылау сақталды.",
    });
  }
  const cue = !connected
    ? armed
      ? "Енді 2-нүктені түрт."
      : "1-нүктені 2-нүктеге сүйре немесе екеуін ретімен түрт."
    : finished
      ? "Екі белгіні журналға жаз."
      : t < 0.6
        ? "Үлгіні таңда да, тәжірибені баста."
        : sample === 1
          ? "Шыны мен қышқылды бақыла."
          : t < 2.5
            ? "Колба түбінде не байқалады?"
            : "Әк суы қалай өзгерді?";
  return (
    <section className="work">
      <article>
        <div className="task">
          <b>03</b>
          {cue}
        </div>
        <div className="window" ref={layer}>
          <canvas
            ref={canvas}
            aria-label="Бор немесе шыны салынған колба мен әк суы бар сынауық"
          />
          <div className="hud">
            <b>
              {t.toFixed(1).replace(".", ",")} с · {sample ? "Шыны" : "Бор"}
            </b>
            <button
              aria-label="Камераны түзету"
              onClick={() => api.current?.home()}
            >
              <Scan />
            </button>
          </div>
          <div className="wire" hidden ref={line} />
          <button
            className="socket inlet"
            disabled={!ready || connected}
            aria-label="Колбаға жалғау"
            aria-pressed={armed}
            onClick={() => {
              if (!connected) patch({ armed: true, message: "" });
            }}
            onPointerDown={(e) => {
              if (drag.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const a = e.currentTarget.getBoundingClientRect();
              drag.current = {
                id: e.pointerId,
                x: a.left + a.width / 2,
                y: a.top + a.height / 2,
              };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              const x = e.clientX - d.x,
                y = e.clientY - d.y;
              if (Math.hypot(x, y) < 6) return;
              d.moved = true;
              const r = layer.current.getBoundingClientRect(),
                l = line.current;
              l.hidden = false;
              Object.assign(l.style, {
                left: d.x - r.left + "px",
                top: d.y - r.top + "px",
                width: Math.hypot(x, y) + "px",
                transform: "rotate(" + Math.atan2(y, x) + "rad)",
              });
            }}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          >
            1
          </button>
          <button
            className="socket out"
            aria-label="Әк суына жалғау"
            disabled={!ready || connected}
            onClick={() =>
              armed ? connect() : patch({ message: "Алдымен 1-нүктені таңда." })
            }
          >
            2
          </button>
          {ready === null && <div className="load">Қондырғы жүктелуде…</div>}
          {ready === false && (
            <button
              className="fail"
              onClick={() => {
                R(null);
                B(rev + 1);
              }}
            >
              3D ашылмады. Қайта жүктеу
            </button>
          )}
        </div>
        <div className="vessels">
          <span>Колба · HCl</span>
          <span>Әк суы · Ca(OH)₂</span>
        </div>
        <div className="pad">
          <div className="pair">
            {captions.map((v, i) => (
              <button
                key={i}
                aria-pressed={i === sample}
                disabled={run}
                onClick={() => choose(i)}
              >
                {v}
                {saved[i] && <Check />}
              </button>
            ))}
          </div>
          <div className="transport">
            <button
              className="primary play"
              disabled={!connected || !ready}
              onClick={() =>
                finished ? choose(sample) : patch({ run: !run, message: "" })
              }
            >
              {run ? <Pause /> : <Play />}
              {run
                ? "Кідірту"
                : finished
                  ? "Басына"
                  : t
                    ? "Жалғастыру"
                    : "Бастау"}
            </button>
            <button
              aria-pressed={trace}
              onClick={() => patch({ trace: !trace })}
            >
              Газ жолы {trace ? "✓" : ""}
            </button>
          </div>
          {connected && (
            <div className="timeline">
              <input
                type="range"
                min="0"
                max="10"
                step=".1"
                aria-label="Бақылау уақыты"
                value={t}
                onChange={(e) =>
                  patch({ run: false, t: +e.target.value, message: "" })
                }
              />
              <div>
                <span>0 с</span>
                <span>5 с</span>
                <span>10 с</span>
              </div>
            </div>
          )}
        </div>
        <footer>
          Сары нүктелер газ жолын шартты көрсетеді.
          <button
            onClick={() => {
              set(blank());
              api.current?.home();
            }}
          >
            <RotateCcw />
            Қайта бастау
          </button>
        </footer>
      </article>
      <aside>
        <small>
          ПРАКТИКАЛЫҚ ЖҰМЫС　 /　 {saved.filter(Boolean).length} / 2
        </small>
        <h2>Бақылау журналы</h2>
        {!finished && (
          <p>
            Бор мен инертті шыныны бірдей жағдайда салыстыр. Әр сынақта
            сұйылтылған тұз қышқылы мен мөлдір әк суының жаңа үлесі алынады.
          </p>
        )}
        {finished && (
          <>
            <h3>{captions[sample]}</h3>
            {["Колбада көпіршік пайда болды ма?", "Әк суы лайланды ма?"].map(
              (q, i) => (
                <div key={i}>
                  <p>{q}</p>
                  <div className="pred">
                    {[true, false].map((v) => (
                      <button
                        key={String(v)}
                        aria-pressed={picks[i] === v}
                        onClick={() =>
                          patch({
                            picks: picks.map((a, j) => (i === j ? v : a)),
                            message: "",
                          })
                        }
                      >
                        {v ? "Иә" : "Жоқ"}
                      </button>
                    ))}
                  </div>
                </div>
              ),
            )}
            <button
              className="primary recordIt"
              disabled={picks.includes(null)}
              onClick={record}
            >
              Жазбаны тексеру
            </button>
          </>
        )}
        {message && (
          <div role="status" className="notice">
            {message}
          </div>
        )}
        <table>
          <thead>
            <tr>
              <th>Үлгі</th>
              <th>Көпіршік</th>
              <th>Лайлану</th>
            </tr>
          </thead>
          <tbody>
            {saved.map((v, i) => (
              <tr key={i}>
                <td>{i ? "Шыны" : "Бор"}</td>
                <td>{!v ? "—" : i ? "Жоқ" : "Бар"}</td>
                <td>{!v ? "—" : i ? "Жоқ" : "Бар"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {saved[sample] && !both && (
          <button className="primary swap" onClick={() => choose(1 - sample)}>
            {sample ? "Бормен" : "Шынымен"} салыстыру <ArrowRight />
          </button>
        )}
        {both ? (
          <>
            <h3>Неге әк суы лайланды?</h3>
            <p>
              Бордан бөлінген CO₂ әк суымен әрекеттесіп, ақ түсті кальций
              карбонатының тұнбасын түзді. Шыныда бұл өзгерістер байқалмады.
            </p>
            <div className="notice">
              CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O
              <br />
              CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O
            </div>
            <button className="primary puzzle" onClick={game}>
              Түтікті жөндеу <ArrowRight />
            </button>
          </>
        ) : (
          <p className="sub">
            Көпіршікті алдымен колбадан, кейін өзгерісті қабылдағыштан ізде.
            Уақыт шкаласымен кез келген сәтке орала аласың.
          </p>
        )}
      </aside>
    </section>
  );
}
export default function Carbon({ solo }) {
  const [s, set] = useState(blank),
    [tab, T] = useState(0),
    key = useRef();
  function go(i) {
    set((prev) => ({ ...prev, run: false }));
    T(i);
    window.scrollTo(0, 0);
  }
  return (
    <main className="ic1 metals carbon">
      <header>
        <div>
          <strong>
            <FlaskConical />
            QazChem
          </strong>
          <span>7-сынып　 /　 III тоқсан　 /　 03</span>
        </div>
        <div>
          {!solo && <a href="#q3">Каталог</a>}
          <button
            onClick={() => {
              set({ ...s, run: false });
              key.current.showModal();
            }}
          >
            <BookOpen />
            Жауап кілті
          </button>
        </div>
      </header>
      <h1>Карбонаттар және көмірқышқыл газы</h1>
      <nav>
        {["№3 · Практикум", "Түтік қайда жалғанады?"].map((n, i) => (
          <button key={n} onClick={() => go(i)} aria-pressed={tab === i}>
            {n}
          </button>
        ))}
      </nav>
      {tab ? (
        <Repair solo={solo} />
      ) : (
        <Practice s={s} set={set} game={() => go(1)} />
      )}
      <dialog ref={key}>
        <button onClick={() => key.current.close()}>Жабу ×</button>
        <h2>Жауап кілті</h2>
        <p>
          7.2.2.3 · Бордың негізгі құрамбөлігі — кальций карбонаты. Сұйылтылған
          тұз қышқылымен әрекеттескенде колбада газ көпіршіктері бөлінеді.
          Инертті шыныда газ бөлінбейді.
        </p>
        <h3>CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O</h3>
        <p>
          Бақылау белгісі — әк суының лайлануы. Газдың аз мөлшері өткенде нашар
          еритін тұнба түзіледі.
        </p>
        <h3>CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O</h3>
        <p>
          CO₂ артық болса, CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂ реакциясынан ерітінді
          қайта мөлдірленуі мүмкін. Модель бірінші кезеңді ғана көрсетеді. Уақыт
          пен газ жолы шартты.
        </p>
        <p>
          Түтік колбадағы сұйықтықтан жоғары басталады, ортасы бүтін, екінші ұшы
          ашық қабылдағыштағы әк суына батады. Қауіпсіздік үшін газ бөлінетін
          жүйені тұмшалап жаппа. Шынайы тәжірибе тек мұғалім бақылауымен
          орындалады.
        </p>
        {quiz.map(([q, a, k, r], i) => (
          <p key={q}>
            {i + 1}. {q} <b>{a[k]}</b> {r}
          </p>
        ))}
      </dialog>
    </main>
  );
}
