import React, { useState } from "react";

const MYSTERY_SAMPLES = [
  {
    id: "tube_1",
    code: "Сынауық №1",
    formula: "CuSO4",
    cation: "Cu²⁺",
    anion: "SO₄²⁻",
    name_kk: "Мыс(II) сульфаты",
    initialAppearance_kk: "Көгілдір мөлдір ерітінді",
    tests: {
      NaOH: "Көк түсті іркілдек тұнба түзілді: Cu²⁺ + 2OH⁻ → Cu(OH)₂↓ (қыздырғанда қара CuO-ға айналады).",
      NH4OH: "Алдымен көкшіл тұнба, артық қосқанда қою көк-күлгін кешен [Cu(NH₃)₄]²⁺ ерітіндісі түзілді!",
      BaCl2: "Қышқылда ерімейтін ақ кристалдық тұнба түсті: Ba²⁺ + SO₄²⁻ → BaSO₄↓.",
      AgNO3: "Айтарлықтай тұнба жоқ (тек жоғары концентрацияда әлсіз лайлану).",
      HCl: "Өзгеріс байқалмайды, газ бөлінбейді.",
      KSCN: "Қара-қоңыр тұнба Cu(SCN)₂ түзіледі.",
      KI: "Қоңыр йод (I₂) бөлініп, ақшыл CuI↓ тұнбасы түзіледі.",
      Flame: "Бунзен жалынын изумруд көк-жасыл (510–515 нм) түске бояйды!",
    },
  },
  {
    id: "tube_2",
    code: "Сынауық №2",
    formula: "FeCl3",
    cation: "Fe³⁺",
    anion: "Cl⁻",
    name_kk: "Темір(III) хлориді",
    initialAppearance_kk: "Сары-қоңыр мөлдір ерітінді",
    tests: {
      NaOH: "Тат тәрізді қызыл-қоңыр тұнба түзілді: Fe³⁺ + 3OH⁻ → Fe(OH)₃↓.",
      NH4OH: "Қызыл-қоңыр Fe(OH)₃↓ тұнбасы түзіледі (артық аммиакта ерімейді).",
      BaCl2: "Ешқандай өзгеріс байқалмайды.",
      AgNO3: "HNO₃-те ерімейтін ақ сүзбе тәрізді тұнба түсті: Ag⁺ + Cl⁻ → AgCl↓.",
      HCl: "Ешқандай газ немесе тұнба жоқ.",
      KSCN: "Ерітінді лезде қан-қызыл түске боялды: Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺ (Fe³⁺ сапалық реакциясы!).",
      KI: "Тотығу-тотықсыздану: 2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂ (қоңыр түс).",
      Flame: "Арнайы сипатты жалын түсі жоқ (ұшқынды алтын реңк).",
    },
  },
  {
    id: "tube_3",
    code: "Сынауық №3",
    formula: "Na2CO3",
    cation: "Na⁺",
    anion: "CO₃²⁻",
    name_kk: "Натрий карбонаты",
    initialAppearance_kk: "Түссіз мөлдір ерітінді (сілтілік орта, pH > 10)",
    tests: {
      NaOH: "Ешқандай өзгеріс байқалмайды.",
      NH4OH: "Ешқандай тұнба түзілмейді.",
      BaCl2: "Қышқылда көпіршіп еритін ақ тұнба түсті: Ba²⁺ + CO₃²⁻ → BaCO₃↓.",
      AgNO3: "Ақшыл-сары Ag₂CO₃↓ тұнбасы түзіледі (HNO₃-те ериді).",
      HCl: "Қарқынды түссіз, иіссіз газ көпіршіктері бөлінді: CO₃²⁻ + 2H⁺ → CO₂↑ + H₂O (әк суын лайлайды!).",
      KSCN: "Өзгеріс жоқ.",
      KI: "Өзгеріс жоқ.",
      Flame: "Жалынды өте ашық алтын-сары түске (589.0 / 589.6 нм Na D-дублеті) бояйды!",
    },
  },
  {
    id: "tube_4",
    code: "Сынауық №4",
    formula: "Pb(NO3)2",
    cation: "Pb²⁺",
    anion: "NO₃⁻",
    name_kk: "Қорғасын(II) нитраты",
    initialAppearance_kk: "Түссіз мөлдір ауыр ерітінді",
    tests: {
      NaOH: "Ақ амфотерлі Pb(OH)₂↓ тұнбасы түзіліп, NaOH артық мөлшерінде [Pb(OH)₄]²⁻ түзіп ериді!",
      NH4OH: "Ақ Pb(OH)₂↓ тұнбасы түзіледі (аммиакта ерімейді).",
      BaCl2: "Ақ кристалдық PbCl₂↓ тұнбасы түседі (ыстық суда ериді).",
      AgNO3: "Өзгеріс жоқ.",
      HCl: "Суықта ақ PbCl₂↓ тұнбасы түзіледі, қайнатқанда қайта ериді.",
      KSCN: "Ақ Pb(SCN)₂ тұнбасы.",
      KI: "«Алтын жаңбыр» — жарқыраған ашық сары PbI₂↓ кристалдары түсті: Pb²⁺ + 2I⁻ → PbI₂↓!",
      Flame: "Бозғылт көкшіл-сұр жалын реңкі.",
    },
  },
  {
    id: "tube_5",
    code: "Сынауық №5",
    formula: "BaCl2",
    cation: "Ba²⁺",
    anion: "Cl⁻",
    name_kk: "Барий хлориді",
    initialAppearance_kk: "Түссіз мөлдір бейтарап ерітінді",
    tests: {
      NaOH: "Сұйытылған ерітіндіде тұнба жоқ (Ba(OH)₂ суда ериді).",
      NH4OH: "Тұнба түзілмейді.",
      BaCl2: "Өздік ион — өзгеріс жоқ.",
      AgNO3: "Ақ сүзбе тәрізді AgCl↓ тұнбасы түзілді (NH₄OH-та ериді, HNO₃-те ерімейді).",
      HCl: "Өзгеріс жоқ.",
      KSCN: "Өзгеріс жоқ.",
      KI: "Өзгеріс жоқ.",
      Flame: "Бунзен жалынын сары-жасыл (алма түстес, 553.5 нм Ba) түске бояйды!",
    },
  },
  {
    id: "tube_6",
    code: "Сынауық №6",
    formula: "KI",
    cation: "K⁺",
    anion: "I⁻",
    name_kk: "Калий йодиді",
    initialAppearance_kk: "Түссіз мөлдір ерітінді",
    tests: {
      NaOH: "Өзгеріс жоқ.",
      NH4OH: "Өзгеріс жоқ.",
      BaCl2: "Тұнба жоқ (BaI₂ суда жақсы ериді).",
      AgNO3: "Сары түсті тұнба түзілді: Ag⁺ + I⁻ → AgI↓ (HNO₃-те де, NH₄OH-та да ерімейді!).",
      HCl: "Тұнба да, газ да жоқ.",
      KSCN: "Өзгеріс жоқ.",
      KI: "Өздік ион — өзгеріс жоқ.",
      Flame: "Кобальт әйнегі арқылы қарағанда күлгін-лаванда (766.5 / 404.4 нм K⁺) жалыны көрінеді!",
    },
  },
];

const CATION_CHOICES = ["Cu²⁺", "Fe³⁺", "Na⁺", "Pb²⁺", "Ba²⁺", "K⁺", "Ag⁺", "Zn²⁺"];
const ANION_CHOICES = ["SO₄²⁻", "Cl⁻", "CO₃²⁻", "NO₃⁻", "I⁻", "PO₄³⁻"];
const PROBE_REAGENTS = [
  { id: "NaOH", label: "+ NaOH (сілті)" },
  { id: "NH4OH", label: "+ NH₃·H₂O" },
  { id: "HCl", label: "+ HCl (қышқыл)" },
  { id: "BaCl2", label: "+ BaCl₂" },
  { id: "AgNO3", label: "+ AgNO₃" },
  { id: "KSCN", label: "+ KSCN" },
  { id: "KI", label: "+ KI" },
  { id: "Flame", label: "Жалын түсін сынау" },
];

export default function QualitativeDetectivePanel() {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [log, setLog] = useState([]);
  const [guessCation, setGuessCation] = useState(CATION_CHOICES[0]);
  const [guessAnion, setGuessAnion] = useState(ANION_CHOICES[0]);
  const [verdict, setVerdict] = useState(null);

  const sample = MYSTERY_SAMPLES[sampleIdx];

  const runProbe = (probe) => {
    const obs = sample.tests[probe.id];
    setLog((prev) => [{ probe: probe.label, obs }, ...prev.filter((x) => x.probe !== probe.label)]);
  };

  const checkAnswer = () => {
    const ok = guessCation === sample.cation && guessAnion === sample.anion;
    setVerdict({
      ok,
      message: ok
        ? `Дәл таптыңыз! ${sample.code} ішіндегі зат — ${sample.name_kk} (${sample.formula}).`
        : `Қайта тексеріңіз: катион мен анионның сапалық тұнба/жалын белгілерін салыстырыңыз.`,
    });
  };

  return (
    <section className="surface-panel" style={{ marginTop: "18px" }} aria-label="Олимпиадалық эксперименттік тур — Белгісіз ерітіндіні табу">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ fontSize: "1.14rem" }}>
            Олимпиадалық практикум: Нөмірленген сынауықтағы белгісіз тұзды анықтау
          </h3>
          <p style={{ fontSize: "0.85rem", marginTop: "3px" }}>
            Сапалық реагенттерді қосып, тұнба/газ/жалын белгілері бойынша катион мен анионды табыңыз.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {MYSTERY_SAMPLES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`btn-secondary ${idx === sampleIdx ? "is-active" : ""}`}
              style={{ padding: "6px 10px", fontSize: "0.8rem" }}
              onClick={() => {
                setSampleIdx(idx);
                setLog([]);
                setVerdict(null);
              }}
            >
              {s.code}
            </button>
          ))}
        </div>
      </div>

      <hr className="panel-divider" />

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.3fr) minmax(280px, 1fr)", gap: "16px" }}>
        <div>
          <div style={{ fontSize: "0.88rem", marginBottom: "10px" }}>
            <strong>Бастапқы сипаты ({sample.code}):</strong> {sample.initialAppearance_kk}
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px" }}>
            {PROBE_REAGENTS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                className="btn-secondary chem-mono"
                style={{ padding: "6px 11px", fontSize: "0.8rem" }}
                onClick={() => runProbe(pr)}
              >
                {pr.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {log.length === 0 ? (
              <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                Жоғарыдағы реагенттердің бірін басып сапалық сынама жүргізіңіз...
              </p>
            ) : (
              log.map((entry, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "8px 11px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                    fontSize: "0.85rem",
                  }}
                >
                  <strong className="chem-mono" style={{ color: "var(--accent-primary)" }}>
                    [{entry.probe}]:
                  </strong>{" "}
                  <span>{entry.obs}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderLeft: "1px solid var(--border-subtle)", paddingLeft: "16px" }}>
          <h4 style={{ fontSize: "0.96rem" }}>Қорытынды жауабыңызды тексеру</h4>
          <div>
            <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Катион таңдаңыз</label>
            <select
              className="select-field chem-mono"
              value={guessCation}
              onChange={(e) => setGuessCation(e.target.value)}
            >
              {CATION_CHOICES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Анион таңдаңыз</label>
            <select
              className="select-field chem-mono"
              value={guessAnion}
              onChange={(e) => setGuessAnion(e.target.value)}
            >
              {ANION_CHOICES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn-primary" onClick={checkAnswer}>
            Формуланы тексеру
          </button>

          {verdict && (
            <div
              style={{
                padding: "10px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: verdict.ok ? "var(--accent-emerald-soft)" : "var(--accent-coral-soft)",
                border: `1px solid ${verdict.ok ? "var(--accent-emerald)" : "var(--accent-coral)"}`,
                fontSize: "0.85rem",
                color: "var(--ink-primary)",
              }}
            >
              {verdict.message}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
