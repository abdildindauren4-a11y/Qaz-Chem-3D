import React, { useMemo, useState } from "react";
import {
  calculateMolarMass,
  balanceChemicalEquation,
  solveSolutionChemistry,
  solveGasState,
  REAL_GAS_CONSTANTS,
} from "../engines/chemistryCalculators.js";
import ScientificDiagramsGallery from "../components/diagrams/ScientificDiagrams.jsx";

function getSolubilityBadgeClass(status) {
  if (status === "Е") return "emerald";
  if (status === "АЕ") return "amber";
  if (status === "ЕР") return "coral";
  return "teal";
}

export default function ReferenceAndCalculatorsPage({
  elementsBySymbol = {},
  solubilityTable = null,
  electrochemSeries = [],
  indicators = [],
}) {
  const [subTab, setSubTab] = useState("calculators"); // "calculators" | "solubility" | "electrochem" | "diagrams"

  // Calculator 1: Molar Mass
  const [formulaInput, setFormulaInput] = useState("CuSO4*5H2O");
  // Calculator 2: Equation Balancer
  const [eqInput, setEqInput] = useState("KMnO4 + HCl = KCl + MnCl2 + Cl2 + H2O");
  // Calculator 3: Solution Molarity & pH
  const [solMassG, setSolMassG] = useState(4.0);
  const [solMolarMass, setSolMolarMass] = useState(40.0);
  const [solVolumeMl, setSolVolumeMl] = useState(250);
  const [solAcidMode, setSolAcidMode] = useState("strong_base");
  const [solPka, setSolPka] = useState(4.76);
  // Calculator 4: Gas State
  const [gasMoles, setGasMoles] = useState(1.0);
  const [gasVolL, setGasVolL] = useState(2.5);
  const [gasTempK, setGasTempK] = useState(298.15);
  const [gasSpecies, setGasSpecies] = useState("CO2");

  // Solubility cell inspector
  const [pickedCellKey, setPickedCellKey] = useState(null);

  const molarResult = useMemo(() => {
    try {
      return { ok: true, data: calculateMolarMass(formulaInput, elementsBySymbol) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, [formulaInput, elementsBySymbol]);

  const balanceResult = useMemo(() => {
    try {
      return { ok: true, data: balanceChemicalEquation(eqInput, elementsBySymbol) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, [eqInput, elementsBySymbol]);

  const solutionResult = useMemo(
    () =>
      solveSolutionChemistry({
        molarMass: solMolarMass,
        massGrams: solMassG,
        volumeMl: solVolumeMl,
        isStrongAcid: solAcidMode === "strong_acid",
        isStrongBase: solAcidMode === "strong_base",
        pka: solAcidMode === "weak_acid" ? solPka : null,
      }),
    [solMolarMass, solMassG, solVolumeMl, solAcidMode, solPka]
  );

  const gasResult = useMemo(
    () => solveGasState({ moles: gasMoles, volumeL: gasVolL, tempK: gasTempK, gasId: gasSpecies }),
    [gasMoles, gasVolL, gasTempK, gasSpecies]
  );

  const cations = solubilityTable?.cations || [];
  const anions = solubilityTable?.anions || [];
  const cells = solubilityTable?.cells || {};
  const inspectedCell = pickedCellKey ? cells[pickedCellKey] : null;

  return (
    <div>
      <div style={{ marginBottom: "22px" }}>
        <h1 style={{ fontSize: "clamp(1.5rem, 2.3vw, 2.05rem)" }}>
          Анықтамалық Кестелер, Схемалар және Есептегіштер
        </h1>
        <p style={{ marginTop: "6px", maxWidth: "66ch", fontSize: "0.95rem" }}>
          Ерігіштік кестесі (432 қосылыс), Бекетов электрохимиялық кернеу қатары, теңдеу теңестіргіш және молярлық/газ есептегіштері.
        </p>

        <div className="underline-tabs" role="tablist" aria-label="Анықтамалық бөлімдер" style={{ marginTop: "16px" }}>
          {[
            { id: "calculators", label: "Химиялық калькуляторлар (4)" },
            { id: "solubility", label: "Ерігіштік кестесі (24×18)" },
            { id: "electrochem", label: "Кернеу қатары & Индикаторлар" },
            { id: "diagrams", label: "Ғылыми схемалар" },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={subTab === tb.id}
              className={`underline-tab ${subTab === tb.id ? "is-active" : ""}`}
              onClick={() => setSubTab(tb.id)}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 1: 4 Quantitative Chemistry Calculators */}
      {subTab === "calculators" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "16px" }}>
          {/* 1. Molar Mass & Elemental Mass Fraction */}
          <section className="surface-panel">
            <h2 style={{ fontSize: "1.12rem" }}>1. Молярлық масса және Элементтік үлес (%)</h2>
            <p style={{ fontSize: "0.84rem", marginTop: "3px", marginBottom: "12px" }}>
              Кристаллогидраттар мен кешенді қосылыстарды да талдайды: мысалы, CuSO4*5H2O, K4[Fe(CN)6], Ca3(PO4)2
            </p>
            <input
              type="text"
              className="input-field chem-mono"
              value={formulaInput}
              onChange={(e) => setFormulaInput(e.target.value)}
              aria-label="Химиялық формула"
            />
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
              {["CuSO4*5H2O", "K4[Fe(CN)6]", "Ca3(PO4)2", "C6H12O6", "H2SO4"].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="btn-ghost chem-mono"
                  style={{ padding: "4px 8px", fontSize: "0.76rem", border: "1px solid var(--border-subtle)" }}
                  onClick={() => setFormulaInput(sample)}
                >
                  {sample}
                </button>
              ))}
            </div>

            <hr className="panel-divider" />

            {molarResult.ok ? (
              <div>
                <div className="chem-mono" style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                  M({molarResult.data.formula}) = {molarResult.data.molar_mass.toFixed(4)} г/моль
                </div>
                <div className="data-table-wrap" style={{ marginTop: "10px" }}>
                  <table className="sci-table">
                    <thead>
                      <tr>
                        <th>Элемент</th>
                        <th>Атом саны</th>
                        <th>Ar (м.а.б.)</th>
                        <th>Массалық үлесі ω (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {molarResult.data.breakdown.map((row) => (
                        <tr key={row.symbol}>
                          <td>
                            <strong>{row.symbol}</strong> ({row.name_kk})
                          </td>
                          <td className="chem-mono">{row.count}</td>
                          <td className="chem-mono">{row.atomic_mass}</td>
                          <td className="chem-mono" style={{ fontWeight: 600 }}>
                            {row.mass_percent.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p style={{ color: "var(--accent-coral)", fontSize: "0.88rem" }}>{molarResult.error}</p>
            )}
          </section>

          {/* 2. Matrix Chemical Equation Balancer */}
          <section className="surface-panel">
            <h2 style={{ fontSize: "1.12rem" }}>2. Химиялық теңдеулерді матрицалық теңестіргіш</h2>
            <p style={{ fontSize: "0.84rem", marginTop: "3px", marginBottom: "12px" }}>
              Гаусс рационал элиминациясы арқылы тотығу-тотықсыздану және алмасу теңдеулерінің дәл бүтін коэффициенттерін табады.
            </p>
            <input
              type="text"
              className="input-field chem-mono"
              value={eqInput}
              onChange={(e) => setEqInput(e.target.value)}
              aria-label="Теңестірілмеген химиялық теңдеу"
            />
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
              {[
                "KMnO4 + HCl = KCl + MnCl2 + Cl2 + H2O",
                "Cu + HNO3 = Cu(NO3)2 + NO + H2O",
                "FeS2 + O2 = Fe2O3 + SO2",
                "Al + Fe2O3 = Al2O3 + Fe",
              ].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="btn-ghost chem-mono"
                  style={{ padding: "4px 8px", fontSize: "0.73rem", border: "1px solid var(--border-subtle)" }}
                  onClick={() => setEqInput(ex)}
                >
                  {ex.split("=")[0].trim()} → ...
                </button>
              ))}
            </div>

            <hr className="panel-divider" />

            {balanceResult.ok ? (
              <div>
                <div
                  className="chem-mono"
                  style={{
                    padding: "12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--accent-primary)",
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "var(--accent-primary)",
                  }}
                >
                  {balanceResult.data.balanced}
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                  {balanceResult.data.atomCheck.map((ac) => (
                    <span key={ac.element} className="tag-badge emerald chem-mono">
                      {ac.element}: {ac.left} = {ac.right}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ color: "var(--accent-coral)", fontSize: "0.88rem" }}>{balanceResult.error}</p>
            )}
          </section>

          {/* 3. Solution Molarity & pH Calculator */}
          <section className="surface-panel">
            <h2 style={{ fontSize: "1.12rem" }}>3. Ерітінді молярлығы (C_M) және pH / pOH есептегіші</h2>
            <p style={{ fontSize: "0.84rem", marginTop: "3px", marginBottom: "12px" }}>
              Еріген зат массасы мен көлемі бойынша молярлық концентрацияны және сутек көрсеткішін есептеу.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
              <div>
                <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>Масса m (г)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input-field chem-mono"
                  value={solMassG}
                  onChange={(e) => setSolMassG(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>M (г/моль)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field chem-mono"
                  value={solMolarMass}
                  onChange={(e) => setSolMolarMass(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>Көлем V (мл)</label>
                <input
                  type="number"
                  step="10"
                  className="input-field chem-mono"
                  value={solVolumeMl}
                  onChange={(e) => setSolVolumeMl(Number(e.target.value))}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "8px", marginTop: "10px" }}>
              <select
                className="select-field"
                value={solAcidMode}
                onChange={(e) => setSolAcidMode(e.target.value)}
                aria-label="Ерітінді электролит типі"
              >
                <option value="strong_acid">Күшті бірнегізді қышқыл (HCl, HNO₃)</option>
                <option value="strong_base">Күшті бірнегізді сілті (NaOH, KOH)</option>
                <option value="weak_acid">Әлсіз қышқыл (pKa бойынша)</option>
                <option value="neutral">Бейтарап тұз (NaCl)</option>
              </select>
              {solAcidMode === "weak_acid" && (
                <input
                  type="number"
                  step="0.1"
                  className="input-field chem-mono"
                  value={solPka}
                  onChange={(e) => setSolPka(Number(e.target.value))}
                  placeholder="pKa"
                />
              )}
            </div>

            <hr className="panel-divider" />

            <div className="kv-grid">
              <div className="kv-row">
                <span className="kv-label">Зат мөлшері (ν = m/M)</span>
                <span className="kv-value">{solutionResult.moles.toFixed(4)} моль</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Молярлық концентрация (C_M)</span>
                <span className="kv-value">{solutionResult.molarity.toFixed(4)} моль/л</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Сутек көрсеткіші (pH / pOH)</span>
                <span className="kv-value">
                  pH = {solutionResult.pH.toFixed(2)} · pOH = {solutionResult.pOH.toFixed(2)}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">[H⁺] концентрациясы</span>
                <span className="kv-value">{solutionResult.hPlus.toExponential(2)} M</span>
              </div>
            </div>
          </section>

          {/* 4. Ideal vs Van der Waals Real Gas State */}
          <section className="surface-panel">
            <h2 style={{ fontSize: "1.12rem" }}>4. Менделеев-Клапейрон және Ван-дер-Ваальс газ заңы</h2>
            <p style={{ fontSize: "0.84rem", marginTop: "3px", marginBottom: "12px" }}>
              Идеал газ (PV = nRT) мен нақты газдың молекулааралық тартылыс (a) және меншікті көлем (b) түзетулерін салыстыру.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "8px" }}>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>Газ</label>
                <select
                  className="select-field"
                  value={gasSpecies}
                  onChange={(e) => setGasSpecies(e.target.value)}
                >
                  {REAL_GAS_CONSTANTS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>ν (моль)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field chem-mono"
                  value={gasMoles}
                  onChange={(e) => setGasMoles(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>V (литр)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field chem-mono"
                  value={gasVolL}
                  onChange={(e) => setGasVolL(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>T (K)</label>
                <input
                  type="number"
                  step="10"
                  className="input-field chem-mono"
                  value={gasTempK}
                  onChange={(e) => setGasTempK(Number(e.target.value))}
                />
              </div>
            </div>

            <hr className="panel-divider" />

            <div className="kv-grid">
              <div className="kv-row">
                <span className="kv-label">Идеал газ қысымы (P_ид)</span>
                <span className="kv-value">
                  {gasResult.pIdealKpa.toFixed(2)} кПа ({gasResult.pIdealAtm.toFixed(3)} атм)
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Ван-дер-Ваальс қысымы (P_нақты)</span>
                <span className="kv-value">
                  {gasResult.pVdwKpa.toFixed(2)} кПа ({gasResult.pVdwAtm.toFixed(3)} атм)
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Сығылғыштық факторы (Z = PV/nRT)</span>
                <span className="kv-value">{gasResult.compressibilityZ.toFixed(4)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Ілгерілемелі кинетикалық энергия (E_k)</span>
                <span className="kv-value">{(gasResult.kineticEnergyJ / 1000).toFixed(3)} кДж</span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 2: Full 24x18 Cation-Anion Solubility Matrix */}
      {subTab === "solubility" && (
        <section className="surface-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
            <div>
              <h2 style={{ fontSize: "1.18rem" }}>Қышқылдар, негіздер мен тұздардың суда ерігіштік кестесі (298 K)</h2>
              <p style={{ fontSize: "0.84rem", marginTop: "2px" }}>
                Кез келген ұяшықты басып қосылыстың ерігіштігін (г/100 г H₂O), log₁₀(Ksp) мәнін және тұнба түсін көріңіз.
              </p>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <span className="tag-badge emerald">Е — Ериді</span>
              <span className="tag-badge amber">АЕ — Аз ериді</span>
              <span className="tag-badge coral">ЕР — Ерімейді</span>
              <span className="tag-badge teal">Г — Гидролизденеді</span>
            </div>
          </div>

          {inspectedCell && (
            <div style={{ marginBottom: "14px", padding: "10px 14px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent-primary)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div>
                <strong className="chem-mono">{pickedCellKey.replace("_", " + ")}</strong>:{" "}
                <span>{inspectedCell.status_kk}</span> — {inspectedCell.note_kk}
              </div>
              <div className="chem-mono" style={{ fontSize: "0.84rem" }}>
                {inspectedCell.solubility_g_100g != null ? `S = ${inspectedCell.solubility_g_100g} г/100г H₂O` : ""}
                {inspectedCell.ksp_log10 != null ? ` · log₁₀(Ksp) = ${inspectedCell.ksp_log10}` : ""}
              </div>
            </div>
          )}

          <div className="data-table-wrap">
            <table className="sci-table" style={{ fontSize: "0.78rem" }}>
              <thead>
                <tr>
                  <th>Анион \ Катион</th>
                  {cations.map((cat) => (
                    <th key={cat.id || cat} className="chem-mono">
                      {cat.label || cat}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {anions.map((an) => {
                  const anId = an.id || an;
                  return (
                    <tr key={anId}>
                      <th className="chem-mono">{an.label || an}</th>
                      {cations.map((cat) => {
                        const catId = cat.id || cat;
                        const key = `${catId}_${anId}`;
                        const cell = cells[key] || { status: "Е", status_kk: "Ериді" };
                        return (
                          <td key={key} style={{ padding: "4px" }}>
                            <button
                              type="button"
                              className={`tag-badge ${getSolubilityBadgeClass(cell.status)} chem-mono`}
                              style={{ width: "100%", justifyContent: "center", padding: "4px 5px", cursor: "pointer" }}
                              onClick={() => setPickedCellKey(key)}
                            >
                              {cell.status}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SUBTAB 3: Beketov Electrochemical Series & Acid-Base Indicators */}
      {subTab === "electrochem" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 1fr)", gap: "16px" }}>
          <section className="surface-panel">
            <h2 style={{ fontSize: "1.15rem", marginBottom: "10px" }}>
              Металдардың стандартты электродтық потенциалдар қатары (Н.Н. Бекетов қатары, 298 K)
            </h2>
            <div className="data-table-wrap" style={{ maxHeight: "560px", overflowY: "auto" }}>
              <table className="sci-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Редокс жұбы</th>
                    <th>Жартылай реакция</th>
                    <th>E° (Вольт)</th>
                    <th>Сумен / Қышқылмен әрекеттесуі</th>
                  </tr>
                </thead>
                <tbody>
                  {electrochemSeries.map((row) => (
                    <tr key={row.couple}>
                      <td className="chem-mono">{row.rank}</td>
                      <td className="chem-mono" style={{ fontWeight: 700 }}>{row.couple}</td>
                      <td className="chem-mono">{row.half_reaction}</td>
                      <td
                        className="chem-mono"
                        style={{
                          fontWeight: 700,
                          color: row.e0_volts < 0 ? "var(--accent-coral)" : "var(--accent-emerald)",
                        }}
                      >
                        {row.e0_volts > 0 ? `+${row.e0_volts.toFixed(3)}` : row.e0_volts.toFixed(3)} В
                      </td>
                      <td style={{ fontSize: "0.8rem" }}>{row.acid_displacement_kk || row.water_reaction_kk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="surface-panel">
            <h2 style={{ fontSize: "1.15rem", marginBottom: "10px" }}>
              Қышқылдық-негіздік индикаторлардың pH түс ауысу шкаласы
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {indicators.map((ind) => (
                <div
                  key={ind.id}
                  style={{
                    padding: "10px 12px",
                    borderBottom: "1px solid var(--border-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "4px 10px" }}>
                    <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{ind.name_kk}</strong>
                    <span className="chem-mono" style={{ fontSize: "0.82rem", color: "var(--accent-primary)", whiteSpace: "nowrap" }}>
                      pH {ind.ph_low} – {ind.ph_high}
                    </span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", height: "12px", borderRadius: "4px", overflow: "hidden", border: "1px solid var(--border-strong)" }}>
                    <div style={{ backgroundColor: ind.color_acid_hex }} title={`pH < ${ind.ph_low}: ${ind.color_acid_kk}`} />
                    <div style={{ backgroundColor: ind.color_mid_hex }} title="Ауысу аймағы" />
                    <div style={{ backgroundColor: ind.color_base_hex }} title={`pH > ${ind.ph_high}: ${ind.color_base_kk}`} />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    Қышқылда: {ind.color_acid_kk} · Сілтіде: {ind.color_base_kk}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 4: Accessible Scientific Diagrams */}
      {subTab === "diagrams" && <ScientificDiagramsGallery />}
    </div>
  );
}
