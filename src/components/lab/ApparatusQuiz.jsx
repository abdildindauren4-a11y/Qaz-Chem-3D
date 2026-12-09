import React, { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { APPARATUS_QUIZ } from "../../data/lab/apparatusQuiz.js";
import { saveQuiz } from "../../data/lab/apparatusJournal.js";

/* Тәжірибеден кейінгі тексеру сұрақтары: жауап бергенде бірден түсіндірме көрсетіледі */
export default function ApparatusQuiz({ apparatus, best }) {
  const qs = APPARATUS_QUIZ[apparatus] || [];
  const [ans, setAns] = useState({});
  if (!qs.length) return null;
  const answered = Object.keys(ans).length;
  const correct = qs.filter((q, i) => ans[i] === q.a).length;
  const pick = (i, j) => {
    if (ans[i] != null) return;
    const next = { ...ans, [i]: j };
    setAns(next);
    if (Object.keys(next).length === qs.length) saveQuiz(apparatus, qs.filter((q, k) => next[k] === q.a).length, qs.length);
  };
  return (
    <section className="appx-quiz" aria-label="Тексеру сұрақтары">
      <div className="appx-quiz-head">
        <span>Өзіңізді тексеріңіз</span>
        <b className="chem-mono">
          {answered === qs.length ? `${correct} / ${qs.length}` : `${answered} / ${qs.length}`}
          {best ? ` · ең жақсы ${best.best}/${best.total}` : ""}
        </b>
      </div>
      {qs.map((q, i) => (
        <fieldset key={q.q} className="appx-q">
          <legend>
            {i + 1}. {q.q}
          </legend>
          {q.o.map((o, j) => {
            const chosen = ans[i] === j;
            const state = ans[i] == null ? "" : j === q.a ? "is-right" : chosen ? "is-wrong" : "is-dim";
            return (
              <button key={o} type="button" className={`appx-opt ${state}`} onClick={() => pick(i, j)} aria-pressed={chosen} disabled={ans[i] != null}>
                {ans[i] != null && j === q.a && <CheckCircle2 size={14} aria-hidden="true" />}
                {chosen && j !== q.a && <XCircle size={14} aria-hidden="true" />}
                <span>{o}</span>
              </button>
            );
          })}
          {ans[i] != null && <p className="appx-why">{q.why}</p>}
        </fieldset>
      ))}
      {answered === qs.length && (
        <button type="button" className="appx-link" onClick={() => setAns({})}>
          Қайта жауап беру
        </button>
      )}
    </section>
  );
}
