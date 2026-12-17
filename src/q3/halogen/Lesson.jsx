import React, { useState as S, useCallback } from "react";
import { Desk, Scene } from "../desk/Desk";
import { h, mark } from "./science";
const ids = [2, 0, 3, 1],
  states = ["Газ", "Сұйық", "Қатты"];
function Game() {
  let [a, A] = S([]),
    [b, B] = S(null);
  return (
    <div className="cols">
      <section>
        <h2>Топ бойымен</h2>Қайнау температурасы ең төмен заттан бастаңыз.
        Карточкаларды ретімен басыңыз.
        <div className="tiles">
          {ids.map((i) => (
            <button
              key={i}
              disabled={a.includes(i) || b != null}
              onClick={() => A([...a, i])}
            >
              {h[i][0]}
            </button>
          ))}
        </div>
        <div className="hint">
          {h.map((_, j) => h[a[j]]?.[0] || "___").join("  →  ")}
        </div>
        <button
          disabled={!a.length || b != null}
          onClick={() => A(a.slice(0, -1))}
        >
          Соңғысын қайтару
        </button>
      </section>
      <article>
        <h2>Қайсысы сұйық?</h2>20 °C · 1 атм
        {a.length < 4 ? (
          <p>Алдымен төрт карточканы орналастырыңыз.</p>
        ) : (
          <div className="row">
            {ids.map((i) => (
              <button
                key={i}
                disabled={b != null}
                aria-pressed={b === i}
                onClick={() => B(i)}
              >
                {h[i][0]}
              </button>
            ))}
          </div>
        )}
        {b != null && (
          <>
            <div className="score">{mark(a, b)} / 5</div>
            <p>Дұрыс орынға бір ұпайдан, сұйық затқа бір ұпай.</p>
            <p>
              F₂ → Cl₂ → Br₂ → I₂. Бром −7 °C пен 59 °C аралығында сұйық болады.
            </p>
            <button
              onClick={() => {
                A([]);
                B(null);
              }}
            >
              Қайта ойнау
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  let [i, I] = S(0),
    [done, D] = S([]),
    [pair, P] = S([]),
    [t, T] = S(null),
    [st, U] = S(""),
    [msg, M] = S("");
  const [sym, name, bp, state, col] = h[i],
    yes = pair.includes(i);
  const draw = useCallback(
    ({ ball, link }) => {
      link([-1, 0, 0], [1, 0, 0], 0.085);
      for (let sign of [-1, 1]) {
        let x = sign * 1.16;
        ball(x, 0, 0, 0.78, col, "atom");
        for (let j of [-1, 1]) {
          ball(0, 0.19 * j, 0.27, 0.15, yes ? 0xffc33f : 0xf6fbff, "pair");
          for (let k of [-1, 1])
            ball(x + j * 0.15, k * 0.99, 0, 0.12, 0x81e8ff, "side");
          ball(x + sign * 0.99, 0.15 * j, 0, 0.12, 0x81e8ff, "side");
        }
      }
    },
    [col, yes],
  );
  function pick(x) {
    if (x === "pair") {
      P([...pair, i]);
      M("");
    } else M("Екі атом да пайдаланатын жұпты іздеңіз.");
  }
  function open(n) {
    I(n);
    M("");
    T(null);
    U("");
  }
  return (
    <Desk
      {...{ solo }}
      grade="9"
      title="Галогендердің құрылысы"
      game="Топ бойымен"
      slug="halogen"
      goal="9.1.4.5 · 9.2.1.8"
      play={<Game />}
      keys={
        <>
          <p>Бір ортақ жұп, әр атомда үш бөлінбеген жұп.</p>
          {h.map(([x, n, b, s]) => (
            <p key={x}>
              {x} · {n} · {s} · {b} °C
            </p>
          ))}
          <p>
            1 атм, күйлері 20 °C-та. Қайнау нүктелері бүтінге дөңгелектелген.
          </p>
        </>
      }
    >
      <div className="cols">
        <section>
          <div className="row">
            {h.map(([x], j) => (
              <button key={x} aria-pressed={j === i} onClick={() => open(j)}>
                {x}
                {done.includes(j) ? " ✓" : ""}
              </button>
            ))}
          </div>
          <p />
          <Scene draw={draw} select={pick} label={name + " · " + sym} />
          <p>
            Әр атомның сыртқы қабатында 7 электрон бар. Екі атом бір-бір
            электроннан қосады. Модельдегі ортақ жұпты түртіңіз.
          </p>
          <div className="row">
            <button onClick={() => pick("side")}>Шеткі жұп</button>
            <button aria-pressed={yes} onClick={() => pick("pair")}>
              Арадағы жұп
            </button>
          </div>
          {yes && (
            <p className="hint">
              Сары жұп екі атомға ортақ. Бұл бір полюссіз ковалентті байланыс.
              Көгілдір жұптар байланыс түзбейді.
            </p>
          )}
        </section>
        <article>
          <h2>Қайнау нүктесі · {done.length}/4</h2>
          {h.map(([x, , v, s], j) => (
            <div
              key={j}
              style={{
                display: "grid",
                gridTemplateColumns: "38px 1fr 115px",
                alignItems: "center",
                minHeight: 35,
              }}
            >
              <b>{x}</b>
              <div
                style={{
                  background: "#e8eff1",
                  height: 12,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    height: 18,
                    top: -3,
                    borderLeft: "1px solid #456",
                  }}
                />
                {done.includes(j) && (
                  <div
                    style={{
                      position: "absolute",
                      height: 12,
                      left: 50 + Math.min(0, v) / 4 + "%",
                      width: Math.abs(v) / 4 + "%",
                      background: v < 0 ? "#377aa6" : "#b64e22",
                    }}
                  />
                )}
              </div>
              <small style={{ textAlign: "right" }}>
                {done.includes(j) ? v + " °C · " + s : "—"}
              </small>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "0 109px 0 32px",
            }}
          >
            <small>−200</small>
            <small>0</small>
            <small>200 °C</small>
          </div>
          {done.length === 4 ? (
            <div className="hint">
              Топ бойымен электрон бұлты оңайырақ полярланады. Молекулалар
              арасындағы Лондон күштері күшейеді, сондықтан қайнау температурасы
              артады.
            </div>
          ) : done.includes(i) ? (
            <button
              className="go"
              onClick={() => open(h.findIndex((_, j) => !done.includes(j)))}
            >
              Келесі молекула
            </button>
          ) : (
            <>
              <h3>{sym} · 20 °C және 1 атм</h3>
              <div className="row">
                {states.map((x) => (
                  <button key={x} onClick={() => U(x)} aria-pressed={st === x}>
                    {x}
                  </button>
                ))}
              </div>
              <p>1 атм қысымда шамамен неше °C-та қайнайды?</p>
              <div className="row">
                {ids.map((j) => (
                  <button
                    key={j}
                    aria-pressed={t === h[j][2]}
                    onClick={() => T(h[j][2])}
                  >
                    {h[j][2]} °C
                  </button>
                ))}
              </div>
              <p />
              <button
                className="go"
                onClick={() => {
                  if (!yes) return M("Алдымен ортақ жұпты белгілеңіз.");
                  if (st !== state)
                    return M("20 °C-тағы күйін қайта таңдаңыз.");
                  if (t !== bp)
                    return M(
                      "Қайнау нүктесін қайта салыстырыңыз. " +
                        (state === "Газ"
                          ? "Ол 20 °C-тан төмен."
                          : "Ол 20 °C-тан жоғары."),
                    );
                  D([...done, i]);
                  M("");
                }}
              >
                Диаграммаға қосу
              </button>
            </>
          )}
          {msg && (
            <p role="status" className="bad">
              {msg}
            </p>
          )}
          <p>
            <small>
              Модельде тек валенттік электрондар берілген. Түстер мен өлшемдер
              шартты.
            </small>
          </p>
          <button
            onClick={() => {
              D([]);
              P([]);
              open(0);
            }}
          >
            Қайта бастау
          </button>
        </article>
      </div>
    </Desk>
  );
}
