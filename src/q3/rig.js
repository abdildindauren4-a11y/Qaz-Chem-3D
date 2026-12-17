import * as T from "three";
import { current, peaks } from "./topicLogic";
export function rig(id, root, draw) {
  const get = (n) => root.getObjectByName(n);
  const spec = id === "spectra";
  let ctx, map, frame;
  if (["solar", "spectra", "soluble"].includes(id)) {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = spec ? 422 : 204;
    ctx = canvas.getContext("2d");
    map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const [x, y, z, w, h] = spec
      ? [24, 93, 18, 186, 98]
      : id === "solar"
        ? [0, 21, 70, 90, 23]
        : [-33, 20, 65, 82, 22];
    const plate = new T.Mesh(
      new T.PlaneGeometry(w / 1000, h / 1000),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    );
    plate.position.set(x / 1000, y / 1000, z / 1000);
    root.add(plate);
  }
  function dial(text) {
    ctx.fillStyle = "#071f2e";
    ctx.fillRect(0, 0, 800, 204);
    ctx.fillStyle = "#97ffda";
    ctx.font = "bold 145px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, 400, 151);
    map.needsUpdate = true;
  }
  function chart(i) {
    ctx.fillStyle = "#092f42";
    ctx.fillRect(0, 0, 800, 422);
    ctx.lineWidth = 2;
    ctx.font = "26px sans-serif";
    ctx.fillStyle = "#fff";
    for (let k = 0; k <= 7; k++) {
      const x = 40 + 102 * k;
      ctx.fillText(4000 - k * 500, x - 20, 390);
      ctx.strokeStyle = "#245163";
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 345);
      ctx.stroke();
    }
    ctx.fillText("T %     " + ["A", "B", "C"][i], 24, 32);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#7ff6c7";
    ctx.beginPath();
    for (let k = 0; k < 715; k++) {
      const wave = 4000 - (500 * k) / 102;
      let y = 65;
      for (const [center, width, depth] of peaks[i])
        y += depth * 3.3 * Math.exp(-(((wave - center) / width) ** 2));
      ctx.lineTo(40 + k, y);
    }
    ctx.stroke();
    map.needsUpdate = true;
  }
  if (id === "cleaning")
    for (let i = 0; i < 3; i++) {
      const m = get("Tint" + i);
      m.material = m.material.clone();
    }
  if (id === "solar")
    get("Silicon").children.forEach((o) => {
      if (o.material.name === "Cobalt") o.material = o.material.clone();
    });
  return {
    stop() {
      cancelAnimationFrame(frame);
    },
    update(s) {
      cancelAnimationFrame(frame);
      if (id === "isotopes") {
        for (const [n, v] of [
          ["LightCl", s.light],
          ["HeavyCl", 100 - s.light],
        ]) {
          const o = get(n);
          o.visible = v > 0;
          o.scale.y = v / 100;
          o.position.y = 0.027 + 0.00045 * v;
        }
      } else if (id === "soluble") {
        dial(20 + s.temp * 10 + " °C");
        const bed = get("SaltBed");
        bed.visible = s.temp < 2;
        bed.scale.y = s.temp === 0 ? 1 : 0.5;
      } else if (id === "solar") {
        dial(current(s).toFixed(1) + " mA");
        get("Silicon").rotation.x = (-s.angle * Math.PI) / 180;
        get("Silicon").children.forEach((o) => {
          if (o.material.name === "Cobalt")
            o.material.emissive
              .setRGB(0.01, 0.055, 0.22)
              .multiplyScalar(current(s) / 80);
        });
        for (let i = 0; i < 3; i++) get("Beam" + i).visible = s.sun > i * 33;
      } else if (id === "spectra") chart(s.sample);
      else if (id === "rusting") {
        for (let i = 0; i < 3; i++) {
          const ox = get("Oxide" + i);
          ox.children.forEach((o, k) => {
            o.visible = k < s.day * [0, 1.4, 3.3][i];
            o.scale.setScalar(0.44 + s.day * 0.08);
          });
        }
      } else if (id === "isomer") {
        get("Chain").visible = !s.branch;
        get("Fork").visible = s.branch;
        get("Fork").rotation.x = 0.58;
        root.traverse((o) => {
          if (o.name.startsWith("Hydrogen") || o.name.startsWith("CH"))
            o.visible = s.atoms;
        });
      } else if (id === "cleaning") {
        const start = performance.now();
        function step() {
          const t = s.test
            ? Math.min(1, (performance.now() - start) / 1450)
            : 0;
          for (let i = 0; i < 3; i++) {
            get("Test" + i).position.y = 0.137 - 0.066 * Math.sin(t * Math.PI);
            get("Tint" + i).material.color.set(
              t > 0.31 ? [0x13a054, 0x1043ee, 0x7120bc][i] : 0xfffbee,
            );
          }
          draw();
          if (s.test && t < 1) frame = requestAnimationFrame(step);
        }
        step();
      }
      draw();
    },
  };
}
