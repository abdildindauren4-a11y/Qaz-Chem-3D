import React, { useState as S, useCallback as C } from "react";
import { Desk, Scene } from "../desk/Desk";
import { Pick } from "../desk/Pick";
import { parts, emf, closed, faults } from "./science";
function Rig({ w, mode = 0, toggle }) {
  const draw = C(
    ({ T, ball, mesh, link }) => {
      const box = (x, y, z, a, b, c, col, id) =>
        mesh(new T.BoxGeometry(a, b, c), col, x, y, z, id, { metalness: 0.24 });
      const wire = (ps, r, c, id) => {
        let path = new T.CatmullRomCurve3(ps.map((p) => new T.Vector3(...p)));
        mesh(new T.TubeGeometry(path, 48, r, 12, false), c, 0, 0, 0, id);
      };
      const gold = 0xffcc54;
      if (mode) {
        box(0, -0.55, 0, 3.55, 1.92, 1.52, 0x1d7c83);
        box(0, 0.44, 0, 3.65, 0.22, 1.59, 0x253b51);
        for (let k of [-1, 1]) {
          let x = 1.22 * k,
            c = k < 0 ? 0x80aacd : 0xee6338;
          box(x, 0.67, 0, 0.38, 0.29, 0.42, c);
          wire(
            [
              [x, 0.72, 0],
              [x, 1.46, 0],
              [k * 0.52, 1.64, 0],
            ],
            0.068,
            c,
          );
        }
        box(0, 1.64, 0, 1.08, 0.44, 0.67, mode === 1 ? 0x9b6a2a : 0x129475);
        for (let j = -2; j <= 2; j++)
          box(
            j * 0.55,
            -0.55,
            0.78,
            0.41,
            1,
            0.06,
            j < 1 ? 0x73ecc3 : 0x163a4f,
          );
      } else {
        for (let k of [-1, 1]) {
          let x = 1.37 * k,
            id = k + 1,
            c = k < 0 ? 0xb2c2cf : 0xd87a41;
          mesh(
            new T.CylinderGeometry(0.92, 0.87, 2.15, 64, 1, true),
            0xc6eeff,
            x,
            -0.61,
            0,
            null,
            {
              transparent: true,
              opacity: 0.22,
              side: T.DoubleSide,
              depthWrite: false,
            },
          );
          for (let y of [-1.68, 0.47])
            mesh(
              new T.TorusGeometry(y < 0 ? 0.87 : 0.92, 0.035, 12, 56),
              0xacf0ff,
              x,
              y,
              0,
            ).rotation.x = Math.PI / 2;
          mesh(
            new T.CylinderGeometry(0.88, 0.84, 1.43, 48),
            k < 0 ? 0x8ac3db : 0x008cff,
            x,
            -0.95,
            0,
            null,
            { transparent: true, opacity: 0.52, depthWrite: false },
          );
          for (let j = 0; j < 5; j++)
            box(x + 0.33, -1.35 + j * 0.29, 0.83, 0.23, 0.022, 0.03, 0xe0f1ff);
          box(k * 1.76, -0.27, 0, 0.42, 2.35, 0.24, c, id);
          if (w[id])
            wire(
              [
                [k * 1.76, 0.89, 0],
                [k * 1.76, 1.55, 0],
                [k * 1.24, 1.76, 0],
                [k * 0.49, 1.76, 0],
              ],
              0.064,
              k < 0 ? 0x8ca4c0 : 0xf95837,
              id,
            );
        }
        if (w[1])
          wire(
            [
              [-0.92, -0.89, 0],
              [-0.92, 0.73, 0],
              [-0.75, 1.04, 0],
              [0.75, 1.04, 0],
              [0.92, 0.73, 0],
              [0.92, -0.89, 0],
            ],
            0.126,
            0x89f2ca,
            1,
          );
        box(0, 1.76, 0, 1, 0.29, 0.35, closed(w) ? gold : 0x647984);
      }
      if (mode || closed(w)) {
        let d = mode === 2 ? -1 : 1;
        for (let x of [-0.6, 0, 0.6]) {
          link([x - 0.17 * d, 2.15, 0], [x + 0.17 * d, 2.15, 0], 0.032, gold);
          for (let k of [-1, 1])
            link([x + 0.17 * d, 2.15, 0], [x, 2.15 + 0.11 * k, 0], 0.034, gold);
        }
      }
    },
    [w, mode],
  );
  return (
    <Scene
      label={mode ? "−    Аккумулятор    +" : "Zn   ·   жүктеме   ·   Cu"}
      draw={draw}
      select={toggle}
    />
  );
}
function Game() {
  const [i, I] = S(0),
    [a, A] = S(null),
    [b, B] = S(null),
    [score, F] = S(0);
  let f = faults[i];
  return (
    <div className="cols">
      <section>
        <Rig w={parts.map((_, j) => j !== f || (b !== null && a === f))} />
        <p>
          Сол жақта Zn, оң жақта Cu. Бір қосылыс жоқ. Қайсысын қалпына
          келтіресіз?
        </p>
        <Pick list={parts} value={a} lock={a !== null} on={A} />
      </section>
      <article>
        <h2>Ақау · {i + 1} / 3</h2>
        {a === null ? (
          "Сызбаны бұрып қараңыз."
        ) : (
          <>
            <p>Тізбек жөнделгенде электрон қайда өтеді?</p>
            <Pick
              list={["Cu → Zn", "Zn → Cu"]}
              lock={b !== null}
              value={b}
              on={(k) => {
                B(k);
                F(score + (a === f) + k);
              }}
            />
          </>
        )}
        {b !== null && (
          <>
            <div className="score">
              {score} / {2 * (i + 1)}
            </div>
            <p>
              Жетпеген бөлік — {parts[f]}. Электронды Zn береді, Cu²⁺
              қабылдайды.
            </p>
            <button
              className="go"
              onClick={() => {
                A(null);
                B(null);
                I((i + 1) % 3);
                if (i === 2) F(0);
              }}
            >
              {i === 2 ? "Қайта ойнау" : "Келесі ақау"}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  let [w, W] = S([false, false, false]),
    [m, M] = S(0),
    [ran, R] = S(false),
    [cut, U] = S(false);
  function toggle(j) {
    let v = w.map((x, k) => (j === k ? !x : x));
    W(v);
    if (closed(v)) R(true);
    if (closed(w) && j === 1) U(true);
  }
  return (
    <Desk
      grade="10"
      title="Гальваникалық элемент және аккумулятор"
      game="Тізбектегі ақау"
      slug="celllab"
      goal="ЖМБ · 10.2.3.4 · 10.2.3.5"
      solo={solo}
      play={<Game />}
      keys={
        <>
          <p>Zn → Zn²⁺ + 2e⁻. Cu²⁺ + 2e⁻ → Cu.</p>
          <p>
            E° ≈ {emf} В. Сыртқы тізбекте Zn → Cu. Ақаулар реті — тұз көпірі, Cu
            сымы, Zn сымы.
          </p>
          Зарядтағыш кері реакцияны жүргізеді.
        </>
      }
    >
      <div className="cols">
        <section>
          <Pick
            list={["Даниель элементі", "Аккумулятор"]}
            value={m ? 1 : 0}
            on={M}
          />
          <p />
          <Rig w={w} mode={m} toggle={toggle} />
          <p />
          {m ? (
            <Pick
              list={["Разряд", "Зарядтау"]}
              value={m - 1}
              on={(k) => M(k + 1)}
            />
          ) : (
            <div className="row">
              {parts.map((x, j) => (
                <button key={x} aria-pressed={w[j]} onClick={() => toggle(j)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          <p>
            {m
              ? "Сол жақ полюс теріс, оң жақ полюс оң. Сары жебелер электрон бағытын көрсетеді."
              : "Сол жақта ZnSO₄, оң жақта CuSO₄ ерітіндісі. Екі сым мен тұз көпірін қосыңыз. Содан кейін көпірді қайта басып ажыратыңыз."}
          </p>
        </section>
        <article>
          {m ? (
            <>
              <h2>{m === 1 ? "Разряд · − → +" : "Зарядтау · + → −"}</h2>
              <p>
                {m === 1
                  ? "Электрондар теріс полюстен сыртқы жүктеме арқылы оң полюске өтеді."
                  : "Зарядтағыш оң полюстен электрон тартып, теріс полюске электрон береді. Электр энергиясы химиялық энергияға айналады."}
              </p>
              <p className="hint">
                Бұл бөлек қайта зарядталатын аккумулятордың моделі.
              </p>
            </>
          ) : (
            <>
              <h2>{closed(w) ? "Тізбек тұйық" : "Тізбек ашық"}</h2>
              <div className="score">E° ≈ {emf} В</div>
              <p>
                25 °C, стандартты жағдай. Бұл есептік ЭҚК. Жүктемедегі кернеу
                өзгеше болуы мүмкін.
              </p>
              <p role="status">
                {closed(w)
                  ? "Электрондар Zn → Cu бағытында өтеді. Көпірдегі иондар заряд теңгерімін сақтайды."
                  : "Тұрақты ток жүрмейді. Тізбектің үзілуі ЭҚК нөлге тең дегенді білдірмейді."}
              </p>
              <p>{ran ? "✓ Тізбек жиналды" : "1. Үш бөлікті қосыңыз."}</p>
              <p>
                {cut
                  ? "✓ Көпірдің әсері тексерілді"
                  : "2. Тұз көпірін ажыратыңыз."}
              </p>
              <p>3. Аккумуляторды ашып, бағыттарды салыстырыңыз.</p>
            </>
          )}
          <button
            onClick={() => {
              W([false, false, false]);
              M(0);
              R(false);
              U(false);
            }}
          >
            Қайта бастау
          </button>
        </article>
      </div>
    </Desk>
  );
}
