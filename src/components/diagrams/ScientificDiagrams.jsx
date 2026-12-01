import React, { useState } from "react";

/**
 * Accessible Scientific Schematics following diagram-design specification:
 * - Accessible SVG contract: role="img", aria-labelledby="<slug>-title <slug>-desc", <title> first child
 * - Orthogonal connectors (r=8), opaque paper label masks, <= 9 nodes, <= 2 coral focal accents
 * - Local overflow-x: auto wrapper with min-width matching viewBox width
 */

export function ReactionEnthalpyDiagram({ isExothermic = true, deltaH = -890.4, eaUncat = 142, eaCat = 68 }) {
  const slug = "enthalpy-profile";
  const reactantY = isExothermic ? 128 : 228;
  const productY = isExothermic ? 236 : 120;
  const peakUncatY = 52;
  const peakCatY = 92;

  return (
    <div style={{ overflowX: "auto", width: "100%" }}>
      <svg
        role="img"
        aria-labelledby={`${slug}-title ${slug}-desc`}
        viewBox="0 0 760 310"
        style={{ width: "100%", minWidth: "660px", height: "auto", display: "block" }}
      >
        <title id={`${slug}-title`}>Химиялық реакцияның энтальпиялық және активтену профилі</title>
        <desc id={`${slug}-desc`}>
          Реагенттерден өнімдерге өту барысындағы активтену энергиясы мен катализатор әсерін көрсететін диаграмма.
        </desc>
        <defs>
          <marker id="arr-muted-ent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-muted)" />
          </marker>
          <marker id="arr-coral-ent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-accent)" />
          </marker>
        </defs>

        <rect x="0" y="0" width="760" height="310" rx="8" fill="var(--diag-paper)" stroke="var(--diag-rule)" />

        {/* Orthogonal Axes */}
        <line x1="76" y1="264" x2="716" y2="264" stroke="var(--diag-muted)" strokeWidth="1.5" markerEnd="url(#arr-muted-ent)" />
        <line x1="76" y1="264" x2="76" y2="28" stroke="var(--diag-muted)" strokeWidth="1.5" markerEnd="url(#arr-muted-ent)" />

        <text x="396" y="292" textAnchor="middle" fill="var(--diag-muted)" fontSize="12" fontFamily="var(--font-sans)">
          Реакция координатасы (ξ)
        </text>
        <text x="92" y="38" fill="var(--diag-muted)" fontSize="12" fontFamily="var(--font-sans)">
          Потенциалдық энергия, кДж/моль
        </text>

        {/* Reference dashed levels */}
        <line x1="96" y1={reactantY} x2="548" y2={reactantY} stroke="var(--diag-rule)" strokeDasharray="5,4" />
        <line x1="484" y1={productY} x2="684" y2={productY} stroke="var(--diag-rule)" strokeDasharray="5,4" />

        {/* Uncatalyzed Barrier Curve */}
        <path
          d={`M 108 ${reactantY} L 220 ${reactantY} C 280 ${reactantY}, 310 ${peakUncatY}, 372 ${peakUncatY} C 434 ${peakUncatY}, 472 ${productY}, 548 ${productY} L 676 ${productY}`}
          fill="none"
          stroke="var(--diag-ink)"
          strokeWidth="2.2"
        />

        {/* Catalyzed Pathway (Focal Coral Accent #1) */}
        <path
          d={`M 220 ${reactantY} C 276 ${reactantY}, 312 ${peakCatY}, 372 ${peakCatY} C 432 ${peakCatY}, 468 ${productY}, 548 ${productY}`}
          fill="none"
          stroke="var(--diag-accent)"
          strokeWidth="2.2"
          strokeDasharray="6,4"
        />

        {/* Ea Arrow & Mask */}
        <line x1="372" y1={reactantY} x2="372" y2={peakUncatY + 4} stroke="var(--diag-muted)" strokeWidth="1.4" markerEnd="url(#arr-muted-ent)" />
        <rect x="382" y={(reactantY + peakUncatY) / 2 - 11} width="108" height="20" rx="3" fill="var(--diag-paper)" />
        <text x="386" y={(reactantY + peakUncatY) / 2 + 3} fill="var(--diag-ink)" fontSize="11.5" fontFamily="var(--font-mono)">
          Ea = {eaUncat} кДж
        </text>

        {/* Delta H Arrow & Mask (Focal Coral Accent #2) */}
        <line x1="528" y1={reactantY} x2="528" y2={productY - (isExothermic ? 4 : -4)} stroke="var(--diag-accent)" strokeWidth="1.8" markerEnd="url(#arr-coral-ent)" />
        <rect x="538" y={(reactantY + productY) / 2 - 11} width="132" height="22" rx="3" fill="var(--diag-paper)" />
        <text x="542" y={(reactantY + productY) / 2 + 4} fill="var(--diag-accent)" fontSize="12" fontWeight="600" fontFamily="var(--font-mono)">
          ΔH° = {deltaH > 0 ? `+${deltaH}` : deltaH} кДж
        </text>

        {/* Node Boxes */}
        <rect x="96" y={reactantY - 32} width="124" height="26" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="158" y={reactantY - 15} textAnchor="middle" fill="var(--diag-ink)" fontSize="12" fontWeight="600">
          Реагенттер (A + B)
        </text>

        <rect x="556" y={productY - 32} width="124" height="26" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="618" y={productY - 15} textAnchor="middle" fill="var(--diag-ink)" fontSize="12" fontWeight="600">
          Өнімдер (C + D)
        </text>

        <rect x="252" y={peakCatY + 8} width="144" height="22" rx="4" fill="var(--diag-accent-tint)" stroke="var(--diag-accent)" />
        <text x="324" y={peakCatY + 23} textAnchor="middle" fill="var(--diag-accent)" fontSize="11" fontFamily="var(--font-mono)">
          Катализ: Ea = {eaCat} кДж
        </text>
      </svg>
    </div>
  );
}

export function GalvanicCellDiagram() {
  const slug = "daniell-galvanic-cell";
  return (
    <div style={{ overflowX: "auto", width: "100%" }}>
      <svg
        role="img"
        aria-labelledby={`${slug}-title ${slug}-desc`}
        viewBox="0 0 760 300"
        style={{ width: "100%", minWidth: "660px", height: "auto", display: "block" }}
      >
        <title id={`${slug}-title`}>Даниэль-Якоби гальваникалық элементінің жұмыс схемасы</title>
        <desc id={`${slug}-desc`}>
          Мырыш анодынан мыс катодына сыртқы тізбек арқылы электрондар ағыны мен тұзды көпірше арқылы иондар тасымалы.
        </desc>
        <defs>
          <marker id="arr-galv-link" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-link)" />
          </marker>
          <marker id="arr-galv-coral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-accent)" />
          </marker>
        </defs>

        <rect x="0" y="0" width="760" height="300" rx="8" fill="var(--diag-paper)" stroke="var(--diag-rule)" />

        {/* Orthogonal Wire Circuit: Anode -> Voltmeter -> Cathode */}
        <path
          d="M 180 112 L 180 56 Q 180 48 188 48 L 316 48"
          fill="none"
          stroke="var(--diag-accent)"
          strokeWidth="2"
          markerEnd="url(#arr-galv-coral)"
        />
        <path
          d="M 444 48 L 572 48 Q 580 48 580 56 L 580 112"
          fill="none"
          stroke="var(--diag-accent)"
          strokeWidth="2"
          markerEnd="url(#arr-galv-coral)"
        />

        {/* Orthogonal Salt Bridge Connector */}
        <path
          d="M 256 176 L 256 132 Q 256 124 264 124 L 496 124 Q 504 124 504 132 L 504 176"
          fill="none"
          stroke="var(--diag-link)"
          strokeWidth="2"
          strokeDasharray="5,4"
        />

        {/* Arrow Labels on Opaque Paper Masks */}
        <rect x="208" y="26" width="84" height="18" fill="var(--diag-paper)" />
        <text x="250" y="39" textAnchor="middle" fill="var(--diag-accent)" fontSize="11" fontFamily="var(--font-mono)">
          2e⁻ АҒЫНЫ
        </text>

        <rect x="316" y="102" width="128" height="18" fill="var(--diag-paper)" />
        <text x="380" y="115" textAnchor="middle" fill="var(--diag-link)" fontSize="11" fontFamily="var(--font-mono)">
          KCl ТҰЗДЫ КӨПІР
        </text>

        {/* Node 1: Voltmeter (Focal Coral) */}
        <rect x="320" y="28" width="120" height="44" rx="6" fill="var(--diag-accent-tint)" stroke="var(--diag-accent)" strokeWidth="1.6" />
        <text x="380" y="47" textAnchor="middle" fill="var(--diag-ink)" fontSize="12" fontWeight="600">
          Вольтметр
        </text>
        <text x="380" y="64" textAnchor="middle" fill="var(--diag-accent)" fontSize="11.5" fontFamily="var(--font-mono)">
          E° = +1.103 В
        </text>

        {/* Node 2: Zinc Anode Half-Cell */}
        <rect x="84" y="116" width="192" height="116" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="180" y="140" textAnchor="middle" fill="var(--diag-ink)" fontSize="13" fontWeight="600">
          Анод (−) · Мырыш (Zn)
        </text>
        <text x="180" y="164" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          Zn⁰ → Zn²⁺ + 2e⁻
        </text>
        <text x="180" y="186" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          E° = −0.762 В (Тотығу)
        </text>
        <text x="180" y="212" textAnchor="middle" fill="var(--diag-ink)" fontSize="11.5">
          1.0 M ZnSO₄ ерітіндісі
        </text>

        {/* Node 3: Copper Cathode Half-Cell */}
        <rect x="484" y="116" width="192" height="116" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="580" y="140" textAnchor="middle" fill="var(--diag-ink)" fontSize="13" fontWeight="600">
          Катод (+) · Мыс (Cu)
        </text>
        <text x="580" y="164" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          Cu²⁺ + 2e⁻ → Cu⁰
        </text>
        <text x="580" y="186" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          E° = +0.341 В (Тотықсыздану)
        </text>
        <text x="580" y="212" textAnchor="middle" fill="var(--diag-ink)" fontSize="11.5">
          1.0 M CuSO₄ ерітіндісі
        </text>

        {/* Bottom Legend Strip */}
        <text x="84" y="268" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          Жалпы теңдеу: Zn(қ) + Cu²⁺(сулы) → Zn²⁺(сулы) + Cu(қ)   |   ΔG° = −nFE° = −212.8 кДж/моль
        </text>
      </svg>
    </div>
  );
}

export function HaberBoschFlowDiagram() {
  const slug = "haber-bosch-synthesis";
  return (
    <div style={{ overflowX: "auto", width: "100%" }}>
      <svg
        role="img"
        aria-labelledby={`${slug}-title ${slug}-desc`}
        viewBox="0 0 760 276"
        style={{ width: "100%", minWidth: "660px", height: "auto", display: "block" }}
      >
        <title id={`${slug}-title`}>Габер-Бош өнеркәсіптік аммиак синтезінің технологиялық схемасы</title>
        <desc id={`${slug}-desc`}>
          Азот пен сутекті сығу, темір катализаторында синтездеу, салқындату және әрекеттеспеген газдарды қайта айналымға жіберу тізбегі.
        </desc>
        <defs>
          <marker id="arr-hb-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-muted)" />
          </marker>
          <marker id="arr-hb-link" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--diag-link)" />
          </marker>
        </defs>

        <rect x="0" y="0" width="760" height="276" rx="8" fill="var(--diag-paper)" stroke="var(--diag-rule)" />

        {/* Orthogonal Main Pipeline Connectors */}
        <line x1="168" y1="104" x2="212" y2="104" stroke="var(--diag-muted)" strokeWidth="1.8" markerEnd="url(#arr-hb-muted)" />
        <line x1="348" y1="104" x2="392" y2="104" stroke="var(--diag-muted)" strokeWidth="1.8" markerEnd="url(#arr-hb-muted)" />
        <line x1="548" y1="104" x2="592" y2="104" stroke="var(--diag-muted)" strokeWidth="1.8" markerEnd="url(#arr-hb-muted)" />

        {/* Recycle Loop (Orthogonal r=8) */}
        <path
          d="M 660 144 L 660 208 Q 660 216 652 216 L 288 216 Q 280 216 280 208 L 280 148"
          fill="none"
          stroke="var(--diag-link)"
          strokeWidth="1.8"
          strokeDasharray="5,4"
          markerEnd="url(#arr-hb-link)"
        />
        <rect x="396" y="194" width="148" height="18" fill="var(--diag-paper)" />
        <text x="470" y="207" textAnchor="middle" fill="var(--diag-link)" fontSize="11" fontFamily="var(--font-mono)">
          N₂ + 3H₂ РЕЦИРКУЛЯЦИЯ
        </text>

        {/* Stage 1: Feedstock */}
        <rect x="36" y="68" width="132" height="72" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="102" y="96" textAnchor="middle" fill="var(--diag-ink)" fontSize="12.5" fontWeight="600">
          Шикізат қоспасы
        </text>
        <text x="102" y="118" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          N₂ : H₂ = 1 : 3
        </text>

        {/* Stage 2: Turbo Compressor */}
        <rect x="216" y="68" width="132" height="72" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="282" y="96" textAnchor="middle" fill="var(--diag-ink)" fontSize="12.5" fontWeight="600">
          Компрессор
        </text>
        <text x="282" y="118" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          P = 15–25 МПа
        </text>

        {/* Stage 3: Catalytic Reactor (Focal Coral) */}
        <rect x="396" y="64" width="152" height="80" rx="6" fill="var(--diag-accent-tint)" stroke="var(--diag-accent)" strokeWidth="1.6" />
        <text x="472" y="92" textAnchor="middle" fill="var(--diag-ink)" fontSize="12.5" fontWeight="600">
          Синтез колоннасы
        </text>
        <text x="472" y="112" textAnchor="middle" fill="var(--diag-accent)" fontSize="11" fontFamily="var(--font-mono)">
          450 °C · Fe / K₂O·Al₂O₃
        </text>
        <text x="472" y="130" textAnchor="middle" fill="var(--diag-muted)" fontSize="10.5" fontFamily="var(--font-mono)">
          ΔH° = −92.4 кДж/моль
        </text>

        {/* Stage 4: Condenser & Liquid NH3 Separator */}
        <rect x="596" y="68" width="132" height="72" rx="6" fill="var(--diag-paper-2)" stroke="var(--diag-rule)" />
        <text x="662" y="96" textAnchor="middle" fill="var(--diag-ink)" fontSize="12.5" fontWeight="600">
          Конденсатор
        </text>
        <text x="662" y="118" textAnchor="middle" fill="var(--diag-muted)" fontSize="11.5" fontFamily="var(--font-mono)">
          Сұйық NH₃ (−33 °C)
        </text>

        <text x="36" y="254" fill="var(--diag-muted)" fontSize="11.5">
          Ле-Шателье принципі: жоғары қысым тепе-теңдікті көлемі азаятын NH₃ түзілу бағытына ығыстырады.
        </text>
      </svg>
    </div>
  );
}

export default function ScientificDiagramsGallery() {
  const [activeDiag, setActiveDiag] = useState("enthalpy");
  const [exo, setExo] = useState(true);

  return (
    <section className="surface-panel" aria-label="Ғылыми химиялық схемалар">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
        <div>
          <h3 style={{ fontSize: "1.1rem" }}>Интерактивті ғылыми-инженерлік схемалар</h3>
          <p style={{ fontSize: "0.86rem", marginTop: "3px" }}>
            Физикалық химия, электрохимия және химиялық технология процестерінің векторлық диаграммалары
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn-secondary ${activeDiag === "enthalpy" ? "is-active" : ""}`}
            onClick={() => setActiveDiag("enthalpy")}
          >
            Энтальпия және катализ
          </button>
          <button
            type="button"
            className={`btn-secondary ${activeDiag === "galvanic" ? "is-active" : ""}`}
            onClick={() => setActiveDiag("galvanic")}
          >
            Гальваникалық элемент
          </button>
          <button
            type="button"
            className={`btn-secondary ${activeDiag === "haber" ? "is-active" : ""}`}
            onClick={() => setActiveDiag("haber")}
          >
            Габер-Бош синтезі
          </button>
        </div>
      </div>

      {activeDiag === "enthalpy" && (
        <div>
          <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
            <button
              type="button"
              className={`btn-ghost ${exo ? "is-active" : ""}`}
              onClick={() => setExo(true)}
            >
              Экзотермиялық (CH₄ жануы, ΔH° &lt; 0)
            </button>
            <button
              type="button"
              className={`btn-ghost ${!exo ? "is-active" : ""}`}
              onClick={() => setExo(false)}
            >
              Эндотермиялық (CaCO₃ ыдырауы, ΔH° &gt; 0)
            </button>
          </div>
          <ReactionEnthalpyDiagram
            isExothermic={exo}
            deltaH={exo ? -890.4 : 178.3}
            eaUncat={exo ? 142 : 215}
            eaCat={exo ? 68 : 134}
          />
        </div>
      )}
      {activeDiag === "galvanic" && <GalvanicCellDiagram />}
      {activeDiag === "haber" && <HaberBoschFlowDiagram />}
    </section>
  );
}
