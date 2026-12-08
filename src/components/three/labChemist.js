/* ------------------------------------------------------------------------------------------------
 * «Зертханашы» режимі: бөлмеде жүретін 3D химик (Blender моделі, 5 скелеттік анимация).
 *   • Жүру: WASD / бағыттауыш пернелер, экрандағы джойстик немесе еденді түрту (сол жерге барады).
 *   • Жұмыс орнын таңдаса — соның алдына барып, үстелге қарап тұрады.
 *   • Колбаны ұстайды (оң қолына бекітіледі), колбамен жүреді, шайқап құяды, менискті тексереді.
 *   • Камера кейіпкердің артынан ереді; айналдыруға болады.
 * Кедергілер (үстелдер, шкафтар, қабырғалар) арқылы өтпейді.
 * ------------------------------------------------------------------------------------------------ */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const RADIUS = 0.26;
const WALK_SPEED = 1.15; // м/с
const TURN_SPEED = 9; // рад/с
const ROOM = { minX: -4.15, maxX: 4.15, minZ: -2.95, maxZ: 3.05 };

/* Еденге тұратын кедергілер [minX, maxX, minZ, maxZ] */
export const LAB_OBSTACLES = [
  [-1.82, 1.75, -0.44, 0.84], // орталық арал-үстел
  [1.43, 3.27, -2.89, -2.01], // тартпа шкаф
  [-3.63, -1.48, -2.87, -2.03], // айдау үстелі
  [3.66, 4.18, -0.33, 1.03], // реактив шкафы
  [-4.2, -3.55, -0.75, 2.75], // «Аспаптар» үстелі (сол қабырға)
  [3.55, 4.2, 1.4, 3.0], // «Талдау» үстелі (оң қабырға)
  [3.72, 3.98, 1.08, 1.32], // Дьюар ыдысы
  [-1.25, 1.2, -2.98, -2.56], // құралдар шкафы
];

/* Жұмыс орындарының алдындағы тұратын нүкте және қарайтын бағыт (heading: 0 = +Z, π = −Z) */
export const STAND_POINTS = {
  Station_FumeHood: { x: 1.98, z: -1.74, heading: Math.PI },
  Station_Titration: { x: -1.28, z: 1.22, heading: Math.PI },
  Station_FlameBunsen: { x: -0.38, z: 1.22, heading: Math.PI },
  Station_Analytical: { x: 0.3, z: 1.22, heading: Math.PI },
  Station_Electrochem: { x: 0.86, z: 1.22, heading: Math.PI },
  Station_Distillation: { x: -2.6, z: -1.62, heading: Math.PI },
  Station_PeriodicTable: { x: -0.35, z: -1.35, heading: Math.PI },
  Station_Storage: { x: -0.02, z: -2.12, heading: Math.PI },
  Station_Instruments: { x: -3.12, z: 1.0, heading: -Math.PI / 2 },
  Station_Analysis: { x: 3.1, z: 2.2, heading: Math.PI / 2 },
};

const CLIPS = { idle: "Idle_Breathe", walk: "Walk_Cycle", grab: "Grab_And_Hold", pour: "Swirl_And_Pour", inspect: "Inspect_Notes" };

function collide(p) {
  p.x = Math.max(ROOM.minX + RADIUS, Math.min(ROOM.maxX - RADIUS, p.x));
  p.z = Math.max(ROOM.minZ + RADIUS, Math.min(ROOM.maxZ - RADIUS, p.z));
  for (const [x0, x1, z0, z1] of LAB_OBSTACLES) {
    const cx = Math.max(x0, Math.min(x1, p.x));
    const cz = Math.max(z0, Math.min(z1, p.z));
    const dx = p.x - cx;
    const dz = p.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < RADIUS * RADIUS) {
      if (d2 < 1e-8) {
        // ортасы кедергінің ішінде — ең жақын шетке шығарамыз
        const opts = [
          [p.x - x0 + RADIUS, -1, 0],
          [x1 - p.x + RADIUS, 1, 0],
          [p.z - z0 + RADIUS, 0, -1],
          [z1 - p.z + RADIUS, 0, 1],
        ].sort((a, b) => a[0] - b[0])[0];
        p.x += opts[1] * opts[0];
        p.z += opts[2] * opts[0];
      } else {
        const d = Math.sqrt(d2);
        p.x = cx + (dx / d) * RADIUS;
        p.z = cz + (dz / d) * RADIUS;
      }
    }
  }
  return p;
}

/* ---- Жол іздеу (A*) — кедергілерді айналып өту ---- */
const CELL = 0.15;
const GW = Math.ceil((ROOM.maxX - ROOM.minX) / CELL);
const GH = Math.ceil((ROOM.maxZ - ROOM.minZ) / CELL);
let GRID = null;
function buildGrid() {
  GRID = new Uint8Array(GW * GH);
  const m = RADIUS + 0.06; // сәл кеңірек — бұрыштарға тиіп қалмасын
  for (let j = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++) {
      const x = ROOM.minX + (i + 0.5) * CELL;
      const z = ROOM.minZ + (j + 0.5) * CELL;
      let blocked = x < ROOM.minX + RADIUS || x > ROOM.maxX - RADIUS || z < ROOM.minZ + RADIUS || z > ROOM.maxZ - RADIUS;
      for (const [x0, x1, z0, z1] of LAB_OBSTACLES) {
        if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) blocked = true;
      }
      GRID[j * GW + i] = blocked ? 1 : 0;
    }
  }
}
const cellOf = (x, z) => [
  Math.max(0, Math.min(GW - 1, Math.floor((x - ROOM.minX) / CELL))),
  Math.max(0, Math.min(GH - 1, Math.floor((z - ROOM.minZ) / CELL))),
];
const centerOf = (i, j) => ({ x: ROOM.minX + (i + 0.5) * CELL, z: ROOM.minZ + (j + 0.5) * CELL });

function nearestFree(i, j) {
  if (!GRID[j * GW + i]) return [i, j];
  for (let r = 1; r < 12; r++) {
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        const a = i + di;
        const b = j + dj;
        if (a >= 0 && b >= 0 && a < GW && b < GH && !GRID[b * GW + a]) return [a, b];
      }
    }
  }
  return [i, j];
}

// Екі нүкте арасындағы түзу жол кедергісіз бе
function lineFree(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.ceil(d / (CELL * 0.5));
  for (let k = 0; k <= n; k++) {
    const [i, j] = cellOf(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
    if (GRID[j * GW + i]) return false;
  }
  return true;
}

function findPath(fromX, fromZ, toX, toZ) {
  if (!GRID) buildGrid();
  const [si, sj] = nearestFree(...cellOf(fromX, fromZ));
  const [ti, tj] = nearestFree(...cellOf(toX, toZ));
  const start = sj * GW + si;
  const goal = tj * GW + ti;
  const g = new Float32Array(GW * GH).fill(Infinity);
  const came = new Int32Array(GW * GH).fill(-1);
  const open = [start];
  const inOpen = new Uint8Array(GW * GH);
  const f = new Float32Array(GW * GH).fill(Infinity);
  g[start] = 0;
  f[start] = Math.hypot(ti - si, tj - sj);
  inOpen[start] = 1;
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let found = false;
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open[bi];
    open[bi] = open[open.length - 1];
    open.pop();
    inOpen[cur] = 0;
    if (cur === goal) {
      found = true;
      break;
    }
    const ci = cur % GW;
    const cj = (cur - ci) / GW;
    for (const [di, dj, c] of DIRS) {
      const ni = ci + di;
      const nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
      const nid = nj * GW + ni;
      if (GRID[nid]) continue;
      if (di && dj && (GRID[cj * GW + ni] || GRID[nj * GW + ci])) continue; // бұрыштан қиып өтпейді
      const ng = g[cur] + c;
      if (ng < g[nid]) {
        g[nid] = ng;
        came[nid] = cur;
        f[nid] = ng + Math.hypot(ti - ni, tj - nj);
        if (!inOpen[nid]) {
          inOpen[nid] = 1;
          open.push(nid);
        }
      }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let c = goal; c !== -1; c = came[c]) cells.push(c);
  cells.reverse();
  // жолды тегістеу: көрінетін ең алыс нүктеге тура барамыз
  const pts = cells.map((c) => centerOf(c % GW, (c - (c % GW)) / GW));
  pts.push({ x: toX, z: toZ });
  const out = [];
  let ax = fromX;
  let az = fromZ;
  let k = 0;
  while (k < pts.length) {
    let far = k;
    for (let m = pts.length - 1; m > k; m--) {
      if (lineFree(ax, az, pts[m].x, pts[m].z)) {
        far = m;
        break;
      }
    }
    out.push(pts[far]);
    ax = pts[far].x;
    az = pts[far].z;
    k = far + 1;
  }
  return out;
}

const angleDiff = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

/** Кейіпкерді жүктеу. Сәтсіз болса — null. */
export async function loadChemist(scene, convertMaterial) {
  const loader = new GLTFLoader();
  const [gltf, flaskGltf] = await Promise.all([
    loader.loadAsync("/models/chemist/chemist.glb"),
    loader.loadAsync("/models/apparatus/erlenmeyer_250ml.glb").catch(() => null),
  ]);
  const flaskTemplate = flaskGltf?.scene || null;
  const root = new THREE.Group();
  root.name = "Chemist";
  const model = gltf.scene;
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false; // теріленген (skinned) мешке шекара дұрыс есептелмейді
      o.userData.chemist = true;
      // 140 мың үшбұрышты теріленген мешті сәулемен тексеру өте баяу — кейіпкерді басуды елемейміз
      o.raycast = () => {};
    }
  });
  root.add(model);
  root.visible = false;
  scene.add(root);

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [key, name] of Object.entries(CLIPS)) {
    const clip = gltf.animations.find((a) => a.name === name);
    if (!clip) continue;
    const a = mixer.clipAction(clip);
    if (key !== "idle" && key !== "walk") {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    actions[key] = a;
  }
  actions.idle?.play();

  // қолдағы колба (бөлмедегі Эрленмейердің көшірмесі)
  const flask = new THREE.Group();
  flask.name = "Chemist_Flask";
  let flaskLiquid = null;
  if (flaskTemplate) {
    const f = flaskTemplate.clone(true);
    f.traverse((o) => {
      if (o.isMesh) {
        if (convertMaterial) convertMaterial(o);
        else o.material = o.material.clone();
        o.userData.chemist = true;
        o.raycast = () => {};
        if (/Liquid/.test(o.name)) flaskLiquid = o;
      }
    });
    // колба түбі (0,0,0)-де тұрсын
    const box = new THREE.Box3().setFromObject(f);
    f.position.y -= box.min.y;
    flask.add(f);
  }
  flask.visible = false;
  scene.add(flask);

  return {
    root,
    model,
    mixer,
    actions,
    current: "idle",
    hand: model.getObjectByName("Hand_R") || model.getObjectByName("wrist_R"),
    flask,
    flaskLiquid,
    holding: false,
    busy: null, // { key, until, onDone }
    pos: new THREE.Vector3(0.3, 0, 1.9),
    heading: Math.PI,
    goal: null, // { x, z, heading, onArrive }
    move: new THREE.Vector2(), // кіріс (джойстик/пернетақта), -1..1
    keys: new Set(),
    pourTilt: 0,
  };
}

function fadeTo(C, key, dur = 0.25) {
  if (C.current === key || !C.actions[key]) return;
  const next = C.actions[key];
  const prev = C.actions[C.current];
  next.reset();
  next.enabled = true;
  next.setEffectiveWeight(1);
  next.play();
  if (prev) prev.crossFadeTo(next, dur, false);
  C.current = key;
}

/** Бір реттік әрекет анимациясы (колбаны алу, құю, тексеру) */
export function playChemistAction(C, key, { duration, onPeak, onDone } = {}) {
  if (!C?.actions[key]) {
    onPeak?.();
    onDone?.();
    return;
  }
  const clipDur = C.actions[key].getClip().duration;
  const total = duration || clipDur;
  if (duration && key === "pour") {
    // ұзақ құю — анимацияны баяулатып созамыз
    C.actions[key].timeScale = Math.max(0.35, clipDur / duration);
  } else C.actions[key].timeScale = 1;
  C.goal = null;
  fadeTo(C, key, 0.2);
  C.busy = { key, t: 0, total, peak: total * 0.45, onPeak, onDone, peaked: false };
}

/** Белгілі бір нүктеге (немесе жұмыс орнына) бару */
export function chemistWalkTo(C, x, z, heading = null, onArrive = null) {
  if (!C) return;
  const p = collide(new THREE.Vector3(x, 0, z));
  const path = findPath(C.pos.x, C.pos.z, p.x, p.z) || [{ x: p.x, z: p.z }];
  path[path.length - 1] = { x: p.x, z: p.z };
  C.path = path.slice(0, -1); // аралық нүктелер
  C.goal = { x: p.x, z: p.z, heading, onArrive };
}

export function chemistWalkToStation(C, stationId, onArrive) {
  const s = STAND_POINTS[stationId];
  if (!s) return false;
  chemistWalkTo(C, s.x, s.z, s.heading, onArrive);
  return true;
}

/** Ең жақын жұмыс орны (1 м ішінде) */
export function nearestStation(C) {
  let best = null;
  let bestD = 0.9;
  for (const [id, s] of Object.entries(STAND_POINTS)) {
    const d = Math.hypot(C.pos.x - s.x, C.pos.z - s.z);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

/** Әр кадр: қозғалыс, соқтығысу, анимация, колба */
export function updateChemist(C, dt, camera) {
  if (!C) return;
  C.mixer.update(dt);

  // әрекет анимациясы жүріп жатыр
  if (C.busy) {
    const B = C.busy;
    B.t += dt;
    if (!B.peaked && B.t >= B.peak) {
      B.peaked = true;
      B.onPeak?.();
    }
    if (B.t >= B.total) {
      C.busy = null;
      C.actions[B.key].timeScale = 1;
      fadeTo(C, "idle", 0.3);
      B.onDone?.();
    }
  }

  // кіріс: пернетақта + джойстик (камераға қатысты)
  let ix = C.move.x;
  let iy = C.move.y;
  if (C.keys.has("left")) ix -= 1;
  if (C.keys.has("right")) ix += 1;
  if (C.keys.has("up")) iy += 1;
  if (C.keys.has("down")) iy -= 1;
  const len = Math.hypot(ix, iy);
  let dir = null;
  let speed = 0;
  if (len > 0.15 && !C.busy) {
    const fwd = camera.getWorldDirection(new THREE.Vector3());
    fwd.y = 0;
    fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    dir = fwd.multiplyScalar(iy).add(right.multiplyScalar(ix)).normalize();
    speed = WALK_SPEED * Math.min(1, len);
    C.goal = null;
    C.path = null;
  } else if (C.goal && !C.busy) {
    // алдымен аралық нүктелер бойымен
    while (C.path?.length && Math.hypot(C.path[0].x - C.pos.x, C.path[0].z - C.pos.z) < 0.12) C.path.shift();
    const wp = C.path?.length ? C.path[0] : C.goal;
    const dx = wp.x - C.pos.x;
    const dz = wp.z - C.pos.z;
    const d = Math.hypot(dx, dz);
    if (!C.path?.length && d < 0.05) {
      const g = C.goal;
      if (g.heading != null && Math.abs(angleDiff(C.heading, g.heading)) > 0.05) {
        C.heading += angleDiff(C.heading, g.heading) * Math.min(1, dt * TURN_SPEED);
      } else {
        C.goal = null;
        g.onArrive?.();
      }
    } else {
      dir = new THREE.Vector3(dx / d, 0, dz / d);
      speed = C.path?.length ? WALK_SPEED : Math.min(WALK_SPEED, d * 3 + 0.3);
    }
  }

  if (dir) {
    const before = C.pos.clone();
    C.pos.addScaledVector(dir, speed * dt);
    collide(C.pos);
    // кедергіге тіреліп тұрса (қозғалмаса), мақсатқа жету мүмкін емес — тоқтаймыз
    if (C.goal && before.distanceTo(C.pos) < speed * dt * 0.15) {
      C.stuck = (C.stuck || 0) + dt;
      if (C.stuck > 0.6) {
        C.goal = null;
        C.path = null;
      }
    } else C.stuck = 0;
    const want = Math.atan2(dir.x, dir.z);
    C.heading += angleDiff(C.heading, want) * Math.min(1, dt * TURN_SPEED);
    if (!C.busy) fadeTo(C, "walk", 0.2);
    if (C.actions.walk) C.actions.walk.timeScale = 0.6 + 0.4 * (speed / WALK_SPEED);
  } else if (!C.busy) {
    fadeTo(C, "idle", 0.3);
  }

  C.root.position.copy(C.pos);
  C.root.rotation.y = C.heading;
  C.root.updateMatrixWorld(true);

  // колба оң қолда: қол сүйегінің орнында, тік тұрады; құйғанда еңкейеді
  if (C.flask.visible && C.hand) {
    const hp = C.hand.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(Math.sin(C.heading), 0, Math.cos(C.heading));
    const pouring = C.busy?.key === "pour";
    const tiltGoal = pouring ? 1.15 * Math.sin(Math.min(1, C.busy.t / (C.busy.total * 0.3)) * Math.PI * 0.5) * (C.busy.t > C.busy.total * 0.85 ? 0.4 : 1) : 0;
    C.pourTilt += (tiltGoal - C.pourTilt) * Math.min(1, dt * 6);
    C.flask.position.copy(hp).addScaledVector(fwd, 0.04).add(new THREE.Vector3(0, -0.09, 0));
    // құйғанда колба реакция колбасының аузына қарай созылады
    if (pouring && C.pourTarget) C.flask.position.lerp(C.pourTarget, 0.8 * Math.min(1, C.pourTilt / 1.0));
    C.flask.rotation.set(0, C.heading, 0);
    // алға қарай еңкейту (кейіпкер жергілікті X осі бойынша)
    C.flask.rotateX(C.pourTilt);
    if (pouring && !C.pourTilt) C.flask.rotateY(Math.sin(C.busy.t * 9) * 0.25); // шайқау
  }
}

/** Колба аузының әлемдік орны (құю ағыны осы жерден басталады) */
export function chemistFlaskMouth(C) {
  if (!C?.flask.visible) return null;
  return C.flask.localToWorld(new THREE.Vector3(0, 0.15, 0));
}

/** Колбадағы ерітінді түсі */
export function setChemistFlaskColor(C, hex) {
  const m = C?.flaskLiquid?.material;
  if (m && hex) m.color.set(hex);
}
