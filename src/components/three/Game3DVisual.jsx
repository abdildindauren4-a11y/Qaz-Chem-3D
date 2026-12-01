import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createSafeRenderer } from "./safeRenderer.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Box } from "lucide-react";

import { CPK_COLORS, COVALENT_RADII_ANG } from "./atomStyle.js";
import { resolveGame3D } from "../../engines/question3DMatcher.js";

/* ---------- 3D құрастырушылар ---------- */

function buildMolecule(group, mol) {
  const atoms = mol.atoms || [];
  const centroid = new THREE.Vector3();
  atoms.forEach((a) => centroid.add(new THREE.Vector3(a.x, a.y, a.z)));
  if (atoms.length) centroid.divideScalar(atoms.length);

  let span = 1.2;
  const coords = atoms.map((a) => {
    const v = new THREE.Vector3(a.x, a.y, a.z).sub(centroid);
    span = Math.max(span, v.length());
    return v;
  });

  atoms.forEach((atom, i) => {
    const r = Math.max(0.22, (COVALENT_RADII_ANG[atom.el] || 0.95) * 0.44);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(r, 24, 24),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(CPK_COLORS[atom.el] || "#38bdf8"),
        roughness: 0.25,
        metalness: 0.12,
        clearcoat: 0.45,
      })
    );
    mesh.position.copy(coords[i]);
    group.add(mesh);
  });

  const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.3 });
  for (const [i, j, order = 1] of mol.bonds || []) {
    const p1 = coords[i];
    const p2 = coords[j];
    if (!p1 || !p2) continue;
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.05) continue;
    const unit = dir.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
    const perp = new THREE.Vector3(0, 0, 1).cross(unit);
    if (perp.lengthSq() < 1e-4) perp.set(1, 0, 0);
    perp.normalize();
    const count = Math.min(3, Math.max(1, Math.round(order)));
    const offsets = count === 1 ? [0] : count === 2 ? [-0.085, 0.085] : [-0.12, 0, 0.12];
    const cylR = count === 1 ? 0.068 : 0.044;
    for (const off of offsets) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(cylR, cylR, len, 12), bondMat);
      b.position.copy(p1).addScaledVector(dir, 0.5).addScaledVector(perp, off);
      b.quaternion.copy(quat);
      group.add(b);
    }
  }
  return span;
}

/* Бор атомы: ядро + әр қабаттағы электрондар өз орбитасымен айналады */
function buildBohrAtom(group, el, updaters) {
  const color = new THREE.Color(el.cpk_hex || el.specimen_color || "#14b8a6");
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 32),
    new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.3, clearcoat: 0.6 })
  );
  group.add(nucleus);

  const shells = Array.isArray(el.shells) && el.shells.length ? el.shells : [Math.min(2, el.number || 1)];
  const ringStep = shells.length > 5 ? 0.42 : 0.55;
  const eMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
  let outer = 1;

  shells.forEach((count, s) => {
    const radius = 0.85 + s * ringStep;
    outer = radius;
    const tilt = new THREE.Group();
    tilt.rotation.x = Math.PI / 2 + (s % 2 ? 0.28 : -0.18);
    tilt.rotation.y = s * 0.35;
    group.add(tilt);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.008, 6, 96),
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
    );
    tilt.add(ring);

    const spinner = new THREE.Group();
    tilt.add(spinner);
    const n = Math.min(count, 32);
    const eGeo = new THREE.SphereGeometry(n > 18 ? 0.045 : 0.065, 12, 12);
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2;
      const e = new THREE.Mesh(eGeo, eMat);
      e.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      spinner.add(e);
    }
    const speed = 0.9 / (s + 1);
    updaters.push((t) => {
      spinner.rotation.z = t * speed;
    });
  });
  return outer;
}

/* ---------- Компонент ---------- */

/**
 * Ойын сұрағына сай 3D модельді автоматты көрсетеді.
 * Сәйкес модель табылмаса — ештеңе шығармайды (орын алмайды).
 */
export default function Game3DVisual({ questionText, answerText, revealed = false, height = 260, compact = false }) {
  const target = useMemo(
    () => resolveGame3D(questionText, answerText, revealed),
    [questionText, answerText, revealed]
  );
  const mountRef = useRef(null);
  const targetKey = target ? `${target.type}:${target.item.id || target.item.symbol}` : "";

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !target) return undefined;

    const width = container.clientWidth || 320;
    const h = container.clientHeight || height;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / h, 0.1, 200);
    const renderer = createSafeRenderer(container, { antialias: true, alpha: true });
    if (!renderer) return undefined; // WebGL2 жоқ — орнына түсіндірме көрсетілді
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(5, 7, 6);
    const rim = new THREE.PointLight(0x14b8a6, 1.8, 30);
    rim.position.set(-5, -3, -4);
    scene.add(key, rim);

    const group = new THREE.Group();
    scene.add(group);
    const updaters = [];
    const span = target.type === "molecule" ? buildMolecule(group, target.item) : buildBohrAtom(group, target.item, updaters);
    const dist = span * 2.3 + 2.4;
    camera.position.set(0, span * 0.5 + 0.6, dist);
    controls.minDistance = dist * 0.4;
    controls.maxDistance = dist * 2.5;

    // Пайда болу анимациясы: кішкентайдан толық өлшемге
    group.scale.setScalar(0.01);

    let raf = 0;
    const t0 = performance.now();
    const animate = (now) => {
      const t = (now - t0) / 1000;
      const grow = Math.min(1, t / 0.6);
      group.scale.setScalar(0.01 + 0.99 * (1 - Math.pow(1 - grow, 3)));
      group.rotation.y = t * 0.35;
      updaters.forEach((fn) => fn(t));
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth || width;
      const nh = container.clientHeight || h;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      controls.dispose();
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (obj.material) [].concat(obj.material).forEach((m) => m.dispose?.());
      });
      renderer.dispose();
      renderer.forceContextLoss();
    };
    // targetKey — модель ауысқанда ғана қайта құрастырамыз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, height]);

  if (!target) return null;

  return (
    <figure className={`game-3d-visual ${compact ? "is-compact" : ""}`} aria-label={`3D модель: ${target.label}`}>
      <div ref={mountRef} className="game-3d-canvas" style={{ height }} />
      <figcaption className="game-3d-caption">
        <Box size={14} />
        <span>{target.label}</span>
        {target.source === "answer" && <span className="game-3d-tag">Жауап</span>}
      </figcaption>
    </figure>
  );
}
