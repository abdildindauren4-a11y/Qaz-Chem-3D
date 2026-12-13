import {elementPhase} from "../engines/elementPhase.js";
import React, { useEffect, useMemo, useState } from "react";
import Element3DStageV2 from "../components/three/Element3DStageV2.jsx";
import LottieBadge from "../components/common/LottieBadge.jsx";

function getCategoryStyle(category) {
  const c = String(category || "").toLowerCase();
  if (c.includes("alkali metal")) return { border: "var(--cat-alkali)", bg: "var(--cat-alkali-bg)" };
  if (c.includes("alkaline earth")) return { border: "var(--cat-alkaline)", bg: "var(--cat-alkaline-bg)" };
  if (c.includes("lanthanide")) return { border: "var(--cat-lanthanide)", bg: "var(--cat-lanthanide-bg)" };
  if (c.includes("actinide")) return { border: "var(--cat-actinide)", bg: "var(--cat-actinide-bg)" };
  if (c.includes("transition") && !c.includes("post")) return { border: "var(--cat-transition)", bg: "var(--cat-transition-bg)" };
  if (c.includes("post-transition")) return { border: "var(--cat-post-transition)", bg: "var(--cat-post-transition-bg)" };
  if (c.includes("metalloid")) return { border: "var(--cat-metalloid)", bg: "var(--cat-metalloid-bg)" };
  if (c.includes("noble gas")) return { border: "var(--cat-noble)", bg: "var(--cat-noble-bg)" };
  if (c.includes("halogen")) return { border: "var(--cat-halogen)", bg: "var(--cat-halogen-bg)" };
  if (c.includes("nonmetal")) return { border: "var(--cat-nonmetal)", bg: "var(--cat-nonmetal-bg)" };
  return { border: "var(--cat-unknown)", bg: "var(--cat-unknown-bg)" };
}

function getWide32Coords(el) {
  const z = el.number;
  const p = el.period;
  if (z === 1) return { col: 1, row: 1 };
  if (z === 2) return { col: 32, row: 1 };
  if (el.group === 1) return { col: 1, row: p };
  if (el.group === 2) return { col: 2, row: p };
  if (z >= 57 && z <= 71) return { col: 3 + (z - 57), row: 6 };
  if (z >= 89 && z <= 103) return { col: 3 + (z - 89), row: 7 };
  if (el.group >= 3 && el.group <= 18) {
    if (p <= 5) {
      return { col: el.group === 3 ? 17 : el.group + 14, row: p };
    }
    return { col: el.group + 14, row: p };
  }
  return { col: el.xpos || 1, row: el.ypos || p };
}

const TREND_OPTIONS = [
  { id: "none", label_kk: "Санат бойынша (Стандартты)", unit: "", getter: () => null },
  { id: "electronegativity", label_kk: "Полинг электртерістілігі (χ)", unit: "", getter: (e) => e.electronegativity_pauling ?? e.electronegativity?.pauling ?? null },
  { id: "radius", label_kk: "Коваленттік радиус (пм)", unit: "пм", getter: (e) => e.radii_pm?.covalent ?? null },
  { id: "ie1", label_kk: "1-ші иондану энергиясы", unit: "кДж/моль", getter: (e) => e.ionization_energies?.[0] ?? null },
  { id: "density", label_kk: "Тығыздық (ρ)", unit: "г/см³", getter: (e) => e.density ?? null },
  { id: "melt", label_kk: "Балқу температурасы (T_балқ)", unit: "K", getter: (e) => e.melt ?? null },
  { id: "boil", label_kk: "Қайнау температурасы (T_қайн)", unit: "K", getter: (e) => e.boil ?? null },
];

function renderOrbitalBoxes(subshell) {
  const boxCount = Math.max(1, Math.round((subshell.capacity || 2) / 2));
  const totalE = subshell.electrons || 0;
  const boxes = Array(boxCount).fill(0);
  // Hund's rule: fill singly with ↑ first, then pair with ↓
  let rem = totalE;
  for (let i = 0; i < boxCount && rem > 0; i++) {
    boxes[i] += 1;
    rem -= 1;
  }
  for (let i = 0; i < boxCount && rem > 0; i++) {
    boxes[i] += 1;
    rem -= 1;
  }
  return (
    <div key={subshell.label} className="orbital-subshell">
      <div className="orbital-boxes">
        {boxes.map((occ, idx) => (
          <div key={idx} className="orbital-box" title={`${subshell.label} ұяшық #${idx + 1}`}>
            {occ === 2 ? "↑↓" : occ === 1 ? "↑" : ""}
          </div>
        ))}
      </div>
      <span className="chem-mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)", textAlign: "center" }}>
        {subshell.label}
        <sup>{totalE}</sup>
      </span>
    </div>
  );
}

export default function PeriodicEncyclopediaPage({
  initialNumber,
  elements = [],
  isotopesByZ = {},
  spectraByZ = {},
  literatureSources = [],
}) {
  const [selectedZ, setSelectedZ] = useState(elements.some(el => el.number === initialNumber) ? initialNumber : 79);
  const [searchQuery, setSearchQuery] = useState("");
  const [blockFilter, setBlockFilter] = useState("all");
  const [tableLayout, setTableLayout] = useState("18"); // "18" | "32"
  const [trendKey, setTrendKey] = useState("none");
  const [showTrendChart, setShowTrendChart] = useState(false);
  const [temperatureK, setTemperatureK] = useState(298);
  const [monoTab, setMonoTab] = useState("overview");

  const activeTrend = TREND_OPTIONS.find((t) => t.id === trendKey) || TREND_OPTIONS[0];

  const trendBounds = useMemo(() => {
    if (trendKey === "none") return { min: 0, max: 1 };
    const vals = elements.map((e) => activeTrend.getter(e)).filter((v) => typeof v === "number" && Number.isFinite(v));
    if (vals.length === 0) return { min: 0, max: 1 };
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [elements, trendKey, activeTrend]);

  const selectedElement = useMemo(
    () => elements.find((e) => e.number === selectedZ) || elements[0],
    [elements, selectedZ]
  );

  const matchedSet = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set();
    for (const el of elements) {
      const blockOk = blockFilter === "all" || el.block === blockFilter;
      if (!blockOk) continue;
      if (!q) {
        set.add(el.number);
        continue;
      }
      if (
        String(el.number) === q ||
        String(el.symbol || "").toLowerCase().includes(q) ||
        String(el.name_kk || "").toLowerCase().includes(q) ||
        String(el.name_ru || "").toLowerCase().includes(q) ||
        String(el.name_en || "").toLowerCase().includes(q)
      ) {
        set.add(el.number);
      }
    }
    return set;
  }, [elements, searchQuery, blockFilter]);

  useEffect(() => {
    const wrap = document.querySelector(".pt-scroll-wrap");
    const tile = wrap?.querySelector(".el-tile.is-selected");
    if (tile && (initialNumber || selectedZ !== 79)) wrap.scrollLeft = tile.offsetLeft - wrap.clientWidth / 2 + tile.offsetWidth / 2;
  }, [tableLayout, selectedZ, initialNumber]);

  const elementIsotopes = isotopesByZ[selectedElement?.number] || [];
  const elementSpectra = spectraByZ[selectedElement?.number] || [];
  const citedRefs = useMemo(() => {
    if (!selectedElement?.citations) return literatureSources.slice(0, 5);
    const ids = new Set(selectedElement.citations);
    const matched = literatureSources.filter((s) => ids.has(s.id));
    return matched.length > 0 ? matched : literatureSources.slice(0, 6);
  }, [selectedElement, literatureSources]);

  if (!selectedElement) return null;

  return (
    <div>
      {/* Compact Scientific Masthead */}
      <header className="section-mast">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <LottieBadge src="/lottie/orbital_spin.json" size={34} />
          <h1 style={{ fontSize: "1.45rem" }}>Периодтық кесте</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div className="seg-track" role="group" aria-label="Кесте пішімі">
            <button
              type="button"
              className={`seg-btn ${tableLayout === "18" ? "is-active" : ""}`}
              onClick={() => setTableLayout("18")}
            >
              18-бағанды
            </button>
            <button
              type="button"
              className={`seg-btn ${tableLayout === "32" ? "is-active" : ""}`}
              onClick={() => setTableLayout("32")}
            >
              32-бағанды IUPAC
            </button>
          </div>
          <button
            type="button"
            className={`btn-secondary ${showTrendChart ? "is-active" : ""}`}
            style={{ padding: "8px 14px", fontSize: "0.85rem" }}
            onClick={() => setShowTrendChart((v) => !v)}
          >
            Заңдылық графигі
          </button>
        </div>
      </header>

      {/* Interactive Filter, Heatmap & Temperature Phase Bar */}
      <section className="surface-panel" aria-label="Менделеев кестесінің сүзгілері">
        <div className="pt-toolbar">
          <input
            type="search"
            className="input-field"
            placeholder="Іздеу: Алтын, Au, Fe, Сутек, 79..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Элемент іздеу"
          />

          <div className="seg-track" role="group" aria-label="Электрондық блок сүзгісі">
            {[
              { id: "all", label: "Барлығы" },
              { id: "s", label: "s" },
              { id: "p", label: "p" },
              { id: "d", label: "d" },
              { id: "f", label: "f" },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                className={`seg-btn ${blockFilter === b.id ? "is-active" : ""}`}
                style={{ padding: "6px 11px" }}
                onClick={() => setBlockFilter(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <select
            className="select-field"
            value={trendKey}
            onChange={(e) => setTrendKey(e.target.value)}
            aria-label="Қасиеттер жылулық картасы"
          >
            {TREND_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Карта: {opt.label_kk}
              </option>
            ))}
          </select>

          <div style={{ minWidth: "230px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "3px" }}>
              <span>Температура:</span>
              <span className="chem-mono" style={{ fontWeight: 600 }}>
                {temperatureK} K ({Math.round(temperatureK - 273.15)} °C)
              </span>
            </div>
            <input
              type="range"
              min="4"
              max="5500"
              step="1"
              className="range-slider"
              value={temperatureK}
              onChange={(e) => setTemperatureK(Number(e.target.value))}
              aria-label="Температура слайдері (Кельвин)"
            />
          </div>
        </div>

        {/* Optional Interactive Z=1..118 Periodic Trend SVG Plot */}
        {showTrendChart && (
          <div style={{ marginBottom: "16px", overflowX: "auto" }}>
            <PeriodicityTrendPlot
              elements={elements}
              trendOption={trendKey === "none" ? TREND_OPTIONS[1] : activeTrend}
              selectedZ={selectedElement.number}
              onSelectZ={setSelectedZ}
            />
          </div>
        )}

        {/* Periodic Table Grid (18-col or 32-col) */}
        <div className="pt-focus">
          <button onClick={()=>document.getElementById("element-details").scrollIntoView({block:"start"})}>
            <strong>{selectedElement.number} · {selectedElement.symbol}</strong> {selectedElement.name_kk} ↓
          </button>
          <small>Қ — қатты · С — сұйық · Г — газ · Сызықша — дерек жеткіліксіз</small>
        </div>
        {(searchQuery.trim() || blockFilter!=="all") && <div className="pt-results">
          <span role="status">{matchedSet.size ? "Табылды · "+matchedSet.size : "Элемент табылмады"}</span>
          {elements.filter(e=>matchedSet.has(e.number)).map(e=>
            <button key={e.symbol} onClick={()=>setSelectedZ(e.number)}>{e.symbol} · {e.name_kk}</button>
          )}
        </div>}
        <div className="pt-scroll-wrap" tabIndex={0} aria-label="Периодтық кесте">
          <div className={tableLayout === "32" ? "pt-grid-32" : "pt-grid-18"}>
            {elements.map((el) => {
              const isSelected = el.number === selectedElement.number;
              const isMatched = matchedSet.has(el.number);
              const catStyle = getCategoryStyle(el.category);
              const phaseInfo = elementPhase(el, temperatureK);
              const pos =
                tableLayout === "32"
                  ? getWide32Coords(el)
                  : { col: el.xpos || 1, row: el.ypos || 1 };

              let tileBg = catStyle.bg;
              let tileBorder = isSelected ? "var(--accent-primary)" : catStyle.border;
              let metricVal = Number(el.atomic_mass).toFixed(el.atomic_mass >= 100 ? 1 : 2);

              if (trendKey !== "none") {
                const raw = activeTrend.getter(el);
                if (typeof raw === "number" && Number.isFinite(raw)) {
                  const norm =
                    (raw - trendBounds.min) / Math.max(1e-6, trendBounds.max - trendBounds.min);
                  const alpha = (0.12 + norm * 0.62).toFixed(2);
                  tileBg = `rgba(20, 184, 166, ${alpha})`;
                  metricVal = raw >= 100 ? Math.round(raw) : raw.toFixed(2);
                } else {
                  tileBg = "var(--bg-input)";
                  metricVal = "—";
                }
              }

              return (
                <button
                  key={el.number}
                  type="button"
                  className={`el-tile ${isSelected ? "is-selected" : ""} ${!isMatched ? "is-dimmed" : ""}`}
                  style={{
                    gridColumn: pos.col,
                    gridRow: pos.row,
                    backgroundColor: tileBg,
                    borderColor: tileBorder,
                  }}
                  onClick={() => setSelectedZ(el.number)}
                  title={`${el.number}. ${el.name_kk} (${el.symbol})`}
                >
                  <div className="el-tile-top">
                    <span>{el.number}</span>
                    <span style={{ color: phaseInfo.color, fontWeight: 700 }}>{phaseInfo.code}</span>
                  </div>
                  <div className="el-tile-sym">{el.symbol}</div>
                  {tableLayout === "18" && <div className="el-tile-name">{el.name_kk}</div>}
                  <div className="el-tile-val">{metricVal}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deep Scientific Monograph Workbench for Selected Element */}
      <div className="encyclopedia-split" id="element-details">
        {/* Left Column: 3D Specimen / Orbital / Crystal / Bohr + Quick Summary */}
        <div className="surface-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
                <span className="chem-mono" style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--accent-primary)" }}>
                  {selectedElement.number} · {selectedElement.symbol}
                </span>
                <h2 style={{ fontSize: "1.45rem" }}>{selectedElement.name_kk}</h2>
              </div>
              <p style={{ fontSize: "0.86rem", marginTop: "3px" }}>
                {selectedElement.name_ru} / {selectedElement.name_en} · {selectedElement.category_kk || selectedElement.category}
              </p>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <span className="tag-badge teal">{selectedElement.block}-элемент</span>
              <span className="tag-badge amber">
                {selectedElement.period}-период{selectedElement.group ? `, ${selectedElement.group}-топ` : ""}
              </span>
            </div>
          </div>

          <Element3DStageV2 element={selectedElement} temperatureK={temperatureK} />

          <hr className="panel-divider" />

          <div className="kv-grid">
            <div className="kv-row">
              <span className="kv-label">Салыстырмалы атомдық масса (Ar)</span>
              <span className="kv-value">{selectedElement.atomic_mass} м.а.б.</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Электрондық формула</span>
              <span className="kv-value">{selectedElement.electron_configuration_semantic || selectedElement.electron_configuration}</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Тотығу дәрежелері</span>
              <span className="kv-value">
                {selectedElement.oxidation_states?.all
                  ? selectedElement.oxidation_states.all.map((v) => (v > 0 ? `+${v}` : v)).join(", ")
                  : "0"}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Тығыздығы (298 K)</span>
              <span className="kv-value">{selectedElement.density ? `${selectedElement.density} г/см³` : "Синтетикалық"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Балқу / Қайнау нүктесі</span>
              <span className="kv-value">
                {selectedElement.melt ? `${selectedElement.melt} K` : "—"} / {selectedElement.boil ? `${selectedElement.boil} K` : "—"}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Ашылу тарихы</span>
              <span className="kv-value">
                {selectedElement.discovered_by || "Белгісіз"} {selectedElement.discovery_year ? `(${selectedElement.discovery_year})` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: 8-Tab Encyclopedic Monograph */}
        <div className="surface-panel">
          <div className="underline-tabs" style={{ gap: "16px", marginBottom: "20px" }} role="tablist" aria-label="Элемент монографиясы бөлімдері">
            {[
              { id: "overview", label: "Монография" },
              { id: "quantum", label: "Квант & Орбиталь" },
              { id: "thermo", label: "Термодинамика" },
              { id: "crystal", label: "Кристалл" },
              { id: "isotopes", label: `Изотоптар (${elementIsotopes.length})` },
              { id: "spectra", label: "NIST Спектр" },
              { id: "compounds", label: "Синтез & GHS" },
              { id: "citations", label: "Дереккөз" },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                role="tab"
                aria-selected={monoTab === tb.id}
                className={`underline-tab ${monoTab === tb.id ? "is-active" : ""}`}
                style={{ fontSize: "0.86rem" }}
                onClick={() => setMonoTab(tb.id)}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {monoTab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {selectedElement.etymology_kk && (
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>Атау этимологиясы және ашылуы</h3>
                  <p style={{ fontSize: "0.92rem" }}>{selectedElement.etymology_kk}</p>
                </div>
              )}
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>Жалпы ғылыми сипаттамасы</h3>
                <p style={{ fontSize: "0.92rem" }}>
                  {selectedElement.monograph_kk?.overview || selectedElement.summary_en}
                </p>
              </div>
              {selectedElement.monograph_kk?.physical_behavior && (
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>Физикалық қасиеттері</h3>
                  <p style={{ fontSize: "0.92rem" }}>{selectedElement.monograph_kk.physical_behavior}</p>
                </div>
              )}
              {selectedElement.monograph_kk?.chemical_reactivity && (
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>Химиялық реакциялық қабілеті</h3>
                  <p style={{ fontSize: "0.92rem" }}>{selectedElement.monograph_kk.chemical_reactivity}</p>
                </div>
              )}
              {selectedElement.monograph_kk?.applications && (
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: "4px" }}>Ғылым мен техникада қолданылуы</h3>
                  <p style={{ fontSize: "0.92rem" }}>{selectedElement.monograph_kk.applications}</p>
                </div>
              )}
            </div>
          )}

          {monoTab === "quantum" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "8px" }}>
                  Паули принципі мен Хунд ережесі бойынша орбитальдық ұяшықтар
                </h3>
                <div className="orbital-diagram-wrap">
                  {(selectedElement.quantum?.subshells || []).map(renderOrbitalBoxes)}
                </div>
              </div>

              <hr className="panel-divider" />

              <div className="kv-grid">
                <div className="kv-row">
                  <span className="kv-label">Валенттік деңгейше</span>
                  <span className="kv-value">{selectedElement.quantum?.valence_subshell || selectedElement.electron_configuration_semantic}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Квант сандары (n, l, m_l, m_s)</span>
                  <span className="kv-value">
                    {selectedElement.quantum?.quantum_numbers
                      ? `n=${selectedElement.quantum.quantum_numbers.n}, l=${selectedElement.quantum.quantum_numbers.l}, ml=${selectedElement.quantum.quantum_numbers.ml}, ms=${selectedElement.quantum.quantum_numbers.ms}`
                      : `n=${selectedElement.period}`}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Жұптаспаған электрондар саны</span>
                  <span className="kv-value">{selectedElement.quantum?.unpaired_electrons ?? "—"}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Полинг / Оллред-Рохов χ</span>
                  <span className="kv-value">
                    {selectedElement.electronegativity?.pauling ?? selectedElement.electronegativity_pauling ?? "—"} /{" "}
                    {selectedElement.electronegativity?.allred_rochow ?? "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Электронға ынтықтық (EA)</span>
                  <span className="kv-value">
                    {selectedElement.electron_affinity != null ? `${selectedElement.electron_affinity} кДж/моль` : "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Коваленттік / Ван-дер-Ваальс радиусы</span>
                  <span className="kv-value">
                    {selectedElement.radii_pm?.covalent ?? "—"} пм / {selectedElement.radii_pm?.van_der_waals ?? "—"} пм
                  </span>
                </div>
              </div>

              {Array.isArray(selectedElement.ionization_energies) && selectedElement.ionization_energies.length > 0 && (
                <div>
                  <h4 style={{ fontSize: "0.94rem", marginBottom: "8px" }}>
                    Тізбектелген иондану энергиялары (IE₁ .. IE_{Math.min(10, selectedElement.ionization_energies.length)}, кДж/моль)
                  </h4>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {selectedElement.ionization_energies.slice(0, 10).map((ie, idx) => (
                      <span key={idx} className="tag-badge chem-mono">
                        IE{idx + 1}: {ie}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {monoTab === "thermo" && (
            <div className="kv-grid">
              <div className="kv-row">
                <span className="kv-label">Балқу энтальпиясы (ΔH_fus)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.fusion_enthalpy_kj_mol ?? "—"} кДж/моль</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Булану энтальпиясы (ΔH_vap)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.vaporization_enthalpy_kj_mol ?? "—"} кДж/моль</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Атомизация энтальпиясы (ΔH_at)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.atomization_enthalpy_kj_mol ?? "—"} кДж/моль</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Меншікті жылусыйымдылық (Cp)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.specific_heat_j_gk ?? "—"} Дж/(г·K)</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Стандартты молярлық энтропия (S°)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.molar_entropy_j_molk ?? "—"} Дж/(моль·K)</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Жылуөткізгіштік (λ)</span>
                <span className="kv-value">{selectedElement.thermodynamics?.thermal_conductivity_w_mk ?? "—"} Вт/(м·K)</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Электрлік меншікті кедергі (ρ)</span>
                <span className="kv-value">{selectedElement.electromagnetic?.electrical_resistivity_ohm_m ?? "—"} Ом·м</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Магниттік реттелуі</span>
                <span className="kv-value">{selectedElement.electromagnetic?.magnetic_ordering_kk ?? "—"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Моос / Виккерс қаттылығы</span>
                <span className="kv-value">
                  {selectedElement.mechanical?.mohs_hardness ?? "—"} / {selectedElement.mechanical?.vickers_mpa ?? "—"} МПа
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Юнг / Ығысу / Жан-жақты модульдері</span>
                <span className="kv-value">
                  {selectedElement.mechanical?.youngs_modulus_gpa ?? "—"} / {selectedElement.mechanical?.shear_modulus_gpa ?? "—"} /{" "}
                  {selectedElement.mechanical?.bulk_modulus_gpa ?? "—"} ГПа
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Пуассон коэффициенті (ν)</span>
                <span className="kv-value">{selectedElement.mechanical?.poissons_ratio ?? "—"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Дыбыс жылдамдығы (293 K)</span>
                <span className="kv-value">{selectedElement.electromagnetic?.speed_of_sound_ms ?? "—"} м/с</span>
              </div>
            </div>
          )}

          {monoTab === "crystal" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="kv-grid">
                <div className="kv-row">
                  <span className="kv-label">Кристалдық сингониясы</span>
                  <span className="kv-value">
                    {selectedElement.crystallography?.crystal_system_kk || selectedElement.lattice || "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Кеңістіктік симметрия тобы</span>
                  <span className="kv-value">
                    {selectedElement.crystallography?.space_group || "—"}{" "}
                    {selectedElement.crystallography?.space_group_number
                      ? `(#${selectedElement.crystallography.space_group_number})`
                      : ""}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Тор параметрлері (a, b, c)</span>
                  <span className="kv-value">
                    {selectedElement.crystallography?.lattice_constants_pm
                      ? `${selectedElement.crystallography.lattice_constants_pm.a}, ${selectedElement.crystallography.lattice_constants_pm.b}, ${selectedElement.crystallography.lattice_constants_pm.c} пм`
                      : "—"}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Координациялық саны (К.С.)</span>
                  <span className="kv-value">{selectedElement.crystallography?.coordination_number ?? "—"}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Жер қыртысындағы кларкі</span>
                  <span className="kv-value">{selectedElement.geochemistry?.crust_ppm ?? "—"} г/т (ppm)</span>
                </div>
                <div className="kv-row">
                  <span className="kv-label">Дүниежүзілік мұхитта / Адам ағзасында</span>
                  <span className="kv-value">
                    {selectedElement.geochemistry?.ocean_mg_l ?? "—"} мг/л · {selectedElement.geochemistry?.human_body_ppm ?? "—"} ppm
                  </span>
                </div>
              </div>

              {Array.isArray(selectedElement.geochemistry?.primary_minerals) && (
                <div>
                  <h4 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>Негізгі табиғи минералдары мен кендері</h4>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {selectedElement.geochemistry.primary_minerals.map((min, idx) => (
                      <span key={idx} className="tag-badge">
                        {min.name_kk || min.name} (<span className="chem-mono">{min.formula}</span>)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {monoTab === "isotopes" && (
            <div className="data-table-wrap">
              <table className="sci-table">
                <thead>
                  <tr>
                    <th>Нуклид</th>
                    <th>Атомдық масса (u)</th>
                    <th>Табиғи үлесі</th>
                    <th>Жартылай ыдырау T₁/₂</th>
                    <th>Ыдырау типі</th>
                    <th>Спин Jπ</th>
                    <th>Қолданылуы</th>
                  </tr>
                </thead>
                <tbody>
                  {elementIsotopes.map((iso) => (
                    <tr key={iso.nuclide}>
                      <td className="chem-mono" style={{ fontWeight: 700 }}>
                        {iso.nuclide}
                      </td>
                      <td className="chem-mono">{iso.atomic_mass_u}</td>
                      <td className="chem-mono">
                        {iso.natural_abundance_pct != null ? `${iso.natural_abundance_pct}%` : "Синтетикалық"}
                      </td>
                      <td className="chem-mono">{iso.is_stable ? "Тұрақты" : iso.half_life_display}</td>
                      <td>
                        <span className={`tag-badge ${iso.is_stable ? "emerald" : "amber"}`}>
                          {iso.is_stable ? "Тұрақты" : iso.decay_mode}
                        </span>
                      </td>
                      <td className="chem-mono">{iso.spin_parity || "0+"}</td>
                      <td style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{iso.application_kk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {monoTab === "spectra" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h4 style={{ fontSize: "0.95rem", marginBottom: "6px" }}>
                  NIST ASD Атомдық эмиссиялық спектрлік жолағы (380 – 760 нм көрінетін диапазон)
                </h4>
                <div
                  style={{
                    position: "relative",
                    height: "58px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg-stage)",
                    border: "1px solid var(--border-strong)",
                    overflow: "hidden",
                  }}
                  aria-label={`${selectedElement.name_kk} эмиссиялық спектрі`}
                >
                  {elementSpectra
                    .filter((ln) => ln.wavelength_nm >= 380 && ln.wavelength_nm <= 760)
                    .map((ln, idx) => {
                      const pct = ((ln.wavelength_nm - 380) / 380) * 100;
                      const widthPx = ln.intensity >= 800 ? 3.2 : ln.intensity >= 400 ? 2.2 : 1.4;
                      return (
                        <div
                          key={idx}
                          title={`${ln.wavelength_nm} нм (${ln.ion_stage})`}
                          style={{
                            position: "absolute",
                            left: `${pct}%`,
                            top: 0,
                            bottom: 0,
                            width: `${widthPx}px`,
                            backgroundColor: ln.hex_color || "var(--accent-primary)",
                          }}
                        />
                      );
                    })}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--ink-muted)", marginTop: "4px" }} className="chem-mono">
                  <span>380 нм (УК шекарасы)</span>
                  <span>480 нм</span>
                  <span>580 нм</span>
                  <span>680 нм</span>
                  <span>760 нм (ИҚ шекарасы)</span>
                </div>
              </div>

              <div className="data-table-wrap">
                <table className="sci-table">
                  <thead>
                    <tr>
                      <th>Толқын ұзындығы (λ, нм)</th>
                      <th>Қарқындылық</th>
                      <th>Ион сатысы</th>
                      <th>Электрондық ауысу</th>
                      <th>Спектр аймағы</th>
                    </tr>
                  </thead>
                  <tbody>
                    {elementSpectra.map((ln, idx) => (
                      <tr key={idx}>
                        <td className="chem-mono" style={{ fontWeight: 600 }}>
                          <span
                            style={{
                              display: "inline-block",
                              width: "10px",
                              height: "10px",
                              borderRadius: "2px",
                              backgroundColor: ln.hex_color,
                              marginRight: "8px",
                            }}
                          />
                          {ln.wavelength_nm} нм
                        </td>
                        <td className="chem-mono">{ln.intensity}</td>
                        <td className="chem-mono">{ln.ion_stage}</td>
                        <td className="chem-mono">{ln.transition_label}</td>
                        <td>{ln.region_kk}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {monoTab === "compounds" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <h4 style={{ fontSize: "0.95rem", marginBottom: "6px" }}>Өнеркәсіптік және зертханалық алыну теңдеулері</h4>
                <div className="chem-mono" style={{ padding: "10px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.88rem" }}>
                  Өнеркәсіпте: {selectedElement.synthesis_and_compounds?.industrial_equation || "Электролиз / Металлургиялық тотықсыздандыру"}
                </div>
                {selectedElement.synthesis_and_compounds?.lab_equation && (
                  <div className="chem-mono" style={{ padding: "10px 12px", backgroundColor: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", fontSize: "0.88rem", marginTop: "6px" }}>
                    Зертханада: {selectedElement.synthesis_and_compounds.lab_equation}
                  </div>
                )}
              </div>

              {Array.isArray(selectedElement.synthesis_and_compounds?.key_compounds) && (
                <div className="data-table-wrap">
                  <table className="sci-table">
                    <thead>
                      <tr>
                        <th>Формула</th>
                        <th>Атауы</th>
                        <th>Тотығу дәрежесі</th>
                        <th>Қолданылу саласы</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedElement.synthesis_and_compounds.key_compounds.map((cp, idx) => (
                        <tr key={idx}>
                          <td className="chem-mono" style={{ fontWeight: 700 }}>{cp.formula}</td>
                          <td>{cp.name_kk}</td>
                          <td className="chem-mono">{cp.oxidation_state > 0 ? `+${cp.oxidation_state}` : cp.oxidation_state}</td>
                          <td>{cp.use_kk}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedElement.safety_ghs && (
                <div>
                  <h4 style={{ fontSize: "0.95rem", marginBottom: "6px" }}>
                    GHS Қауіпсіздік паспорты ({selectedElement.safety_ghs.signal_word_kk})
                  </h4>
                  <p style={{ fontSize: "0.88rem" }}>{selectedElement.safety_ghs.handling_kk}</p>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                    {(selectedElement.safety_ghs.hazard_codes || []).map((hc) => (
                      <span key={hc} className="tag-badge coral chem-mono">{hc}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {monoTab === "citations" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <h4 style={{ fontSize: "0.96rem" }}>Деректердің рецензияланған ғылыми дереккөздері</h4>
              {citedRefs.map((src) => (
                <div key={src.id} style={{ paddingBottom: "10px", borderBottom: "1px solid var(--border-subtle)" }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    [{src.id}] {src.title} ({src.year})
                  </div>
                  <div style={{ fontSize: "0.83rem", color: "var(--ink-secondary)" }}>
                    {src.authors} — {src.journal_or_publisher}
                  </div>
                  {src.note_kk && (
                    <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: "2px" }}>
                      {src.note_kk}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PeriodicityTrendPlot({ elements, trendOption, selectedZ, onSelectZ }) {
  const pts = elements
    .map((e) => ({ z: e.number, sym: e.symbol, val: trendOption.getter(e) }))
    .filter((p) => typeof p.val === "number" && Number.isFinite(p.val));

  if (pts.length === 0) return null;
  const minV = Math.min(...pts.map((p) => p.val));
  const maxV = Math.max(...pts.map((p) => p.val));
  const w = 980;
  const h = 210;
  const padL = 56;
  const padR = 24;
  const padT = 24;
  const padB = 34;

  const toX = (z) => padL + ((z - 1) / 117) * (w - padL - padR);
  const toY = (v) => padT + (1 - (v - minV) / Math.max(1e-6, maxV - minV)) * (h - padT - padB);

  const pathD = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${toX(p.z).toFixed(1)} ${toY(p.val).toFixed(1)}`).join(" ");

  return (
    <svg
      role="img"
      aria-labelledby="trend-plot-title trend-plot-desc"
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: "100%", minWidth: "740px", height: "auto", display: "block" }}
    >
      <title id="trend-plot-title">{trendOption.label_kk} — атомдық реттік нөмір Z бойынша өзгерісі</title>
      <desc id="trend-plot-desc">1-ден 118-ге дейінгі элементтердің периодтық заңдылық қисығы.</desc>
      <rect x="0" y="0" width={w} height={h} rx="6" fill="var(--diag-paper)" stroke="var(--diag-rule)" />
      <path d={pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="1.6" />
      {pts.map((p) => {
        const isSel = p.z === selectedZ;
        return (
          <circle
            key={p.z}
            cx={toX(p.z)}
            cy={toY(p.val)}
            r={isSel ? 5.5 : 2.8}
            fill={isSel ? "var(--accent-coral)" : "var(--accent-primary)"}
            style={{ cursor: "pointer" }}
            onClick={() => onSelectZ(p.z)}
          >
            <title>{`${p.z} ${p.sym}: ${p.val} ${trendOption.unit}`}</title>
          </circle>
        );
      })}
      <text x={padL} y="16" fill="var(--ink-secondary)" fontSize="12" fontWeight="600">
        {trendOption.label_kk} {trendOption.unit ? `(${trendOption.unit})` : ""} — кез келген нүктені басып элементті таңдаңыз
      </text>
      <text x={w / 2} y={h - 8} textAnchor="middle" fill="var(--ink-muted)" fontSize="11" fontFamily="var(--font-mono)">
        Атомдық реттік нөмір Z (1 → 118)
      </text>
    </svg>
  );
}
