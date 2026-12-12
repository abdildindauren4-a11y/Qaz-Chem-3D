import React from "react";

/* 2D сахна (WebGL жоқ құрылғылар немесе ?render=2d). 3D сахнамен бірдей vesselView[] мен fx оқиды:
 * пробиркалар, сұйық (мениск сызығымен), қатты заттар, көпіршіктер, құю ағыны, түйіршіктің түсуі,
 * сіріңке, «пуф» жарқылы. Анимациялар — CSS (key={fx.seq} → әр эффект қайта ойнайды). */
const W = 300;
const H = 210;
const TUBE_W = 34;
const TUBE_H = 140;
const R = TUBE_W / 2;
const TOP = H - 34 - TUBE_H; // пробирка ауызы

// Ашық ауыз, жарты шеңбер түп
const tubePath = (x) => `M ${x} ${TOP} V ${TOP + TUBE_H - R} A ${R} ${R} 0 0 0 ${x + TUBE_W} ${TOP + TUBE_H - R} V ${TOP}`;
const innerPath = (x) => `${tubePath(x)} Z`;

function Fx({ fx, x, view }) {
  if (!fx) return null;
  const cx = x + R;
  const liquidTop = TOP + TUBE_H - 4 - view.fill * (TUBE_H - 8);
  if (fx.kind === "pour") {
    return (
      <rect
        key={fx.seq}
        className="bench-2d-stream"
        x={cx - 1.5}
        y={TOP - 26}
        width="3"
        height={Math.max(6, liquidTop - TOP + 26)}
        style={fx.color && fx.color !== "#f8fafc" ? { fill: fx.color } : undefined}
      />
    );
  }
  if (fx.kind === "drop") {
    return <circle key={fx.seq} className="bench-2d-drop" cx={cx} cy={TOP + TUBE_H - 8} r="4" style={{ "--fall": `${-(TUBE_H + 10)}px` }} />;
  }
  if (fx.kind === "match" || fx.kind === "pop") {
    return (
      <g key={fx.seq} className={`bench-2d-match ${fx.kind === "pop" ? "is-pop" : ""}`}>
        {fx.kind === "pop" && <circle className="bench-2d-flash" cx={cx} cy={TOP - 2} r="26" />}
        <line className="bench-2d-stick" x1={cx + 34} y1={TOP - 34} x2={cx + 4} y2={TOP - 8} />
        <circle className="bench-2d-head" cx={cx + 4} cy={TOP - 8} r="2.5" />
        <path className="bench-2d-flame" d={`M ${cx + 4} ${TOP - 26} Q ${cx + 10} ${TOP - 12} ${cx + 4} ${TOP - 9} Q ${cx - 2} ${TOP - 12} ${cx + 4} ${TOP - 26} Z`} />
      </g>
    );
  }
  return null;
}

export default function BenchStage2D({ views, selected, onSelect, fx }) {
  const gap = W / (views.length + 1);
  return (
    <svg className="bench-2d" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Пробиркалар (2D көрініс)">
      <defs>
        {views.map((v, i) => (
          <clipPath key={v.id} id={`bench-2d-clip-${v.id}`}>
            <path d={innerPath(gap * (i + 1) - R)} />
          </clipPath>
        ))}
      </defs>
      <rect className="bench-2d-top" x="0" y={H - 28} width={W} height="28" />
      {views.map((v, i) => {
        const x = gap * (i + 1) - R;
        const lh = v.fill * (TUBE_H - 8);
        const surf = TOP + TUBE_H - 4 - lh;
        return (
          <g key={v.id} className={`bench-2d-tube ${v.id === selected ? "is-selected" : ""}`} onClick={() => onSelect(v.id)}>
            <rect className="bench-2d-hit" x={x - 8} y={TOP - 10} width={TUBE_W + 16} height={TUBE_H + 20} />
            <g clipPath={`url(#bench-2d-clip-${v.id})`}>
              {v.volume_mL > 0.01 && (
                <>
                  <rect className="bench-2d-liquid" x={x} y={surf} width={TUBE_W} height={TUBE_H} style={v.liquidColor ? { fill: v.liquidColor } : undefined} />
                  {/* ойыс мениск: шетінде жоғары, ортасында төмен */}
                  <path className="bench-2d-meniscus" d={`M ${x} ${surf - 2} Q ${x + R} ${surf + 3} ${x + TUBE_W} ${surf - 2}`} />
                </>
              )}
              {v.solids.map((s, k) => (
                <circle key={s.id} className="bench-2d-solid" cx={x + 11 + k * 8} cy={TOP + TUBE_H - 8} r="4" style={s.color ? { fill: s.color } : undefined} />
              ))}
              {v.gassing &&
                [0, 1, 2, 3, 4, 5].map((k) => (
                  <circle
                    key={k}
                    className="bench-2d-bubble"
                    cx={x + 9 + k * 3.4}
                    cy={TOP + TUBE_H - 10}
                    r={1.6 + (k % 3) * 0.4}
                    style={{ animationDelay: `${k * 0.19}s`, "--rise": `${-Math.max(6, lh - 12)}px` }}
                  />
                ))}
            </g>
            <path className="bench-2d-glass" d={tubePath(x)} />
            <rect className="bench-2d-ring" x={x - 6} y={H - 31} width={TUBE_W + 12} height="4" rx="2" />
            <text className="bench-2d-label" x={x + R} y={H - 12} textAnchor="middle">
              {i + 1}
            </text>
            {fx?.slot === v.id && <Fx fx={fx} x={x} view={v} />}
          </g>
        );
      })}
    </svg>
  );
}
