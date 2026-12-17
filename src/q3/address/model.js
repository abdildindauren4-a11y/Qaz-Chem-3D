import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
export function build(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  const scene = new T.Scene(),
    c = new T.PerspectiveCamera(33, 1, 0.1, 90),
    control = new OrbitControls(c, canvas);
  control.enablePan = false;
  const main = new T.DirectionalLight(0xfffaff, 2.7);
  main.position.set(-3, 5, 6);
  const back = new T.DirectionalLight(0x84d7ff, 3);
  back.position.set(2, -1, -3);
  scene.add(main, back, new T.HemisphereLight(0xffffff, 0x4f678a, 1.2));
  const geo = new T.SphereGeometry(1, 28, 20);
  const mat = (color, emissive = 0) =>
    new T.MeshStandardMaterial({
      color,
      emissive,
      metalness: 0.21,
      roughness: 0.26,
    });
  const red = mat(0xff594a),
    blue = mat(0x7793bf),
    gold = mat(0xffc249, 0x9b4900),
    cyan = mat(0x61fff0, 0x056f75);
  function ball(m, r) {
    let o = new T.Mesh(geo, m);
    o.scale.setScalar(r);
    scene.add(o);
    return o;
  }
  const nucleons = Array.from({ length: 40 }, () => ball(red, 0.18));
  const shells = Array.from({ length: 4 }, (_, i) => {
    const ring = new T.Mesh(
      new T.TorusGeometry(1, 0.006, 8, 180),
      new T.MeshBasicMaterial({
        color: 0x76c2d1,
        transparent: true,
        opacity: 0.66,
      }),
    );
    scene.add(ring);
    return { ring, es: Array.from({ length: 8 }, () => ball(cyan, 0.107)) };
  });
  const lattice = [];
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      for (let k = -4; k <= 4; k++)
        if ((i + j + k) % 2 === 0) lattice.push(new T.Vector3(i, j, k));
  lattice.sort((a, b) => a.lengthSq() - b.lengthSq() || a.y - b.y);
  let phase = 0,
    frame,
    go = false,
    prev = 0;
  const draw = () => r.render(scene, c);
  function show(d, counts, motion) {
    const size = 0.184 * Math.cbrt(24 / d.mass);
    nucleons.forEach((o, i) => {
      o.visible = i < d.mass;
      o.material =
        Math.floor(((i + 1) * d.z) / d.mass) > Math.floor((i * d.z) / d.mass)
          ? red
          : blue;
      o.scale.setScalar(size);
      o.position
        .copy(lattice[i])
        .multiplyScalar(size * 1.28)
        .applyEuler(new T.Euler(0.43, 0.53, 0.19));
    });
    shells.forEach(({ ring, es }, k) => {
      ring.visible = k < d.period;
      const radius = d.period === 1 ? 2.58 : 1.34 + k * (1.57 / (d.period - 1));
      ring.scale.setScalar(radius);
      const outer = k === d.period - 1;
      ring.material.color.set(outer ? 0xffc967 : 0x76c2d1);
      es.forEach((e, j) => {
        e.visible = j < counts[k];
        e.material = outer ? gold : cyan;
      });
    });
    function tick(time) {
      if (go && prev) phase += Math.min(0.06, (time - prev) / 1000) * 0.35;
      prev = time;
      shells.forEach(({ ring, es }, k) =>
        es.forEach((e, j) => {
          if (!e.visible) return;
          const a =
            phase * (1 - k * 0.18) + (Math.PI * 2 * j) / counts[k] + 0.42 * k;
          e.position.set(
            Math.cos(a) * ring.scale.x,
            Math.sin(a) * ring.scale.y,
            0,
          );
        }),
      );
      draw();
      if (go) frame = requestAnimationFrame(tick);
    }
    cancelAnimationFrame(frame);
    go = motion;
    prev = 0;
    tick(0);
  }
  function home() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!h || !w) return;
    c.aspect = w / h;
    c.updateProjectionMatrix();
    r.setSize(w, h, false);
    const z = 12.2 / Math.min(1, c.aspect);
    c.position.set(0.2, 2.8, z);
    control.minDistance = z * 0.48;
    control.maxDistance = z * 1.5;
    control.update();
    draw();
  }
  const ro = new ResizeObserver(home);
  ro.observe(canvas);
  control.addEventListener("change", draw);
  home();
  return {
    home,
    show,
    dispose() {
      cancelAnimationFrame(frame);
      control.dispose();
      ro.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      [red, blue, cyan, gold].forEach((m) => m.dispose());
      r.dispose();
    },
  };
}
