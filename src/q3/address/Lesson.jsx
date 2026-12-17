import React, { useState, useRef, useEffect } from "react";
import { Atom, Scan, Pause, Play, BookOpen, QrCode } from "lucide-react";
import { data, quiz } from "./science.js";
import { build } from "./model.js";
import "../first/first.css";
import "./atomic.css";
const groups = [1, 2, 13, 14, 15, 16, 17, 18];
function Board({ z, select }) {
  return (
    <div className="pt">
      {groups.map((g, i) => (
        <small style={{ gridColumn: i + 1, gridRow: 1 }} key={g}>
          {g}
        </small>
      ))}
      {data.map((d) => (
        <button
          key={d.z}
          aria-label={d.name}
          aria-pressed={z === d.z}
          onClick={() => select(d.z)}
          style={{
            gridColumn: groups.indexOf(d.group) + 1,
            gridRow: d.period + 1,
          }}
        >
          <sup>{d.z}</sup>
          {d.symbol}
        </button>
      ))}
    </div>
  );
}
function Model({ d, counts, motion, play }) {
  const canvas = useRef(),
    api = useRef(),
    [failed, F] = useState(false),
    [rev, R] = useState(0);
  useEffect(() => {
    try {
      api.current = build(canvas.current);
      F(false);
    } catch {
      F(true);
    }
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [rev]);
  useEffect(
    () => api.current?.show(d, counts, motion),
    [d, counts, motion, rev],
  );
  return (
    <>
      <div className="space">
        <canvas
          aria-label={d.name + " атомының үш өлшемді моделі"}
          ref={canvas}
        />
        <div className="badge">
          <b>{d.symbol}</b>
          <span>
            {d.name}–{d.mass}
          </span>
        </div>
        <div className="lens">
          <button
            aria-label="Камераны түзету"
            onClick={() => api.current?.home()}
          >
            <Scan />
          </button>
          <button
            aria-label="Электрон қозғалысы"
            aria-pressed={motion}
            onClick={() => play(!motion)}
          >
            {motion ? <Pause /> : <Play />}
          </button>
        </div>
        {failed && (
          <button className="fail" onClick={() => R(rev + 1)}>
            WebGL 2 · Қайта жүктеу
          </button>
        )}
      </div>
      <div className="legendA">
        <span>Протон {d.z}</span>
        <span>Нейтрон {d.mass - d.z}</span>
        <span>Электрон {counts.reduce((a, b) => a + b, 0)}</span>
      </div>
    </>
  );
}
const tasks = [12, 17, 20, 2, 8];
function Address({ solo }) {
  const [n, N] = useState(0),
    [answers, A] = useState([]),
    [score, S] = useState(0);
  const d = data[tasks[n] - 1],
    correct = [d.symbol, d.group, d.period],
    step = answers.length;
  const choices = [
    [
      d.symbol,
      ...[...data]
        .filter((x) => x.z !== d.z)
        .sort((a, b) => Math.abs(a.z - d.z) - Math.abs(b.z - d.z))
        .slice(0, 3)
        .map((x) => x.symbol),
    ].sort(),
    [
      d.group,
      ...groups
        .filter((g) => g !== d.group)
        .sort((a, b) => Math.abs(a - d.group) - Math.abs(b - d.group))
        .slice(0, 3),
    ].sort((a, b) => a - b),
    [1, 2, 3, 4],
  ];
  return (
    <section className="game">
      <article>
        <small>АТОМНЫҢ МЕКЕНЖАЙЫ　 /　 {n + 1} / 5</small>
        <h2>Электрондардың таралуы</h2>
        <div className="codeA">
          {d.shells.map((s, i) => (
            <b key={i}>{s}</b>
          ))}
        </div>
        {step < 3 ? (
          <>
            <h3>
              {step + 1}.{" "}
              {["Элементті тап", "Тобын анықта", "Периодын анықта"][step]}
            </h3>
            <div className="choose">
              {choices[step].map((x) => (
                <button
                  key={step + "-" + x}
                  onClick={() => {
                    A([...answers, x]);
                    S(score + Number(x === correct[step]));
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="notice">
              <h3>
                {d.name} · {d.group}-топ · {d.period}-период
              </h3>
              {d.shells.join(" + ")} = {d.z}.{" "}
              {d.z === 2
                ? "Гелийдің жалғыз қабаты толық, сондықтан ол 18-топта."
                : "Сыртқы қабатында " + d.shells.at(-1) + " электрон бар."}
            </div>
            {n < 4 ? (
              <button
                className="primary next"
                onClick={() => {
                  N(n + 1);
                  A([]);
                }}
              >
                Келесі атом
              </button>
            ) : (
              <>
                <h2>Нәтиже · {score} / 15</h2>
                <button
                  onClick={() => {
                    N(0);
                    A([]);
                    S(0);
                  }}
                >
                  Қайта ойнау
                </button>
              </>
            )}
          </>
        )}
      </article>
      <aside>
        <small>ҮШ ЖҮРІС　 /　 {score} ҰПАЙ</small>
        <h2>Менің жауабым</h2>
        {["Элемент", "Топ", "Период"].map((label, i) => (
          <div key={i} className="rowA">
            <span>{label}</span>
            <b>
              {answers[i] ?? "—"}{" "}
              {step === 3
                ? answers[i] === correct[i]
                  ? "✓"
                  : " → " + correct[i]
                : ""}
            </b>
          </div>
        ))}
        <p>
          Әр дұрыс қадамға бір ұпай. Үш жауапты таңдаған соң шешімін көресің.
        </p>
        {!solo && (
          <a className="primary" href="#live/address">
            <QrCode />
            QR викторина · 8 сұрақ
          </a>
        )}
      </aside>
    </section>
  );
}
export default function Lesson({ solo }) {
  const [z, Z] = useState(12),
    [tab, T] = useState(0),
    [motion, P] = useState(false),
    [built, B] = useState([]),
    [hint, H] = useState(""),
    [solved, S] = useState([]),
    key = useRef();
  const d = data[z - 1],
    counts =
      tab === 1
        ? d.shells.map((_, i) => built.filter((k) => k === i).length)
        : d.shells;
  function select(v) {
    Z(v);
    B([]);
    H("");
  }
  function add(i) {
    const need = d.shells.findIndex((s, k) => counts[k] < s);
    if (need !== i) {
      H(
        "Алдымен " +
          (need + 1) +
          "-қабатты толтыр. Қабаттар ядродан бастап саналады.",
      );
      return;
    }
    B([...built, i]);
    H("");
    if (built.length + 1 === z && !solved.includes(z)) S([...solved, z]);
  }
  return (
    <main className="ic1 atomic">
      <header>
        <div>
          <strong>
            <Atom />
            QazChem
          </strong>
          <span>8-сынып　 /　 III тоқсан　 /　 01</span>
        </div>
        <div>
          {!solo && <a href="#q3">Каталог</a>}
          <button onClick={() => key.current.showModal()}>
            <BookOpen />
            Жауап кілті
          </button>
        </div>
      </header>
      <h1>Периодтық жүйенің физикалық негізі</h1>
      <nav>
        {["3D атом", "Қабаттарды толтыр", "Атомның мекенжайы"].map((v, i) => (
          <button key={v} aria-pressed={tab === i} onClick={() => T(i)}>
            {v}
          </button>
        ))}
      </nav>
      {tab === 2 ? (
        <Address solo={solo} />
      ) : (
        <section className="work">
          <article>
            <Model d={d} counts={counts} motion={motion} play={P} />
            <div className="changeA">
              <button
                disabled={z === 1}
                aria-label="Алдыңғы элемент"
                onClick={() => select(z - 1)}
              >
                −
              </button>
              <div>
                <b>Протон саны · {z}</b>
                <input
                  aria-label="Протон саны"
                  type="range"
                  min="1"
                  max="20"
                  value={z}
                  onChange={(e) => select(+e.target.value)}
                />
              </div>
              <button
                aria-label="Келесі элемент"
                disabled={z === 20}
                onClick={() => select(z + 1)}
              >
                +
              </button>
            </div>
            {tab === 1 && (
              <div className="fillA">
                <b>Қалдық · {z - built.length} электрон</b>
                <div className="levels">
                  {counts.map((v, i) => (
                    <button
                      key={i}
                      disabled={built.length === z}
                      onClick={() => add(i)}
                    >
                      {i + 1}-қабат <b>{v}</b>
                    </button>
                  ))}
                </div>
                <div role="status">
                  {built.length === z
                    ? "Дұрыс! " + d.symbol + " · " + d.shells.join(", ")
                    : hint || "Электронды қосу үшін тиісті қабатты түрт."}
                </div>
                <button
                  onClick={() => {
                    B(built.slice(0, -1));
                    H("");
                  }}
                  disabled={!built.length}
                >
                  ↶ Кері
                </button>
                <button onClick={() => select(z === 20 ? 1 : z + 1)}>
                  Келесі атом
                </button>
              </div>
            )}
            <footer>
              Сүйреп бұр, екі саусақпен үлкейт. Қабаттар мен қозғалыс шартты
              түрде көрсетілген.
            </footer>
          </article>
          <aside>
            <small>
              {tab
                ? "ЖИНАЛҒАН АТОМДАР · " + solved.length + " / 20"
                : "8.2.1.1　 /　 АЛҒАШҚЫ 20 ЭЛЕМЕНТ"}
            </small>
            <h2>
              {d.name} · {d.symbol}
            </h2>
            <div className="statsA">
              {[
                ["Ядро заряды", "+" + z + "e"],
                ["Топ", d.group],
                ["Период", d.period],
              ].map(([t, v]) => (
                <div key={t}>
                  {t}
                  <b>{v}</b>
                </div>
              ))}
            </div>
            <p>
              Реттік нөмір ядродағы протон санын көрсетеді. Бейтарап атомда
              электрон саны да {z}. Период нөмірі электрон орналасқан қабаттар
              санына тең.
            </p>
            {!tab && (
              <div className="notice">
                <b>Қабаттар · {d.shells.join(" / ")}</b>
                <br />
                {z === 2
                  ? "Гелийде екі электрон бүкіл бірінші қабатты толтырады. Ол 18-топқа жатады."
                  : "Сыртқы қабатта " +
                    d.shells.at(-1) +
                    " электрон бар. " +
                    (d.group <= 2
                      ? "Бұл элементтің тобы сыртқы электрондар санына сәйкес."
                      : "Бұл элементтің тобы сыртқы электрондар санынан 10-ға артық.")}
              </div>
            )}
            <Board z={z} select={select} />
            <p className="noteA">
              Бағандар — топтар. 3–12-топтар ықшамдалды. Бір топтағы
              элементтерді салыстыру үшін бір бағандағы екі таңбаны кезекпен
              түрт.
            </p>
          </aside>
        </section>
      )}
      <dialog ref={key}>
        <button onClick={() => key.current.close()}>Жабу ×</button>
        <h2>Жауап кілті</h2>
        <p>
          Кестеде бейтарап атомдардың негізгі күйі берілген. Ядродағы нейтрондар
          көрсетілген изотопқа тән. Модельдегі шеңберлер электронның нақты
          траекториясын көрсетпейді. Қабаттарды толтыру ережесі алғашқы 20
          элементпен шектелген.
        </p>
        <table>
          <thead>
            <tr>
              <th>Z</th>
              <th>Элемент</th>
              <th>Қабаттар</th>
              <th>Топ</th>
              <th>Период</th>
            </tr>
          </thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.z}>
                <td>{x.z}</td>
                <td>{x.symbol}</td>
                <td>{x.shells.join(", ")}</td>
                <td>{x.group}</td>
                <td>{x.period}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {quiz.map(([s, a, k, r], i) => (
          <p key={s}>
            {i + 1}. {s} <b>{a[k]}</b> {r}
          </p>
        ))}
        <a
          href="https://iupac.org/what-we-do/periodic-table-of-elements/"
          target="_blank"
          rel="noreferrer"
        >
          IUPAC · Периодтық кесте
        </a>
      </dialog>
    </main>
  );
}
