import React, { useMemo, useState } from "react";
import LabRoom3DStage from "../components/three/LabRoom3DStage.jsx";
import LottieBadge from "../components/common/LottieBadge.jsx";
import QualitativeDetectivePanel from "../components/lab/QualitativeDetectivePanel.jsx";

const FLAME_IONS = [
  { id: "Li", ion: "Li⁺ (Литий хлориді)", nm: "670.8 нм", hex: "#ff2a55", label_kk: "Қанық таңқурай-қызыл" },
  { id: "Na", ion: "Na⁺ (Натрий хлориді)", nm: "589.0 / 589.6 нм", hex: "#ffb703", label_kk: "Интенсивті алтын-сары (D-дублет)" },
  { id: "K", ion: "K⁺ (Калий нитраты)", nm: "766.5 / 404.4 нм", hex: "#b565f7", label_kk: "Күлгін-лаванда" },
  { id: "Ca", ion: "Ca²⁺ (Кальций хлориді)", nm: "622.0 нм", hex: "#fb5607", label_kk: "Кірпіш-қызғылт сары" },
  { id: "Sr", ion: "Sr²⁺ (Стронций нитраты)", nm: "606.0 / 460.7 нм", hex: "#e6194b", label_kk: "Алқызыл-кармин" },
  { id: "Ba", ion: "Ba²⁺ (Барий хлориді)", nm: "553.5 нм", hex: "#70e000", label_kk: "Сары-жасыл (алма түстес)" },
  { id: "Cu", ion: "Cu²⁺ (Мыс(II) сульфаты)", nm: "510.6 / 515.3 нм", hex: "#00d492", label_kk: "Изумруд көк-жасыл" },
];

export default function VirtualLabRoomPage({
  reagents = [],
  reactionsDb = [],
  resolveMixture,
  guidedExperiments = [],
  titrationSystems = [],
  computeTitration,
  galvanicCells = [],
  computeNernst,
  initialProtocolId = "",
  initialStation = "overview",
}) {
  const [activeStation, setActiveStation] = useState(initialStation || "overview");
  const [workbenchTab, setWorkbenchTab] = useState(initialProtocolId ? "guided" : "mixer"); // "mixer" | "titration" | "flame_electro" | "guided"
  const [showHotspots, setShowHotspots] = useState(true);

  // 1. Free Reagent Mixer State
  const [selectedReagents, setSelectedReagents] = useState(["CuSO4", "NaOH"]);
  const [heatEnabled, setHeatEnabled] = useState(false);
  const [lastReaction, setLastReaction] = useState(null);

  // 2. Acid-Base Titration State
  const [titrationSysId, setTitrationSysId] = useState(titrationSystems[0]?.id || "");
  const [addedTitrantMl, setAddedTitrantMl] = useState(0);
  const [analyteMolarity, setAnalyteMolarity] = useState(0.1);
  const [titrantMolarity, setTitrantMolarity] = useState(0.1);

  // 3. Flame & Electrochemistry State
  const [activeFlameIon, setActiveFlameIon] = useState(FLAME_IONS[6]); // Cu2+
  const [activeCellId, setActiveCellId] = useState(galvanicCells[0]?.id || "");
  const [concAnode, setConcAnode] = useState(1.0);
  const [concCathode, setConcCathode] = useState(1.0);

  // 4. Guided Protocol State
  const [selectedExpId, setSelectedExpId] = useState(initialProtocolId || guidedExperiments[0]?.id || "");
  const [expStepIdx, setExpStepIdx] = useState(0);
  const [journalLog, setJournalLog] = useState([]);

  // Compute Titration Curve & Live Meniscus State
  const titrationData = useMemo(() => {
    if (!computeTitration || !titrationSysId) return null;
    return computeTitration(titrationSysId, 25.0, analyteMolarity, titrantMolarity);
  }, [computeTitration, titrationSysId, analyteMolarity, titrantMolarity]);

  const currentTitrationPoint = useMemo(() => {
    if (!titrationData?.points?.length) return { ph: 1.3, color_hex: "#e2e8f0" };
    let best = titrationData.points[0];
    for (const pt of titrationData.points) {
      if (Math.abs(pt.volMl - addedTitrantMl) < Math.abs(best.volMl - addedTitrantMl)) {
        best = pt;
      }
    }
    return best;
  }, [titrationData, addedTitrantMl]);

  // Compute Nernst Galvanic Potential
  const nernstResult = useMemo(() => {
    if (!computeNernst || !activeCellId) return null;
    return computeNernst(activeCellId, concAnode, concCathode, 298.15);
  }, [computeNernst, activeCellId, concAnode, concCathode]);

  const activeExperiment = useMemo(
    () => guidedExperiments.find((x) => x.id === selectedExpId) || guidedExperiments[0],
    [guidedExperiments, selectedExpId]
  );

  // Unified 3D Visual State fed into LabRoom3DStage
  const labVisualState = useMemo(() => {
    const state = {
      reactionColor: lastReaction?.visuals?.final_color || "#10b981",
      precipitate: lastReaction?.visuals?.precipitate || { present: false },
      gas: lastReaction?.visuals?.gas || { present: false },
      titrationColor: currentTitrationPoint.color_hex || "#f472b6",
      buretteRemainingRatio: Math.max(0.08, 1 - addedTitrantMl / 50.0),
      flameColor: activeFlameIon?.hex || "#38bdf8",
    };
    if (workbenchTab === "guided" && activeExperiment?.steps?.[expStepIdx]?.visual_state) {
      Object.assign(state, activeExperiment.steps[expStepIdx].visual_state);
    }
    return state;
  }, [lastReaction, currentTitrationPoint, addedTitrantMl, activeFlameIon, workbenchTab, activeExperiment, expStepIdx]);

  const handleToggleReagent = (id) => {
    setSelectedReagents((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleExecuteReaction = () => {
    if (!resolveMixture || selectedReagents.length < 2) return;
    const res = resolveMixture(selectedReagents, { heated: heatEnabled });
    setLastReaction(res);
    setActiveStation(res.recommended_station || "Station_FumeHood");
    setJournalLog((prev) => [
      {
        time: new Date().toLocaleTimeString("kk-KZ", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        title: res.title_kk,
        eq: res.equation_molecular,
      },
      ...prev.slice(0, 9),
    ]);
  };

  const handleSelectQuickReaction = (rxn) => {
    setSelectedReagents(rxn.reactants.slice(0, 3));
    setLastReaction(rxn);
    setActiveStation(rxn.recommended_station || "Station_FumeHood");
  };

  const handleStepExperiment = (nextIdx) => {
    if (!activeExperiment?.steps) return;
    const clamped = Math.max(0, Math.min(activeExperiment.steps.length - 1, nextIdx));
    setExpStepIdx(clamped);
    const stepObj = activeExperiment.steps[clamped];
    if (stepObj?.station_id) {
      setActiveStation(stepObj.station_id);
    }
  };

  return (
    <div>
      <header className="section-mast">
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <LottieBadge src="/lottie/titration_drop.json" size={44} />
          <div>
            <h1>3D Виртуалды Химия Зертханасы</h1>
            <p>
              Blender 4.0 арқылы жасалған шынайы 3D зертхана кабинеті: тартпа шкаф, 50 мл титрлеу бюреткасы, Бунзен жанарғысы, 0.0001 г таразы және 130+ теңестірілген реакция.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn-secondary ${showHotspots ? "is-active" : ""}`}
            onClick={() => setShowHotspots((v) => !v)}
          >
            {showHotspots ? "3D жазуларды жасыру" : "3D жазуларды көрсету"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setActiveStation("overview")}
          >
            Камераны бастапқы күйге қайтару
          </button>
        </div>
      </header>

      <div className="lab-workbench-grid">
        {/* Left Column: Live 3D Laboratory Room + Active Reaction Readout */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <LabRoom3DStage
            activeStation={activeStation}
            onSelectStation={setActiveStation}
            labVisualState={labVisualState}
            showLabels={showHotspots}
          />

          {/* Live Analytical Observation & Balanced Equations Panel */}
          {lastReaction && (
            <section className="surface-panel" aria-label="Жүргізілген реакция нәтижесі">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "1.12rem" }}>{lastReaction.title_kk}</h3>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <span className="tag-badge teal">{lastReaction.category_kk}</span>
                  {lastReaction.thermodynamics && (
                    <span className={`tag-badge ${lastReaction.thermodynamics.is_exothermic ? "coral" : "amber"}`}>
                      ΔH° = {lastReaction.thermodynamics.delta_h_kj} кДж/моль
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "12px" }}>
                <div className="chem-mono" style={{ padding: "9px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.88rem" }}>
                  <strong>Молекулалық:</strong> {lastReaction.equation_molecular}
                </div>
                {lastReaction.equation_ionic_full && (
                  <div className="chem-mono" style={{ padding: "8px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.84rem" }}>
                    <strong>Толық иондық:</strong> {lastReaction.equation_ionic_full}
                  </div>
                )}
                {lastReaction.equation_ionic_net && (
                  <div className="chem-mono" style={{ padding: "8px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.84rem", color: "var(--accent-primary)" }}>
                    <strong>Қысқартылған иондық:</strong> {lastReaction.equation_ionic_net}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
                {lastReaction.visuals?.precipitate?.present && (
                  <span className="tag-badge amber">
                    Тұнба ↓: {lastReaction.visuals.precipitate.formula} ({lastReaction.visuals.precipitate.morphology_kk || lastReaction.visuals.precipitate.name_kk})
                  </span>
                )}
                {lastReaction.visuals?.gas?.present && (
                  <span className="tag-badge teal">
                    Газ ↑: {lastReaction.visuals.gas.formula} ({lastReaction.visuals.gas.name_kk})
                  </span>
                )}
                {lastReaction.thermodynamics?.delta_g_kj != null && (
                  <span className="tag-badge chem-mono">
                    ΔG° = {lastReaction.thermodynamics.delta_g_kj} кДж/моль
                  </span>
                )}
              </div>

              <p style={{ marginTop: "10px", fontSize: "0.9rem" }}>{lastReaction.observation_kk}</p>
              {lastReaction.mechanism_kk && (
                <p style={{ marginTop: "6px", fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                  Механизм: {lastReaction.mechanism_kk}
                </p>
              )}
            </section>
          )}
        </div>

        {/* Right Column: Step-by-Step Control Console */}
        <aside className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="underline-tabs" role="tablist" aria-label="Зертханалық жұмыс режимдері" style={{ gap: "16px" }}>
            {[
              { id: "mixer", label: "Реактивтер", station: "Station_FumeHood" },
              { id: "titration", label: "Титрлеу (pH)", station: "Station_Titration" },
              { id: "flame_electro", label: "Жалын & Ток", station: "Station_FlameBunsen" },
              { id: "guided", label: "14 Хаттама", station: "Station_FumeHood" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={workbenchTab === m.id}
                className={`underline-tab ${workbenchTab === m.id ? "is-active" : ""}`}
                style={{ fontSize: "0.86rem" }}
                onClick={() => {
                  setWorkbenchTab(m.id);
                  setActiveStation(m.station);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <hr className="panel-divider" style={{ margin: "2px 0" }} />

          {/* TAB 1: Free Reagent Combiner */}
          {workbenchTab === "mixer" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <h3 style={{ fontSize: "1.02rem" }}>1-қадам. Сөреден 2 немесе 3 реактив таңдаңыз</h3>
                <p style={{ fontSize: "0.82rem", marginTop: "2px" }}>
                  Таңдалғандары:{" "}
                  <span className="chem-mono" style={{ color: "var(--accent-primary)", fontWeight: 600 }}>
                    {selectedReagents.join(" + ") || "таңдалмаған"}
                  </span>
                </p>
              </div>

              <div
                style={{
                  maxHeight: "250px",
                  overflowY: "auto",
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "6px",
                  paddingRight: "4px",
                }}
              >
                {reagents.map((rg) => {
                  const isPicked = selectedReagents.includes(rg.id);
                  return (
                    <button
                      key={rg.id}
                      type="button"
                      className={`btn-secondary ${isPicked ? "is-active" : ""}`}
                      style={{ justifyContent: "space-between", padding: "7px 9px", fontSize: "0.8rem", textAlign: "left" }}
                      onClick={() => handleToggleReagent(rg.id)}
                    >
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {rg.name_kk}
                      </span>
                      <span className="chem-mono" style={{ fontWeight: 700, marginLeft: "4px" }}>
                        {rg.formula}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={heatEnabled}
                    onChange={(e) => setHeatEnabled(e.target.checked)}
                  />
                  Қыздыру (Δ, 85–100 °C)
                </label>

                <button
                  type="button"
                  className="btn-primary"
                  disabled={selectedReagents.length < 2}
                  onClick={handleExecuteReaction}
                >
                  Реакцияны жүргізу
                </button>
              </div>

              <hr className="panel-divider" style={{ margin: "4px 0" }} />

              <div>
                <h4 style={{ fontSize: "0.9rem", marginBottom: "6px" }}>
                  Сапалық талдаудың классикалық реакциялары ({reactionsDb.length} дерекқордан)
                </h4>
                <div style={{ maxHeight: "195px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "5px" }}>
                  {reactionsDb.slice(0, 24).map((rxn) => (
                    <button
                      key={rxn.id}
                      type="button"
                      className="btn-ghost"
                      style={{ justifyContent: "space-between", textAlign: "left", border: "1px solid var(--border-subtle)" }}
                      onClick={() => handleSelectQuickReaction(rxn)}
                    >
                      <span style={{ fontSize: "0.82rem" }}>{rxn.title_kk}</span>
                      <span className="chem-mono" style={{ fontSize: "0.75rem", color: "var(--accent-primary)" }}>
                        {rxn.reactants.join("+")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Acid-Base Titration Simulator + Live pH S-Curve */}
          {workbenchTab === "titration" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <h3 style={{ fontSize: "1.02rem" }}>Қышқыл-сілтілік титрлеу бюреткасы (25.0 мл аналит)</h3>
                <p style={{ fontSize: "0.82rem", marginTop: "2px" }}>
                  3D бюретка шүмегін ашып титрант тамшылатыңыз және эквиваленттік pH секірісін бақылаңыз.
                </p>
              </div>

              <select
                className="select-field"
                value={titrationSysId}
                onChange={(e) => {
                  setTitrationSysId(e.target.value);
                  setAddedTitrantMl(0);
                  setActiveStation("Station_Titration");
                }}
                aria-label="Титрлеу жүйесі"
              >
                {titrationSystems.map((sys) => (
                  <option key={sys.id} value={sys.id}>
                    {sys.title_kk || `${sys.analyte_formula} + ${sys.titrant_formula}`}
                  </option>
                ))}
              </select>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Аналит C(M)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.02"
                    max="1.0"
                    className="input-field chem-mono"
                    value={analyteMolarity}
                    onChange={(e) => setAnalyteMolarity(Math.max(0.01, Number(e.target.value)))}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Титрант C(M)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.02"
                    max="1.0"
                    className="input-field chem-mono"
                    value={titrantMolarity}
                    onChange={(e) => setTitrantMolarity(Math.max(0.01, Number(e.target.value)))}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="tag-badge teal chem-mono" style={{ fontSize: "0.9rem" }}>
                  V = {addedTitrantMl.toFixed(1)} мл
                </span>
                <span className="tag-badge amber chem-mono" style={{ fontSize: "0.9rem" }}>
                  pH = {currentTitrationPoint.ph?.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="50"
                step="0.2"
                className="range-slider"
                value={addedTitrantMl}
                onChange={(e) => setAddedTitrantMl(Number(e.target.value))}
                aria-label="Қосылған титрант көлемі (мл)"
              />

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {[0.2, 1.0, 5.0].map((dv) => (
                  <button
                    key={dv}
                    type="button"
                    className="btn-secondary chem-mono"
                    style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                    onClick={() => setAddedTitrantMl((v) => Math.min(50, Number((v + dv).toFixed(2))))}
                  >
                    +{dv} мл
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: "0.8rem" }}
                  onClick={() => setAddedTitrantMl(0)}
                >
                  Қайта толтыру (0 мл)
                </button>
              </div>

              {titrationData && (
                <TitrationCurveSVG
                  points={titrationData.points || []}
                  currentVol={addedTitrantMl}
                  eqVol={titrationData.equivalenceVolMl}
                  eqPh={titrationData.equivalencePh}
                />
              )}
            </div>
          )}

          {/* TAB 3: Bunsen Flame Test & Galvanic Cell Nernst Simulator */}
          {workbenchTab === "flame_electro" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>
                  Бунзен жанарғысындағы катиондардың жалындық сыны
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  {FLAME_IONS.map((ion) => (
                    <button
                      key={ion.id}
                      type="button"
                      className={`btn-secondary ${activeFlameIon.id === ion.id ? "is-active" : ""}`}
                      style={{ justifyContent: "flex-start", padding: "7px 9px", fontSize: "0.8rem" }}
                      onClick={() => {
                        setActiveFlameIon(ion);
                        setActiveStation("Station_FlameBunsen");
                      }}
                    >
                      <span
                        style={{
                          width: "11px",
                          height: "11px",
                          borderRadius: "3px",
                          backgroundColor: ion.hex,
                          flexShrink: 0,
                        }}
                      />
                      <span>{ion.ion}</span>
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: "8px", fontSize: "0.83rem", color: "var(--ink-secondary)" }}>
                  Спектрлік сызық: <span className="chem-mono">{activeFlameIon.nm}</span> — {activeFlameIon.label_kk}
                </div>
              </div>

              <hr className="panel-divider" style={{ margin: "2px 0" }} />

              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>
                  Гальваникалық элемент және Нернст ЭҚК калькуляторы
                </h3>
                <select
                  className="select-field"
                  value={activeCellId}
                  onChange={(e) => {
                    setActiveCellId(e.target.value);
                    setActiveStation("Station_Electrochem");
                  }}
                  aria-label="Гальваникалық ұяшық"
                >
                  {galvanicCells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title_kk || `${c.anode_symbol} | ${c.cathode_symbol} (E° = ${c.e0_cell} В)`}
                    </option>
                  ))}
                </select>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
                  <div>
                    <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>[Анод ионы], М</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.001"
                      max="5"
                      className="input-field chem-mono"
                      value={concAnode}
                      onChange={(e) => setConcAnode(Math.max(0.0001, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>[Катод ионы], М</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.001"
                      max="5"
                      className="input-field chem-mono"
                      value={concCathode}
                      onChange={(e) => setConcCathode(Math.max(0.0001, Number(e.target.value)))}
                    />
                  </div>
                </div>

                {nernstResult && (
                  <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
                    <div className="chem-mono" style={{ fontSize: "1rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                      E(Нернст) = {Number(nernstResult.emf_volts ?? nernstResult.e_cell ?? 1.1).toFixed(4)} В
                    </div>
                    <div className="chem-mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: "3px" }}>
                      {nernstResult.overall_equation}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: 14 Step-by-Step School Lab Protocols */}
          {workbenchTab === "guided" && activeExperiment && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <select
                className="select-field"
                value={activeExperiment.id}
                onChange={(e) => {
                  setSelectedExpId(e.target.value);
                  setExpStepIdx(0);
                }}
                aria-label="Зертханалық жұмыс хаттамасы"
              >
                {guidedExperiments.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.grade_level ? `${exp.grade_level} · ` : ""}
                    {exp.title_kk}
                  </option>
                ))}
              </select>

              <div style={{ fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
                <strong>Мақсаты:</strong> {activeExperiment.objective_kk}
              </div>

              {activeExperiment.steps?.[expStepIdx] && (
                <div style={{ padding: "12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent-primary)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <span className="tag-badge teal">
                      Қадам {expStepIdx + 1} / {activeExperiment.steps.length}
                    </span>
                    <span className="chem-mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      {activeExperiment.steps[expStepIdx].station_id}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.94rem", marginTop: "6px" }}>
                    {activeExperiment.steps[expStepIdx].title_kk}
                  </div>
                  <p style={{ fontSize: "0.86rem", marginTop: "4px" }}>
                    {activeExperiment.steps[expStepIdx].instruction_kk}
                  </p>
                  {activeExperiment.steps[expStepIdx].safety_tip_kk && (
                    <p style={{ fontSize: "0.79rem", color: "var(--accent-amber)", marginTop: "6px" }}>
                      Қауіпсіздік: {activeExperiment.steps[expStepIdx].safety_tip_kk}
                    </p>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={expStepIdx <= 0}
                  onClick={() => handleStepExperiment(expStepIdx - 1)}
                >
                  Алдыңғы қадам
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={expStepIdx >= (activeExperiment.steps?.length || 1) - 1}
                  onClick={() => handleStepExperiment(expStepIdx + 1)}
                >
                  Келесі қадамды орындау
                </button>
              </div>

              {activeExperiment.conclusion_kk && (
                <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  <strong>Қорытынды:</strong> {activeExperiment.conclusion_kk}
                </div>
              )}
            </div>
          )}

          {/* Student Lab Session Log */}
          {journalLog.length > 0 && (
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
              <div style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px" }}>
                Зертханалық журнал жазбалары ({journalLog.length})
              </div>
              {journalLog.slice(0, 3).map((item, idx) => (
                <div key={idx} style={{ fontSize: "0.77rem", color: "var(--ink-muted)", marginBottom: "4px" }}>
                  [{item.time}] {item.title}: <span className="chem-mono">{item.eq}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <QualitativeDetectivePanel />
    </div>
  );
}

function TitrationCurveSVG({ points, currentVol, eqVol, eqPh }) {
  const w = 360;
  const h = 175;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;

  const toX = (v) => padL + (Math.min(50, Math.max(0, v)) / 50) * (w - padL - padR);
  const toY = (ph) => padT + (1 - Math.min(14, Math.max(0, ph)) / 14) * (h - padT - padB);

  const revealed = points.filter((p) => p.volMl <= currentVol + 0.25);
  const fullPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.volMl).toFixed(1)} ${toY(p.ph).toFixed(1)}`)
    .join(" ");
  const activePath = revealed
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.volMl).toFixed(1)} ${toY(p.ph).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      role="img"
      aria-labelledby="tit-curve-title tit-curve-desc"
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <title id="tit-curve-title">Титрлеудің pH – көлем (мл) қисығы</title>
      <desc id="tit-curve-desc">Қосылған титрант көлеміне тәуелді ерітінді pH мәнінің өзгеруі.</desc>
      <rect x="0" y="0" width={w} height={h} rx="6" fill="var(--diag-paper)" stroke="var(--diag-rule)" />
      <line x1={padL} y1={toY(7)} x2={w - padR} y2={toY(7)} stroke="var(--diag-rule)" strokeDasharray="4,3" />
      {eqVol && (
        <line x1={toX(eqVol)} y1={padT} x2={toX(eqVol)} y2={h - padB} stroke="var(--diag-accent)" strokeDasharray="3,3" />
      )}
      {fullPath && <path d={fullPath} fill="none" stroke="var(--diag-rule)" strokeWidth="1.5" />}
      {activePath && <path d={activePath} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />}
      <text x="8" y={toY(13)} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">14</text>
      <text x="12" y={toY(7) + 3} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">7</text>
      <text x="12" y={toY(1)} fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">0</text>
      <text x={w / 2} y={h - 6} textAnchor="middle" fill="var(--diag-muted)" fontSize="10" fontFamily="var(--font-mono)">
        V(титрант), 0 → 50 мл {eqVol ? `| V_экв = ${Number(eqVol).toFixed(1)} мл (pH ${Number(eqPh || 7).toFixed(1)})` : ""}
      </text>
    </svg>
  );
}
