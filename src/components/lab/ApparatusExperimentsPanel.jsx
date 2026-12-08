import React, { useMemo } from "react";
import { Pause, Play, RotateCcw, SkipForward, Square } from "lucide-react";
import { APPARATUS_LIST, experimentDuration, experimentsFor } from "../../data/lab/apparatusExperiments.js";

/* «Аспаптар» режимі: аспап → дайын тәжірибе → 3D-де қадамдар, тірі өлшемдер, нәтиже кестесі */
export default function ApparatusExperimentsPanel({ apparatusId, onApparatus, expId, onExp, snap, onCommand }) {
  const list = useMemo(() => experimentsFor(apparatusId), [apparatusId]);
  const exp = list.find((e) => e.id === expId) || list[0];
  const running = snap && snap.id === exp?.id;

  return (
    <div className="appx-panel">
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
            {a.title_kk}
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
              <span className="appx-exp-meta">
                {e.level} · {e.steps.length} қадам · ~{Math.round(experimentDuration(e))} с
              </span>
            </span>
          </button>
        ))}
      </div>

      {exp && (
        <div className="appx-card">
          <div className="appx-goal">
            <strong>Мақсаты:</strong> {exp.goal}
          </div>
          <div className="chem-mono appx-eq">{exp.eq}</div>

          {!running && (
            <button type="button" className="btn-primary appx-start" onClick={() => onCommand("start", exp)}>
              <Play size={15} /> Тәжірибені 3D-де бастау
            </button>
          )}

          {running && (
            <>
              <div className="appx-step">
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
                <p>{snap.stepText}</p>
              </div>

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

              <div className="appx-controls">
                {!snap.done && (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => onCommand(snap.paused ? "resume" : "pause", exp)}>
                      {snap.paused ? <Play size={14} /> : <Pause size={14} />} {snap.paused ? "Жалғастыру" : "Кідірту"}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => onCommand("skip", exp)}>
                      <SkipForward size={14} /> Келесі қадам
                    </button>
                  </>
                )}
                <button type="button" className="btn-secondary" onClick={() => onCommand("start", exp)}>
                  <RotateCcw size={14} /> Қайта
                </button>
                <button type="button" className="btn-secondary" onClick={() => onCommand("stop", exp)}>
                  <Square size={13} /> Тоқтату
                </button>
              </div>

              {snap.result && (
                <div className="appx-result">
                  <div className="appx-result-title">Нәтиже және есептеу</div>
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
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
