import React, { useState as S, useCallback as C } from "react";
import { Desk, Scene } from "../desk/Desk";
import { Pick } from "../desk/Pick";
import { data } from "./science";
function Game() {
  const [i, I] = S(0),
    [a, A] = S(null),
    [b, B] = S(null),
    [score, F] = S(0);
  let [name, eq, x, , n, desc] = data[i];
  return (
    <div className="cols">
      <section>
        <h2>{eq.split(" →")[0]} → ?</h2>
        <p>Электрондарды қай бөлшек қабылдайды?</p>
        <Pick
          list={i ? ["Cl₂", x] : [x, "Cl₂"]}
          value={a}
          on={A}
          lock={b !== null}
        />
        {a !== null && (
          <>
            <p>
              Теңдеудегі барлық Cl₂ молекуласы барлығы неше электрон қабылдайды?
            </p>
            <Pick
              list={[1, 2, 3, 6]}
              on={(k) => {
                B(k);
                F(score + (a === 1 - i) + ([1, 2, 3, 6][k] === n));
              }}
              value={b}
              lock={b !== null}
            />
          </>
        )}
      </section>
      <article>
        <h2>Өнім · {name}</h2>
        {b === null ? (
          "Екі сұраққа жауап беріп, өнімді ашыңыз."
        ) : (
          <>
            <div className="score">
              {score} / {2 * i + 2}
            </div>
            <h3>{eq}</h3>
            <p>
              {desc} Хлор барлығы {n} электрон қабылдайды.
            </p>
            <button
              className="go"
              onClick={() => {
                I(1 - i);
                A(null);
                B(null);
                if (i) F(0);
              }}
            >
              {i ? "Қайта ойнау" : "Келесі реакция"}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  const [i, I] = S(0),
    [end, E] = S(false),
    [a, A] = S(null),
    [b, B] = S(null),
    [done, D] = S([]);
  let [name, eq, x, transition, n, desc] = data[i],
    ok = a === 0 && b === i;
  function switchTo(k) {
    I(k);
    E(false);
    A(null);
    B(null);
  }
  const draw = C(
    ({ T, mesh, link, ball }) => {
      const green = 0xb8df61,
        red = 0xec6b29,
        grey = 0x9fbbd2;
      mesh(
        new T.BoxGeometry(5.1, 3, 0.95),
        i && end ? 0xdd7b21 : 0x6cc9ea,
        0,
        0,
        0,
        null,
        {
          transparent: true,
          opacity: i && end ? 0.2 : 0.08,
          depthWrite: false,
        },
      );
      function pair(x, y, c) {
        for (let d of [-1, 1]) ball(x + d * 0.28, y, 0, 0.35, c);
      }
      if (i) {
        pair(0, 0.87, end ? red : green);
        for (let d of [-1, 1])
          ball(d * 1.27, -0.65, 0, 0.44, end ? green : red);
      } else if (end) {
        for (let x of [-1.25, 1.25]) {
          ball(x, 0, 0, 0.48, grey);
          for (let j = 0; j < 3; j++) {
            let a = j * 2.094;
            ball(x + Math.sin(a) * 0.79, Math.cos(a) * 0.79, 0, 0.36, green);
          }
        }
      } else {
        for (let j of [-1, 0, 1]) pair(j * 1.55, 0.8, green);
        for (let j of [-1, 1]) ball(j * 0.78, -0.67, 0, 0.48, grey);
      }
    },
    [i, end],
  );
  return (
    <Desk
      grade="9"
      title="Хлордың химиялық қасиеттері"
      game="Жоғалған электрон"
      slug="chlorine"
      goal="9.2.1.9"
      solo={solo}
      play={<Game />}
      keys={
        <>
          {data.map((r) => (
            <p key={r[0]}>
              {r[1]} · {r[2]} {r[3]} · {r[4]}e⁻
            </p>
          ))}
          Екі жағдайда да Cl₂ электрон қабылдайды. Cl 0 → −1.
        </>
      }
    >
      <div className="cols">
        <section>
          <Pick list={data.map((r) => r[0])} value={i} on={switchTo} />
          <p />
          <Scene
            draw={draw}
            label={end ? "Өнімдер · " + eq.split(" → ")[1] : eq.split(" → ")[0]}
          />
          <p>
            Жасыл — Cl, сұр — Fe, қызғылт сары — Br. Шарлар бөлшектердің сандық
            қатынасын көрсетеді. FeCl₃ кристалының құрылысы шартты.
          </p>
          <button className="go" onClick={() => E(!end)}>
            {end ? "Бастапқы күй" : "Нәтижені ашу"}
          </button>
          <p className="hint">
            Жабық модель. Хлор улы, тәжірибені өз бетіңізше қайталамаңыз.
          </p>
        </section>
        <article>
          <h2>Тотығу дәрежелері · {done.length} / 2</h2>
          {!end ? (
            <p>
              Бастапқы бөлшектерді санап, дайын нәтижені ашыңыз. Электрон
              қабылдаған бөлшектің тотығу дәрежесі төмендейді.
            </p>
          ) : (
            <>
              <h3>{eq}</h3>
              <p>Хлор</p>
              <Pick
                list={["0 → −1", "−1 → 0", "0 → +1"]}
                value={a}
                on={(v) => {
                  A(v);
                  if (v === 0 && b === i) D([...new Set([...done, i])]);
                }}
              />
              <p>{name}</p>
              <Pick
                list={["0 → +3", "−1 → 0", "0 → +2"]}
                value={b}
                on={(v) => {
                  B(v);
                  if (a === 0 && v === i) D([...new Set([...done, i])]);
                }}
              />
              {a !== null && b !== null && (
                <p role="status">
                  {ok
                    ? desc + " Хлор — тотықтырғыш."
                    : "Жай затта тотығу дәрежесі нөлге тең. Хлоридте Cl −1 болады."}
                </p>
              )}
              {ok && (
                <button
                  onClick={() => {
                    D([...new Set([...done, i])]);
                    switchTo(1 - i);
                  }}
                >
                  Екінші үлгі
                </button>
              )}
            </>
          )}
          {done.length === 2 && (
            <p className="hint">
              Екі реакцияда да Cl₂ + 2e⁻ → 2Cl⁻. Хлор бромды бромидтен
              ығыстырады.
            </p>
          )}
          <p />
          <button
            onClick={() => {
              D([]);
              switchTo(0);
            }}
          >
            Қайта бастау
          </button>
        </article>
      </div>
    </Desk>
  );
}
