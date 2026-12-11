import React, { useCallback, useEffect, useRef, useState } from "react";
import ApparatusChart from "./ApparatusChart.jsx";
import "../../styles/freeLab.css";
import { createLabWorld, replay } from "../../lab/world.js";

/* «Еркін зертхана» (S2): оқушы колбаға өзі зат салады, химияны labWorld есептейді.
   Сандар сценарийден емес, стехиометриядан, ΔH-тан және V = nRT/P-дан шығады. */

const AMBIENT_C = 22.4;
const TICK_MS = 100;
const SAMPLE_S = 0.5;

const ADDABLE = [
  { key: "HCl", kind: "solution", id: "HCl", label: "Тұз қышқылы, HCl", molarities: [0.5, 1, 2], mL: { min: 5, max: 100, step: 5, def: 50 } },
  { key: "H2O", kind: "solution", id: "H2O", label: "Су, H₂O", mL: { min: 5, max: 100, step: 5, def: 20 } },
  { key: "Zn", kind: "solid", id: "Zn", label: "Мырыш түйіршіктері, Zn", g: { min: 0.1, max: 3, step: 0.001, def: 0.654 } },
  { key: "Cu", kind: "solid", id: "Cu", label: "Мыс жоңқасы, Cu", g: { min: 0.1, max: 3, step: 0.1, def: 1 } },
];
const SPEEDS = [1, 5, 20];
const GOAL_ML = 240;

const fmt = (x, d = 1) => (x == null ? "—" : x.toLocaleString("kk-KZ", { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const fmtMol = (mol) => (mol >= 0.01 ? fmt(mol, 4) : mol.toExponential(2).replace(".", ","));

function newWorld() {
  return createLabWorld({ ambientC: AMBIENT_C, vessels: [{ id: "flask", name_kk: "Колба", capacity_mL: 250 }] });
}

// Рендерге керек нәрсенің бәрі — көшірме (snapshot); әлемнің өзі тек ref-те, оқиға өңдегіштерде өзгереді
function snapshot(world, series) {
  return { r: world.readings(), events: world.events.slice(-8).reverse(), canUndo: world.actions.length > 0, series: series.slice() };
}

export default function FreeLabPanel() {
  const worldRef = useRef(null);
  const seriesRef = useRef([[0, 0]]);
  const [view, setView] = useState(() => snapshot(newWorld(), [[0, 0]]));
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(5);
  const [pick, setPick] = useState("HCl");
  const [molarity, setMolarity] = useState(1);
  const [amount, setAmount] = useState({ HCl: 50, H2O: 20, Zn: 0.654, Cu: 1 });

  const world = useCallback(() => {
    if (!worldRef.current) worldRef.current = newWorld();
    return worldRef.current;
  }, []);
  const publish = useCallback(() => setView(snapshot(world(), seriesRef.current)), [world]);

  useEffect(() => {
    if (!running) return undefined;
    // Уақыт нақты өткен уақытпен жүреді: баяу құрылғыда (3D сахна таймерді тежесе) симуляция баяуламайды
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const real = Math.min(1, (now - last) / 1000);
      last = now;
      const w = world();
      // Әлі ештеңе қосылмаса, уақыт жүрмейді
      if (!w.actions.length) return;
      const t0 = w.state.t;
      w.step(real * speed);
      const s = seriesRef.current;
      if (Math.floor(w.state.t / SAMPLE_S) > Math.floor(t0 / SAMPLE_S)) {
        const rr = w.readings();
        s.push([rr.t, rr.H2_mL]);
        if (s.length > 600) s.splice(1, s.length - 600);
      }
      publish();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running, speed, world, publish]);

  const item = ADDABLE.find((a) => a.key === pick);

  const add = () => {
    const action =
      item.kind === "solid"
        ? { type: "addSolid", vessel: "flask", id: item.id, g: Number(amount[item.key]) }
        : { type: "addSolution", vessel: "flask", id: item.id, molarity: item.molarities ? molarity : 0, mL: Number(amount[item.key]) };
    world().dispatch(action);
    publish();
  };

  const restart = () => {
    worldRef.current = newWorld();
    seriesRef.current = [[0, 0]];
    publish();
  };

  const undo = () => {
    const w = world();
    if (!w.actions.length) return;
    const t = w.state.t;
    const kept = w.actions.slice(0, -1);
    if (!kept.length) return restart();
    const next = replay(kept, { ambientC: AMBIENT_C, untilT: t });
    next.events.push({ t: Math.round(t * 100) / 100, kind: "info", text_kk: "Соңғы әрекет болдырылмады (уақыт сақталды)." });
    worldRef.current = next;
    const rr = next.readings();
    seriesRef.current = [...seriesRef.current.filter((p) => p[0] < rr.t), [rr.t, rr.H2_mL]];
    publish();
  };

  const { r, events, canUndo, series } = view;
  const goalDone = r.H2_mL >= GOAL_ML;
  const zn = r.contents.find((c) => c.id === "Zn");
  const cu = r.contents.find((c) => c.id === "Cu");
  const fill = Math.min(1, r.liquid_mL / 250);
  const gasFill = Math.min(1, r.H2_mL / 500);

  return (
    <section className="surface-panel freelab" aria-labelledby="freelab-title">
      <header className="freelab-head">
        <div>
          <h2 id="freelab-title">Еркін зертхана: металл + қышқыл</h2>
          <p className="freelab-sub">
            Колбаға заттарды өзіңіз салыңыз. Сутек газ өлшегіш цилиндрге жиналады, ол {fmt(AMBIENT_C)} °C және 1 атм кезінде өлшенеді.
          </p>
        </div>
        <div className={`freelab-goal${goalDone ? " is-done" : ""}`} role="status">
          <span className="tag-badge teal">Тапсырма</span> {GOAL_ML} мл-ден көп H₂ жинаңыз. {goalDone ? "✓ Орындалды!" : `Қазір: ${fmt(r.H2_mL)} мл`}
        </div>
      </header>

      <div className="freelab-grid">
        <div className="freelab-col">
          <fieldset className="freelab-add">
            <legend>Не қосамыз?</legend>
            <div className="freelab-picks" role="radiogroup" aria-label="Зат">
              {ADDABLE.map((a) => (
                <label key={a.key} className={`freelab-pick${pick === a.key ? " is-active" : ""}`}>
                  <input type="radio" name="freelab-pick" value={a.key} checked={pick === a.key} onChange={() => setPick(a.key)} />
                  {a.label}
                </label>
              ))}
            </div>
            {item.molarities && (
              <div className="freelab-row" role="radiogroup" aria-label="Концентрация">
                <span>Концентрация:</span>
                {item.molarities.map((m) => (
                  <label key={m} className={`freelab-chip${molarity === m ? " is-active" : ""}`}>
                    <input type="radio" name="freelab-m" checked={molarity === m} onChange={() => setMolarity(m)} />
                    {fmt(m)} М
                  </label>
                ))}
              </div>
            )}
            {item.kind === "solution" ? (
              <label className="appx-param">
                <span className="appx-param-head">
                  Көлемі <b className="chem-mono">{amount[item.key]} мл</b>
                </span>
                <input
                  type="range"
                  min={item.mL.min}
                  max={item.mL.max}
                  step={item.mL.step}
                  value={amount[item.key]}
                  onChange={(e) => setAmount((s) => ({ ...s, [item.key]: Number(e.target.value) }))}
                />
              </label>
            ) : (
              <label className="appx-param">
                <span className="appx-param-head">
                  Массасы <b className="chem-mono">{fmt(amount[item.key], 3)} г</b>
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={item.g.min}
                  max={item.g.max}
                  step={item.g.step}
                  value={amount[item.key]}
                  onChange={(e) => setAmount((s) => ({ ...s, [item.key]: e.target.value }))}
                />
              </label>
            )}
            <button type="button" className="btn-primary" onClick={add}>
              {item.kind === "solid" ? "Колбаға салу" : "Колбаға құю"}
            </button>
          </fieldset>

          <div className="freelab-controls">
            <button type="button" className="btn-secondary" onClick={() => setRunning((v) => !v)} aria-pressed={!running}>
              {running ? "Кідірту" : "Жалғастыру"}
            </button>
            <span className="freelab-speed" role="radiogroup" aria-label="Уақыт жылдамдығы">
              {SPEEDS.map((s) => (
                <label key={s} className={`freelab-chip${speed === s ? " is-active" : ""}`}>
                  <input type="radio" name="freelab-speed" checked={speed === s} onChange={() => setSpeed(s)} />×{s}
                </label>
              ))}
            </span>
            <button type="button" className="btn-secondary" onClick={undo} disabled={!canUndo}>
              Болдырмау
            </button>
            <button type="button" className="btn-secondary" onClick={restart}>
              Қайта бастау
            </button>
          </div>
        </div>

        <div className="freelab-col">
          <svg className="freelab-scene" viewBox="0 0 220 160" role="img" aria-label={`Колбада ${fmt(r.liquid_mL)} мл ерітінді, цилиндрде ${fmt(r.H2_mL)} мл сутек`}>
            {/* колба */}
            <path className="fl-glass" d="M40 20 h24 v40 l30 70 a8 8 0 0 1 -7 11 h-70 a8 8 0 0 1 -7 -11 l30 -70 z" />
            <clipPath id="fl-flask-clip">
              <path d="M41 21 h22 v40 l30 70 a7 7 0 0 1 -6 10 h-68 a7 7 0 0 1 -6 -10 l30 -70 z" />
            </clipPath>
            <g clipPath="url(#fl-flask-clip)">
              <rect className="fl-liquid" x="0" y={141 - 120 * fill} width="120" height={120 * fill} />
              {zn && <ellipse className="fl-zn" cx="52" cy="136" rx={3 + 7 * Math.cbrt(Math.min(1, zn.g / 3))} ry="3.5" />}
              {cu && <ellipse className="fl-cu" cx="66" cy="137" rx="7" ry="3" />}
              {r.reacting &&
                [0, 1, 2, 3, 4].map((i) => (
                  <circle key={i} className="fl-bubble" cx={46 + ((i * 7 + Math.floor(r.t * 3)) % 14)} cy={130 - ((r.t * 40 + i * 23) % (120 * fill || 1))} r={1.6 + (i % 2)} />
                ))}
            </g>
            {/* газ өткізгіш түтік → цилиндр */}
            <path className="fl-tube" d="M52 20 v-10 h110 v24" />
            <rect className="fl-glass" x="150" y="34" width="26" height="110" rx="3" />
            <rect className="fl-gas" x="151" y={35} width="24" height={108 * gasFill} />
            <text className="fl-label" x="163" y="156" textAnchor="middle">
              {fmt(r.H2_mL, 0)} мл
            </text>
          </svg>

          <table className="appx-readings" aria-label="Өлшемдер">
            <tbody>
              <tr><th>Уақыт</th><td className="chem-mono">{fmt(r.t)} с</td></tr>
              <tr><th>Температура</th><td className="chem-mono">{fmt(r.T, 1)} °C</td></tr>
              <tr><th>pH</th><td className="chem-mono">{r.pH == null ? "—" : fmt(r.pH, 2)}</td></tr>
              <tr><th>V(H₂)</th><td className="chem-mono">{fmt(r.H2_mL)} мл ({fmtMol(r.H2_mol)} моль)</td></tr>
              <tr><th>Ерітінді</th><td className="chem-mono">{fmt(r.liquid_mL)} мл</td></tr>
              <tr><th>Шектеуші реагент</th><td>{r.reacting ? r.limiting : "—"}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="freelab-col">
          <h3 className="freelab-h3">Колба ішінде</h3>
          {r.contents.length ? (
            <ul className="freelab-contents">
              {r.contents.map((c) => (
                <li key={c.id}>
                  <b className="chem-mono">{c.display}</b> {c.name_kk}
                  <span className="chem-mono">
                    {fmtMol(c.mol)} моль · {fmt(c.g, 3)} г
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="freelab-empty">Колба бос. Алдымен қышқыл құйып, сосын металл салып көріңіз.</p>
          )}
          <ApparatusChart chart={{ x: "t, с", y: "V(H₂), мл", series }} />
        </div>
      </div>

      <h3 className="freelab-h3">Оқиғалар журналы</h3>
      <ol className="freelab-log" aria-live="polite">
        {events.length ? (
          events.map((e, i) => (
            <li key={`${e.t}-${i}`} className={`is-${e.kind}`}>
              <span className="chem-mono">{fmt(e.t)} с</span> {e.kind === "warning" ? "⚠ " : ""}
              {e.text_kk}
            </li>
          ))
        ) : (
          <li className="is-info">Әзірге ештеңе болған жоқ.</li>
        )}
      </ol>
    </section>
  );
}
