import React, { useState as S, useCallback as C } from "react";
import { Desk, Scene } from "../desk/Desk";
import { Pick } from "../desk/Pick";
import { rows, values, ex } from "./science";
const labels = rows.map((r) => r.join(" → ")),
  dirs = ["Өседі", "Кемиді", "Тұрақты"],
  colors = [0x4fd7c1, 0xffb851, 0xbba8ff];
function Graph({ v }) {
  return (
    <svg
      viewBox="0 0 180 110"
      width="100%"
      role="img"
      aria-label="Радиус графигі"
    >
      {[100, 150, 200].map((n) => (
        <g key={n}>
          <text x="1" y={172 - n * 0.73} fontSize="12">
            {n}
          </text>
          <path d={"M28 " + (168 - n * 0.73) + "h145"} stroke="#bfced3" />
        </g>
      ))}
      <polyline
        stroke="#008576"
        strokeWidth="3"
        fill="none"
        points={v.map((n, i) => 37 + i * 61 + "," + (168 - n * 0.73)).join(" ")}
      />
      {v.map((n, i) => (
        <circle
          key={i}
          cx={37 + i * 61}
          cy={168 - n * 0.73}
          r={5}
          fill="#b35317"
        />
      ))}
    </svg>
  );
}
function Game() {
  let [i, I] = S(0),
    [a, A] = S(null),
    [b, B] = S(null),
    [score, F] = S(0);
  return (
    <div className="cols">
      <section>
        <h2>{labels[i]} · қай график?</h2>Тік ось — радиус, пм. Көлденең ось —
        берілген үш элемент.
        <div style={{ display: "flex", gap: 6 }}>
          {[values[1], [144, 144, 144], values[0]].map((v, k) => (
            <div key={k} style={{ flex: 1, minWidth: 0 }}>
              <Graph v={v} />
              <button
                style={{ width: "100%" }}
                disabled={b !== null}
                aria-pressed={a === k}
                onClick={() => A(k)}
              >
                {"ABC"[k]}
              </button>
            </div>
          ))}
        </div>
      </section>
      <article>
        <h2>Неге солай өзгереді?</h2>
        {a === null ? (
          "Алдымен графикті таңдаңыз."
        ) : (
          <Pick
            list={["Қабат саны артады", "Қабат саны бірдей, тартылыс күшейеді"]}
            value={b}
            lock={b !== null}
            on={(k) => {
              B(k);
              F(score + (a === (i ? 0 : 2)) + (k === i));
            }}
          />
        )}
        {b !== null && (
          <>
            <div className="score">
              {score} / {2 * i + 2}
            </div>
            <p>
              {i ? "A" : "C"} · {ex[i]}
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
              {i ? "Қайта ойнау" : "Келесі қатар"}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  let [i, I] = S(0),
    [ans, A] = S([]),
    [j, J] = S(1),
    open = ans[i] != null;
  const draw = C(
    ({ ball, link }) => {
      values[i].forEach((n, k) => {
        let x = (k - 1) * 1.94,
          r = open ? n / 212 : 0.66;
        ball(x, 0, 0, r, colors[k], k);
        if (k === j)
          link([x - 0.35, -1.13, 0], [x + 0.35, -1.13, 0], 0.045, 0xffcc73);
      });
    },
    [i, j, open],
  );
  return (
    <Desk
      grade="8"
      title="Атом қасиеттерінің өзгеруі"
      game="Бағытты тап"
      slug="radii"
      goal="8.2.1.2 · 8.2.1.3"
      solo={solo}
      play={<Game />}
      keys={
        <>
          <p>Li 128 → Na 166 → K 203 пм · C</p>
          <p>Na 166 → Mg 141 → Al 121 пм · A</p>
          {ex.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </>
      }
    >
      <div className="cols">
        <section>
          <Pick
            list={labels}
            value={i}
            on={(n) => {
              I(n);
              J(1);
            }}
          />
          <p />
          <Scene
            draw={draw}
            label={
              open
                ? "Коваленттік радиус · бір масштаб"
                : "Радиустар әзірге жасырын"
            }
            select={J}
          />
          <p />
          <Pick list={rows[i]} value={j} on={J} />
          <p className="hint">
            {rows[i][j]} · электрондардың таралуы{" "}
            {
              [
                ["2, 1", "2, 8, 1", "2, 8, 8, 1"],
                ["2, 8, 1", "2, 8, 2", "2, 8, 3"],
              ][i][j]
            }{" "}
            {open && "· " + values[i][j] + " пм"}
          </p>
          Шарды түртіп, сыртқы қабатын салыстырыңыз. Атомның шекарасы шартты.
        </section>
        <article>
          <h2>{labels[i]}</h2>
          <p>
            Қатар бойымен коваленттік радиус қалай өзгереді? Болжам жасаңыз.
          </p>
          <Pick
            list={dirs}
            value={ans[i]}
            lock={open}
            on={(v) => {
              let a = ans.slice();
              a[i] = v;
              A(a);
            }}
          />
          {open && (
            <>
              <div style={{ maxWidth: 290, margin: "auto" }}>
                <Graph v={values[i]} />
              </div>
              <b>
                {rows[i].map((x, k) => x + " " + values[i][k]).join(" · ")} пм
              </b>
              <p role="status">
                {ans[i] === i ? "Дұрыс. " : "Графикке қайта қараңыз. "}
                {ex[i]}
              </p>
              {ans[1 - i] == null && (
                <button className="go" onClick={() => I(1 - i)}>
                  Екінші қатар
                </button>
              )}
            </>
          )}
          <p>
            <small>
              Бірлік — пикометр (пм). Дерек көзі — Cordero және т.б., Covalent
              radii revisited, 2008. DOI 10.1039/B801115J.
            </small>
          </p>
          <button
            onClick={() => {
              I(0);
              A([]);
              J(1);
            }}
          >
            Қайта бастау
          </button>
        </article>
      </div>
    </Desk>
  );
}
