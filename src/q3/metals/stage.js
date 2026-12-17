import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { progress, ml } from "./science.js";
export function stage(canvas, pins) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 0.1, 60);
  const orbit = new OrbitControls(cam, canvas);
  orbit.enablePan = false;
  orbit.minPolarAngle = 1.02;
  orbit.maxPolarAngle = 1.54;
  orbit.minAzimuthAngle = -0.48;
  orbit.maxAzimuthAngle = 0.48;
  const envGen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = envGen.fromScene(room, 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.83;
  room.dispose();
  envGen.dispose();
  const key = new T.DirectionalLight(0xfffbef, 1.4);
  key.position.set(4, 7, 5);
  scene.add(key, new T.HemisphereLight(0xffffff, 0x778b9a, 0.46));
  function mat(color, metalness = 0, roughness = 0.26, opacity = 1) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
    });
  }
  const steel = mat(0xb5c9d4, 0.94, 0.17),
    teal = mat(0x008473, 0.3),
    dark = mat(0x122e40, 0.27),
    rubber = mat(0x344152, 0.06, 0.6),
    ice = mat(0x82b4cc, 0.22, 0.1, 0.19),
    rim = mat(0x94becd, 0.37, 0.11, 0.72),
    liquid = mat(0x80c8de, 0.1, 0.14, 0.48),
    clear = mat(0xf6ffff, 0.24, 0.07, 0.69),
    black = mat(0x112734);
  const metals = [mat(0x9faabc, 0.83, 0.39), mat(0xd37239, 0.86, 0.29)];
  const ball = new T.SphereGeometry(1, 12, 10);
  const grain = new T.DodecahedronGeometry(0.132, 0);
  const base = document.createElement("canvas");
  base.width = base.height = 128;
  const ctx = base.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#12344899");
  g.addColorStop(1, "#12344800");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(base);
  function rig(offset) {
    const root = new T.Group();
    root.position.x = offset;
    scene.add(root);
    function mesh(geo, m, x, y, z = 0, parent = root) {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    }
    function cyl(x, y, r, h, m, z = 0, r2 = r) {
      return mesh(new T.CylinderGeometry(r, r2, h, 64), m, x, y, z);
    }
    function bar(x, y, r, w, m) {
      const o = cyl(x, y, r, w, m);
      o.rotation.z = Math.PI / 2;
      return o;
    }
    function ring(y, r, t, m) {
      const o = mesh(new T.TorusGeometry(r, t, 10, 64), m, 0, y);
      o.rotation.x = Math.PI / 2;
    }
    function lathe(points, m) {
      return mesh(
        new T.LatheGeometry(
          points.map(([r, y]) => new T.Vector2(r, y)),
          72,
        ),
        m,
        0,
        0,
      );
    }
    function box(x, y, z, w, h, d, m) {
      return mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
    }
    mesh(
      new T.PlaneGeometry(4.1, 2.7),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      0,
      -0.02,
    ).rotation.x = -Math.PI / 2;
    cyl(0, 0.065, 1.25, 0.13, dark);
    cyl(0, 0.15, 1.2, 0.045, steel);
    ring(0.12, 1.22, 0.018, teal);
    cyl(-1.27, 2.06, 0.046, 4.05, steel, -0.37);
    cyl(-1.27, 0.11, 0.175, 0.2, dark, -0.37);
    box(-0.91, 3.79, -0.35, 0.8, 0.11, 0.14, steel);
    cyl(-1.27, 3.79, 0.093, 0.29, teal, -0.37);
    box(-0.62, 3.8, -0.2, 0.108, 0.135, 0.38, steel);
    lathe(
      [
        [0, 0.177],
        [0.946, 0.177],
        [1.014, 0.204],
        [1.038, 0.265],
        [1.015, 0.38],
        [0.35, 1.91],
        [0.323, 2.04],
        [0.323, 2.57],
        [0.379, 2.6],
        [0.375, 2.66],
        [0.273, 2.66],
        [0.27, 2.04],
        [0.301, 1.9],
        [0.971, 0.38],
        [0.99, 0.27],
        [0.92, 0.226],
        [0, 0.226],
      ],
      ice,
    );
    ring(0.224, 1, 0.029, rim);
    ring(2.62, 0.357, 0.038, rim);
    lathe(
      [
        [0, 0.235],
        [0.93, 0.235],
        [0.98, 0.28],
        [0.96, 0.38],
        [0.57, 1.25],
        [0.547, 1.23],
        [0, 1.23],
      ],
      liquid,
    );
    ring(1.245, 0.558, 0.012, rim);
    for (let i = 0; i < 9; i++)
      box(
        0.07,
        0.51 + i * 0.133,
        0.962 - i * 0.059,
        i % 2 ? 0.112 : 0.23,
        0.017,
        0.017,
        white,
      );
    const plug = new T.Group();
    root.add(plug);
    const bung = cyl(0, 2.7, 0.362, 0.36, rubber, 0, 0.248);
    const neck = cyl(0, 2.9, 0.11, 0.11, teal);
    const pipe = new T.CatmullRomCurve3(
      [
        [0, 2.43],
        [0, 2.99],
        [-0.15, 3.14],
        [-1.01, 3.16],
        [-1.17, 3.31],
        [-1.17, 3.67],
        [-1.05, 3.8],
        [-0.83, 3.8],
      ].map((pt) => new T.Vector3(...pt, 0)),
    );
    const tube = mesh(
      new T.TubeGeometry(pipe, 80, 0.061, 12, false),
      mat(0x438899, 0.16, 0.19, 0.88),
      0,
      0,
    );
    plug.add(bung, neck, tube);
    bar(-0.87, 3.8, 0.105, 0.26, teal);
    bar(-0.735, 3.8, 0.246, 0.06, steel);
    bar(0.145, 3.8, 0.231, 1.77, ice);
    bar(1.04, 3.8, 0.29, 0.062, dark);
    for (let i = 0; i <= 20; i++)
      box(
        -0.69 + 0.08 * i,
        3.87,
        0.23,
        0.013,
        i % 5 ? 0.098 : 0.22,
        0.015,
        black,
      );
    const plunger = new T.Group();
    root.add(plunger);
    plunger.add(
      bar(-0.626, 3.8, 0.199, 0.12, dark),
      bar(0.301, 3.8, 0.055, 1.76, steel),
      bar(1.21, 3.8, 0.211, 0.08, teal),
    );
    const head = bar(-0.69, 3.8, 0.19, 0.001, mat(0x46bba2, 0.15, 0.2, 0.47));
    const tray=cyl(0,1.45,.383,.05,steel);const chips = new T.Group();
    root.add(chips);
    for (let k = 0; k < 10; k++) {
      let x = 0.5 * Math.sin(k * 2.4) * Math.sqrt(k / 9),
        z = 0.49 * Math.cos(k * 2.4) * Math.sqrt(k / 9);
      const o = mesh(grain, metals[0], x, 0.339, z, chips);
      o.rotation.set(0.2 * k, 0.37 * k, 0.1 * k);
      o.scale.set(0.88, 0.69, 1.11);
    }
    const bubbles = Array.from({ length: 38 }, () => mesh(ball, clear, 0, 0));
    return {
      root,
      update(i, t, loaded) {
        const f = i === 0 ? progress(t) : 0;
        chips.position.y = loaded ? 0 : 1.21;
        chips.scale.x = chips.scale.z = loaded ? 1 : 0.6;
        chips.visible = i >= 0;
        plug.visible = !!loaded; tray.visible=!loaded&&i>=0;
        for (const c of chips.children) c.material = metals[i] || metals[0];
        chips.scale.y = 1;
        chips.children.forEach((c, k) => {
          c.visible = f < 1 && k >= Math.floor(f * 9);
          const s = Math.cbrt(((1 - f) * 10) / (10 - Math.floor(f * 9)));
          c.scale.set(0.88 * s, 0.69 * s, 1.11 * s);
          c.position.y = 0.236 + 0.1 * s;
        });
        bubbles.forEach((o, k) => {
          const u = (t * 0.55 + k * 0.378) % 1;
          o.visible =
            i === 0 && t > 0 && t < 60 && k < 38 * (1 - t / 60) ** 0.6;
          o.position.set(
            0.39 * Math.sin(2.36 * k) + 0.03 * Math.sin(13 * u + k),
            0.42 + u * 0.795,
            0.42 * Math.cos(k * 2.36),
          );
          o.scale.setScalar((0.018 + 0.008 * (k % 5)) * (0.68 + u * 0.48));
        });
        const x = ml(t, i) * 0.08;
        plunger.position.x = x;
        head.visible = x > 0;
        head.scale.y = 1000 * x;
        head.position.x = -0.69 + x / 2;
      },
    };
  }
  const white = mat(0xffffff);
  const rigs = [rig(-2.38), rig(1.91)];
  function draw() {
    renderer.render(scene, cam);
    rigs.forEach(({ root }, i) => {
      const point = new T.Vector3(root.position.x, 0.46, 0.62).project(cam),
        el = pins[i];
      const x = ((point.x + 1) * canvas.clientWidth) / 2;
      el.hidden = x < 0 || x > canvas.clientWidth;
      el.style.left = Math.max(45, Math.min(canvas.clientWidth - 45, x)) + "px";
      el.style.top =
        Math.max(
          29,
          Math.min(
            canvas.clientHeight - 30,
            ((1 - point.y) * canvas.clientHeight) / 2 + 25,
          ),
        ) + "px";
    });
  }
  function home() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const d = Math.max(10.5, 17.9 / cam.aspect);
    orbit.target.set(0.15, 1.94, 0);
    cam.position.set(0.2, 1.94 + d * 0.14, d);
    orbit.minDistance = d * 0.57;
    orbit.maxDistance = d * 1.35;
    orbit.update();
    draw();
  }
  const ro = new ResizeObserver(home);
  ro.observe(canvas);
  orbit.addEventListener("change", draw);
  home();
  return {
    home,
    show(slots, t, loaded) {
      rigs.forEach((o, i) => o.update(slots[i], t, loaded));
      draw();
    },
    dispose() {
      ro.disconnect();
      orbit.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      map.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
