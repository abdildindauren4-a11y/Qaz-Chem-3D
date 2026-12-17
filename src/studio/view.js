import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { assays, closed, emf, sol, parts, sides, info } from "./chem";
export const url = (name) => window.studioFiles?.[name] || name;
const V = (...x) => new T.Vector3(...x);
const smooth = (t) => T.MathUtils.smoothstep(t, 0, 1);
function dispose(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    o.material?.map?.dispose();
    o.material?.dispose();
  });
}
export function make(canvas, p, onAction, notify) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.07;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.004, 4),
    ctl = new OrbitControls(cam, canvas);
  const tester = p === 19,
    cell = p === 48,
    weigh = p === 25,
    gas = p === 9 || p === 52,
    a = assays[p],
    n = a ? a[0].length : 1,
    scale = tester || cell || weigh || gas ? 1 : 0.69;
  const origin = V(
    0,
    tester
      ? 0.032
      : p === 73
        ? 0.106
        : p === 24
          ? 0.084
          : cell
            ? 0.075
            : weigh
              ? 0.049
              : gas
                ? 0.079
                : 0.053,
    0,
  );
  ctl.target.copy(origin);
  ctl.enablePan = false;
  ctl.maxPolarAngle = 1.52;
  ctl.minPolarAngle = 0.3;
  ctl.minDistance = 0.135;
  ctl.maxDistance = 1.45;
  let aux,
    pip,
    bottle,
    stream,
    raf,
    dead,
    loaded,
    rig,
    env,
    state,
    render = () => {},
    trigger,
    down;
  const draw = () => {
    if (!dead && loaded) r.render(scene, cam);
  };
  ctl.addEventListener("change", draw);
  function home() {
    const distance =
      (tester || cell || weigh || gas
        ? 0.49
        : p === 73 || p === 24
          ? 0.48
          : n === 5
            ? 0.45
            : n === 1
              ? 0.25
              : 0.35) *
      Math.max(
        1,
        (tester || cell || weigh || gas ? 1.44 : n === 5 ? 1.64 : 1.29) /
          cam.aspect,
      );
    cam.position
      .copy(origin)
      .add(
        (tester ? V(0.06, 0.67, 0.74) : V(0.05, 0.36, 0.93)).multiplyScalar(
          distance,
        ),
      );
    ctl.update();
    draw();
  }
  const ro = new ResizeObserver(() => {
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    r.setSize(w, h, false);
    home();
  });
  ro.observe(canvas);
  let key = new T.DirectionalLight(0xfff9e9, 2.45);
  key.position.set(-0.32, 0.57, 0.27);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -0.27,
    right: 0.27,
    top: 0.27,
    bottom: -0.27,
    near: 0.05,
    far: 1.6,
  });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.00024;
  scene.add(key, new T.HemisphereLight(0xf3fcff, 0x9fb6c7, 1.42));
  const ground = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShadowMaterial({ opacity: 0.25 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = scale === 1 ? -0.013 : 0;
  ground.receiveShadow = true;
  scene.add(ground);
  const ray = new T.Raycaster();
  const coords = (x, y) => {
    const b = canvas.getBoundingClientRect();
    return new T.Vector2(
      ((x - b.left) * 2) / b.width - 1,
      1 - (2 * (y - b.top)) / b.height,
    );
  };
  function hit(x, y) {
    ray.setFromCamera(coords(x, y), cam);
    for (const h of ray.intersectObjects(scene.children, true)) {
      let o = h.object;
      while (o) {
        if (o.userData.act != null) return o.userData.act;
        o = o.parent;
      }
    }
  }
  canvas.onpointerdown = (e) => (down = [e.clientX, e.clientY]);
  canvas.onpointerup = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7)
      return;
    let k = hit(e.clientX, e.clientY);
    if (k != null) onAction(k);
  };
  function plane(parent, x, y, z, w, h, bg = "#072632", fg = "#acffe6") {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = Math.round((640 * h) / w);
    const ctx = c.getContext("2d"),
      map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }),
    );
    plate.position.set(x, y, z);
    parent.add(plate);
    return (str) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = "bold " + Math.round(c.height * 0.65) + "px sans-serif";
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(str, c.width / 2, c.height * 0.53, 595);
      map.needsUpdate = true;
    };
  }
  const sphere = new T.SphereGeometry(1, 14, 9);
  function dot(parent, color, size, opacity = 1) {
    let o = new T.Mesh(
      sphere,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.25,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      }),
    );
    o.scale.setScalar(size);
    parent.add(o);
    return o;
  }
  function cylinder(parent, r, h, y, c) {
    let o = new T.Mesh(
      new T.CylinderGeometry(r, r, h, 56),
      new T.MeshStandardMaterial({ color: c, roughness: 0.42 }),
    );
    parent.add(o);
    o.position.y = y;
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  function glass(o) {
    const m = o.material;
    if (/^Glass|^Fluid|^BlueWater/.test(m.name)) {
      let g = m.name.startsWith("Glass");
      o.material = new T.MeshPhysicalMaterial({
        color: g ? 0xc0ebf4 : m.name === "BlueWater" ? 0x0688f8 : 0x77cede,
        transparent: true,
        roughness: g ? 0.11 : 0.18,
        opacity: g ? 0.13 : 0.59,
        depthWrite: false,
        side: T.DoubleSide,
        clearcoat: 0.9,
      });
      o.renderOrder = g ? 5 : 3;
      if (g)
        o.material.onBeforeCompile = (s) =>
          (s.fragmentShader = s.fragmentShader.replace(
            "#include <opaque_fragment>",
            "diffuseColor.a=0.052+0.73*pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.6);\n#include <opaque_fragment>",
          ));
    } else {
      o.receiveShadow = o.castShadow = true;
    }
  }
  let slots = [];
  function slot(x, y, z) {
    return V(x, y, z);
  }
  function drop(x, y, i) {
    const v = coords(x, y);
    if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return -1;
    let j = -1,
      d = Infinity;
    slots.forEach((pt, k) => {
      const u = pt.clone().project(cam);
      let len = Math.hypot(
        ((u.x - v.x) * canvas.clientWidth) / 2,
        ((u.y - v.y) * canvas.clientHeight) / 2,
      );
      if (len < d) {
        j = k;
        d = len;
      }
    });
    if (d > Math.max(70, canvas.clientWidth * 0.13)) return -1;
    if (cell && j !== i && sides[i] !== sides[j]) return -1;
    return a ? j : i;
  }
  Promise.all([
    new GLTFLoader().loadAsync(url("/studio/instruments.glb")),
    new EXRLoader().loadAsync(url("/q3/studio.exr")),
    [24, 73].includes(p)
      ? new GLTFLoader().loadAsync(
          url(p === 73 ? "/studio/ph_meter.glb" : "/q3/topics.glb"),
        )
      : null,
  ])
    .then(([asset, light, add]) => {
      rig = asset.scene;
      aux = add?.scene;
      env = light;
      if (dead) {
        if (aux) dispose(aux);
        dispose(rig);
        light.dispose();
        return;
      }
      env.mapping = T.EquirectangularReflectionMapping;
      scene.environment = env;
      scene.environmentIntensity = 0.83;
      const get = (n) => rig.getObjectByName(n);
      function take(n, act) {
        let o = get(n).clone(true);
        o.position.set(0, 0, 0);
        o.userData.act = act;
        scene.add(o);
        o.traverse((x) => {
          if (x.isMesh) glass(x);
        });
        return o;
      }
      bottle = take("PourBottle");
      pip = take("Pipette");
      bottle.visible = pip.visible = false;
      pip.getObjectByName("Drop").visible = false;
      stream = cylinder(scene, 0.002, 0.06, 0, 0x75ccee);
      stream.material.transparent = true;
      stream.material.opacity = 0.78;
      stream.visible = false;
      function pour(x, y, t, blue) {
        const v = Math.sin(Math.PI * t);
        bottle.visible = t < 1;
        bottle.rotation.z = -1.89 * v;
        bottle.position.set(
          x - 0.092 * Math.sin(1.89 * v),
          y + 0.028 - 0.092 * Math.cos(1.89 * v) + 0.055 * v,
          0,
        );
        let m = bottle.getObjectByName("StockFluid");
        m.material.color.set(blue ? 0x0087ff : 0x8dd4ef);
        m.scale.y = 1 - 0.68 * t;
        stream.visible = t > 0.12 && t < 0.89;
        stream.scale.y = 1.55;
        stream.position.set(x, y + 0.031, 0);
        stream.material.color.copy(m.material.color);
      }
      if (p === 73) {
        scene.add(aux);
        const screen = plane(aux, -0.075, 0.03, 0.079, 0.092, 0.04);
        aux.traverse((o) => {
          if (!o.isMesh) return;
          if (
            o.name === "Buffer_Beaker" ||
            o.name === "Buffer_pH7" ||
            o.name === "Ph_GlassSensingBulb"
          ) {
            o.material.name = o.name === "Buffer_pH7" ? "Fluid" : "Glass";
            glass(o);
          } else {
            o.castShadow = true;
            o.receiveShadow = true;
          }
          if (/PhMeter|Probe|Holder/.test(o.name)) o.userData.act = 0;
        });
        slots = [slot(0.07, 0.08, 0)];
        render = (s, old, t) => {
          screen(info(p, s)[1]);
          let liquid = aux.getObjectByName("Buffer_pH7");
          liquid.material.opacity = 0.38;
          liquid.material.color.set(0xa9d2e1);
        };
      } else if (p === 24) {
        let base = aux.getObjectByName("soluble");
        base.removeFromParent();
        base.position.set(0, 0, 0);
        scene.add(base);
        base.traverse((o) => {
          if (o.isMesh) glass(o);
        });
        const dial = plane(base, -0.033, 0.02, 0.065, 0.082, 0.022);
        slots = [slot(0, 0.09, 0)];
        let bed = base.getObjectByName("SaltBed");
        render = (s, old, t) => {
          dial(20 + 10 * s.temp + " °C");
          let f = (k) => Math.max(0, 60 - sol[k]) / 28.4;
          let amount = f(old.temp) * (1 - t) + f(s.temp) * t;
          bed.visible = amount > 0;
          bed.scale.y = amount;
        };
      } else if (tester) {
        let base = take("Tester"),
          lamp = base.getObjectByName("Lamp");
        lamp.material = new T.MeshStandardMaterial({
          transparent: true,
          opacity: 0.82,
          color: 0x96bcce,
          emissive: 0xf79e11,
        });
        const point = new T.PointLight(0xffbe4c, 0, 0.24);
        point.position.set(0.071, 0.065, -0.043);
        scene.add(point);
        let strips = ["CuStrip", "Graphite", "Sulfur"].map((k) =>
          base.getObjectByName(k),
        );
        slots = strips.map(() => slot(0, 0.032, 0.021));
        render = (s, old, t) => {
          strips.forEach((o, j) => {
            o.visible = j === s.sample;
            o.position.y = 0.032 + 0.086 * (1 - t);
          });
          let on = s.sample === 0 || s.sample === 1;
          lamp.material.emissiveIntensity = on && t > 0.85 ? 3 : 0;
          point.intensity = on && t > 0.85 ? 0.036 : 0;
        };
      } else if (cell) {
        let base = take("battery"),
          find = (n) => base.getObjectByName(n),
          screen = plane(base, 0, 0.14, 0.0076, 0.066, 0.023);
        let cups = [find("Cell"), find("Cell001")],
          liquids = ["Anolyte", "Catholyte"].map(find),
          plates = ["ZincPlate", "CopperPlate"].map(find),
          connections = ["Black", "Red", "SaltBridge"].map(find);
        let idle = [0, 1].map((i) => {
          let o = cylinder(scene, 0.044, 0.002, 0.002, 0x506c79);
          o.position.x = i ? 0.083 : -0.083;
          o.userData.act = i;
          let ring = new T.Mesh(
            new T.TorusGeometry(0.04, 0.0008, 8, 64),
            new T.MeshBasicMaterial({ color: 0x8ffce3 }),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.0015;
          o.add(ring);
          return o;
        });
        let points = [
          [-0.099, 0.118, 0],
          [-0.108, 0.145, 0],
          [-0.09, 0.163, -0.008],
          [-0.058, 0.159, -0.008],
          [-0.044, 0.141, -0.008],
          [0.044, 0.141, -0.008],
          [0.058, 0.159, -0.008],
          [0.09, 0.163, -0.008],
          [0.108, 0.145, 0],
          [0.099, 0.118, 0],
        ];
        let path = new T.CatmullRomCurve3(points.map((pt) => V(...pt))),
          es = Array.from({ length: 10 }, () => dot(scene, 0xffb006, 0.0031));
        let ions = Array.from({ length: 12 }, (_, i) =>
          dot(scene, i % 2 ? 0x00bf86 : 0xb249ff, 0.003),
        );
        let bridgePath = new T.CatmullRomCurve3([
          V(-0.064, 0.035, 0.006),
          V(-0.064, 0.086, 0.006),
          V(-0.052, 0.095, 0.006),
          V(0.052, 0.095, 0.006),
          V(0.064, 0.086, 0.006),
          V(0.064, 0.035, 0.006),
        ]);
        slots = sides.map((s, i) =>
          slot(
            s * (i < 4 ? 0.083 : 0.099),
            i < 2
              ? 0.015
              : i < 4
                ? 0.062
                : i < 6
                  ? 0.102
                  : i < 8
                    ? 0.141
                    : 0.096,
            0,
          ),
        );
        render = (s, old, t, time) => {
          const f = s.set,
            active = closed(s);
          screen(active ? emf(s).toFixed(3) + " V" : "— . — V");
          for (let i = 0; i < 2; i++) {
            let id = i + 2,
              isPour = f[id] && !old.set[id];
            cups[i].visible = f[i];
            cups[i].position.y = f[i] && !old.set[i] ? 0.042 * (1 - t) : 0.001;
            idle[i].visible = !f[i];
            cups[i].userData.act = !f[id] ? id : !f[i + 4] ? i + 4 : i + 6;
            liquids[i].visible = f[id];
            liquids[i].scale.y = isPour ? t : 1;
            liquids[i].material.opacity = i
              ? 0.39 + 0.35 * Math.pow(s.cu, 0.3)
              : 0.43;
            if (isPour) pour(i ? 0.083 : -0.083, 0.079, t, i);
            plates[i].visible = f[i + 4];
            plates[i].position.y =
              0.065 + (f[i + 4] && !old.set[i + 4] ? 0.101 * (1 - t) : 0);
          }
          connections.forEach((o, k) => {
            o.visible = f[k + 6];
            o.position.y = f[k + 6] && !old.set[k + 6] ? 0.07 * (1 - t) : 0;
            o.userData.act = k + 6;
          });
          es.forEach((o, j) => {
            o.visible = active && s.micro;
            let u = (j / 10 + time * 0.24) % 1;
            o.position.copy(path.getPointAt(u));
            o.visible &&= u < 0.395 || u > 0.605;
          });
          ions.forEach((o, j) => {
            o.visible = active && s.micro;
            let u = (j / 12 + time * 0.24) % 1;
            o.position.copy(
              bridgePath.getPointAt(0.5 + (j % 2 ? 1 : -1) * u * 0.5),
            );
            o.position.z = 0.0065;
          });
          return active && s.micro;
        };
      } else if (weigh) {
        const root = take("weigh"),
          g = (n) => root.getObjectByName(n),
          pan = g("Pan"),
          heap = g("Heap"),
          sp = g("Spoon"),
          dial = plane(root, -0.066, 0.024, 0.0615, 0.078, 0.022);
        g("Zero").userData.act = 1;
        sp.userData.act = 2;
        pan.userData.act = 0;
        g("Jar").userData.act = 2;
        const solution = cylinder(pan, 0.033, 0.01, 0.009, 0x83caee);
        solution.material.transparent = true;
        solution.material.opacity = 0.68;
        solution.material.depthWrite = false;
        slots = [slot(-0.066, 0.06, 0)];
        render = (s, old, t) => {
          const lift = s.m !== old.m ? Math.sin(Math.PI * t) : 0;
          sp.position.set(
            0.075 - 0.141 * lift,
            0.065 + 0.063 * lift,
            -0.022 * (1 - lift),
          );
          sp.rotation.z = lift;
          pan.visible = s.pan;
          pan.position.y = 0.055 + (!old.pan ? 0.04 * (1 - t) : 0);
          const water = old.w + (s.w - old.w) * t;
          solution.visible = water > 0;
          solution.scale.y = water / 33;
          solution.position.y = 0.003 + 0.005 * solution.scale.y;
          solution.scale.x = solution.scale.z = 0.87 + (0.2 * water) / 45;
          heap.visible = s.m > 0 && !s.w;
          heap.scale.setScalar(Math.cbrt(s.m / 10));
          dial(info(p, s)[1].replace("г", "g"));
          if (s.w !== old.w) pour(-0.066, 0.085, t, false);
        };
      } else if (gas) {
        const root = take("gasrig"),
          g = (n) => root.getObjectByName(n);
        g("Trigger").userData.act = p === 9 ? 3 : 1;
        g("Delivery").userData.act = 0;
        const tag = plane(root, -0.075, 0.012, 0.064, 0.082, 0.022);
        const bubbles = Array.from({ length: 44 }, () =>
          dot(scene, 0xb0f8fc, 0.00155, 0.83),
        );
        g("Bubble").visible = false;
        slots = [slot(0, 0.15, 0), slot(-0.074, 0.115, 0)];
        render = (s, old, t, time) => {
          g("Delivery").visible = s.tube;
          g("Delivery").position.y = s.tube ? 0 : 0.038;
          g("Delivery").position.z = s.tube ? 0 : -0.038;
          tag(s.control ? "Glass + HCl" : "CaCO₃ + HCl");
          g("Chalk").position.y = 0.074 - (s.run ? 0.065 * t : 0);
          g("Chalk").scale.setScalar(
            s.control ? 0.85 : s.run ? 1 - 0.55 * t : 1,
          );
          const fx = s.run && !s.control;
          let liquid = g("Lime").material;
          liquid.opacity = 0.39 + (fx && !s.extra ? 0.58 * t : 0);
          liquid.color.set(fx && !s.extra ? 0xfffefa : 0x9cdafa);
          bubbles.forEach((o, j) => {
            let right = j > 21;
            o.visible = fx && time < 4.2 && time > (right ? 0.62 : 0.22);
            o.position.set(
              (right ? 0.078 : -0.074) +
                Math.sin(j * 78) * (right ? 0.009 : 0.023),
              (right ? 0.034 : 0.01) +
                ((j * 0.283 + time * 0.81) % 1) * (right ? 0.046 : 0.021),
              Math.sin(j) * 0.007,
            );
          });
          return fx && time < 4.2;
        };
      } else {
        let flask, fill, level, y0;
        if (p === 26) {
          flask = take("Measuring");
          flask.position.y = 0.009;
          const pts = [
            [0, 2],
            [21.8, 2],
            [26.7, 4],
            [29.7, 11],
            [29.7, 21],
            [27.7, 32],
            [17.7, 43],
            [6.5, 54],
            [5.5, 59],
            [5.5, 81],
          ];
          const vol = ([r, a], [q, b]) =>
            (Math.PI * (b - a) * (q * q + r * r + r * q)) / 3000;
          let total = pts.slice(1).reduce((x, b, j) => x + vol(pts[j], b), 0);
          flask.scale.x = flask.scale.z = Math.sqrt(100 / total);
          fill = new T.Mesh(
            new T.BufferGeometry(),
            new T.MeshPhysicalMaterial({
              roughness: 0.08,
              color: 0x2fbae7,
              transparent: true,
              opacity: 0.71,
              side: T.DoubleSide,
              depthWrite: false,
            }),
          );
          flask.add(fill);
          fill.renderOrder = 3;
          level = (ml) => {
            let remain = (ml * total) / 100,
              arr = [pts[0]];
            for (let j = 1; j < pts.length; j++) {
              let a = pts[j - 1],
                b = pts[j],
                v = vol(a, b);
              if (remain >= v) {
                arr.push(b);
                remain -= v;
                continue;
              }
              let lo = 0,
                hi = 1,
                at = (q) => a.map((x, k) => x + q * (b[k] - x));
              for (let i = 0; i < 22; i++) {
                let mid = (lo + hi) / 2;
                if (vol(a, at(mid)) < remain) lo = mid;
                else hi = mid;
              }
              arr.push(at(lo));
              break;
            }
            let [radius, h] = arr.at(-1);
            arr.push([radius - 0.45, h + 0.45], [radius - 1, h], [0, h]);
            fill.geometry.dispose();
            fill.geometry = new T.LatheGeometry(
              arr.map(([x, y]) => new T.Vector2(x / 1000, y / 1000)),
              64,
            );
          };
        }
        const items = [],
          span = n > 3 ? 0.074 : 0.086;
        let probe = take("MeterProbe");
        probe.visible = p === 73;
        for (let j = 0; j < n; j++) {
          let x = (j - (n - 1) / 2) * span,
            holder = take("Vessel", j);
          holder.position.set(x, 0.009, 0);
          let base = cylinder(scene, 0.034, 0.008, 0.004, 0x114454);
          base.position.x = x;
          base.userData.act = j;
          let l = holder.getObjectByName("Solution"),
            sed = cylinder(holder, 0.024, 0.004, 0.005, 0xffffff);
          let fx = Array.from({ length: 28 }, () =>
            dot(holder, 0xe6f4fe, 0.0021, 0.88),
          );
          if (a) plane(holder, 0, 0.001, 0.035, 0.049, 0.01)(a[0][j]);
          items.push({ x, l, sed, fx, holder });
          slots.push(slot(x, 0.06, 0));
        }
        render = (s, old, t, time) => {
          let animated = false;
          probe.position.set(
            0.012,
            s.probe ? 0.022 + 0.05 * (old.probe ? 0 : 1 - t) : 0.084,
            0,
          );
          if (p === 26) {
            flask.visible = !!s.flask;
            items[0].holder.visible = !s.flask;
            if (s.flask) level(50 + old.dose + (s.dose - old.dose) * t);
            if (s.dose > old.dose && !!s.flask === !!old.flask)
              pour(0, s.flask ? 0.122 : 0.078, t, false);
          }
          items.forEach(({ x, l, sed, fx }, j) => {
            const k = s.r + "-" + j,
              baseObs =
                [85, 87, 88].includes(p) && s.r ? s.seen["0-" + j] : null,
              obs = s.seen[k] || baseObs,
              newTest = !!s.seen[k] && !old.seen[k],
              q = newTest ? t : 1;
            if (newTest && t < 1) {
              pip.visible = true;
              pip.position.set(
                x,
                0.086 + 0.024 * (1 - Math.sin(t * Math.PI)),
                0,
              );
              pip.getObjectByName("Dose").scale.y = 1 - t * 0.85;
              let dr = pip.getObjectByName("Drop");
              dr.visible = true;
              dr.position.y = -0.055 * ((t * 3) % 1);
            }
            let depth =
              p === 26
                ? (50 + old.dose + (s.dose - old.dose) * t) / 50
                : p === 24
                  ? 1.8
                  : p === 73
                    ? 1.55
                    : 1 +
                      (obs?.text?.startsWith("pH") ? 0.1 : 0.17) *
                        q *
                        Boolean(obs);
            l.scale.y = depth;
            l.material.color
              .set(0x8acfea)
              .lerp(new T.Color(obs?.color || 0x8acfea), q);
            l.material.opacity =
              obs?.fx === "silver"
                ? 0.95
                : obs?.color && obs.color !== "#96d6ee"
                  ? 0.83
                  : 0.46;
            l.material.metalness = obs?.fx === "silver" ? 0.85 : 0;
            let residue =
              p === 24
                ? Math.max(0, 60 - sol[s.temp]) / 28.4
                : obs?.fx === "solid"
                  ? baseObs
                    ? 1
                    : q
                  : baseObs
                    ? 1 - q
                    : 0;
            sed.visible = residue > 0;
            sed.material.color.set(baseObs?.solid || obs?.solid || 0xf7fafc);
            if (baseObs && obs?.fx === "solid")
              sed.material.color.lerp(new T.Color(obs.solid), q);
            sed.scale.y = residue * 2.7;
            sed.position.y = 0.003 + residue * 0.0054;
            fx.forEach((o, h) => {
              let v = (h * 0.612 + time * 0.87) % 1,
                foam = ["foam", "thin"].includes(obs?.fx),
                bubble = obs?.fx === "gas" && newTest && time < 4;
              o.visible = !!(foam || bubble || residue);
              if (!o.visible) return;
              if (bubble) animated = true;
              let r = Math.sqrt((h + 0.5) / 28) * 0.021;
              o.scale.setScalar(foam ? 0.0038 : bubble ? 0.0016 : 0.0026);
              o.material.color.set(residue ? obs?.solid || 0xffffff : 0xe7f6ff);
              o.position.set(
                Math.sin(8.6 * h) * r,
                foam
                  ? 0.003 +
                      depth * 0.025 +
                      q *
                        (obs.fx === "thin" ? 0.001 : 0.012) *
                        Math.abs(Math.sin(h))
                  : bubble
                    ? 0.004 + v * 0.027
                    : 0.003 + 0.011 * residue + 0.019 * (1 - q) * v,
                Math.cos(8.6 * h) * r,
              );
            });
          });
          return animated;
        };
      }
      loaded = true;
      trigger(state, state);
      notify("ready");
    })
    .catch((e) => {
      console.error(e);
      if (!dead) notify("fail");
    });
  trigger = (s, old) => {
    cancelAnimationFrame(raf);
    if (!loaded || !s) return;
    const start = performance.now();
    function run(now) {
      if (dead) return;
      const time = Math.max(0, (now - start) / 1000),
        t = smooth(time / 0.78);
      pip.visible = stream.visible = bottle.visible = false;
      const again = render(s, old || s, t, time);
      draw();
      if (again || t < 1) raf = requestAnimationFrame(run);
    }
    run(start);
  };
  return {
    update(s) {
      let old = state;
      state = s;
      trigger(s, old);
    },
    home,
    zoom(f) {
      cam.position.sub(origin).multiplyScalar(f).add(origin);
      ctl.update();
      draw();
    },
    drop,
    target(i) {
      let v = slots[i]?.clone().project(cam);
      return v ? [(1 + v.x) * 50, (1 - v.y) * 50] : [50, 50];
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      canvas.onpointerup = canvas.onpointerdown = null;
      ro.disconnect();
      ctl.dispose();
      dispose(scene);
      if (rig) dispose(rig);
      if (aux) dispose(aux);
      env?.dispose();
      r.dispose();
    },
  };
}
