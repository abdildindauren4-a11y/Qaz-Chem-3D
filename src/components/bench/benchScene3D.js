// Жарық үстелдің 3D сахнасы (three.js). BenchHost бұл модульді тек динамикалық import() арқылы
// жүктейді, сондықтан three.js басты бетке түспейді. Сахна ядроны білмейді: тек vesselView[] және fx оқиды.

import * as THREE from "three";
import { createSafeRenderer } from "../three/safeRenderer.js";
import { createGlassMaterial, createLiquidMaterial, flameGeometry, testTubeGeometry, testTubeLiquidGeometry } from "./glassKit.js";

// 3D материалдардың түстері (CSS токендері WebGL-ге жетпейді — мәндер tokens.css-тегі жарық тақырыптан)
const C = {
  bg: 0xe9eff7, // --bg-stage
  top: 0xffffff,
  edge: 0xcbd5e1, // --border-strong
  rack: 0xd6c3a5,
  water: 0xdbeafe,
  select: 0x0d9488, // --accent-primary
  metal: 0x94a3b8,
  bubble: 0xffffff,
  flameCore: 0x60a5fa,
  flameOuter: 0xf59e0b,
  pop: 0xfbbf24, // ақ фонда көрінуі үшін қанық сары (additive емес)
  wood: 0xe7c9a0,
  matchHead: 0x7f1d1d,
};

const TUBE_R = 0.18;
const TUBE_H = 1.6;
const SPACING = 0.75;
const BASE_Y = 0.06; // штатив тақтайшасының үсті
const BUBBLES = 40;
const MOUTH_Y = TUBE_H + 0.02;

const easeOut = (t) => 1 - (1 - t) * (1 - t);

function makeTube(glassMat) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(testTubeGeometry(TUBE_R, TUBE_H), glassMat);
  glass.renderOrder = 3;
  const liqMat = createLiquidMaterial();
  const liquid = new THREE.Mesh(new THREE.BufferGeometry(), liqMat);
  liquid.renderOrder = 2;
  const solids = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(TUBE_R + 0.06, TUBE_R + 0.12, 40), new THREE.MeshBasicMaterial({ color: C.select, transparent: true, opacity: 0.9 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  // Тап аймағы: көрінбейтін цилиндр (жұқа шыныдан гөрі оңай тиеді)
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R * 1.6, TUBE_R * 1.6, TUBE_H, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = TUBE_H / 2;
  // Көпіршіктер: бір InstancedMesh, әрқайсысының өз фазасы
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: C.bubble, transparent: true, opacity: 0.75, depthWrite: false }), BUBBLES);
  bubbles.renderOrder = 2.5;
  bubbles.frustumCulled = false;
  const seeds = Array.from({ length: BUBBLES }, (_, i) => ({ phase: (i * 0.618) % 1, a: i * 2.39, r: 0.2 + ((i * 37) % 10) / 14, s: 0.012 + ((i * 13) % 7) * 0.003 }));
  g.add(glass, liquid, solids, ring, hit, bubbles);
  return { group: g, glass, liquid, liqMat, solids, ring, hit, bubbles, seeds, shown: 0, target: 0, topY: 0, gas: 0, color: new THREE.Color(C.water) };
}

function setSolids(group, solids) {
  const key = solids.map((s) => `${s.id}:${Math.ceil(s.g * 50)}`).join("|");
  if (group.userData.key === key) return false;
  const before = group.children.length;
  group.userData.key = key;
  for (const m of group.children) {
    m.geometry.dispose();
    m.material.dispose();
  }
  group.clear();
  let n = 0;
  for (const s of solids) {
    const count = Math.max(1, Math.min(6, Math.ceil(s.g * 25)));
    for (let i = 0; i < count; i++, n++) {
      const mat = new THREE.MeshStandardMaterial({ color: s.color ?? C.metal, roughness: 0.45, metalness: 0.6 });
      const piece = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + 0.015 * ((n * 7) % 3)), mat);
      const a = n * 2.4;
      const r = (TUBE_R * 0.55 * ((n % 3) + 1)) / 3;
      piece.userData.rest = new THREE.Vector3(Math.cos(a) * r, 0.06 + 0.04 * Math.floor(n / 4), Math.sin(a) * r);
      piece.position.copy(piece.userData.rest);
      piece.rotation.set(n, n * 0.7, 0);
      group.add(piece);
    }
  }
  return group.children.length > before;
}

export function mountBenchScene(container, { slots, onSelect }) {
  const renderer = createSafeRenderer(container, { antialias: true, alpha: false });
  if (!renderer) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(C.bg);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdbe4ef, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2, 5, 4);
  scene.add(sun);

  // Жарық үстел: ақ бет, жіңішке жиек
  const top = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 2.6), new THREE.MeshStandardMaterial({ color: C.top, roughness: 0.6 }));
  top.position.y = -0.06;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(6.02, 0.04, 2.62), new THREE.MeshStandardMaterial({ color: C.edge, roughness: 0.8 }));
  edge.position.y = -0.14;
  scene.add(top, edge);

  // Штатив
  const rackMat = new THREE.MeshStandardMaterial({ color: C.rack, roughness: 0.75 });
  const width = (slots.length - 1) * SPACING + 0.8;
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.6), rackMat);
  base.position.y = 0.03;
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.6), rackMat);
  shelf.position.y = 0.9;
  scene.add(base, shelf);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), rackMat);
    post.position.set((sx * width) / 2 - sx * 0.05, 0.45, 0);
    scene.add(post);
  }

  const glassMat = createGlassMaterial({ lightBg: true });
  const tubes = slots.map((s, i) => {
    const t = makeTube(glassMat);
    t.group.position.set((i - (slots.length - 1) / 2) * SPACING, BASE_Y, 0);
    t.hit.userData.slotId = s.id;
    scene.add(t.group);
    return t;
  });

  // Құйылатын ағын (жіңішке цилиндр) және сіріңке + жалын + «пуф» жарқылы
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 10), new THREE.MeshBasicMaterial({ color: C.water, transparent: true, opacity: 0.7, depthWrite: false }));
  stream.visible = false;
  scene.add(stream);
  const match = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), new THREE.MeshStandardMaterial({ color: C.wood, roughness: 0.9 }));
  stick.position.y = 0.25;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({ color: C.matchHead }));
  head.position.y = 0.5;
  const flameOuter = new THREE.Mesh(flameGeometry(0.2, 0.05), new THREE.MeshBasicMaterial({ color: C.flameOuter, transparent: true, opacity: 0.85, depthWrite: false }));

  const flameCore = new THREE.Mesh(flameGeometry(0.07, 0.02), new THREE.MeshBasicMaterial({ color: C.flameCore, transparent: true, opacity: 0.9, depthWrite: false }));
  // Сіріңке басы төмен-солға қарайды (оң жақтан ұсталады); жалын әлем кеңістігінде — әрқашан жоғары
  match.add(stick, head);
  match.rotation.z = 2.3;
  match.visible = false;
  const flame = new THREE.Group();
  flame.add(flameOuter, flameCore);
  flame.visible = false;
  scene.add(match, flame);
  const headPos = new THREE.Vector3();
  const popFlash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: C.pop, transparent: true, opacity: 0, depthWrite: false }));
  popFlash.visible = false;
  const popLight = new THREE.PointLight(C.pop, 0, 4);
  scene.add(popFlash, popLight);

  const anims = []; // { t0, dur, step(k) , done() }
  const play = (dur, step, done) => anims.push({ t0: performance.now(), dur, step, done });

  let dirty = true;
  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / h;
    const dist = camera.aspect < 1 ? 6.4 / Math.max(camera.aspect, 0.45) : 5.2;
    camera.position.set(0, 1.9, dist);
    camera.lookAt(0, 0.85, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const onPointer = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(tubes.map((t) => t.hit))[0];
    if (hit) onSelect(hit.object.userData.slotId);
  };
  renderer.domElement.addEventListener("pointerup", onPointer);

  const rebuildLiquid = (t) => {
    const has = t.shown > 0.003;
    t.liquid.visible = has;
    if (!has) return;
    const { geometry, topY } = testTubeLiquidGeometry(TUBE_R, TUBE_H, t.shown);
    t.liquid.geometry.dispose();
    t.liquid.geometry = geometry;
    t.topY = topY;
  };

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const updateBubbles = (t, time) => {
    const on = t.gas > 0 && t.shown > 0.01;
    t.bubbles.visible = on;
    if (!on) return;
    const n = Math.round(BUBBLES * Math.min(1, t.gas));
    for (let i = 0; i < BUBBLES; i++) {
      const s = t.seeds[i];
      if (i >= n) {
        m4.makeScale(0, 0, 0);
        t.bubbles.setMatrixAt(i, m4);
        continue;
      }
      // Көпіршік металл бетінен (түбінен) шығып, сұйық бетіне дейін көтеріледі
      const k = (s.phase + time * (0.55 + s.r * 0.35)) % 1;
      const y = 0.06 + k * Math.max(0.01, t.topY - 0.08);
      const rr = TUBE_R * 0.55 * s.r;
      v3.set(Math.cos(s.a + k * 3) * rr, y, Math.sin(s.a + k * 3) * rr);
      const size = s.s * (0.7 + k * 0.6);
      sc.set(size, size, size);
      m4.compose(v3, q, sc);
      t.bubbles.setMatrixAt(i, m4);
    }
    t.bubbles.instanceMatrix.needsUpdate = true;
  };

  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const now = performance.now();
    let moving = anims.length > 0;
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      const k = Math.min(1, (now - a.t0) / a.dur);
      a.step(k);
      if (k >= 1) {
        anims.splice(i, 1);
        a.done?.();
      }
    }
    for (const t of tubes) {
      // Деңгей бірден секірмей, біртіндеп көтеріледі (құю сезімі)
      if (Math.abs(t.target - t.shown) > 0.0015) {
        t.shown += (t.target - t.shown) * 0.12;
        rebuildLiquid(t);
        moving = true;
      } else if (t.shown !== t.target) {
        t.shown = t.target;
        rebuildLiquid(t);
      }
      if (t.gas > 0) {
        updateBubbles(t, now / 1000);
        moving = true;
      }
    }
    if (!moving && !dirty) return;
    dirty = false;
    renderer.render(scene, camera);
  };
  loop();

  const tubeIndex = (slotId) => slots.findIndex((s) => s.id === slotId);

  function playFx(fx) {
    const i = tubeIndex(fx.slot);
    const t = tubes[i];
    if (!t) return;
    const x = t.group.position.x;
    if (fx.kind === "pour") {
      stream.material.color.set(fx.color && fx.color !== "#f8fafc" ? fx.color : C.water);
      play(
        600,
        (k) => {
          const topY = BASE_Y + MOUTH_Y + 0.5;
          const bottomY = BASE_Y + Math.max(t.topY, 0.08);
          const len = (topY - bottomY) * Math.min(1, k * 3) * (k > 0.8 ? (1 - k) / 0.2 : 1);
          stream.visible = len > 0.01;
          stream.scale.y = Math.max(0.001, len);
          stream.position.set(x, topY - len / 2, 0);
        },
        () => (stream.visible = false),
      );
    } else if (fx.kind === "drop") {
      const pieces = t.solids.children;
      const p = pieces[pieces.length - 1];
      if (p) {
        const rest = p.userData.rest.clone();
        play(500, (k) => p.position.set(rest.x, rest.y + (1 - easeOut(k)) * (TUBE_H + 0.3), rest.z));
      }
    } else if (fx.kind === "match" || fx.kind === "pop") {
      match.visible = true;
      flame.visible = true;
      // Бас пробирка ауызынан сәл жоғары тоқтайды: бас жергілікті (0; 0,5) нүктеде, бұрылыс 2,3 рад
      const hx = -0.5 * Math.sin(2.3);
      const hy = 0.5 * Math.cos(2.3);
      play(
        fx.kind === "pop" ? 1400 : 1800,
        (k) => {
          const inK = easeOut(Math.min(1, k * 4));
          match.position.set(x - hx + 0.5 * (1 - inK), BASE_Y + MOUTH_Y + 0.06 - hy + 0.3 * (1 - inK), 0.05);
          match.updateMatrixWorld();
          head.getWorldPosition(headPos);
          flame.position.copy(headPos);
          const flick = 1 + Math.sin(k * 60) * 0.08;
          flame.scale.set(flick, flick * (fx.kind === "pop" && k > 0.3 ? 0.35 : 1), flick);
        },
        () => {
          match.visible = false;
          flame.visible = false;
        },
      );
      if (fx.kind === "pop") {
        popFlash.position.set(x, BASE_Y + MOUTH_Y, 0);
        popLight.position.copy(popFlash.position);
        // Жарқыл сіріңке ауызға жеткенде (≈350 мс) басталады
        play(
          1100,
          (k) => {
            const kk = Math.max(0, (k - 0.32) / 0.68);
            popFlash.visible = kk > 0;
            popFlash.scale.setScalar(0.05 + kk * 0.45);
            popFlash.material.opacity = 0.9 * (1 - kk);
            popLight.intensity = 6 * (1 - kk) * (kk > 0 ? 1 : 0);
          },
          () => {
            popFlash.visible = false;
            popLight.intensity = 0;
          },
        );
      }
    }
  }

  let lastFxSeq = 0;
  return {
    update(views, selected, fx) {
      views.forEach((v, i) => {
        const t = tubes[i];
        if (!t || !v) return;
        t.target = v.volume_mL > 0.01 ? v.fill : 0;
        t.liqMat.color.set(v.liquidColor ?? C.water);
        setSolids(t.solids, v.solids);
        t.gas = v.gassing ? 1 : 0;
        if (!v.gassing) t.bubbles.visible = false;
        t.ring.visible = v.id === selected;
      });
      if (fx && fx.seq !== lastFxSeq) {
        lastFxSeq = fx.seq;
        playFx(fx);
      }
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerup", onPointer);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) o.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
