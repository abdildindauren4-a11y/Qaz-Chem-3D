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
    // оқушы қателігі туралы ескерту (бір рет)
    warn(v, msg) {
      if (!v.warn.includes(msg)) v.warn.push(msg);
    },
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
    // шарды Дьюарға батыру (dy < 0) немесе шығару
    balloonDip(down) {
      if (!balloon) return;
      if (balloon.userData.y0 == null) balloon.userData.y0 = balloon.position.y;
      const st = M.refs.dewar?.dewarStopper;
      const hgt = st ? new THREE.Box3().setFromObject(st).getSize(new THREE.Vector3()).y : 0.05;
      gsap.to(balloon.position, { y: balloon.userData.y0 - (down ? hgt * 3.2 : 0), duration: 0.5, ease: "power2.out" });
    },
    tilt(o, dx) {
      if (!o) return;
      remember(o);
      o.rotation.z = touched.get(o).rot.z + Math.max(-0.3, Math.min(0.3, dx / 40));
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

  /* Қадам түрлері (step.do):
   *   жоқ    — уақыт бойынша өзі жүреді (dur секунд)
   *   click  — оқушы 3D-дегі нысананы басқанша күтеді, басқанда start() орындалып, қадам жүреді
   *   until  — start() бірден орындалады, үдеріс уақыт бойынша жүре береді (p > 1 болуы мүмкін);
   *            оқушы нысананы қайта басқанда (немесе «Дайын») тоқтайды — нәтиже соған байланысты
   *   hold   — нысананы басып тұрғанда ғана жүреді (бюретка шүмегі сияқты); free — жібергенде аяқталады,
   *            end — басқа нысананы басқанда аяқталады (мыс. таразы есігі)
   *   shake  — нысананы ұстап оңға-солға сүйрегенде жүреді (колбаны шайқау сияқты)
   * Көрсетілім режимінде барлығы уақыт бойынша өзі жүреді. */
  const run = {
    exp: null,
    stepIdx: -1,
    stepT: 0,
    p: 0,
    totalT: 0,
    done: false,
    paused: false,
    manual: false,
    waiting: false,
    holding: false,
    v: {},
    series: [],
    lastSample: -1,
  };
  const glowOn = new Set();

  const textOf = (t) => (typeof t === "function" ? t(run.v) : t || "");
  const matchTarget = (names, re) => Boolean(re) && names.some((n) => re.test(n));
  const curStep = () => run.exp?.steps[run.stepIdx];

  const runStart = (s) => {
    if (s?.start) s.start(M, h, run.v);
  };
  const enterStep = (i) => {
    run.stepIdx = i;
    run.stepT = 0;
    run.p = 0;
    run.holding = false;
    const s = run.exp.steps[i];
    run.waiting = Boolean(run.manual && s?.do?.type === "click");
    if (!run.waiting) runStart(s);
    setGlow(run.manual ? s?.do?.target : null, s?.do?.end);
  };
  const nextStep = () => {
    const s = curStep();
    if (s?.finish) s.finish(M, h, run.v, run.p);
    if (run.stepIdx + 1 < run.exp.steps.length) enterStep(run.stepIdx + 1);
    else {
      run.done = true;
      setGlow(null);
    }
  };

  // Оқушы басуы керек бөлікті жыпылықтатып көрсетеміз
  function setGlow(re, re2) {
    glowOn.forEach((o) => o.material?.emissive && o.material.emissive.setRGB(0, 0, 0));
    glowOn.clear();
    if (!re && !re2) return;
    scene.traverse((o) => {
      if (!o.isMesh || !o.material?.emissive) return;
      if ((re && re.test(o.name)) || (re2 && re2.test(o.name))) {
        remember(o);
        glowOn.add(o);
      }
    });
  }

  const restore = () => {
    setGlow(null);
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

  // dt — қадамның «уақыт баламасы» (секунд): интегралдап есептеу үшін (газ көлемі, масса т.б.)
  const tickStep = (s, dt) => {
    if (s.tick) s.tick(M, h, run.v, run.p, dt);
  };
  // Тірі график: тәжірибе chart.sample(M, v) → [x, y] береді (x жоқ болса — уақыт)
  const sampleChart = (force) => {
    const ch = run.exp?.chart;
    if (!ch?.sample) return;
    if (!force && run.totalT - run.lastSample < 0.2) return;
    run.lastSample = run.totalT;
    let pt = ch.sample(M, run.v);
    if (typeof pt === "number") pt = [Math.round(run.totalT * 10) / 10, pt];
    if (!pt || !pt.every(Number.isFinite)) return;
    const ser = run.series;
    const last = ser[ser.length - 1];
    if (last && last[0] === pt[0] && last[1] === pt[1]) return;
    if (ch.sortX) {
      // спектр сияқты: бір x үшін бір нүкте, x бойынша реттелген
      const i = ser.findIndex((q) => q[0] === pt[0]);
      if (i >= 0) ser[i] = pt;
      else ser.push(pt);
      ser.sort((a, b) => a[0] - b[0]);
    } else ser.push(pt);
    if (ser.length > 400) ser.splice(0, ser.length - 400);
  };
  const capOf = (s) => s.do?.max ?? (s.do?.type === "until" || s.do?.type === "hold" ? 3 : 1);

  return {
    start(expId, opts = {}) {
      const exp = APPARATUS_EXPERIMENTS.find((e) => e.id === expId);
      if (!exp) return false;
      this.stop();
      run.exp = exp;
      run.manual = Boolean(opts.manual);
      run.v = { P: {}, warn: [], manual: run.manual };
      (exp.params || []).forEach((pr) => (run.v.P[pr.key] = opts.params?.[pr.key] ?? pr.def));
      run.totalT = 0;
      run.lastSample = -1;
      run.series = [];
      run.runId = (run.runId || 0) + 1;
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
      run.waiting = false;
      run.holding = false;
    },
    setPaused(p) {
      run.paused = Boolean(p);
    },
    // Тәжірибе кезінде параметрді өзгерту (қысым, айн/мин, λ т.б.)
    setParam(key, val) {
      if (!run.exp) return;
      run.v.P[key] = val;
      run.exp.onParam?.(M, h, run.v, key, val);
    },
    // Келесі қадамға бірден өту / «Дайын» (оқушы өзі тоқтатады)
    skip() {
      if (!run.exp || run.done) return;
      const s = curStep();
      if (run.waiting) {
        run.waiting = false;
        runStart(s);
      }
      const t = run.manual ? s.do?.type : null;
      // «Дайын»: оқушы тоқтатқан жердегі мән қалады; әлі ештеңе істемесе — толық орындалады
      const target = t === "until" || t === "hold" ? (run.p > 0.02 ? run.p : 1) : t === "shake" ? Math.max(1, run.p) : Math.max(1, run.p);
      // қалған бөлігін аралық нүктелермен өткіземіз — есептеулер (максимум, т.б.) дұрыс қалады
      if (s.tick) {
        for (let q = Math.min(run.p, target); q < target; q += 0.02) {
          run.p = q;
          tickStep(s, 0.02 * s.dur);
          run.totalT += 0.02 * s.dur;
          sampleChart();
        }
        run.p = Math.max(run.p, target);
        tickStep(s, 0);
      }
      sampleChart(true);
      nextStep();
    },
    get canFinish() {
      const s = curStep();
      return Boolean(run.manual && s?.do && (s.do.type === "until" || s.do.type === "hold") && run.p > 0.02);
    },
    /* ---- 3D әрекеттер (сахна осы функцияларды шақырады) ---- */
    // Басып тұру / шайқау басталуы. true — ұсталды (камераны бұғаттау керек)
    pointerDown(names) {
      const s = curStep();
      if (!run.manual || !s?.do || run.done || run.paused) return false;
      if ((s.do.type === "hold" || s.do.type === "shake") && matchTarget(names, s.do.target)) {
        run.holding = true;
        if (s.do.type === "hold") s.onHold?.(M, h, run.v, true);
        return true;
      }
      return false;
    },
    pointerMove(dx) {
      const s = curStep();
      if (!run.holding || s?.do?.type !== "shake") return;
      const inc = Math.abs(dx) / ((s.dur || 4) * 90);
      run.p = Math.min(capOf(s), run.p + inc);
      run.v.shakeDx = dx;
      tickStep(s, inc * s.dur);
    },
    pointerUp() {
      const s = curStep();
      if (!run.holding) return;
      run.holding = false;
      if (s?.do?.type === "hold") s.onHold?.(M, h, run.v, false);
      if (s?.do?.free && run.p > 0.03) nextStep();
      else if (s?.do?.type === "shake" && run.p >= 1) nextStep();
    },
    // Басу. true — тәжірибе басуды қолданды (ескі «қос/өшір» әрекеті іске қосылмауы керек)
    click(names) {
      const s = curStep();
      if (!run.exp || run.done || !run.manual || run.paused) return false;
      if (run.waiting && matchTarget(names, s.do.target)) {
        run.waiting = false;
        runStart(s);
        setGlow(null);
        return true;
      }
      if (s?.do?.type === "until" && matchTarget(names, s.do.target) && run.p > 0.02) {
        nextStep();
        return true;
      }
      if (s?.do?.type === "hold" && s.do.end && matchTarget(names, s.do.end) && run.p > 0.02) {
        nextStep();
        return true;
      }
      return false;
    },
    update(dt) {
      if (!run.exp || run.done || run.paused) return;
      const s = curStep();
      run.totalT += dt;
      sampleChart();
      // жыпылықтау
      if (glowOn.size) {
        const k = 0.25 + 0.25 * Math.sin(run.totalT * 6);
        glowOn.forEach((o) => o.material.emissive.setRGB(k * 0.1, k * 0.75, k * 0.65));
      }
      if (run.waiting) return;
      const type = run.manual ? s.do?.type : null;
      if (type === "shake") return; // тек сүйрегенде жүреді
      if (type === "hold") {
        if (!run.holding) return;
        run.p = Math.min(capOf(s), run.p + dt / s.dur);
        run.stepT += dt;
        tickStep(s, dt);
        if (run.p >= capOf(s)) nextStep();
        return;
      }
      run.stepT += dt;
      if (type === "until") {
        run.p = Math.min(capOf(s), run.p + dt / s.dur);
        tickStep(s, dt);
        if (run.p >= capOf(s)) nextStep();
        return;
      }
      // көрсетілім режимі немесе әрекетсіз қадам
      run.p = Math.min(1, run.stepT / s.dur) * (s.do?.auto ?? 1);
      tickStep(s, dt);
      if (run.stepT >= s.dur) nextStep();
    },
    snapshot() {
      const e = run.exp;
      if (!e) return null;
      const s = curStep();
      // басу қадамы басылғаннан кейін өзі жүреді — нұсқау көрсетілмейді
      const doType = run.manual && s?.do && !(s.do.type === "click" && !run.waiting) ? s.do.type : null;
      const cap = s ? capOf(s) : 1;
      return {
        id: e.id,
        apparatus: e.apparatus,
        manual: run.manual,
        stepIdx: run.stepIdx,
        stepCount: e.steps.length,
        // басуды күтіп тұрғанда — не істеу керегі (қадам мәтіні әрекеттің нәтижесін сипаттайды)
        stepText: !s ? "" : run.waiting ? `→ ${textOf(s.do.hint)}` : textOf(s.text),
        stepProgress: !s ? 1 : doType && doType !== "click" ? Math.min(1, run.p / Math.max(1, Math.min(cap, 1))) : Math.min(1, run.stepT / s.dur),
        doType: run.waiting ? "click" : doType,
        waiting: run.waiting,
        holding: run.holding,
        hint: run.manual && s?.do ? textOf(s.do.hint) : "",
        target: run.manual && s?.do?.target ? s.do.target.source : "",
        endTarget: run.manual && s?.do?.end ? s.do.end.source : "",
        canFinish: this.canFinish,
        done: run.done,
        paused: run.paused,
        params: run.v.P,
        warnings: [...(run.v.warn || [])],
        readings: e.readings ? e.readings(M, run.v) : [],
        result: run.done && e.result ? e.result(run.v) : null,
        runId: run.runId,
        chart: e.chart
          ? {
              x: e.chart.x,
              y: e.chart.y,
              series: run.series.slice(),
              points: e.chart.points ? e.chart.points(run.v) : null,
            }
          : null,
      };
    },
    get active() {
      return Boolean(run.exp);
    },
    // «Өзім істеймін» жүріп жатыр — аспаптардың ескі қос/өшір әрекеті тәжірибеге араласпасын
    get manualActive() {
      return Boolean(run.exp && run.manual && !run.done);
    },
    get capturing() {
      return run.holding;
    },
  };
}

export const apparatusMeta = (id) => APPARATUS_LIST.find((a) => a.id === id);
