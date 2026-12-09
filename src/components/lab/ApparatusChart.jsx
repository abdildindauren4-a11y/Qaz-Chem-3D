import React from "react";

/* Тәжірибенің тірі графигі (SVG): уақыт қатары немесе нүктелер + түзу (градуирлеу) */
const W = 300;
const H = 150;
const PAD = { l: 40, r: 10, t: 10, b: 30 };

const nice = (v) => {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  if (a >= 1) return v.toFixed(2);
  return v.toPrecision(2);
};

export default function ApparatusChart({ chart }) {
  if (!chart) return null;
  const series = chart.series || [];
  const pts = chart.points?.pts || [];
  const all = [...series, ...pts, ...(chart.points?.line || []), ...(chart.points?.mark ? [chart.points.mark] : [])];
  if (all.length < 2) {
    return (
      <figure className="appx-chart is-empty">
        <figcaption>
          {chart.y} — {chart.x}
        </figcaption>
        <p>Деректер жиналғанда график осында пайда болады.</p>
      </figure>
    );
  }
  let x0 = Math.min(...all.map((p) => p[0]));
  let x1 = Math.max(...all.map((p) => p[0]));
  let y0 = Math.min(...all.map((p) => p[1]));
  let y1 = Math.max(...all.map((p) => p[1]));
  if (chart.points) {
    x0 = Math.min(0, x0);
    y0 = Math.min(0, y0);
  }
  if (x1 - x0 < 1e-9) x1 = x0 + 1;
  if (y1 - y0 < 1e-9) {
    y0 -= 0.5;
    y1 += 0.5;
  }
  // оң мәндер үшін ось нөлден төмен түспейді; шектерді «әдемі» санға дейін дөңгелектейміз
  const yPad = (y1 - y0) * 0.08;
  const nonNeg = y0 >= 0;
  y0 = chart.points ? y0 : nonNeg ? Math.max(0, y0 - yPad) : y0 - yPad;
  y1 += yPad;
  const raw = (y1 - y0 || 1) / 6;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((k) => k * mag >= raw) * mag;
  y0 = Math.floor(y0 / step) * step;
  y1 = Math.ceil(y1 / step) * step;
  const sx = (x) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (y) => H - PAD.b - ((y - y0) / (y1 - y0)) * (H - PAD.t - PAD.b);
  const path = series.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
  const last = series[series.length - 1];
  const line = chart.points?.line;
  const mark = chart.points?.mark;
  const ticksX = [x0, (x0 + x1) / 2, x1];
  const ticksY = [y0, (y0 + y1) / 2, y1];

  return (
    <figure className="appx-chart">
      <figcaption>
        {chart.y} — {chart.x}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`График: ${chart.y}, ${chart.x} бойынша`}>
        {ticksY.map((t, i) => (
          <g key={`y${i}`}>
            <line className="appx-chart-grid" x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} />
            <text className="appx-chart-tick" x={PAD.l - 5} y={sy(t) + 3} textAnchor="end">
              {nice(t)}
            </text>
          </g>
        ))}
        {ticksX.map((t, i) => (
          <text key={`x${i}`} className="appx-chart-tick" x={sx(t)} y={H - PAD.b + 13} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}>
            {nice(t)}
          </text>
        ))}
        <text className="appx-chart-axis" x={(PAD.l + W - PAD.r) / 2} y={H - 4} textAnchor="middle">
          {chart.x}
        </text>
        <line className="appx-chart-frame" x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} />
        <line className="appx-chart-frame" x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} />
        {line && <line className="appx-chart-fit" x1={sx(line[0][0])} y1={sy(line[0][1])} x2={sx(line[1][0])} y2={sy(line[1][1])} />}
        {path && <path className="appx-chart-line" d={path} />}
        {last && <circle className="appx-chart-dot" cx={sx(last[0])} cy={sy(last[1])} r="3.5" />}
        {pts.map((p, i) => (
          <circle key={i} className="appx-chart-pt" cx={sx(p[0])} cy={sy(p[1])} r="4" />
        ))}
        {mark && (
          <g>
            <line className="appx-chart-guide" x1={sx(mark[0])} x2={sx(mark[0])} y1={sy(mark[1])} y2={H - PAD.b} />
            <line className="appx-chart-guide" x1={PAD.l} x2={sx(mark[0])} y1={sy(mark[1])} y2={sy(mark[1])} />
            <circle className="appx-chart-mark" cx={sx(mark[0])} cy={sy(mark[1])} r="4.5" />
          </g>
        )}
      </svg>
      {last && (
        <div className="appx-chart-now chem-mono">
          {chart.x}: {nice(last[0])} · {chart.y}: {nice(last[1])}
        </div>
      )}
      {mark && <div className="appx-chart-now chem-mono">◆ белгісіз: c = {nice(mark[0])}, A = {nice(mark[1])}</div>}
    </figure>
  );
}
