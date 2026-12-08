import React, { useMemo } from "react";

// Floating 2D Skeletal Formula Card (video_1 top-left "SKELETAL FORMULA" card!)
export default function SkeletalFormula2D({
  molecule,
  highlightedIndices = [],
  showNumbering = false,
}) {
  const layout = useMemo(() => {
    const atoms = molecule?.atoms || [];
    const bonds = molecule?.bonds || [];
    if (atoms.length === 0) return null;

    // For organic molecules (>=2 carbons), hide C-H hydrogens just like standard IUPAC skeletal formulas
    const carbonCount = atoms.filter((a) => a.el === "C").length;
    const hideCH = carbonCount >= 2;

    const visibleIdx = atoms
      .map((a, idx) => {
        if (!hideCH) return idx;
        if (a.el !== "H") return idx;
        // Keep H if bonded to O, N, S (e.g. OH, NH2) — actually we combine OH / NH2 onto heteroatom label!
        return -1;
      })
      .filter((i) => i >= 0);

    if (visibleIdx.length === 0) return null;

    // Count attached hydrogens per heteroatom for clean "OH", "NH₂", "COOH" labels
    const attachedH = {};
    for (const [u, v] of bonds) {
      if (atoms[u]?.el !== "H" && atoms[v]?.el === "H") {
        attachedH[u] = (attachedH[u] || 0) + 1;
      } else if (atoms[v]?.el !== "H" && atoms[u]?.el === "H") {
        attachedH[v] = (attachedH[v] || 0) + 1;
      }
    }

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    visibleIdx.forEach((idx) => {
      const a = atoms[idx];
      minX = Math.min(minX, a.x);
      maxX = Math.max(maxX, a.x);
      minY = Math.min(minY, -a.y);
      maxY = Math.max(maxY, -a.y);
    });

    const spanX = Math.max(1.2, maxX - minX);
    const spanY = Math.max(1.2, maxY - minY);
    const pad = 24;
    const W = 186;
    const H = 112;
    const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);

    const posMap = {};
    visibleIdx.forEach((idx) => {
      const a = atoms[idx];
      posMap[idx] = {
        x: W / 2 + (a.x - (minX + maxX) / 2) * scale,
        y: H / 2 + (-a.y - (minY + maxY) / 2) * scale,
        atom: a,
        hCount: attachedH[idx] || 0,
      };
    });

    const visibleSet = new Set(visibleIdx);
    const visBonds = bonds.filter(([u, v]) => visibleSet.has(u) && visibleSet.has(v));

    return { W, H, posMap, visibleIdx, visBonds, hideCH };
  }, [molecule]);

  if (!layout) return null;

  const hiSet = new Set(highlightedIndices);
  const chainOrder = molecule?.parentChain || [];

  return (
    <div className="skeletal-2d-card" aria-label="2D Қаңқалық формула">
      <div className="skeletal-2d-title">ҚАҢҚАЛЫҚ ФОРМУЛА</div>
      <svg viewBox={`0 0 ${layout.W} ${layout.H}`} className="skeletal-2d-svg">
        {layout.visBonds.map(([u, v, order = 1], bi) => {
          const p1 = layout.posMap[u];
          const p2 = layout.posMap[v];
          if (!p1 || !p2) return null;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 3.2;
          const ny = (dx / len) * 3.2;
          const bothHi = hiSet.has(u) && hiSet.has(v);
          const stroke = bothHi ? "#0d9488" : "#1e293b";
          const sw = bothHi ? 2.8 : 1.9;

          if (order === 2) {
            return (
              <g key={bi}>
                <line x1={p1.x + nx} y1={p1.y + ny} x2={p2.x + nx} y2={p2.y + ny} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
                <line x1={p1.x - nx} y1={p1.y - ny} x2={p2.x - nx} y2={p2.y - ny} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
              </g>
            );
          }
          if (order === 3) {
            return (
              <g key={bi}>
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={stroke} strokeWidth={sw} />
                <line x1={p1.x + nx * 1.3} y1={p1.y + ny * 1.3} x2={p2.x + nx * 1.3} y2={p2.y + ny * 1.3} stroke={stroke} strokeWidth={1.5} />
                <line x1={p1.x - nx * 1.3} y1={p1.y - ny * 1.3} x2={p2.x - nx * 1.3} y2={p2.y - ny * 1.3} stroke={stroke} strokeWidth={1.5} />
              </g>
            );
          }
          return (
            <line
              key={bi}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinecap="round"
            />
          );
        })}

        {layout.visibleIdx.map((idx) => {
          const p = layout.posMap[idx];
          const el = p.atom.el;
          const isHi = hiSet.has(idx);
          const chainPos = chainOrder.indexOf(idx);
          const showHetero = !layout.hideCH || el !== "C";
          const hSub = p.hCount > 1 ? `H${p.hCount}` : p.hCount === 1 ? "H" : "";
          const label = el !== "C" && layout.hideCH ? `${el}${hSub}` : el;

          return (
            <g key={idx}>
              {isHi && (
                <circle cx={p.x} cy={p.y} r="7" fill="rgba(13, 148, 136, 0.22)" stroke="#0d9488" strokeWidth="1.2" />
              )}
              {p.atom.chiral && (
                <text x={p.x + 6} y={p.y - 6} fill="#d97706" fontSize="10" fontWeight="800">
                  *({p.atom.chiral})
                </text>
              )}
              {showHetero && (
                <>
                  <circle cx={p.x} cy={p.y} r="7.5" fill="#ffffff" />
                  <text
                    x={p.x}
                    y={p.y + 3.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill={el === "O" ? "#dc2626" : el === "N" ? "#2563eb" : "#0f172a"}
                  >
                    {label}
                  </text>
                </>
              )}
              {showNumbering && chainPos >= 0 && (
                <text
                  x={p.x}
                  y={p.y - 8}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="#0d9488"
                >
                  {chainPos + 1}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
