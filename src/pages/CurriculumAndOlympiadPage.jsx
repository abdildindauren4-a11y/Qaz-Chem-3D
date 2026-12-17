import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Library,
  Presentation,
  Trophy,
} from "lucide-react";
import LessonSlideDeckPlayer from "../components/presentations/LessonSlideDeckPlayer.jsx";
import { PRESENTATIONS_BY_LESSON_ID } from "../data/lessonPresentations320.js";

const QUARTER_LABELS = {
  1: "І тоқсан",
  2: "ІІ тоқсан",
  3: "ІІІ тоқсан",
  4: "ІV тоқсан",
};

export default function CurriculumAndOlympiadPage({
  curriculumModules = [],
  gradePathways = [],
  quizBank = [],
  literatureSources = [],
  initialLesson = "",
  initialGrade = "8",
  initialTab = "curriculum",
  completedLessons = [],
  onToggleCompleteLesson,
  onOpenLabProtocol,
  onOpenLessonGame,
}) {
  const startGrade = initialGrade && initialGrade !== "all" ? String(initialGrade) : "8";
  const [activeTab, setActiveTab] = useState(initialTab || "curriculum");
  const [selectedGrade, setSelectedGrade] = useState(startGrade);
  const [lessonViewMode, setLessonViewMode] = useState("slides");
  const [selectedModuleId, setSelectedModuleId] = useState(initialLesson);

  // UNT / Olympiad Quiz State
  const [quizDifficulty, setQuizDifficulty] = useState("all");
  const [quizTopic, setQuizTopic] = useState("all");
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});

  const gradeModules = useMemo(
    () => curriculumModules.filter((m) => String(m.grade) === String(selectedGrade)),
    [curriculumModules, selectedGrade]
  );

  const groupedByQuarter = useMemo(() => {
    const groups = [1, 2, 3, 4].map((q) => ({
      quarter: q,
      label: QUARTER_LABELS[q],
      items: gradeModules.filter((m) => Number(m.quarter || 1) === q),
    }));
    return groups.filter((g) => g.items.length > 0);
  }, [gradeModules]);

  const activeModule = useMemo(
    () => gradeModules.find((m) => m.id === selectedModuleId) || gradeModules[0] || curriculumModules[0],
    [gradeModules, curriculumModules, selectedModuleId]
  );

  const activePathway = useMemo(
    () => gradePathways.find((gp) => String(gp.grade) === String(selectedGrade)),
    [gradePathways, selectedGrade]
  );

  const quizTopics = useMemo(() => {
    const s = new Set(quizBank.map((q) => q.category_kk).filter(Boolean));
    return ["all", ...Array.from(s)];
  }, [quizBank]);

  const filteredQuiz = useMemo(
    () =>
      quizBank.filter((q) => {
        const diffOk = quizDifficulty === "all" || q.difficulty === quizDifficulty;
        const topOk = quizTopic === "all" || q.category_kk === quizTopic;
        return diffOk && topOk;
      }),
    [quizBank, quizDifficulty, quizTopic]
  );

  const currentQuestion = filteredQuiz[currentQIdx] || filteredQuiz[0] || null;

  const scoreStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of filteredQuiz) {
      if (answersMap[q.id] !== undefined) {
        answered += 1;
        if (answersMap[q.id] === q.correct_index) correct += 1;
      }
    }
    return { answered, correct, total: filteredQuiz.length };
  }, [filteredQuiz, answersMap]);

  const isCompleted = activeModule && completedLessons.includes(activeModule.id);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
      {/* Clean Page Header + Borderless Underline Tabs */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ fontSize: "1.45rem" }}>7–11-сынып сабақтары</h1>

        <div className="underline-tabs" role="tablist" style={{ marginTop: 0 }}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "curriculum"}
            className={`underline-tab ${activeTab === "curriculum" ? "is-active" : ""}`}
            onClick={() => setActiveTab("curriculum")}
          >
            <BookOpen size={17} />
            Сабақтар мен ҚМЖ ({curriculumModules.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "unt_quiz"}
            className={`underline-tab ${activeTab === "unt_quiz" ? "is-active" : ""}`}
            onClick={() => setActiveTab("unt_quiz")}
          >
            <Trophy size={17} />
            ҰБТ және олимпиада ({quizBank.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sources"}
            className={`underline-tab ${activeTab === "sources" ? "is-active" : ""}`}
            onClick={() => setActiveTab("sources")}
          >
            <Library size={17} />
            Дереккөздер ({literatureSources.length})
          </button>
        </div>
      </div>

      {/* ========================================================================
          TAB 1: KHAN ACADEMY-STYLE COURSE STUDIO (Left Syllabus + Right Article)
          ======================================================================== */}
      {activeTab === "curriculum" && (
        <>
          {/* Single Clean Grade Segmented Control (No duplicate filter buttons!) */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div className="seg-track" role="tablist" aria-label="Сынып таңдау">
              {[7, 8, 9, 10, 11].map((g) => {
                const gMods = curriculumModules.filter((m) => Number(m.grade) === g);
                const gDone = gMods.filter((m) => completedLessons.includes(m.id)).length;
                const active = String(selectedGrade) === String(g);
                return (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`seg-btn ${active ? "is-active" : ""}`}
                    onClick={() => {
                      setSelectedGrade(String(g));
                      setSelectedModuleId("");
                    }}
                  >
                    <span>{g}-сынып</span>
                    <span className="chem-mono" style={{ fontSize: "0.75rem", color: active ? "var(--accent-primary)" : "var(--ink-muted)" }}>
                      {gDone}/{gMods.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {activePathway && (
              <span style={{ fontSize: "0.88rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                {activePathway.title_kk}
              </span>
            )}
          </div>

          <label className="mobile-syllabus">Сабақ тақырыбы
            <select className="select-field" value={activeModule?.id || ""} onChange={event=>setSelectedModuleId(event.target.value)}>
              {groupedByQuarter.map(q=><optgroup label={q.label} key={q.quarter}>
                {q.items.map(l=><option key={l.id} value={l.id}>{completedLessons.includes(l.id)?"✓ ":""}{l.title_kk}</option>)}
              </optgroup>)}
            </select>
          </label>
          <div className="course-studio-grid">
            {/* LEFT SIDEBAR: Clean Quarter-Grouped Syllabus Tree */}
            <aside className="surface-panel" style={{ padding: 0, overflow: "hidden" }}>
              {activePathway && (
                <div>
                  <img
                    src={activePathway.banner} width="764" height="338"
                    alt={activePathway.title_kk}
                    style={{ width: "100%", height: "auto", display: "block" }}
                  />
                  <div style={{ padding: "14px 16px 12px", borderBottom: "1px solid var(--border-subtle)" }}>
                    <div style={{ fontWeight: 800, fontSize: "1rem", fontFamily: "var(--font-display)" }}>
                      {selectedGrade}-сынып бағдарламасы
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: "2px" }}>
                      Барлығы {gradeModules.length} тақырып · І–ІV тоқсан
                    </div>
                  </div>
                </div>
              )}

              <div style={{ padding: "6px 10px 14px", maxHeight: "620px", overflowY: "auto" }}>
                {groupedByQuarter.map((grp) => (
                  <div key={grp.quarter}>
                    <div className="syllabus-quarter-heading">{grp.label}</div>
                    {grp.items.map((mod) => {
                      const idxInGrade = gradeModules.findIndex((x) => x.id === mod.id) + 1;
                      const active = mod.id === activeModule?.id;
                      const done = completedLessons.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          className={`syllabus-item ${active ? "is-active" : ""}`}
                          onClick={() => setSelectedModuleId(mod.id)}
                        >
                          <span className={`syllabus-num ${done && !active ? "is-done" : ""}`}>
                            {done ? <Check size={13} /> : String(idxInGrade).padStart(2, "0")}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "0.86rem", fontWeight: active ? 700 : 600, color: "var(--ink-primary)", lineHeight: 1.35 }}>
                              {mod.title_kk}
                            </div>
                            {mod.unit_code && (
                              <div className="chem-mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)", marginTop: "2px" }}>
                                Бөлім {mod.unit_code}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </aside>

            {/* RIGHT MAIN PANE: Spacious Textbook Article + Teacher Order №130 ҚМЖ */}
            <article className="surface-panel" style={{ padding: "28px" }}>
              {activeModule ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {/* Subtle Metadata Breadcrumb + Crisp Lesson Heading */}
                  <div>
                    <div className="chem-mono" style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--accent-primary)", marginBottom: "6px" }}>
                      {activeModule.grade}-СЫНЫП · {QUARTER_LABELS[activeModule.quarter || 1]}
                      {activeModule.unit_code ? ` · БӨЛІМ ${activeModule.unit_code}` : ""}
                      {activeModule.mzhbs_code ? ` · ОМ ${activeModule.mzhbs_code}` : ""}
                    </div>
                    <h2 style={{ fontSize: "clamp(1.35rem, 2vw, 1.72rem)", lineHeight: 1.26 }}>
                      {activeModule.title_kk}
                    </h2>
                  </div>

                  {/* Clean Action & View-Mode Bar (Underline Tabs on Left, 1 Primary CTA on Right) */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      borderBottom: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="underline-tabs" style={{ borderBottom: "none" }}>
                      <button
                        type="button"
                        className={`underline-tab ${lessonViewMode === "slides" ? "is-active" : ""}`}
                        onClick={() => setLessonViewMode("slides")}
                      >
                        <Presentation size={17} />
                        Презентация (10 слайд)
                      </button>
                      <button
                        type="button"
                        className={`underline-tab ${lessonViewMode === "student" ? "is-active" : ""}`}
                        onClick={() => setLessonViewMode("student")}
                      >
                        <GraduationCap size={17} />
                        Оқушыға конспект
                      </button>
                      {activeModule.kmzh_plan && (
                        <button
                          type="button"
                          className={`underline-tab ${lessonViewMode === "teacher_kmzh" ? "is-active" : ""}`}
                          onClick={() => setLessonViewMode("teacher_kmzh")}
                        >
                          <FileSpreadsheet size={17} />
                          Мұғалімге ҚМЖ (№ 130)
                        </button>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingBottom: "8px" }}>
                      {onOpenLabProtocol && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "8px 14px", fontSize: "0.85rem" }}
                          onClick={() => onOpenLabProtocol(activeModule.linked_lab_id)}
                        >
                          <FlaskConical size={15} />
                          3D Зертхана
                        </button>
                      )}
                      {onOpenLessonGame && (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: "8px 16px", fontSize: "0.85rem" }}
                          onClick={() => onOpenLessonGame(activeModule.id)}
                        >
                          <Gamepad2 size={16} />
                          Тақтада ойын ойнату
                        </button>
                      )}
                    </div>
                  </div>

                  {lessonViewMode === "slides" && PRESENTATIONS_BY_LESSON_ID[activeModule.id] ? (
                    <LessonSlideDeckPlayer
                      key={activeModule.id}
                      deck={PRESENTATIONS_BY_LESSON_ID[activeModule.id]}
                      onOpenLabProtocol={onOpenLabProtocol}
                    />
                  ) : lessonViewMode === "student" ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                      {Array.isArray(activeModule.objectives_kk) && (
                        <div style={{ padding: "14px 18px", backgroundColor: "var(--accent-primary-soft)", borderRadius: "12px", borderLeft: "4px solid var(--accent-primary)" }}>
                          <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--ink-primary)", marginBottom: "6px" }}>
                            Осы сабақта үйренесіз:
                          </div>
                          <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.92rem", color: "var(--ink-secondary)", display: "flex", flexDirection: "column", gap: "4px" }}>
                            {activeModule.objectives_kk.map((ob, i) => (
                              <li key={i}>{ob}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(activeModule.theory_blocks) ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                          {activeModule.theory_blocks.map((blk, i) => (
                            <section key={i}>
                              <h3 style={{ fontSize: "1.1rem", marginBottom: "6px" }}>
                                {i + 1}. {blk.heading_kk}
                              </h3>
                              <p style={{ fontSize: "0.96rem", lineHeight: 1.7 }}>{blk.body_kk}</p>
                            </section>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: "0.96rem", lineHeight: 1.7 }}>{activeModule.summary_kk}</p>
                      )}

                      {Array.isArray(activeModule.formulas) && activeModule.formulas.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: "1.05rem", marginBottom: "10px" }}>Негізгі формулалар мен теңдеулер</h3>
                          <div className="kv-grid">
                            {activeModule.formulas.map((fm, idx) => (
                              <div key={idx} className="kv-row">
                                <span className="kv-value">{fm.latex_or_text}</span>
                                <span className="kv-label">{fm.meaning_kk}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {activeModule.worked_example && (
                        <div style={{ padding: "18px 20px", backgroundColor: "var(--bg-input)", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                          <span className="tag-badge amber" style={{ marginBottom: "8px" }}>Есеп шығару үлгісі</span>
                          <p style={{ fontWeight: 700, color: "var(--ink-primary)", fontSize: "0.95rem" }}>
                            {activeModule.worked_example.problem_kk}
                          </p>
                          {activeModule.worked_example.given_kk && (
                            <div className="chem-mono" style={{ fontSize: "0.84rem", marginTop: "6px", color: "var(--ink-muted)" }}>
                              Берілгені: {activeModule.worked_example.given_kk}
                            </div>
                          )}
                          <ol style={{ margin: "10px 0", paddingLeft: "20px", color: "var(--ink-secondary)", fontSize: "0.91rem", lineHeight: 1.6 }}>
                            {(activeModule.worked_example.steps_kk || []).map((st, idx) => (
                              <li key={idx} style={{ marginBottom: "4px" }}>{st}</li>
                            ))}
                          </ol>
                          <div className="chem-mono" style={{ fontWeight: 700, color: "var(--accent-emerald)", fontSize: "0.92rem" }}>
                            Жауабы: {activeModule.worked_example.answer_kk}
                          </div>
                        </div>
                      )}

                      {/* Clean Footer Completion Bar */}
                      {onToggleCompleteLesson && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)" }}>
                          <span style={{ fontSize: "0.88rem", color: "var(--ink-muted)" }}>
                            Тақырыпты оқып болған соң прогресті белгілеңіз:
                          </span>
                          <button
                            type="button"
                            className={isCompleted ? "btn-secondary is-active" : "btn-primary"}
                            onClick={() => onToggleCompleteLesson(activeModule.id)}
                          >
                            <CheckCircle2 size={17} />
                            {isCompleted ? "Сабақ меңгерілді ✓" : "Сабақты аяқтадым (+50 XP)"}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Teacher Order №130 ҚМЖ Table */
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      <span className="tag-badge emerald" style={{ alignSelf: "flex-start" }}>
                        {activeModule.kmzh_plan.order_standard}
                      </span>
                      <div className="data-table-wrap">
                        <table className="sci-table">
                          <thead>
                            <tr>
                              <th>Сабақ кезеңі</th>
                              <th>Педагогтің әрекеті</th>
                              <th>Оқушының әрекеті</th>
                              <th>Бағалау</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeModule.kmzh_plan.stages.map((st, i) => (
                              <tr key={i}>
                                <td style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{st.phase_kk}</td>
                                <td>{st.teacher_action_kk}</td>
                                <td>{st.student_action_kk}</td>
                                <td className="chem-mono" style={{ fontSize: "0.8rem" }}>{st.assessment_kk}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div style={{ padding: "14px 18px", backgroundColor: "var(--bg-input)", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
                        <strong style={{ fontSize: "0.9rem" }}>Бағалау дескрипторлары (10 балл):</strong>
                        <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                          {activeModule.kmzh_plan.descriptors_kk.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </article>
          </div>
        </>
      )}

      {/* ========================================================================
          TAB 2: 160-QUESTION UNT & OLYMPIAD TRAINER
          ======================================================================== */}
      {activeTab === "unt_quiz" && (
        <div className="lab-workbench-grid">
          <div className="surface-panel" style={{ padding: "26px" }}>
            {currentQuestion ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <span className="tag-badge teal">Сұрақ {currentQIdx + 1} / {filteredQuiz.length}</span>
                    <span className="tag-badge amber">{currentQuestion.difficulty}</span>
                    <span className="tag-badge">{currentQuestion.category_kk}</span>
                  </div>
                  <span className="chem-mono" style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                    Дұрыс: {scoreStats.correct} / {scoreStats.answered}
                  </span>
                </div>

                <h2 style={{ fontSize: "1.22rem", lineHeight: 1.45 }}>{currentQuestion.question_kk}</h2>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {(currentQuestion.options || []).map((opt, idx) => {
                    const userPick = answersMap[currentQuestion.id];
                    const isAnswered = userPick !== undefined;
                    const isRight = idx === currentQuestion.correct_index;
                    const isChosen = userPick === idx;

                    let borderCol = "var(--border-strong)";
                    let bgCol = "var(--bg-input)";
                    if (isAnswered) {
                      if (isRight) {
                        borderCol = "var(--accent-emerald)";
                        bgCol = "var(--accent-emerald-soft)";
                      } else if (isChosen) {
                        borderCol = "var(--accent-coral)";
                        bgCol = "var(--accent-coral-soft)";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        className="btn-secondary"
                        style={{
                          justifyContent: "flex-start",
                          textAlign: "left",
                          padding: "13px 16px",
                          borderColor: borderCol,
                          backgroundColor: bgCol,
                        }}
                        onClick={() => setAnswersMap((prev) => ({ ...prev, [currentQuestion.id]: idx }))}
                      >
                        <strong className="chem-mono" style={{ marginRight: "10px", color: "var(--accent-primary)" }}>
                          {String.fromCharCode(65 + idx)}.
                        </strong>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {answersMap[currentQuestion.id] !== undefined && (
                  <div style={{ padding: "14px 16px", borderRadius: "10px", backgroundColor: "var(--bg-elevated)" }}>
                    <strong style={{ color: answersMap[currentQuestion.id] === currentQuestion.correct_index ? "var(--accent-emerald)" : "var(--accent-coral)" }}>
                      {answersMap[currentQuestion.id] === currentQuestion.correct_index
                        ? "Дұрыс жауап!"
                        : `Қате. Дұрыс жауап: ${String.fromCharCode(65 + currentQuestion.correct_index)}`}
                    </strong>
                    <p style={{ marginTop: "6px", fontSize: "0.9rem" }}>{currentQuestion.explanation_kk}</p>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", paddingTop: "6px" }}>
                  <button type="button" className="btn-secondary" disabled={currentQIdx <= 0} onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}>
                    ← Алдыңғы
                  </button>
                  <button type="button" className="btn-primary" disabled={currentQIdx >= filteredQuiz.length - 1} onClick={() => setCurrentQIdx((i) => Math.min(filteredQuiz.length - 1, i + 1))}>
                    Келесі сұрақ →
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <aside className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3 style={{ fontSize: "1.02rem" }}>Тақырып пен деңгей сүзгісі</h3>
            <select className="select-field" value={quizTopic} onChange={(e) => { setQuizTopic(e.target.value); setCurrentQIdx(0); }}>
              {quizTopics.map((tp) => (
                <option key={tp} value={tp}>{tp === "all" ? "Барлық бөлімдер" : tp}</option>
              ))}
            </select>

            <select className="select-field" value={quizDifficulty} onChange={(e) => { setQuizDifficulty(e.target.value); setCurrentQIdx(0); }}>
              <option value="all">Барлық деңгейлер</option>
              <option value="Базалық">Базалық (ҰБТ А бөлімі)</option>
              <option value="Орташа">Орташа (ҰБТ В бөлімі)</option>
              <option value="Күрделі (Олимпиада)">Күрделі (Олимпиада)</option>
            </select>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "5px", maxHeight: "320px", overflowY: "auto" }}>
              {filteredQuiz.map((q, idx) => {
                const ans = answersMap[q.id];
                const isDone = ans !== undefined;
                const isOk = ans === q.correct_index;
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`btn-ghost chem-mono ${idx === currentQIdx ? "is-active" : ""}`}
                    style={{
                      padding: "6px 0",
                      justifyContent: "center",
                      fontSize: "0.76rem",
                      border: `1px solid ${isDone ? (isOk ? "var(--accent-emerald)" : "var(--accent-coral)") : "var(--border-subtle)"}`,
                    }}
                    onClick={() => setCurrentQIdx(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================
          TAB 3: SCIENTIFIC REFERENCES
          ======================================================================== */}
      {activeTab === "sources" && (
        <section className="surface-panel">
          <h2 style={{ fontSize: "1.18rem", marginBottom: "10px" }}>
            Платформа деректері негізделген ғылыми еңбектер мен стандарттар
          </h2>
          <div className="data-table-wrap">
            <table className="sci-table">
              <thead>
                <tr>
                  <th>Код</th>
                  <th>Еңбек атауы</th>
                  <th>Авторлар / Ұйым</th>
                  <th>Басылым</th>
                  <th>Қолданылуы</th>
                </tr>
              </thead>
              <tbody>
                {literatureSources.map((src) => (
                  <tr key={src.id}>
                    <td className="chem-mono" style={{ fontWeight: 700, color: "var(--accent-primary)" }}>{src.id}</td>
                    <td style={{ fontWeight: 600 }}>{src.title}</td>
                    <td>{src.authors}</td>
                    <td className="chem-mono">{src.journal_or_publisher} ({src.year})</td>
                    <td style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{src.note_kk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
