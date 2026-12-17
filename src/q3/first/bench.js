import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { inks } from "./science.js";
export function bench(canvas, titrate, layer, event) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.05, 90);
  const controls = new OrbitControls(camera, canvas);
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pm.fromScene(room, 0.04);
  scene.environmentIntensity = 0.58;
  scene.environment = env.texture;
  room.dispose();
  pm.dispose();
  if (!titrate) {
    controls.minAzimuthAngle = -0.76;
    controls.maxAzimuthAngle = 0.76;
  }
  controls.enablePan = false;
  controls.minAzimuthAngle = -0.59;
  controls.maxAzimuthAngle = 0.59;
  controls.touches.TWO = T.TOUCH.DOLLY_PAN;
  const xs = [-1.94, 0, 1.94];
  const pins = [...layer.querySelectorAll(".pin")],
    grip = layer.querySelector(".grip");
  let active = -1,
    touched = null,
    record = 0,
    prepared = false,
    moving = false;
  const cursor = new T.Raycaster();
  function screen(x, y, z = 0) {
    const u = new T.Vector3(x, y, z).project(camera);
    return [
      ((u.x + 1) * canvas.clientWidth) / 2,
      ((1 - u.y) * canvas.clientHeight) / 2,
    ];
  }
  function locate(el, x, y, visible = true) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    el.hidden = !visible || x < 0 || x > w || y < 0 || y > h;
    el.style.left = Math.max(25, Math.min(w - 25, x)) + "px";
    el.style.top = Math.max(25, Math.min(h - 25, y)) + "px";
  }
  function sync() {
    if (!titrate) {
      let last = -1000;
      pins.forEach((el, i) => {
        const [x, y] = screen(xs[i], 0.48);
        locate(
          el,
          x,
          Math.min(canvas.clientHeight - 24, y + 14),
          y < canvas.clientHeight + 60,
        );
        if (!el.hidden) {
          el.classList.toggle(
            "compact",
            x - last < 71 || (i < 2 && screen(xs[i + 1], 0.48)[0] - x < 71),
          );
          last = x;
        }
      });
      const obj = drops[0][0];
      locate(grip, ...screen(obj.position.x, 4.8), !moving);
    } else
      locate(
        grip,
        ...(prepared ? screen(0, 2.87, 0.16) : screen(1.73, 2.04)),
        !moving,
      );
  }
  function local(e) {
    let b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }
  function hit(x, y) {
    let best = -1,
      dist = Infinity;
    xs.forEach((v, i) => {
      const [a, b] = screen(v, 3.71),
        [c, d] = screen(v, 0.35);
      let k = Math.max(0, Math.min(1, (y - b) / (d - b)));
      let delta = Math.abs(a + (c - a) * k - x);
      if (
        delta < dist &&
        delta < Math.max(25, Math.abs(screen(v + 0.62, 3.71)[0] - a)) &&
        y > b - 48 &&
        y < d + 22
      ) {
        best = i;
        dist = delta;
      }
    });
    return best;
  }
  const abort = new AbortController();
  const pointers = new Map();
  let pinch = 0,
    ownPinch = false;
  function gap() {
    let [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  function on(name, fn) {
    layer.addEventListener(name, fn, { capture: true, signal: abort.signal });
  }
  function cancel() {
    if (!touched) return;
    touched = null;
    controls.enabled = true;
    if (titrate && prepared) handle.rotation.z = 0;
    if (!titrate) drops[0][0].position.x = 0;
    for (const pin of pins) pin.classList.remove("aim");
    draw();
  }
  on("pointerdown", (e) => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, local(e));
    if (pointers.size > 1) {
      if (touched || ownPinch) {
        ownPinch = true;
        pinch = gap();
        layer.setPointerCapture(e.pointerId);
        cancel();
        e.stopPropagation();
      }
      return;
    }
    if (moving || e.target.closest("button:not(.grip)")) return;
    const [x, y] = local(e);
    let index = titrate ? -1 : hit(x, y);
    const start =
      e.target.closest(".grip") ||
      (titrate &&
        !prepared &&
        Math.hypot(x - screen(1.65, 2.22)[0], y - screen(1.65, 2.22)[1]) <
          canvas.clientHeight * 0.1);
    if (start || index >= 0) {
      controls.enabled = false;
      touched = { id: e.pointerId, x, y, index, tool: !!start };
      layer.setPointerCapture(e.pointerId);
      e.preventDefault();
      e.stopPropagation();
    }
  });
  on("pointermove", (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, local(e));
    if (ownPinch && pointers.size === 2) {
      let d = gap(),
        dist = controls.getDistance();
      camera.position
        .sub(controls.target)
        .setLength(
          T.MathUtils.clamp(
            (dist * pinch) / d,
            controls.minDistance,
            controls.maxDistance,
          ),
        )
        .add(controls.target);
      pinch = d;
      controls.update();
      draw();
      return;
    }
    if (touched?.id !== e.pointerId) return;
    const [x, y] = local(e);
    if (titrate) {
      if (prepared)
        handle.rotation.z = Math.min(1.57, Math.abs(y - touched.y) * 0.025);
    } else {
      const pick = hit(x, y);
      pins.forEach((pin, i) => pin.classList.toggle("aim", pick === i));
      cursor.setFromCamera(
        new T.Vector2(
          (x / canvas.clientWidth) * 2 - 1,
          1 - (y / canvas.clientHeight) * 2,
        ),
        camera,
      );
      const at = cursor.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 0, 1), 0),
        new T.Vector3(),
      );
      drops[0][0].position.x =
        pick >= 0 ? xs[pick] : Math.max(-2.7, Math.min(2.7, at?.x || 0));
    }
    draw();
  });
  function end(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) ownPinch = false;
    if (touched?.id !== e.pointerId) return;
    const [x, y] = local(e),
      d = touched,
      idx = titrate ? -1 : hit(x, y);
    cancel();
    if (
      e.type !== "pointerup" ||
      moving ||
      x < 0 ||
      y < 0 ||
      x > canvas.clientWidth ||
      y > canvas.clientHeight
    )
      return;
    if (titrate) event(-1);
    else if (idx >= 0) event(idx);
    else if (d.tool) event(-2);
  }
  on("pointerup", end);
  window.addEventListener(
    "pointerup",
    (e) => {
      if (!layer.contains(e.target)) {
        pointers.delete(e.pointerId);
        if (!pointers.size) ownPinch = false;
      }
    },
    { signal: abort.signal },
  );
  window.addEventListener(
    "blur",
    () => {
      pointers.clear();
      ownPinch = false;
      cancel();
    },
    { signal: abort.signal },
  );
  on("pointercancel", end);
  on("lostpointercapture", (e) => {
    if (touched?.id === e.pointerId) cancel();
  });

  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = 1.56;
  const key = new T.DirectionalLight(0xffffff, 0.94);
  key.position.set(4, 7, 4);
  scene.add(key, new T.HemisphereLight(0xe9faff, 0x778da4, 0.44));
  const mat = (color, metalness = 0, roughness = 0.31, opacity = 1) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
  const steel = mat(0xbccdda, 0.9, 0.21),
    dark = mat(0x14394a, 0.38),
    green = mat(0x008d80, 0.28),
    white = mat(0xf7fbff);
  const glass = mat(0x72a8bc, 0.07, 0.1, 0.14),
    rim = mat(0xbce5f0, 0.35, 0.1, 0.7);
  function mesh(geo, m, x, y, z, parent = scene) {
    const o = new T.Mesh(geo, m);
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function cyl(x, y, z, r, h, m, r2 = r, p) {
    return mesh(new T.CylinderGeometry(r, r2, h, 64), m, x, y, z, p);
  }
  function box(x, y, z, w, h, d, m) {
    return mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
  }
  function ring(x, y, r, t, m) {
    const o = mesh(new T.TorusGeometry(r, t, 12, 72), m, x, y, 0);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  function lathe(x, points, m) {
    return mesh(
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        72,
      ),
      m,
      x,
      0,
      0,
    );
  }
  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 128;
  const ctx = shadow.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(12,47,68,.55)");
  g.addColorStop(1, "rgba(12,47,68,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(shadow);
  function shade(x, w, d) {
    const o = mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      x,
      0,
      0,
    );
    o.rotation.x = -Math.PI / 2;
  }
  const liquids = [],
    papers = [],
    drops = [];
  let jar, stream, jarWater, jarSurface, fluid, column, handle, drop, meniscus;
  if (!titrate) {
    shade(0, 8, 2.7);
    box(0, 0.15, 0, 6.3, 0.22, 1.48, dark);
    box(0, 0.28, 0, 6.26, 0.045, 1.44, steel);
    for (const x of [-2.91, 2.91]) {
      cyl(x, 1.48, 0, 0.082, 2.4, steel);
      cyl(x, 2.66, 0, 0.14, 0.18, green);
      cyl(x, 0.4, 0, 0.17, 0.2, dark);
    }
    box(0, 2.58, -0.59, 6, 0.19, 0.14, dark);
    for (const x of [-1.94, 0, 1.94]) {
      cyl(x, 0.37, 0, 0.55, 0.14, green);
      ring(x, 0.46, 0.44, 0.055, dark);
      lathe(
        x,
        [
          [0, 0.31],
          [0.26, 0.38],
          [0.39, 0.51],
          [0.45, 0.73],
          [0.45, 3.66],
          [0.5, 3.71],
          [0.417, 3.71],
          [0.417, 0.73],
          [0.36, 0.55],
          [0.24, 0.42],
          [0, 0.35],
        ],
        glass,
      );
      ring(x, 3.71, 0.48, 0.04, rim);
      ring(x, 2.58, 0.492, 0.058, steel);
      const liq = lathe(
        x,
        [
          [0, 0.36],
          [0.24, 0.43],
          [0.36, 0.56],
          [0.412, 0.75],
          [0.412, 1.99],
          [0.38, 1.97],
          [0, 1.97],
        ],
        mat("#81cce1", 0.03, 0.36, 0.99),
      );
      liquids.push(liq);
      ring(x, 1.985, 0.399, 0.014, rim);
      for (let i = 0; i < 11; i++)
        box(
          x + 0.12,
          1 + i * 0.215,
          0.432,
          i % 5 ? 0.1 : 0.23,
          0.018,
          0.012,
          white,
        );
      const p = box(x, 3.07, 0, 0.31, 2.4, 0.035, white);
      papers.push([p, box(x, 2.38, 0.024, 0.308, 0.88, 0.018, mat("white"))]);
      const pip = new T.Group();
      scene.add(pip);
      pip.position.set(x, 4.03, 0);
      cyl(0, 0.55, 0, 0.102, 0.66, rim, 0.102, pip);
      cyl(0, 0.11, 0, 0.1, 0.22, steel, 0.026, pip);
      cyl(0, 1, 0, 0.135, 0.39, green, 0.135, pip);
      const bead = mesh(
        new T.SphereGeometry(0.071, 20, 16),
        mat("#53b8d5"),
        x,
        4,
        0,
      );
      drops.push([pip, bead]);
    }
  } else {
    shade(0, 6, 2.6);
    jar = new T.Group();
    scene.add(jar);
    jar.position.set(0, 2.49, 0.04);
    const vessel = lathe(
      0.52,
      [
        [0, -1.26],
        [0.446, -1.26],
        [0.46, -1.2],
        [0.46, 0],
        [0.425, 0],
        [0.425, -1.2],
        [0, -1.2],
      ],
      glass,
    );
    jar.add(
      vessel,
      ring(0.52, 0, 0.45, 0.03, rim),
      ring(0.52, -1.23, 0.432, 0.026, rim),
    );
    for (let i = 0; i <= 8; i++)
      jar.add(
        box(
          0.52,
          -1.11 + 0.12 * i,
          0.466,
          i % 2 ? 0.12 : 0.24,
          0.019,
          0.01,
          dark,
        ),
      );
    jarWater = mesh(
      new T.BufferGeometry(),
      new T.MeshStandardMaterial({
        color: 0x72b6cf,
        roughness: 0.17,
        transparent: true,
        opacity: 0.83,
        side: T.DoubleSide,
      }),
      0,
      0,
      0,
      jar,
    );
    stream = cyl(0, 1, 0, 0.048, 1, mat("#68bcd8", 0.04, 0.18, 0.77));

    box(-0.61, 0.105, 0, 3.42, 0.2, 1.98, dark);
    box(0, 0.23, 0, 2.02, 0.06, 1.72, white);
    cyl(-1.62, 3.46, 0, 0.075, 6.6, steel);
    cyl(-1.62, 0.36, 0, 0.2, 0.33, green);
    for (const y of [3.94, 5.99]) {
      box(-0.82, y, -0.15, 1.7, 0.115, 0.15, steel);
      cyl(-1.62, y, 0, 0.16, 0.27, dark);
      ring(0, y, 0.213, 0.034, green);
    }
    lathe(
      0,
      [
        [0, 0.266],
        [0.81, 0.266],
        [0.88, 0.34],
        [0.86, 0.47],
        [0.305, 1.59],
        [0.303, 2.1],
        [0.34, 2.13],
        [0.265, 2.13],
        [0.265, 1.57],
        [0.814, 0.46],
        [0.8, 0.32],
        [0, 0.32],
      ],
      glass,
    );
    ring(0, 2.13, 0.32, 0.036, rim);
    ring(0, 0.31, 0.81, 0.03, rim);
    fluid = cyl(0, 0.5, 0, 0.7, 1, mat("#a7d2db", 0, 0.19, 0.86), 0.797);
    meniscus = ring(0, 0.7, 0.7, 0.018, rim);
    for (let i = 0; i < 6; i++)
      box(
        0.09,
        0.54 + i * 0.145,
        0.81 - i * 0.071,
        i % 2 ? 0.11 : 0.23,
        0.018,
        0.024,
        white,
      );
    lathe(
      0,
      [
        [0, 2.33],
        [0.047, 2.33],
        [0.07, 2.8],
        [0.18, 3.2],
        [0.18, 6.72],
        [0.147, 6.72],
        [0.147, 3.2],
        [0.04, 2.8],
        [0, 2.33],
      ],
      glass,
    );
    ring(0, 6.72, 0.17, 0.025, rim);
    column = cyl(0, 5, 0, 0.143, 3, mat("#67a7bc", 0, 0.16, 0.67));
    cyl(0, 3.07, 0, 0.14, 0.36, rim, 0.05);
    cyl(0, 2.87, 0, 0.155, 0.21, dark);
    handle = box(0, 2.87, 0.16, 0.68, 0.103, 0.12, green);
    for (let i = 0; i <= 50; i++)
      box(
        0.04,
        6.54 - i * 0.064,
        0.181,
        i % 5 ? 0.08 : 0.21,
        0.013,
        0.014,
        dark,
      );
    drop = mesh(
      new T.SphereGeometry(0.066, 18, 12),
      mat("#55c8ea"),
      0,
      2.32,
      0,
    );
  }
  let frame,
    prev,
    volume = 0;
  function draw() {
    renderer.render(scene, camera);
    sync();
  }
  // Integrate the cross sections of the cylindrical foot and conical flask.
  function radius(h) {
    return 0.797 - 0.49 * Math.max(0, h - 0.14);
  }
  function capacity(h) {
    let r = radius(h);
    return (
      Math.min(0.14, h) * 0.797 ** 2 +
      (Math.max(0, h - 0.14) * (0.797 ** 2 + 0.797 * r + r * r)) / 3
    );
  }
  function height(n) {
    let lo = 0,
      hi = 1.24;
    const target = capacity(0.206) * (1 + n / 1000);
    for (let i = 0; i < 18; i++) {
      const mid = (hi + lo) / 2;
      if (capacity(mid) < target) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  // Vertical slices of a tilted cylinder. Integrate the filled section under a horizontal plane.
  function pour(t) {
    const angle = 0.49 + t * (Math.PI / 2 - 0.49);
    jar.rotation.z = angle;
    let vertices = [],
      area = 0;
    const strip = (a, b, c, d) =>
      vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    let prev;
    for (let i = 0; i <= 56; i++) {
      let u = -0.425 + (i * 0.85) / 56,
        z = Math.sqrt(Math.max(0, 0.425 ** 2 - u * u));
      let top = Math.max(-1.2, Math.min(0, -(u + 0.425) * Math.tan(angle)));
      let ring = [
        [u + 0.52, top, z],
        [u + 0.52, top, -z],
        [u + 0.52, -1.2, -z],
        [u + 0.52, -1.2, z],
      ];
      if (prev)
        for (let k = 0; k < 4; k++)
          strip(prev[k], prev[(k + 1) % 4], ring[(k + 1) % 4], ring[k]);
      area += (1.2 + top) * 2 * z;
      prev = ring;
    }
    jarWater.geometry.dispose();
    jarWater.geometry = new T.BufferGeometry();
    jarWater.geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(vertices, 3),
    );
    jarWater.geometry.computeVertexNormals();
    return area;
  }
  const full = titrate ? pour(0) : 0;
  function update(
    m,
    v,
    anim,
    mask = 0,
    target = -1,
    filled = true,
    finish = () => {},
  ) {
    cancelAnimationFrame(frame);
    cancel();
    const old = volume,
      start = performance.now();
    const filling = titrate && !prepared && filled;
    moving = anim;
    prepared = filled;
    active = m;
    record = mask;
    volume = v;
    function step(now) {
      const t = anim ? Math.min(1, (now - start) / (filling ? 1550 : 720)) : 1;
      moving = t < 1;
      if (titrate) {
        jar.visible = !filled || (filling && moving);
        const u = filling ? Math.max(0, (t - 0.28) / 0.72) : 0;
        jar.position.x = 0.9 * Math.max(0, 1 - (filling ? t : 0) / 0.28);
        const fraction = jar.visible ? Math.max(0, 1 - pour(u) / full) : 1;
        const n = old + (v - old) * t;
        const h =
            filling || !filled ? height(1000 * (fraction - 1)) : height(n),
          r = radius(h);
        fluid.visible = meniscus.visible = h > 0.002;
        stream.visible = filling && t > 0.28 && t < 0.98;
        stream.position.set(
          0.095 * Math.cos(jar.rotation.z),
          1.43 + h / 2,
          0.04,
        );
        stream.scale.set(0.92 - t * 0.65, 2.24 - h, 0.92 - t * 0.65);
        fluid.scale.y = h;
        fluid.position.y = 0.32 + h / 2;
        if (prev !== r) {
          fluid.geometry.dispose();
          fluid.geometry = new T.CylinderGeometry(r, 0.797, 1, 64);
          prev = r;
        }
        meniscus.position.y = 0.32 + h;
        meniscus.scale.setScalar(r / 0.7);
        column.scale.y = (3.34 - n * 0.00128) / 3;
        column.position.y = 3.2 + 1.5 * column.scale.y;
        handle.rotation.z = moving && !filling ? 1.57 : 0;
        drop.visible = moving && !filling;
        drop.position.y =
          2.32 - ((t * (v - old > 10 ? 4 : 1)) % 1) * (2.02 - h);
        const label = layer.querySelector(".readout");
        if (label)
          label.textContent = jar.visible
            ? "HCl · " +
              (10 * (1 - fraction)).toFixed(2).replace(".", ",") +
              " мл"
            : "NaOH · " + (25 - n / 100).toFixed(2).replace(".", ",") + " мл";
      } else {
        const tip = drops[0][0];
        tip.position.x = target >= 0 && moving ? xs[target] : 0;
        tip.visible = m !== 3;
        for (let i = 0; i < 3; i++) {
          const o = liquids[i],
            bead = drops[i][1],
            tested = mask & (1 << i);
          if (i) drops[i][0].visible = false;
          bead.visible = m !== 3 && i === target && t < 0.61;
          bead.position.y = 4 - 2.04 * (t / 0.61) ** 2;
          papers[i].forEach((a, j) => {
            a.visible = m === 3 && !!tested;
            a.position.y =
              (j ? 2.38 : 3.07) + (i === target ? Math.max(0, 0.6 - t) * 3 : 0);
          });
          if (m === 3)
            papers[i][1].material.color.set(
              i !== target || t > 0.55 ? inks[3][2][i] : "white",
            );
          o.material.color.set("#b8d7dc");
          if (tested && m !== 3 && inks[m][2][i])
            o.material.color.lerp(
              new T.Color(inks[m][2][i]),
              target === i ? Math.max(0, (t - 0.61) / 0.39) : 1,
            );
        }
      }
      draw();
      if (moving) frame = requestAnimationFrame(step);
      else finish();
    }
    step(start);
  }
  function home() {
    const a = canvas.clientWidth / canvas.clientHeight;
    camera.aspect = a;
    camera.updateProjectionMatrix();
    const d = Math.max(titrate ? 15.3 : 12.2, (titrate ? 6 : 14) / a);
    controls.target.set(titrate ? -0.12 : 0, titrate ? 3.34 : 2.48, 0);
    camera.position
      .copy(controls.target)
      .add(new T.Vector3(0.09, 0.18, 1).multiplyScalar(d));
    controls.minDistance = d * 0.62;
    controls.maxDistance = d * 1.45;
    controls.update();
    draw();
  }
  controls.addEventListener("change", draw);
  const ro = new ResizeObserver(() => {
    if (canvas.clientWidth && canvas.clientHeight) {
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      home();
    }
  });
  ro.observe(canvas);
  home();
  return {
    home,
    update,
    dispose() {
      cancelAnimationFrame(frame);
      abort.abort();
      ro.disconnect();
      controls.dispose();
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
