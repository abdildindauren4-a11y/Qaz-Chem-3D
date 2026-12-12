// Жарық үстелдің 3D сахнасы (three.js). BenchHost бұл модульді тек динамикалық import() арқылы
// жүктейді, сондықтан three.js басты бетке түспейді. Сахна ядроны білмейді: тек vesselView[] оқиды.

import * as THREE from "three";
import { createSafeRenderer } from "../three/safeRenderer.js";

// 3D материалдардың түстері (CSS токендері WebGL-ге жетпейді — мәндер tokens.css-тегі жарық тақырыптан)
const C = {
  bg: 0xe9eff7, // --bg-stage
  top: 0xffffff,
  edge: 0xcbd5e1, // --border-strong
  rack: 0xd6c3a5,
  glass: 0xe2e8f0,
  water: 0xe0f2fe,
  select: 0x0d9488, // --accent-primary
  metal: 0x94a3b8,
};

const TUBE_R = 0.18;
const TUBE_H = 1.6;
const SPACING = 0.75;

function makeTube() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({ color: C.glass, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R, TUBE_R, TUBE_H, 32, 1, true), glassMat);
  wall.position.y = TUBE_H / 2;
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(TUBE_R, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glassMat);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R + 0.01, 0.015, 8, 32), glassMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = TUBE_H;
  // Сұйық: түбі жарты шар + цилиндр (биіктігі көлемге сай)
  const liqMat = new THREE.MeshStandardMaterial({ color: C.water, transparent: true, opacity: 0.55, roughness: 0.2 });
  const liqBottom = new THREE.Mesh(new THREE.SphereGeometry(TUBE_R * 0.92, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), liqMat);
  const liqBody = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R * 0.92, TUBE_R * 0.92, 1, 24), liqMat);
  const solids = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(TUBE_R + 0.06, TUBE_R + 0.12, 40), new THREE.MeshBasicMaterial({ color: C.select, transparent: true, opacity: 0.9 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -TUBE_R + 0.008; // штатив тақтайшасының үстінде
  g.add(wall, bottom, lip, liqBottom, liqBody, solids, ring);
  return { group: g, liqMat, liqBottom, liqBody, solids, ring, hit: wall };
}

function setSolids(group, solids) {
  const key = solids.map((s) => `${s.id}:${Math.ceil(s.g * 50)}`).join("|");
  if (group.userData.key === key) return;
  group.userData.key = key;
  for (const m of group.children) m.geometry.dispose();
  group.clear();
  let n = 0;
  for (const s of solids) {
    const count = Math.max(1, Math.min(6, Math.ceil(s.g * 25)));
    const mat = new THREE.MeshStandardMaterial({ color: s.color ?? C.metal, roughness: 0.45, metalness: 0.6 });
    for (let i = 0; i < count; i++, n++) {
      const piece = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + 0.015 * ((n * 7) % 3)), mat);
      const a = n * 2.4;
      const r = (TUBE_R * 0.55 * ((n % 3) + 1)) / 3;
      piece.position.set(Math.cos(a) * r, -TUBE_R * 0.7 + 0.04 * Math.floor(n / 4), Math.sin(a) * r);
      piece.rotation.set(n, n * 0.7, 0);
      group.add(piece);
    }
  }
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

  // Штатив: екі тақтайша және тіректер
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

  const tubes = slots.map((s, i) => {
    const t = makeTube();
    t.group.position.set((i - (slots.length - 1) / 2) * SPACING, 0.06 + TUBE_R, 0);
    t.hit.userData.slotId = s.id;
    scene.add(t.group);
    return t;
  });

  let dirty = true;
  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / h;
    // Тар экранда (телефон) камера алысырақ — үш пробирка да сыйсын
    const dist = camera.aspect < 1 ? 6.4 / Math.max(camera.aspect, 0.45) : 5.2;
    camera.position.set(0, 1.9, dist);
    camera.lookAt(0, 0.85, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // Тап → пробирканы таңдау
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

  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!dirty || document.hidden) return;
    dirty = false;
    renderer.render(scene, camera);
  };
  loop();

  return {
    update(views, selected) {
      views.forEach((v, i) => {
        const t = tubes[i];
        if (!t || !v) return;
        const liquidH = v.fill * (TUBE_H - 0.1);
        const hasLiquid = v.volume_mL > 0.01 && liquidH > 0.005;
        t.liqBottom.visible = hasLiquid;
        t.liqBody.visible = hasLiquid && liquidH > TUBE_R * 0.1;
        t.liqBody.scale.y = Math.max(0.001, liquidH);
        t.liqBody.position.y = liquidH / 2;
        t.liqMat.color.set(v.liquidColor ?? C.water);
        setSolids(t.solids, v.solids);
        t.ring.visible = v.id === selected;
      });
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
