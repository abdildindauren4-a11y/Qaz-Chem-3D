import React, { useState as S, useCallback } from "react";
import { Desk, Scene } from "../desk/Desk";
import { substances as sub, structure, transmission } from "./science";
function Graph({ i, mark }) {
  const x = (n) => 30 + (4000 - n) * 0.15;
  return (
    <svg
      viewBox="0 0 575 205"
      style={{ width: "100%", background: "#f2f8fa", borderRadius: 12 }}
      aria-label="ИК оқу спектрі"
      role="img"
    >
      <text x="12" y="21" fontSize="15">
        Өткізу, %
      </text>
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <path d={"M30 " + (160 - v * 1.22) + "H555"} stroke="#c5d6de" />
          <text x="0" y={164 - v * 1.22} fontSize="14">
            {v}
          </text>
        </g>
      ))}
      {mark === 0 && (
        <rect x={x(3600)} y="33" width="60" height="126" fill="#ffd36d88" />
      )}
      {mark === 1 && (
        <rect x={x(1715) - 8} y="33" width="16" height="126" fill="#ffd36d88" />
      )}
      <polyline
        fill="none"
        stroke="#006e61"
        strokeWidth="3"
        points={Array.from(
          { length: 701 },
          (_, j) =>
            x(4000 - j * 5) +
            "," +
            (160 - 1.22 * transmission(i, 4000 - j * 5)),
        ).join(" ")}
      />
      {[4000, 3400, 2900, 2300, 1715, 1100, 500].map((n) => (
        <text key={n} x={x(n)} y="179" fontSize="15" textAnchor="middle">
          {n}
        </text>
      ))}
      <text x="286" y="200" textAnchor="middle" fontSize="15">
        Толқын саны · см⁻¹
      </text>
    </svg>
  );
}
function Molecule({ i }) {
  let draw = useCallback(
    ({ ball, link }) => {
      const { atoms, bonds } = structure(i),
        k = [1.08, 1.04, 0.65][i],
        xyz = (j, d = 0) =>
          atoms[j].slice(1).map((v, l) => (v + (l === 0 ? d : 0)) * k);
      atoms.forEach(([c], j) =>
        ball(
          ...xyz(j),
          k * { H: 0.25, O: 0.44, C: 0.48 }[c],
          { H: 0xf3f8ff, C: 0x455971, O: 0xfc423f }[c],
        ),
      );
      bonds.forEach(([a, b, d]) => {
        for (let offset of d ? [-0.12, 0.12] : [0])
          link(xyz(a, offset), xyz(b, offset), 0.067 * k);
      });
    },
    [i],
  );
  return <Scene label={sub[i][1]} draw={draw} />;
}
function Game() {
  let [j, J] = S(0),
    [m, M] = S(null),
    [a, A] = S(null),
    [test, T] = S(false),
    [r, R] = S(null),
    [score, F] = S(0);
  const i = [2, 0, 1][j];
  function next() {
    M(null);
    A(null);
    T(false);
    R(null);
    if (j === 2) {
      J(0);
      F(0);
    } else J(j + 1);
  }
  return (
    <div className="cols">
      <section>
        <h2>Белгісіз үлгі · {j + 1} / 3</h2>
        <Graph i={i} mark={m} />
        <p>1. O–H немесе C=O жолағын белгілеңіз.</p>
        <div className="row">
          {sub.map((v, k) => (
            <button
              key={k}
              disabled={a !== null}
              aria-pressed={m === k}
              onClick={() => M(k)}
            >
              {v[2]}
            </button>
          ))}
        </div>
        {m !== null && (
          <>
            <p>2. Болжам жасаңыз.</p>
            <div className="row">
              {sub.map((v, k) => (
                <button
                  key={k}
                  disabled={test}
                  aria-pressed={a === k}
                  onClick={() => A(k)}
                >
                  {v[0]}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      <article>
        <h2>Екінші дәлел</h2>
        {a === null ? (
          <p>Спектр бойынша затты таңдаған соң сынақ нәтижесі ашылады.</p>
        ) : !test ? (
          <button className="go" onClick={() => T(true)}>
            Сынақ нәтижесін ашу
          </button>
        ) : (
          <>
            <p className="hint">{sub[i][4].split(". ")[0]}.</p>
            <p>3. Екі дәлелді ескеріп, соңғы жауабыңызды беріңіз.</p>
            <div className="row">
              {sub.map((v, k) => (
                <button
                  key={k}
                  disabled={r !== null}
                  aria-pressed={r === k}
                  onClick={() => {
                    R(k);
                    F(score + (m === i) + (a === i) + (k === i));
                  }}
                >
                  {v[0]}
                </button>
              ))}
            </div>
          </>
        )}
        {r !== null && (
          <>
            <div className="score">
              {score} / {3 * (j + 1)}
            </div>
            <p>
              {sub[i][0]} · {sub[i][2]}. {sub[i][3]}
            </p>
            <p>Жолақ, болжам және соңғы жауап үшін бір ұпайдан.</p>
            <button className="go" onClick={next}>
              {j === 2 ? "Қайта ойнау" : "Келесі үлгі"}
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export default function Lesson({ solo }) {
  const [i, I] = S(0),
    [seen, V] = S([]),
    [o, O] = S(false);
  return (
    <Desk
      solo={solo}
      grade="11"
      title="Функционалдық топтарды тану"
      game="Спектр детективі"
      slug="detective"
      goal="ЖМБ · 11.4.2.24 · 11.4.2.25"
      play={<Game />}
      keys={
        <>
          <p>Үлгілер реті · гексан, этанол, ацетон.</p>
          {sub.map((v) => (
            <p key={v[0]}>
              <b>
                {v[0]} · {v[2]}
              </b>
              <br />
              {v[4]}
            </p>
          ))}
        </>
      }
    >
      <div className="cols">
        <section>
          <div className="row">
            {sub.map((v, k) => (
              <button
                key={k}
                onClick={() => {
                  I(k);
                  O(false);
                }}
                aria-pressed={k === i}
              >
                {v[0]}
                {seen.includes(k) ? " ✓" : ""}
              </button>
            ))}
          </div>
          <p />
          <Molecule i={i} />
          <p>
            Сұр — көміртек, ақ — сутек, қызыл — оттек. Модельді бұрып, оттектің
            қай атоммен байланысқанын қараңыз.
          </p>
          <b>Салыстырылған үлгілер · {seen.length} / 3</b>
        </section>
        <article>
          <h2>{sub[i][0]} · ИҚ спектрі</h2>
          <Graph i={i} mark={i} />
          <p>Қисықтың төмен түсуі жарықтың жұтылуын көрсетеді. {sub[i][3]}</p>
          <p>
            <small>
              Бұл оқу үшін есептелген сызба. Нақты аспаптағы барлық жолақтар
              қамтылмаған.
            </small>
          </p>
          {o ? (
            <div className="hint">{sub[i][4]}</div>
          ) : (
            <button
              className="go"
              onClick={() => {
                O(true);
                V([...new Set([...seen, i])]);
              }}
            >
              Сапалық сынақты ашу
            </button>
          )}
          {seen.length === 3 && (
            <p>
              Үш үлгіні салыстырдыңыз. Енді «Спектр детективі» ойынында белгісіз
              затты екі дәлелмен анықтаңыз.
            </p>
          )}
        </article>
      </div>
    </Desk>
  );
}
