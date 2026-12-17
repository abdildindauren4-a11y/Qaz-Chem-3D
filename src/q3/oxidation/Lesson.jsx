import React, { useState as S, useCallback as C } from "react";
import { Desk, Scene } from "../desk/Desk";
import { Pick } from "../desk/Pick";
import { names, form, groups, build, game, bonds } from "./science";
function Game() {
  let [i, I] = S(0),
    [a, A] = S(null),
    [score, F] = S(0),
    [miss, M] = S(false);
  let [title, q, list, key, why] = game[i];
  return (
    <div className="cols">
      <section>
        <h2>{title}</h2>
        <p>{q}</p>
        <Pick
          list={list}
          value={a}
          lock={a === key}
          on={(v) => {
            A(v);
            if (v === key) F(score + (!miss ? 1 : 0));
            else M(true);
          }}
        />
        {a !== null && a !== key && (
          <p role="status" className="bad">
            {!i
              ? "Көміртекті санаңыз. Сіз таңдаған молекулада " +
                (a === 0 ? "бір" : "үш") +
                " көміртек бар, бастапқы спиртте екеу."
              : i === 1
                ? "Өнімде екі көміртек және екі оттек болуы керек."
                : "Бастапқы спирт пен соңғы қышқылдың көміртек қаңқасын салыстырыңыз."}{" "}
            Қайта таңдаңыз.
          </p>
        )}
      </section>
      <article>
        <h2>Түрлену жолы</h2>
        <div className="hint">
          CH₃CH₂OH → {i || a === key ? "CH₃CHO" : "?"} →{" "}
          {i === 2 || (i === 1 && a === key) ? "CH₃COOH" : "?"}
        </div>
        <div className="score">{score} / 3</div>Алғашқы дұрыс жауапқа бір ұпай.
        Екі сатыдан кейін бір қорытынды сұрақ бар.
        {a === key && (
          <>
            <p>{why}</p>
            <button
              className="go"
              onClick={() => {
                A(null);
                M(false);
                I((i + 1) % 3);
                if (i === 2) F(0);
              }}
            >
              {["Екінші қадам", "Қорытынды", "Қайта ойнау"][i]}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  let [i, I] = S(0),
    [paint, P] = S([]),
    [msg, M] = S(""),
    [dir, D] = S(null),
    [stage, H] = S(0),
    [choice, B] = S(null);
  const lit = paint.includes(i);
  const draw = C(
    ({ ball, link }) => {
      const { atoms, edges } = build(i);
      atoms.forEach(({ c, p, g }, j) =>
        ball(
          ...p,
          { H: 0.246, O: 0.425, C: 0.46 }[c],
          lit && g ? 0xffbd26 : { C: 0x53728a, H: 0xffffff, O: 0xf04a43 }[c],
          g ? "target" : "other",
        ),
      );
      edges.forEach(([a, b, d]) => {
        const x = atoms[a],
          y = atoms[b],
          yes = x.g && y.g;
        for (let t of d === 2 ? [-0.12, 0.12] : [0]) {
          const pos = (p) => [p[0] + 0.866 * t, p[1] - 0.5 * t, p[2]];
          link(
            pos(x.p),
            pos(y.p),
            0.065,
            lit && yes ? 0xffbb28 : 0xc4d9e2,
            yes ? "target" : "other",
          );
        }
      });
    },
    [i, lit],
  );
  function pick(right) {
    if (right) {
      P([...new Set([...paint, i])]);
      M("");
    } else M("Оттек бар бөлікті тауып, байланыс санын тексеріңіз.");
  }
  function change(k) {
    I(k);
    M("");
  }
  return (
    <Desk
      grade="11"
      title="Органикалық заттардың байланысы"
      game="Екі қадам"
      slug="oxidation"
      goal="ЖМБ · 11.4.2.26 · 11.4.2.27"
      solo={solo}
      play={<Game />}
      keys={
        <>
          <p>Этанол → этаналь → этан қышқылы.</p>
          <p>
            –OH → –CHO → –COOH. Алдымен C–O орнына C=O түзіледі. Екінші сатыда
            –CHO тобындағы H орнына –OH келеді.
          </p>
          Ойын · CH₃CHO, CH₃COOH, C–C.
        </>
      }
    >
      <div className="cols">
        <section>
          <Pick list={names} value={i} on={change} />
          <p />
          <Scene
            draw={draw}
            label={form[i]}
            select={(x) => pick(x === "target")}
          />
          <p>
            Функционалдық топты бояу үшін модельдегі тиісті атомды немесе
            төмендегі топты түртіңіз. Қызыл — O, сұр — C, ақ — H.
          </p>
          <Pick
            list={groups}
            value={lit ? i : null}
            on={(k) => pick(k === i)}
          />
          {msg ? (
            <p role="status" className="bad">
              {msg}
            </p>
          ) : (
            lit && (
              <p className="hint">
                {groups[i]} ·{" "}
                {
                  [
                    "Гидроксил тобы көміртекпен дара байланыс түзеді.",
                    "Альдегидтік топта бір көміртек O және H атомдарымен байланысқан.",
                    "Карбоксил тобында C=O мен O–H бар.",
                  ][i]
                }
              </p>
            )
          )}
        </section>
        <article>
          <h2>Түрлену картасы · {paint.length} / 3</h2>
          <p>
            Үш молекуладағы топты бояңыз. Тотығу барысында көміртек қаңқасы
            қалай өзгеретінін бақылаңыз.
          </p>
          <div className="hint">
            {form.map((x, k) => (
              <p key={k}>
                {x}　{paint.includes(k) ? groups[k] + " ✓" : "?"}
              </p>
            ))}
          </div>
          {paint.length < 3 ? (
            lit && (
              <button
                className="go"
                onClick={() =>
                  change(names.findIndex((_, k) => !paint.includes(k)))
                }
              >
                Келесі зат
              </button>
            )
          ) : (
            <>
              <p>Тотығу бағытын таңдаңыз.</p>
              <Pick
                list={["Қышқыл → спирт", "Спирт → қышқыл"]}
                value={dir}
                on={(k) => {
                  D(k);
                  change(0);
                }}
                lock={stage > 0}
              />
              {dir === 0 && <p>Бұл бағыт тотықсыздануға сәйкес келеді.</p>}
              {dir === 1 && stage < 2 && (
                <>
                  <h3>
                    {form[stage]} → {form[stage + 1]}
                  </h3>
                  <p>Қай байланыс өзгерді?</p>
                  <Pick
                    list={bonds}
                    value={choice}
                    on={(k) => {
                      if (k === stage) {
                        H(stage + 1);
                        change(stage + 1);
                        B(null);
                      } else B(k);
                    }}
                  />
                  {choice !== null && (
                    <p role="status">
                      C–C сақталады. Оттекпен байланыстарды салыстырыңыз.
                    </p>
                  )}
                </>
              )}
              {stage === 2 && (
                <p role="status">
                  Екі саты аяқталды. C–O қос байланысқа айналды, одан кейін –CHO
                  тобы –COOH тобына өтті. Екі көміртек сақталды.
                </p>
              )}
            </>
          )}
          <p />
          <button
            onClick={() => {
              P([]);
              change(0);
              B(null);
              H(0);
              D(null);
            }}
          >
            Қайта бастау
          </button>
        </article>
      </div>
    </Desk>
  );
}
