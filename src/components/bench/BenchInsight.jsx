import React from "react";

/* Үстелдің түсіндірме бөліктері: теңдеу чипі, мөлшер парағы, бөлшектер кірістірмесі, протокол. */

// Мектеп оқулығындағыдай: ондық бөлшек үтірмен (браузер тілі қандай болса да)
export const fmt = (x, d = 3) => String(Math.round(x * 10 ** d) / 10 ** d).replace(".", ",").replace(/^-0$/, "0");
const PHASE = { s: "қатты", aq: "ерітінді", l: "сұйық", g: "газ" };

export function EquationChips({ equations, verdicts }) {
  if (!equations.length && !verdicts.length) return null;
  return (
    <div className="bench-chips" aria-label="Теңдеулер">
      {equations.map((e) => (
        <span key={e.id} className="bench-eq" title={e.title_kk ?? undefined}>
          {e.equation}
        </span>
      ))}
      {verdicts.map((v) => (
        <details key={v.key} className="bench-eq is-none">
          <summary>Реакция жоқ: {v.pair.join(" + ")}</summary>
          <span>{v.reason_kk}</span>
        </details>
      ))}
    </div>
  );
}

export function AmountSheet({ sheet, name }) {
  if (!sheet.rows.length && !sheet.gases.length) return <p className="bench-empty">{name} бос.</p>;
  return (
    <div className="bench-sheet-wrap">
      <table className="bench-sheet">
        <caption>{name}: заттардың мөлшері</caption>
        <thead>
          <tr>
            <th scope="col">Зат</th>
            <th scope="col">n, моль</th>
            <th scope="col">m, г</th>
            <th scope="col">c, моль/л</th>
          </tr>
        </thead>
        <tbody>
          {sheet.rows.filter((r) => r.mol >= 1e-6).map((r) => (
            <tr key={r.id}>
              <th scope="row">
                {r.display} <small>{PHASE[r.phase] ?? r.phase}</small>
              </th>
              <td>{fmt(r.mol, 5)}</td>
              <td>{fmt(r.g, 4)}</td>
              <td>{r.c === null ? "—" : fmt(r.c, 3)}</td>
            </tr>
          ))}
          {sheet.gases.map((g) => (
            <tr key={g.id} className="is-gas">
              <th scope="row">
                {g.display}↑ <small>бөлінді</small>
              </th>
              <td>{fmt(g.mol, 5)}</td>
              <td colSpan={2}>V = {fmt(g.V_mL, 1)} мл (қ.ж.)</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bench-note">Ерітінді көлемі: {fmt(sheet.volume_mL, 2)} мл. Газ көлемі V = n · 22,4 л/моль бойынша.</p>
    </div>
  );
}

const KIND_CLASS = { solid: "is-solid", ion: "is-ion", molecule: "is-molecule", gas: "is-gas" };
// Түс рөлге қарай: металл — сұр, катион — қызыл реңк, анион — көк реңк, газ — жасыл, молекула — сары
const roleOf = (p) => (p.kind === "ion" ? (p.id.endsWith("+") ? "cat" : "an") : p.kind);
const toneClasses = (particles) => {
  const seen = {};
  return particles.map((p) => {
    const r = roleOf(p);
    seen[r] = (seen[r] ?? -1) + 1;
    return `tone-${r}-${seen[r] % 3}`;
  });
};

export function ParticleInset({ particles }) {
  if (!particles.length) return <p className="bench-empty">Бөлшектер жоқ — пробирка бос.</p>;
  const tones = toneClasses(particles);
  const dots = [];
  particles.forEach((p, si) => {
    for (let i = 0; i < p.count; i++) dots.push({ si, kind: p.kind });
  });
  // Детерминді «шашыраңқы» орналасу: алтын бұрыш спиралі, түрлер араласып тұрады
  const order = dots.map((d, i) => ({ ...d, key: (i * 0.618) % 1 })).sort((a, b) => a.key - b.key);
  return (
    <figure className="bench-particles">
      <svg viewBox="0 0 200 200" role="img" aria-label="Пробиркадағы бөлшектер">
        <circle className="bench-particles-bg" cx="100" cy="100" r="96" />
        {order.map((d, i) => {
          const r = 84 * Math.sqrt((i + 0.5) / order.length);
          const a = i * 2.39996;
          return (
            <circle
              key={i}
              className={`bench-dot ${KIND_CLASS[d.kind]} ${tones[d.si]}`}
              cx={100 + r * Math.cos(a)}
              cy={100 + r * Math.sin(a)}
              r={d.kind === "solid" ? 7 : d.kind === "ion" ? 5 : 6}
            />
          );
        })}
      </svg>
      <figcaption>
        <ul className="bench-legend">
          {particles.map((p, si) => (
            <li key={p.id}>
              <span className={`bench-dot-key ${KIND_CLASS[p.kind]} ${tones[si]}`} aria-hidden="true" />
              {p.display} <small>× {p.count}</small>
            </li>
          ))}
        </ul>
        <small>Нүктелер саны мольдік үлеске сай. Су молекулалары көрсетілмеген.</small>
      </figcaption>
    </figure>
  );
}

function Options({ q, onPick, stage }) {
  return (
    <fieldset className="bench-q">
      <legend>{q.question_kk}</legend>
      {q.options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`bench-opt ${q.answer === o.id ? "is-picked" : ""}`}
          aria-pressed={q.answer === o.id}
          onClick={() => onPick(stage, o.id)}
        >
          {o.text_kk}
        </button>
      ))}
    </fieldset>
  );
}

function Tasks({ list }) {
  return (
    <ul className="bench-tasks">
      {list.map((t) => (
        <li key={t.id} className={t.done ? "is-done" : ""}>
          <span aria-hidden="true">{t.done ? "✓" : "○"}</span> {t.text_kk}
          {t.done && <span className="bench-sr"> (орындалды)</span>}
        </li>
      ))}
    </ul>
  );
}

export function ProtocolPanel({ p, onAnswer }) {
  return (
    <section className="bench-protocol" aria-label="Нұсқаулы тәжірибе">
      <h2 className="bench-h2">Тәжірибе: {p.title_kk}</h2>
      <ol className="bench-stages">
        {p.stages.map((s, i) => (
          <li key={s.id} className={`${s.done ? "is-done" : ""} ${s.current ? "is-current" : ""}`} aria-current={s.current ? "step" : undefined}>
            <span>{i + 1}</span> {s.label}
          </li>
        ))}
      </ol>
      {p.current === "predict" && <Options q={p.predict} stage="predict" onPick={onAnswer} />}
      {p.current === "do" && <Tasks list={p.tasks.do} />}
      {p.current === "observe" && <Tasks list={p.tasks.observe} />}
      {(p.current === "explain" || p.finished) && (
        <>
          {p.compare_kk && <p className="bench-compare">{p.compare_kk}</p>}
          <Options q={p.explain} stage="explain" onPick={onAnswer} />
          {p.explain.wrong && <p className="bench-feedback is-wrong">Жоқ, бұл теңдеу дұрыс емес — сутек (H₂) бөлінді. Қайта таңдап көр.</p>}
        </>
      )}
      {p.finished && (
        <div className="bench-feedback is-right">
          <strong>Дұрыс!</strong> {p.explain.why_kk}
          <p>{p.cuVerdict ? `Мыс: ${p.cuVerdict}` : p.extra_kk}</p>
        </div>
      )}
    </section>
  );
}
