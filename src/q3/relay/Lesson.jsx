import React, { useState as S, useCallback } from "react";
import { Scene, Desk } from "../desk/Desk";
import { rounds, charge } from "./science";
function Choose({ a, f, opts = [1, 2, 3, 4], unit = "e⁻" }) {
  return (
    <div className="row">
      {opts.map((n) => (
        <button key={n} aria-pressed={a === n} onClick={() => f(n)}>
          {n}
          {unit}
        </button>
      ))}
    </div>
  );
}
function Game() {
  let [i, I] = S(0),
    [a, A] = S(0),
    [b, B] = S(0),
    [z, Z] = S(null),
    [score, F] = S(0);
  const [m, n, o, p, k, x, y] = rounds[i];
  function next() {
    A(0);
    B(0);
    Z(null);
    if (i === 2) {
      F(0);
      I(0);
    } else I(i + 1);
  }
  return (
    <div className="cols">
      <section>
        <h2>Эстафета · {i + 1} / 3</h2>Ең кіші бүтін коэффициенттермен жазылған
        реакция
        <h2 className="hint">
          {x === 1 ? "" : x}
          {m} + {y === 1 ? "" : y}
          {n} → {x === 1 ? "" : x}
          {o} + {y === 1 ? "" : y}
          {p}
        </h2>
        <p>1-команда · {m} атомдары барлығы неше электрон береді?</p>
        {a ? <b>{a}e⁻ берілді</b> : <Choose f={A} opts={[1, 2, 3, 6]} />}
        {a > 0 && (
          <>
            <p>2-команда · {n} иондары барлығы неше электрон қабылдайды?</p>
            {b ? <b>{b}e⁻ қабылданды</b> : <Choose f={B} opts={[1, 2, 3, 6]} />}
          </>
        )}
      </section>
      <article>
        <h2>Зарядты тексеру</h2>
        {!b ? (
          <p>Екі команда да таңдау жасағанда, зарядты есептеңіз.</p>
        ) : z === null ? (
          <>
            <p>Иондық теңдеудің әр жағындағы заряд қандай?</p>
            <Choose
              opts={["0", "+1", "+2", "+6"]}
              unit=""
              f={(v) => {
                Z(v);
                F(score + (a === k) + (b === k) + (v === "+" + k));
              }}
            />
          </>
        ) : (
          <>
            <div className="score">
              {score} / {(i + 1) * 3}
            </div>
            <p>
              Таңдалған заряд {z}. Дұрыс заряд +{k}.
            </p>
            <p>
              Берілген және қабылданған электрон саны {k}-дан. {x} × {k / x} ={" "}
              {y} × {k / y}.
            </p>
            <button className="go" onClick={next}>
              {i === 2 ? "Қайта ойнау" : "Келесі айналым"}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  const [step, H] = S(0),
    [zoom, L] = S(false),
    [a, A] = S(0),
    [b, B] = S(0),
    [c, C] = S(null),
    [r, R] = S(null);
  const draw = useCallback(
    ({ T, ball, mesh }) => {
      if (!zoom) {
        mesh(new T.BoxGeometry(3.65, 2.48, 0.16), 0x899eb0, 0, 0, 0, "plate");
        for (let j = 0; j < 14; j++)
          mesh(
            new T.BoxGeometry(3.6, 0.012, 0.013),
            0xb5c7d2,
            0,
            j * 0.17 - 1.15,
            0.082,
            "plate",
          );
        for (let j = 0; j < step * 110; j++) {
          const v = j * 2.4;
          ball(
            1.65 * Math.sin(v) * Math.cos(j * 0.18),
            1.07 * Math.cos(v * 1.29),
            0.11 + 0.04 * Math.sin(j),
            0.055 + 0.055 * Math.abs(Math.sin(j)),
            0xc46537,
            "plate",
            { metalness: 0.52 },
          );
        }
      } else {
        for (let j = 0; j < 24; j++) {
          let m = (j * 7) % 24 < step * 5;
          ball(
            ((j % 6) - 2.5) * 0.75,
            Math.floor(j / 6) * 0.75 - 1.13,
            0,
            0.375,
            0x879eb6,
            "plate",
          );
          if (m)
            ball(
              ((j % 6) - 2.5) * 0.75,
              Math.floor(j / 6) * 0.75 - 1.13,
              0.65,
              0.34,
              0xcd6937,
              "plate",
              { metalness: 0.48 },
            );
        }
      }
      for (let j = 0; j < 12; j++)
        ball(
          Math.sin(j * 8) * 2.45,
          Math.cos(j * 8) * 1.72,
          1,
          0.125,
          j < step * 3 ? 0xc9e0ed : 0x2299ff,
        );
    },
    [zoom, step],
  );
  const ok = a === 2 && b === 2,
    [za, zb] = charge(a, b);
  function reset() {
    H(0);
    L(false);
    A(0);
    B(0);
    C(null);
    R(null);
  }
  return (
    <Desk
      solo={solo}
      grade="10"
      slug="relay"
      title="Тотығу-тотықсыздану балансы"
      game="Электрон эстафетасы"
      goal="ЖМБ · 10.2.3.1 · 10.2.3.2"
      play={<Game />}
      keys={
        <>
          <p>Zn → Zn²⁺ + 2e⁻</p>
          <p>Cu²⁺ + 2e⁻ → Cu</p>
          <p>Zn + Cu²⁺ → Zn²⁺ + Cu</p>
          <p>Тотықтырғыш Cu²⁺, тотықсыздандырғыш Zn. SO₄²⁻ өзгермейді.</p>
          <p>Эстафета · (2, 2, +2), (2, 2, +2), (6, 6, +6).</p>
        </>
      }
    >
      <div className="cols">
        <section>
          <Scene
            draw={draw}
            select={() => L(!zoom)}
            label={zoom ? "Беттің бөлшектері" : "Zn · CuSO₄ ерітіндісінде"}
          />
          <p>
            Көк шарлар — Cu²⁺, ақшыл шарлар — Zn²⁺. Қызғылт мыс мырыш бетіне
            тұнады. Су мен сульфат иондары көрсетілмеген.
          </p>
          <div className="row">
            <button
              className="go"
              disabled={step === 3}
              onClick={() => H(step + 1)}
            >
              {
                [
                  "Реакцияны бастау",
                  "Бақылауды жалғастыру",
                  "Қабатты өсіру",
                  "Бақылау аяқталды",
                ][step]
              }
            </button>
            <button aria-pressed={zoom} onClick={() => L(!zoom)}>
              {zoom ? "Жалпы көрініс" : "Бетті үлкейту"}
            </button>
          </div>
          <p className="hint">
            Бақылау · {step} / 3<br />
            {step
              ? "Cu²⁺ иондары азайып, ерітіндінің көк түсі бәсеңдейді. Мырыш атомдары ерітіндіге ион күйінде өтеді."
              : "Алдымен пластинаны бақылаңыз. Қабат пайда болғанда бетін үлкейтіңіз."}
          </p>
          <button onClick={reset}>Қайта бастау</button>
        </section>
        <article>
          <h2>Жартылай реакциялар</h2>
          <p>
            Электрон санын таңдап, әр жолдағы сол және оң жақ зарядтарды
            теңестіріңіз.
          </p>
          <h3>Zn → Zn²⁺ + {a || "?"}e⁻</h3>
          <Choose
            a={a}
            f={(n) => {
              A(n);
              C(null);
              R(null);
            }}
          />
          <p>
            Зарядтар · 0 {a === 2 ? "=" : "≠"} {za}
          </p>
          <h3>Cu²⁺ + {b || "?"}e⁻ → Cu</h3>
          <Choose
            a={b}
            f={(n) => {
              B(n);
              C(null);
              R(null);
            }}
          />
          <p>
            Зарядтар · {zb} {b === 2 ? "=" : "≠"} 0
          </p>
          {!ok ? (
            <p role="status">
              Бір электронның заряды −1.{" "}
              {a && b && a === b
                ? "Электрон саны бірдей болса да, әр жолдың зарядын тексеріңіз."
                : ""}
            </p>
          ) : step < 3 ? (
            <p role="status">
              Баланс дұрыс. Бақылауды үш кезеңге дейін жеткізіңіз.
            </p>
          ) : (
            <>
              <p>
                Электрондар қысқарады. Бастапқы заттар мен өнімдерді ретімен
                таңдаңыз.
              </p>
              {[
                ["Zn + Cu²⁺", "Zn²⁺ + Cu"],
                ["Zn + Cu", "Zn²⁺ + Cu"],
              ].map((v, i) => (
                <div key={i}>
                  <b>{i ? "Өнімдер" : "Бастапқы заттар"}</b>
                  <Choose opts={v} unit="" a={i ? r : c} f={i ? R : C} />
                </div>
              ))}
              {c && r && (
                <p role="status">
                  {c === "Zn + Cu²⁺" && r === "Zn²⁺ + Cu"
                    ? "Дұрыс! Zn + Cu²⁺ → Zn²⁺ + Cu. Екі жақта да заряд +2."
                    : "Мырыш электрон береді, мыс ионы электрон қабылдайды. Қайта таңдаңыз."}
                </p>
              )}
            </>
          )}
        </article>
      </div>
    </Desk>
  );
}
