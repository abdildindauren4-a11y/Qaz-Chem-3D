import React, { useState } from "react";
import { faults, route } from "./science.js";
import { RotateCcw, QrCode } from "lucide-react";
export function Repair({ solo }) {
  const [ok, S] = useState([false, false, false]),
    [path, P] = useState([]),
    [miss, M] = useState(0),
    [hint, H] = useState("");
  const [active, F] = useState(0);
  function select(i) {
    F(i);
    H("");
  }
  function fix(correct) {
    if (!correct) {
      M(miss + 1);
      H(
        [
          "Қышқылдың түтікке өтуіне жол берме.",
          "Газ сыртқа шығып кетпесін.",
          "Газ әк суы арқылы өтуі керек.",
        ][active],
      );
      return;
    }
    const next = ok.map((v, i) => v || i === active);
    S(next);
    select(next.indexOf(false));
  }
  const ready = ok.every(Boolean),
    done = path.length === 3;
  function pick(i) {
    if (i !== path.length) {
      M(miss + 1);
      H(
        [
          "Алдымен газ түзілетін ыдысты тап.",
          "Колбадан газ қай бөлікпен өтеді?",
          "Газды анықтайтын ерітіндіні таңда.",
        ][path.length],
      );
      return;
    }
    P([...path, i]);
    H("");
  }
  const pts = [
    [37, 103],
    [242, 101],
    [440, 130],
  ];
  return (
    <section className="exam repair">
      <article>
        <small>
          ТҮТІК ҚАЙДА ЖАЛҒАНАДЫ?　 /　{" "}
          {done ? "АЯҚТАЛДЫ" : ready ? "ГАЗ ЖОЛЫ" : "ҮШ АҚАУ"}
        </small>
        <h2>{ready ? "Газдың жолын көрсет" : "Үш қатені түзет"}</h2>
        <div className="diagram">
          <svg
            viewBox="0 0 480 250"
            role="img"
            aria-label={ok.map((v, i) => faults[i][v ? 2 : 1]).join(", ")}
          >
            <rect width="480" height="250" rx="18" fill="#e6f2f6" />
            <path
              d="M66 150H118L149 215H35Z M350 130H410V190Q380 243 350 190Z"
              fill="#81c9dc"
            />
            <path
              d="M73 83V134L34 213Q33 221 44 221H140Q151 221 150 213L111 134V83Z M350 88V190Q380 252 410 190V88"
              fill="none"
              stroke="#447283"
              strokeWidth="4"
            />
            <path d="M69 84H115" stroke="#1e4050" strokeWidth="15" />
            <g
              stroke="#006c61"
              strokeWidth="9"
              fill="none"
              strokeLinecap="round"
            >
              <path d={"M92 " + (ok[0] ? 115 : 186) + "V60Q92 45 107 45H218"} />
              <path
                d={
                  "M" +
                  (ok[1] ? 218 : 264) +
                  " 45H365Q380 45 380 60V" +
                  (ok[2] ? 178 : 110)
                }
              />
            </g>
            {done && (
              <path
                d="M92 115V60Q92 45 107 45H365Q380 45 380 60V178"
                stroke="#ffce53"
                strokeWidth="5"
                strokeDasharray="10 9"
                fill="none"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="38"
                  to="0"
                  dur="1s"
                  repeatCount="indefinite"
                />
              </path>
            )}
          </svg>
          {pts.map(([x, y], i) => (
            <button
              key={i}
              disabled={ready ? done || path.includes(i) : ok[i]}
              aria-label={ready ? route[i] : faults[i][0]}
              className={ok[i] ? "fixed" : active === i ? "focus" : ""}
              style={{ left: x / 4.8 + "%", top: y / 2.5 + "%" }}
              onClick={() => {
                if (ready) pick(i);
                else select(i);
              }}
            >
              {ready ? (path.includes(i) ? i + 1 : "?") : ok[i] ? "✓" : i + 1}
            </button>
          ))}
        </div>
        <p>
          {ready
            ? "Газ түзілген жерден бастап үш бөлікті ретімен түрт."
            : "Нөмірді түртіп, түтікті қалай түзету керегін таңда."}
        </p>
        {!ready && (
          <div className="fixChoices">
            <h3>
              {active + 1} · {faults[active][0]}
            </h3>
            {(active === 1 ? [2, 1] : [1, 2]).map((n) => (
              <button key={n} onClick={() => fix(n === 2)}>
                {faults[active][n]}
              </button>
            ))}
            {hint && (
              <div role="status" className="notice">
                {hint}
              </div>
            )}
          </div>
        )}
        {ready && (
          <div className="sequence">
            {[1, 2, 0].map((i) => (
              <button
                key={i}
                disabled={path.includes(i)}
                onClick={() => pick(i)}
              >
                {route[i]}
              </button>
            ))}
          </div>
        )}
      </article>
      <aside>
        <h2>{ok.filter(Boolean).length + path.length} / 6 қадам</h2>
        {faults.map(([name, bad, good, why], i) => (
          <button
            key={i}
            className="fault"
            disabled={ready || ok[i]}
            aria-pressed={ok[i]}
            onClick={() => select(i)}
          >
            <b>
              {i + 1} · {name}
            </b>
            <span>{ok[i] ? why : bad}</span>
          </button>
        ))}
        {ready && (
          <p className="notice" role="status">
            {path.map((i) => route[i]).join(" → ") || "Бастапқы нүктені таңда."}{" "}
            {hint}
            {done && " Дұрыс! Қате таңдау саны — " + miss + "."}
          </p>
        )}
        <button
          onClick={() => {
            F(0);
            S([false, false, false]);
            P([]);
            M(0);
            H("");
          }}
        >
          <RotateCcw />
          Қайта құрастыру
        </button>
        {!solo && (
          <a className="primary" href="#live/carbon">
            <QrCode />
            Сыныппен ойнау · 8 сұрақ
          </a>
        )}
      </aside>
    </section>
  );
}
