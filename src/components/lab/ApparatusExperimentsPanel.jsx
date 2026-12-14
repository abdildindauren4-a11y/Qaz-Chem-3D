import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Check, ClipboardCopy, Hand, MousePointerClick, MoveHorizontal, Pause, Play, RotateCcw, SkipForward, Square, Star } from "lucide-react";
import { APPARATUS_LIST, experimentDuration, experimentsFor } from "../../data/lab/apparatusExperiments.js";
import { bestScore, clearJournal, journalStore, runAsText, saveRun, scoreOf } from "../../data/lab/apparatusJournal.js";
import ApparatusChart from "./ApparatusChart.jsx";
import ApparatusQuiz from "./ApparatusQuiz.jsx";

const Stars = ({ n, label }) => (
  <span className="appx-stars" role="img" aria-label={label || `${n} / 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={12} className={i <= n ? "is-on" : ""} aria-hidden="true" />
    ))}
  </span>
);

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

import {watch} from "../../data/lab/watch.js";
const DO_HINT = {
  click: { icon: MousePointerClick, label: "3D-де жыпылықтаған бөлікті басыңыз" },
  until: { icon: MousePointerClick, label: "Жүріп жатыр — өзіңіз тоқтатасыз" },
  hold: { icon: Hand, label: "Басып тұрыңыз" },
  shake: { icon: MoveHorizontal, label: "Ұстап, оңға-солға шайқаңыз" },
};

/* «Аспаптар» режимі: аспап → дайын тәжірибе → 3D-де қадамдар, тірі өлшемдер, нәтиже кестесі.
 * «Өзім істеймін» — әр қадамды оқушы 3D-де өзі орындайды; «Көрсетілім» — өзі жүреді.
 * onCommand(cmd, exp, opts): start {manual, params} · param {key, val} · skip · pause · resume · stop */
export default function ApparatusExperimentsPanel({ apparatusId, onApparatus, expId, onExp, snap, onCommand, launch, focused=false }) {
  const list = useMemo(() => experimentsFor(apparatusId), [apparatusId]);
  const exp = list.find((e) => e.id === expId) || list[0];
  const running = snap && snap.id === exp?.id;
  const [manual, setManual] = useState(!focused);
  const stepRef = useRef(null);
  // жаңа қадам басталғанда — нұсқау көрінетіндей панельді жылжытамыз
  const stepKey = running ? `${snap.id}:${snap.stepIdx}:${snap.done}` : "";
  useEffect(() => {
    if (stepKey && !focused) stepRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [stepKey,focused]);
  // параметрлер тәжірибеге байланады: тәжірибе ауысқанда бастапқы мәндер алынады
  const [saved, setSaved] = useState({ id: null, vals: {} });
  const params = useMemo(() => {
    const d = {};
    (exp?.params || []).forEach((pr) => (d[pr.key] = pr.def));
    return saved.id === exp?.id ? { ...d, ...saved.vals } : d;
  }, [exp, saved]);
  const shownParams = running ? { ...params, ...snap.params } : params;
  const setParam = (pr, val) => {
    setSaved({ id: exp?.id, vals: { ...params, [pr.key]: val } });
    if (running && pr.live && !snap.done) onCommand("param", exp, { key: pr.key, val });
  };
  const start = () => onCommand("start", exp, { manual, params });
  React.useImperativeHandle(launch,()=>()=>onCommand("start",exp,{manual,params}),[onCommand,exp,manual,params]);
  const hint = running && !snap.done && snap.manual && snap.doType ? DO_HINT[snap.doType] : null;
  // 3D-де басу қиын болса (кішкентай экран т.б.) — қадамды батырмамен орындауға болады
  const canFallback = Boolean(hint && (snap.waiting || ((snap.doType === "hold" || snap.doType === "shake") && !snap.canFinish)));

  // Журнал: аяқталған әр жүріс бір рет жазылады
  const journal = useSyncExternalStore(journalStore.subscribe, journalStore.get, journalStore.get);
  const [copied, setCopied] = useState("");
  const doneKey = running && snap.done && snap.result ? `${snap.id}:${snap.runId}:${snap.manual}` : "";
  useEffect(() => {
    if (!doneKey || !exp) return;
    saveRun({
      key: `${doneKey}:${Date.now() >> 12}`,
      expId: exp.id,
      apparatus: exp.apparatus,
      title: exp.title,
      ts: Date.now(),
      manual: snap.manual,
      score: snap.manual ? scoreOf(snap.warnings) : 0,
      params: (exp.params || []).map((pr) => [pr.label, pr.type === "toggle" ? (snap.params[pr.key] ? "иә" : "жоқ") : `${snap.params[pr.key]} ${pr.unit}`]),
      warnings: snap.warnings,
      rows: snap.result.rows,
      conclusion: snap.result.conclusion,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneKey]);
  const lastRun = doneKey ? journal.runs.find((r) => r.expId === exp?.id) : null;
  const copyRun = async (r) => setCopied((await copyText(runAsText(r))) ? r.key : "");

  return (
    <div className="appx-panel">
      {!focused&&<>
      <div className="appx-chips" role="tablist" aria-label="Аспаптар">
        {APPARATUS_LIST.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={a.id === apparatusId}
            className={`appx-chip ${a.id === apparatusId ? "is-active" : ""}`}
            onClick={() => onApparatus(a.id)}
          >
            <img src={`/illustrations/apparatus/${a.glb}.webp`} alt="" loading="lazy" width="480" height="360" />
            <span>{a.title_kk}</span>
            <small>{experimentsFor(a.id).length} тәжірибе</small>
          </button>
        ))}
      </div>

      <div className="appx-exps">
        {list.map((e, i) => (
          <button
            key={e.id}
            type="button"
            className={`appx-exp ${e.id === exp?.id ? "is-active" : ""}`}
            onClick={() => onExp(e.id)}
          >
            <span className="appx-exp-n">{i + 1}</span>
            <span className="appx-exp-body">
              <span className="appx-exp-title">{e.title}</span>
              {bestScore(journal.runs, e.id) > 0 && <Stars n={bestScore(journal.runs, e.id)} label={`Ең жақсы баға: ${bestScore(journal.runs, e.id)} / 5`} />}
              <span className="appx-exp-meta">
                {e.level} · {e.steps.length} қадам · ~{Math.round(experimentDuration(e))} с
              </span>
            </span>
          </button>
        ))}
      </div>

      </>}
      {exp && (
        <div className="appx-card">
          {focused&&running&&<div className="appx-watch"><strong>Назар аударыңыз</strong><p>{watch[exp.id]}</p></div>}
          <div className="appx-goal">
            <strong>Мақсаты:</strong> {exp.goal}
          </div>
          <div className="chem-mono appx-eq">{exp.eq}</div>

          <div className="appx-mode" role="radiogroup" aria-label="Жүргізу тәсілі">
            {[
              [true, "Өзім істеймін"],
              [false, "Көрсетілім"],
            ].map(([m, label]) => (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={manual === m}
                className={`appx-mode-btn ${manual === m ? "is-active" : ""}`}
                onClick={() => setManual(m)}
                disabled={Boolean(running && !snap.done)}
              >
                {label}
              </button>
            ))}
          </div>

          {(exp.params || []).length > 0 && (
            <div className="appx-params">
              {exp.params.map((pr) => {
                const val = shownParams[pr.key] ?? pr.def;
                const locked = Boolean(running && !snap.done && !pr.live);
                if (pr.type === "toggle")
                  return (
                    <label key={pr.key} className="appx-param appx-param-toggle">
                      <input type="checkbox" checked={Boolean(val)} disabled={locked} onChange={(e) => setParam(pr, e.target.checked)} />
                      <span>{pr.label}</span>
                    </label>
                  );
                return (
                  <label key={pr.key} className="appx-param">
                    <span className="appx-param-head">
                      <span>{pr.label}</span>
                      <b className="chem-mono">
                        {val} {pr.unit}
                      </b>
                    </span>
                    <input
                      type="range"
                      min={pr.min}
                      max={pr.max}
                      step={pr.step}
                      value={val}
                      disabled={locked}
                      onChange={(e) => setParam(pr, Number(e.target.value))}
                    />
                  </label>
                );
              })}
            </div>
          )}

          {!running && (
            <button type="button" className="btn-primary appx-start" onClick={start}>
              <Play size={15} /> {manual ? "Тәжірибені өзім жүргіземін" : "Көрсетілімді бастау"}
            </button>
          )}

          {running && (
            <>
              <div className="appx-step" ref={stepRef}>
                <div className="appx-step-head">
                  <span className="tag-badge teal">
                    {snap.done ? "Аяқталды" : `Қадам ${snap.stepIdx + 1} / ${snap.stepCount}`}
                  </span>
                  {!snap.done && (
                    <span className="appx-bar" aria-hidden="true">
                      <span style={{ width: `${Math.round(snap.stepProgress * 100)}%` }} />
                    </span>
                  )}
                </div>
                {!snap.waiting && <p>{snap.stepText}</p>}
                {hint && (
                  <div className={`appx-hint is-${snap.doType} ${snap.holding ? "is-holding" : ""}`}>
                    <hint.icon size={16} aria-hidden="true" />
                    <span>
                      <b>{hint.label}:</b> {snap.hint}
                    </span>
                  </div>
                )}
                {running && !snap.done && snap.manual && (snap.canFinish || canFallback) && (
                  <div className="appx-act">
                    {snap.canFinish && (
                      <button type="button" className="btn-primary" onClick={() => onCommand("skip", exp)}>
                        <Check size={14} /> Дайын — тоқтату
                      </button>
                    )}
                    {canFallback && (
                      <button type="button" className="appx-link" onClick={() => onCommand("skip", exp)}>
                        Әрекетті батырмамен орындау
                      </button>
                    )}
                  </div>
                )}
              </div>

              {snap.warnings?.length > 0 && (
                <ul className="appx-warn" aria-label="Ескертулер">
                  {snap.warnings.map((w) => (
                    <li key={w}>
                      <AlertTriangle size={14} aria-hidden="true" /> {w}
                    </li>
                  ))}
                </ul>
              )}

              <table className="appx-readings" aria-label="Аспаптың тірі көрсеткіштері">
                <tbody>
                  {snap.readings.map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td className="chem-mono">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <ApparatusChart chart={snap.chart} />

              <div className="appx-controls">
                {!snap.done && !snap.manual && (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => onCommand(snap.paused ? "resume" : "pause", exp)}>
                      {snap.paused ? <Play size={14} /> : <Pause size={14} />} {snap.paused ? "Жалғастыру" : "Кідірту"}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => onCommand("skip", exp)}>
                      <SkipForward size={14} /> Келесі қадам
                    </button>
                  </>
                )}
                <button type="button" className="btn-secondary" onClick={start}>
                  <RotateCcw size={14} /> Қайта
                </button>
                <button type="button" className="btn-secondary" onClick={() => onCommand("stop", exp)}>
                  <Square size={13} /> Тоқтату
                </button>
              </div>

              {snap.result && (
                <div className="appx-result">
                  <div className="appx-result-title">
                    Нәтиже және есептеу
                    {snap.manual && <Stars n={scoreOf(snap.warnings)} label={`Баға: ${scoreOf(snap.warnings)} / 5`} />}
                  </div>
                  {snap.manual && (
                    <p className="appx-score-note">
                      {snap.warnings.length ? `Баға ${scoreOf(snap.warnings)}/5: ескертулерді ескеріп, тәжірибені қайталап көріңіз.` : "Баға 5/5: тәжірибе қатесіз орындалды!"}
                    </p>
                  )}
                  <table>
                    <tbody>
                      {snap.result.rows.map(([k, v]) => (
                        <tr key={k}>
                          <th scope="row">{k}</th>
                          <td className="chem-mono">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p>
                    <strong>Қорытынды:</strong> {snap.result.conclusion}
                  </p>
                  {lastRun && (
                    <button type="button" className="btn-secondary appx-copy" onClick={() => copyRun(lastRun)}>
                      <ClipboardCopy size={14} /> {copied === lastRun.key ? "Көшірілді" : "Есепті көшіру"}
                    </button>
                  )}
                </div>
              )}
              {snap.done && <ApparatusQuiz key={`${snap.id}:${snap.runId}`} apparatus={exp.apparatus} best={journal.quiz[exp.apparatus]} />}
            </>
          )}
        </div>
      )}

      {journal.runs.length > 0 && (
        <details className="appx-journal">
          <summary>
            Менің журналым <span className="chem-mono">({journal.runs.length})</span>
          </summary>
          <ul>
            {journal.runs.slice(0, 20).map((r) => (
              <li key={r.key}>
                <details>
                  <summary>
                    <span className="appx-j-title">{r.title}</span>
                    <span className="appx-j-meta">
                      {new Date(r.ts).toLocaleDateString("kk-KZ")} · {r.manual ? <Stars n={r.score} /> : "көрсетілім"}
                    </span>
                  </summary>
                  <table>
                    <tbody>
                      {r.rows.map(([k, v]) => (
                        <tr key={k}>
                          <th scope="row">{k}</th>
                          <td className="chem-mono">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {r.warnings.length > 0 && <p className="appx-j-warn">⚠ {r.warnings.join(" · ")}</p>}
                  <button type="button" className="appx-link" onClick={() => copyRun(r)}>
                    {copied === r.key ? "Көшірілді" : "Есепті көшіру"}
                  </button>
                </details>
              </li>
            ))}
          </ul>
          <button type="button" className="appx-link" onClick={() => window.confirm("Журналды толық өшіреміз бе?") && clearJournal()}>
            Журналды тазалау
          </button>
        </details>
      )}
    </div>
  );
}
