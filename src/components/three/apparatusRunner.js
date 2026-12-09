/* Дайын аспап тәжірибелерін 3D бөлмеде қадамма-қадам жүргізетін «жүргізуші».
 * Тәжірибе деректері: src/data/lab/apparatusExperiments.js
 * Аспаптар механикасы: liveApparatusMechanics.js (M = күйі, M.refs = мештер). */
import * as THREE from "three";
import gsap from "gsap";
import { APPARATUS_EXPERIMENTS, APPARATUS_LIST } from "../../data/lab/apparatusExperiments.js";

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();

// Аспаптың камера бағыттайтын негізгі мештері
const FOCUS_REFS = {
  kipp: (r) => [r.kipp?.kippUpper, r.kipp?.kippLower, r.kipp?.kippValve],
  hoffmann: (r) => [r.hoffmann?.hoffH2, r.hoffmann?.hoffO2, r.hoffmann?.hoffRes],
  sep_funnel: (r) => [r.sepFunnel?.sepBody, r.sepFunnel?.sepLower, r.sepFunnel?.sepOut],
  buchner: (r) => [r.buchner?.buchCake, r.buchner?.buchFiltrate],
  rotavap: (r) => [r.rotavap?.rotaFlask, r.rotavap?.rotaRec],
  soxhlet: (r) => [r.soxhlet?.soxMantle, r.soxhlet?.soxBoil],
  uv_vis: (r) => [r.uv?.uvCarriage, r.uv?.uvBeam],
  centrifuge: (r) => [r.centrifuge?.centLid, r.centrifuge?.centRotor],
  calorimeter: (r) => [r.calorimeter?.calStirrer],
  mortar: (r) => [r.mortar?.pestle, r.mortar?.crucible],
  dewar: (r) => [r.dewar?.dewarStopper, ...(r.dewar?.dewarMists || [])],
  balance: (r) => [r.balance?.balDoorR, r.balance?.balDoorL],
  liebig: (r) => [r.distill?.distMantle, r.distill?.distBoil, r.distill?.distPure],
};

export function apparatusFocus(M, apparatusId, scene) {
  // таразы — «Таразы» жұмыс орнының өз камерасы (алдында бөтелкелер тұрмайды)
  if (apparatusId === "balance") return { pos: new THREE.Vector3(0.42, 1.3, 1.35), target: new THREE.Vector3(0.42, 1.05, 0.44) };
  // Дьюар еденде, қабырға жанында тұр: бөлме жағынан, сәл жоғарыдан қараймыз (шар да көрінеді)
  if (apparatusId === "dewar" && M?.refs?.dewar?.dewarStopper) {
    const c = new THREE.Box3().setFromObject(M.refs.dewar.dewarStopper).getCenter(new THREE.Vector3());
    return { pos: new THREE.Vector3(c.x - 1.6, c.y + 0.55, c.z + 0.15), target: new THREE.Vector3(c.x, c.y - 0.05, c.z) };
  }
  const box = new THREE.Box3();
  // алдымен аспаптың бүкіл тобы (Upgrade_<id>), болмаса механика мештері
  const group = scene?.getObjectByName(`Upgrade_${APPARATUS_LIST.find((a) => a.id === apparatusId)?.group}`);
  if (group) box.setFromObject(group);
  if (box.isEmpty()) {
    const meshes = (FOCUS_REFS[apparatusId]?.(M?.refs || {}) || []).filter(Boolean);
    meshes.forEach((m) => box.expandByObject(m));
  }
  if (box.isEmpty()) return null;
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  // бөлме ортасына қарай шегініп, сәл жоғарыдан қараймыз
  const dir = new THREE.Vector3(-c.x, 0, -c.z);
  if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
  dir.normalize();
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const dist = Math.max(0.85, size * 2.1);
  const pos = c.clone().addScaledVector(dir, dist).addScaledVector(side, dist * 0.25);
  pos.y = c.y + dist * 0.38;
  return { pos, target: c };
}

export function createApparatusRunner(M, scene) {
  const touched = new Map(); // меш → бастапқы түс/эмиссия/масштаб/позиция (тоқтатқанда қалпына келтіру)
  let balloon = null;

  const remember = (o) => {
    if (!o || touched.has(o)) return;
    const rec = { pos: o.position.clone(), rot: o.rotation.clone(), scale: o.scale.clone() };
    if (o.material) {
      rec.mat = o.material;
      o.material = o.material.clone(); // ортақ материалды басқа аспаптарға тигізбейміз
    }
    touched.set(o, rec);
  };
  const findAll = (re) => {
    const out = [];
    scene.traverse((o) => {
      if (o.isMesh && re.test(o.name)) out.push(o);
    });
    return out;
  };

  const h = {
    color(o, c) {
      if (!o?.material?.color) return;
      remember(o);
      o.material.color.set(c);
    },
    colorAll(re, c) {
      findAll(re).forEach((o) => h.color(o, c));
    },
    mix(o, a, b, p) {
      if (!o?.material?.color) return;
      remember(o);
      o.material.color.copy(_c1.set(a).lerp(_c2.set(b), Math.max(0, Math.min(1, p))));
    },
    mixAll(re, a, b, p) {
      findAll(re).forEach((o) => h.mix(o, a, b, p));
    },
    rotate(o, axis, val) {
      if (!o) return;
      remember(o);
      gsap.to(o.rotation, { [axis]: touched.get(o).rot[axis] + val, duration: 0.4, ease: "power2.out" });
    },
    shake(o) {
      if (!o) return;
      remember(o);
      const base = touched.get(o).rot.z;
      gsap.fromTo(o.rotation, { z: base - 0.35 }, { z: base, duration: 4.2, ease: "elastic.out(1.4, 0.08)" });
    },
    lift(o, dy) {
      if (!o) return;
      remember(o);
      gsap.to(o.position, { y: touched.get(o).pos.y + dy, duration: 0.45, ease: "power2.out" });
    },
    scale(o, s) {
      if (!o) return;
      remember(o);
      o.scale.copy(touched.get(o).scale).multiplyScalar(s);
    },
    glow(o, k) {
      if (!o?.material?.emissive) return;
      remember(o);
      o.material.emissive.setRGB(k, k * 0.28, 0.02);
    },
    moveCarriage(i) {
      const r = M.refs.uv;
      if (!r?.uvCarriage) return;
      gsap.to(r.uvCarriage.position, { z: r.baseZ + (i - 1.5) * 0.018, duration: 0.35, ease: "power2.out" });
    },
    lid(open) {
      const r = M.refs.centrifuge;
      if (!r?.centLid) return;
      gsap.to(r.centLid.rotation, { x: r.lidBaseRotX + (open ? -0.85 : 0), duration: 0.45, ease: "power2.out" });
    },
    door(open) {
      const r = M.refs.balance;
      if (!r?.balDoorR) return;
      gsap.to(r.balDoorR.position, { z: r.doorRBaseZ + (open ? -0.11 : 0), duration: 0.4, ease: "power2.out" });
    },
    crystals(frac) {
      const list = M.refs.balance?.balCrystals || [];
      list.forEach((c, i) => (c.visible = i < Math.round(frac * list.length)));
    },
    balloon(s) {
      const st = M.refs.dewar?.dewarStopper;
      if (!st) return;
      if (!balloon) {
        balloon = new THREE.Mesh(
          // шар өлшемі тығынға сай (бөлмеде де, кішірейтілген үстелде де)
          new THREE.SphereGeometry(Math.max(0.025, new THREE.Box3().setFromObject(st).getSize(new THREE.Vector3()).x * 0.55), 24, 18),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.02 })
        );
        balloon.name = "Exp_Balloon";
        const box = new THREE.Box3().setFromObject(st);
        const c = box.getCenter(new THREE.Vector3());
        balloon.position.set(c.x, box.max.y + (box.max.y - box.min.y) * 2.2, c.z);
        scene.add(balloon);
      }
      balloon.visible = s > 0.01;
      balloon.scale.set(s, s * 1.15, s);
    },
  };

  const run = {
    exp: null,
    stepIdx: -1,
    stepT: 0,
    totalT: 0,
    done: false,
    paused: false,
    v: {},
  };

  const enterStep = (i) => {
    run.stepIdx = i;
    run.stepT = 0;
    const s = run.exp.steps[i];
    if (s?.start) s.start(M, h, run.v);
  };

  const restore = () => {
    touched.forEach((rec, o) => {
      gsap.killTweensOf(o.position);
      gsap.killTweensOf(o.rotation);
      o.position.copy(rec.pos);
      o.rotation.copy(rec.rot);
      o.scale.copy(rec.scale);
      if (rec.mat) {
        o.material.dispose?.();
        o.material = rec.mat;
      }
    });
    touched.clear();
    if (balloon) {
      scene.remove(balloon);
      balloon.geometry.dispose();
      balloon.material.dispose();
      balloon = null;
    }
  };

  // Аспапты бастапқы (тыныш) күйге келтіру
  const resetMechanics = () => {
    Object.assign(M, {
      kippOpen: false,
      hoffmannOn: false,
      hoffmannProgress: 0,
      sepShaken: false,
      sepOpen: false,
      sepDrained: 0,
      buchnerOn: false,
      buchnerProgress: 0,
      rotavapOn: false,
      rotavapProgress: 0,
      soxhletOn: false,
      uvIndex: 0,
      centrifugeOn: false,
      calorimeterFired: false,
      calorimeterTemp: 22.0,
      mortarGrinding: 0,
      crucibleHeated: false,
      dewarOpen: false,
      balanceOpen: false,
      distillOn: false,
      distillProgress: 0,
    });
    M.p = {};
    if (M.refs.dewar?.dewarStopper) M.refs.dewar.dewarStopper.position.y = M.refs.dewar.stopperBaseY;
    if (M.refs.centrifuge?.centLid) {
      M.refs.centrifuge.centLid.rotation.x = M.refs.centrifuge.lidBaseRotX;
      M.refs.centrifuge.centLid.position.x = M.refs.centrifuge.lidBaseX;
    }
    h.crystals(1);
  };

  return {
    start(expId) {
      const exp = APPARATUS_EXPERIMENTS.find((e) => e.id === expId);
      if (!exp) return false;
      this.stop();
      run.exp = exp;
      run.v = {};
      run.totalT = 0;
      run.done = false;
      run.paused = false;
      exp.setup?.(M, h, run.v);
      enterStep(0);
      return true;
    },
    stop() {
      if (run.exp) {
        restore();
        resetMechanics();
      }
      run.exp = null;
      run.stepIdx = -1;
      run.done = false;
    },
    setPaused(p) {
      run.paused = Boolean(p);
    },
    // Келесі қадамға бірден өту (оқушы «Келесі» басса)
    skip() {
      if (!run.exp || run.done) return;
      const s = run.exp.steps[run.stepIdx];
      // қалған бөлігін аралық нүктелермен «өткізіп» жібереміз — есептеулер (максимум, т.б.) дұрыс қалады
      if (s?.tick) for (let q = Math.min(1, run.stepT / s.dur); q < 1; q += 0.02) s.tick(M, h, run.v, q);
      if (s?.tick) s.tick(M, h, run.v, 1);
      if (run.stepIdx + 1 < run.exp.steps.length) enterStep(run.stepIdx + 1);
      else run.done = true;
    },
    update(dt) {
      if (!run.exp || run.done || run.paused) return;
      const s = run.exp.steps[run.stepIdx];
      run.stepT += dt;
      run.totalT += dt;
      const p = Math.min(1, run.stepT / s.dur);
      if (s.tick) s.tick(M, h, run.v, p);
      if (p >= 1) {
        if (run.stepIdx + 1 < run.exp.steps.length) enterStep(run.stepIdx + 1);
        else run.done = true;
      }
    },
    snapshot() {
      const e = run.exp;
      if (!e) return null;
      const s = e.steps[run.stepIdx];
      return {
        id: e.id,
        apparatus: e.apparatus,
        stepIdx: run.stepIdx,
        stepCount: e.steps.length,
        stepText: s?.text || "",
        stepProgress: s ? Math.min(1, run.stepT / s.dur) : 1,
        done: run.done,
        paused: run.paused,
        readings: e.readings ? e.readings(M, run.v) : [],
        result: run.done && e.result ? e.result(run.v) : null,
      };
    },
    get active() {
      return Boolean(run.exp);
    },
  };
}

export const apparatusMeta = (id) => APPARATUS_LIST.find((a) => a.id === id);
