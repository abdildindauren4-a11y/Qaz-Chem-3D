import React from "react";

/* 2D сахна (WebGL жоқ құрылғылар үшін). 3D сахнамен бірдей vesselView[] оқиды. */
const W = 300;
const H = 200;
const TUBE_W = 34;
const TUBE_H = 140;

export default function BenchStage2D({ views, selected, onSelect }) {
  const gap = W / (views.length + 1);
  return (
    <svg className="bench-2d" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Пробиркалар (2D көрініс)">
      <rect className="bench-2d-top" x="0" y={H - 24} width={W} height="24" />
      {views.map((v, i) => {
        const x = gap * (i + 1) - TUBE_W / 2;
        const y = H - 30 - TUBE_H;
        const lh = v.fill * (TUBE_H - 8);
        return (
          <g key={v.id} className={v.id === selected ? "is-selected" : ""} onClick={() => onSelect(v.id)}>
            {v.volume_mL > 0.01 && (
              <rect className="bench-2d-liquid" x={x + 3} y={y + TUBE_H - lh} width={TUBE_W - 6} height={lh} rx="12" style={v.liquidColor ? { fill: v.liquidColor } : undefined} />
            )}
            {v.solids.map((s, k) => (
              <circle key={s.id} className="bench-2d-solid" cx={x + 10 + k * 8} cy={y + TUBE_H - 8} r="4" style={s.color ? { fill: s.color } : undefined} />
            ))}
            {v.gassing &&
              [0, 1, 2, 3, 4].map((k) => (
                <circle key={k} className="bench-2d-bubble" cx={x + 9 + k * 4} cy={y + TUBE_H - 10} r="2" style={{ animationDelay: `${k * 0.23}s`, "--rise": `${-Math.max(8, lh - 14)}px` }} />
              ))}
            <rect className="bench-2d-glass" x={x} y={y} width={TUBE_W} height={TUBE_H} rx={TUBE_W / 2} />
            <rect className="bench-2d-ring" x={x - 6} y={H - 28} width={TUBE_W + 12} height="4" rx="2" />
          </g>
        );
      })}
    </svg>
  );
}
