import React, { useEffect, useRef, useState } from "react";

function evalProp(prop, frame) {
  if (!prop) return 0;
  if (!prop.a || !Array.isArray(prop.k)) return prop.k;
  const kf = prop.k;
  if (typeof kf[0] === "number") return kf;
  if (frame <= kf[0].t) return kf[0].s;
  for (let i = 0; i < kf.length - 1; i++) {
    const a = kf[i];
    const b = kf[i + 1];
    if (frame >= a.t && frame <= b.t) {
      const span = Math.max(1e-5, b.t - a.t);
      const rawT = (frame - a.t) / span;
      const eased = rawT * rawT * (3 - 2 * rawT);
      const start = a.s;
      const end = b.s || a.e || start;
      return start.map((sv, idx) => sv + ((end[idx] ?? sv) - sv) * eased);
    }
  }
  const last = kf[kf.length - 1];
  return last.s || kf[kf.length - 2]?.e || [0];
}

export default function LottieBadge({ src = "/lottie/orbital_spin.json", size = 40, ariaLabel = "" }) {
  const canvasRef = useRef(null);
  const [scene, setScene] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(src)
      .then((r) => r.json())
      .then((json) => {
        if (active) setScene(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    if (!scene || !canvasRef.current) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (frame) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const scaleX = size / (scene.w || 120);
      const scaleY = size / (scene.h || 120);

      const layers = [...(scene.layers || [])].reverse();
      for (const layer of layers) {
        if (frame < (layer.ip ?? 0) || frame >= (layer.op ?? 180)) continue;
        const ks = layer.ks || {};
        const pos = evalProp(ks.p, frame);
        const scl = evalProp(ks.s, frame);
        const rot = evalProp(ks.r, frame);
        const opa = evalProp(ks.o, frame);

        const px = Array.isArray(pos) ? pos[0] : 60;
        const py = Array.isArray(pos) ? pos[1] : 60;
        const sx = (Array.isArray(scl) ? scl[0] : 100) / 100;
        const sy = (Array.isArray(scl) ? scl[1] : 100) / 100;
        const rDeg = Array.isArray(rot) ? rot[0] : rot;
        const alpha = (Array.isArray(opa) ? opa[0] : opa) / 100;

        ctx.save();
        ctx.scale(scaleX, scaleY);
        ctx.translate(px, py);
        ctx.rotate((rDeg * Math.PI) / 180);
        ctx.scale(sx, sy);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

        const shapes = layer.shapes || [];
        let pendingEllipses = [];
        for (const item of shapes) {
          if (item.ty === "el") {
            pendingEllipses.push(item);
          } else if (item.ty === "fl" || item.ty === "st") {
            const c = item.c?.k || [0.1, 0.7, 0.6, 1];
            const rgba = `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(
              c[2] * 255
            )}, ${c[3] ?? 1})`;
            for (const el of pendingEllipses) {
              const ep = el.p?.k || [0, 0];
              const es = el.s?.k || [16, 16];
              ctx.beginPath();
              ctx.ellipse(ep[0], ep[1], es[0] / 2, es[1] / 2, 0, 0, Math.PI * 2);
              if (item.ty === "fl") {
                ctx.fillStyle = rgba;
                ctx.fill();
              } else {
                ctx.strokeStyle = rgba;
                ctx.lineWidth = item.w?.k || 2;
                ctx.stroke();
              }
            }
            pendingEllipses = [];
          }
        }
        ctx.restore();
      }
    };

    if (reducedMotion) {
      drawFrame((scene.op || 120) * 0.35);
      return undefined;
    }

    const tick = (now) => {
      const elapsedSec = (now - startMs) / 1000;
      const fr = scene.fr || 60;
      const total = Math.max(1, (scene.op || 180) - (scene.ip || 0));
      const frame = ((elapsedSec * fr) % total) + (scene.ip || 0);
      drawFrame(frame);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scene, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${size}px`, height: `${size}px`, display: "block", flexShrink: 0 }}
      aria-hidden={ariaLabel ? undefined : "true"}
      aria-label={ariaLabel || undefined}
    />
  );
}
