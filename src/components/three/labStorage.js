/* ------------------------------------------------------------------------------------------------
 * «Құралдар шкафы»: құралдар шкафта сақталады, қажеттісін шығарғанда зертханашы (немесе бақылаушы
 * режимінде — құралдың өзі ұшып) оны жұмыс орнындағы өз орнына қояды.
 *   • Шкаф периодтық кестенің астында, артқы қабырға бойында; есіктері ашылады.
 *   • Шкафтағы құрал бөлмеде көрінбейді, оның орны үстелде жиекпен белгіленеді.
 *   • Құрал әрқашан өз орнына қойылады — сондықтан бұрынғы әрекеттер (құю, тамшы, сымдар) өзгермейді.
 * ------------------------------------------------------------------------------------------------ */
import * as THREE from "three";
import { LAB_TOOLS } from "../../data/lab/labTools.js";
import { chemistWalkToStation, playChemistAction } from "./labChemist.js";

export const STORAGE_BOX = { x0: -1.25, x1: 1.2, z0: -2.98, z1: -2.56, h: 1.18 };
export const STORAGE_FRONT = new THREE.Vector3(0, 1.0, -2.45);

/* ---------- Шкафты құрастыру ---------- */
export function buildStorageCabinet(model) {
  const B = STORAGE_BOX;
  const w = B.x1 - B.x0;
  const d = B.z1 - B.z0;
  const cx = (B.x0 + B.x1) / 2;
  const cz = (B.z0 + B.z1) / 2;
  const body = new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.55 });
  const inner = new THREE.MeshStandardMaterial({ color: 0xcfd8e3, roughness: 0.8 });
  const door = new THREE.MeshPhysicalMaterial({ color: 0xdfe8f1, roughness: 0.35, transparent: true, opacity: 0.55 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x24324a, roughness: 0.5 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
  const root = new THREE.Group();
  root.name = "Storage_Cabinet";
  const add = (mesh, name) => {
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const t = 0.025;
  add(new THREE.Mesh(new THREE.BoxGeometry(w, t, d), body), "Storage_Top").position.set(cx, B.h - t / 2, cz);
  add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), frameMat), "Storage_Plinth").position.set(cx, 0.04, cz);
  add(new THREE.Mesh(new THREE.BoxGeometry(w, t, d), inner), "Storage_Bottom").position.set(cx, 0.09, cz);
  add(new THREE.Mesh(new THREE.BoxGeometry(w, B.h, t), body), "Storage_Back").position.set(cx, B.h / 2, B.z0 + t / 2);
  [B.x0 + t / 2, B.x1 - t / 2, cx].forEach((x, i) =>
    add(new THREE.Mesh(new THREE.BoxGeometry(t, B.h, d), body), `Storage_Side_${i}`).position.set(x, B.h / 2, cz)
  );
  [0.47, 0.83].forEach((y, i) => add(new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.018, d - 0.04), inner), `Storage_Shelf_${i}`).position.set(cx, y, cz));

  // ішіндегі шыны ыдыстар (сәндік)
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.1, transparent: true, opacity: 0.45 });
  const profile = [
    [0.0, 0.0],
    [0.04, 0.0],
    [0.045, 0.01],
    [0.02, 0.09],
    [0.012, 0.11],
    [0.012, 0.14],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const flaskGeo = new THREE.LatheGeometry(profile, 16);
  const beakerGeo = new THREE.CylinderGeometry(0.035, 0.032, 0.09, 16, 1, true);
  for (let i = 0; i < 18; i++) {
    const shelfY = [0.1, 0.48, 0.84][i % 3];
    const x = B.x0 + 0.12 + ((i * 0.137) % (w - 0.24));
    const m = new THREE.Mesh(i % 2 ? flaskGeo : beakerGeo, glass);
    m.position.set(x, shelfY + (i % 2 ? 0 : 0.045), cz + 0.02);
    m.name = `Storage_Glass_${i}`;
    root.add(m);
  }

  // 4 есік: топсасы сыртқы шетінде
  const doors = [];
  const dw = w / 4;
  for (let i = 0; i < 4; i++) {
    const left = i % 2 === 0;
    const hingeX = B.x0 + i * dw + (left ? 0 : dw);
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, 0, B.z1);
    pivot.name = `Storage_DoorPivot_${i}`;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.01, B.h - 0.12, 0.018), door);
    panel.position.set(left ? dw / 2 : -dw / 2, B.h / 2 + 0.03, 0.01);
    panel.name = `Storage_Door_${i}`;
    const fr = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.01, B.h - 0.12, 0.012), frameMat);
    fr.scale.set(1, 1, 1);
    fr.position.copy(panel.position).add(new THREE.Vector3(0, 0, -0.004));
    fr.visible = false;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.16, 0.02), handleMat);
    h.position.set(left ? dw - 0.05 : -dw + 0.05, 0.62, 0.03);
    h.name = `Storage_Handle_${i}`;
    pivot.add(panel, h);
    pivot.userData.sign = left ? -1 : 1;
    root.add(pivot);
    doors.push(pivot);
  }
  // жазу тақтайшасы
  const label = makeLabel("ҚҰРАЛДАР ШКАФЫ");
  label.position.set(cx, B.h + 0.06, B.z1 - 0.02);
  label.name = "Storage_Label";
  root.add(label);

  model.add(root);
  return { root, doors, open: 0, openGoal: 0, closeAt: 0 };
}

function makeLabel(text) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0f766e";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = '800 72px "Rubik", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.11), new THREE.MeshBasicMaterial({ map: tex }));
}

export function openStorage(S, seconds = 6) {
  if (!S) return;
  S.openGoal = 1;
  S.closeAt = performance.now() / 1000 + seconds;
}

/* ---------- Құралдар ---------- */
export function initTools(L, model) {
  model.updateMatrixWorld(true);
  const tools = {};
  const markerMat = new THREE.LineBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.75 });
  for (const def of LAB_TOOLS) {
    const parts = def.groups.map((g) => model.getObjectByName(`Upgrade_${g}`)).filter(Boolean);
    if (!parts.length) continue;
    const items = parts.map((g) => {
      const box = new THREE.Box3().setFromObject(g);
      const bc = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
      // үстелдегі бос орынның белгісі (жиегі)
      const sx = Math.max(0.06, box.max.x - box.min.x) / 2 + 0.015;
      const sz = Math.max(0.06, box.max.z - box.min.z) / 2 + 0.015;
      const y = box.min.y + 0.004;
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(bc.x - sx, y, bc.z - sz),
        new THREE.Vector3(bc.x + sx, y, bc.z - sz),
        new THREE.Vector3(bc.x + sx, y, bc.z + sz),
        new THREE.Vector3(bc.x - sx, y, bc.z + sz),
      ]);
      const marker = new THREE.LineLoop(geo, markerMat);
      marker.name = `ToolSlot_${def.id}`;
      marker.visible = false;
      model.add(marker);
      return { group: g, home: g.position.clone(), offset: g.position.clone().sub(bc), bottom: bc, marker };
    });
    tools[def.id] = { def, items, shown: true, moving: null };
  }
  L.tools = tools;
  L.toolQueue = [];
}

export function toolShown(L, id) {
  const t = L.tools?.[id];
  return !t || t.shown;
}

/** Беттен келген күйді (қай құрал үстелде) бірден қолдану — анимациясыз */
export function syncTools(L, deployed) {
  if (!L.tools) return;
  const set = new Set(deployed);
  for (const [id, t] of Object.entries(L.tools)) {
    if (t.moving || L.toolQueue.some((q) => q.id === id)) continue;
    setToolShown(t, set.has(id));
  }
}

function setToolShown(t, shown) {
  t.shown = shown;
  t.items.forEach((it) => {
    it.group.visible = shown;
    it.group.position.copy(it.home);
    it.marker.visible = !shown;
  });
}

/** Құралды шығару (deploy=true) немесе шкафқа қайтару — кезекке қояды */
export function requestToolMove(L, id, deploy, onDone) {
  const t = L.tools?.[id];
  if (!t || t.shown === deploy) {
    onDone?.(id, deploy);
    return;
  }
  L.toolQueue.push({ id, deploy, onDone });
}

/* Құралдың (барлық бөлігінің) түбінің ортасын P нүктесіне қою */
function placeAt(t, P) {
  const it0 = t.items[0];
  t.items.forEach((it) => {
    const rel = it.bottom.clone().sub(it0.bottom); // бөліктердің бір-біріне қатысты орны
    it.group.position.copy(P).add(rel).add(it.offset);
  });
}

export function updateTools(L, dt, chemistActive, onFocusStation) {
  const S = L.storage;
  if (S) {
    if (S.openGoal && performance.now() / 1000 > S.closeAt && !L.toolActive) S.openGoal = 0;
    S.open += (S.openGoal - S.open) * Math.min(1, dt * 4);
    S.doors.forEach((p) => (p.rotation.y = p.userData.sign * S.open * 1.75));
  }
  if (!L.tools) return;

  // кезектегі келесі тапсырма
  if (!L.toolActive && L.toolQueue.length) {
    const job = L.toolQueue.shift();
    const t = L.tools[job.id];
    L.toolActive = { ...job, t, phase: "start", time: 0 };
    openStorage(S, 999);
  }
  const A = L.toolActive;
  if (!A) return;
  const { t } = A;
  const C = chemistActive ? L.chemist : null;
  A.time += dt;
  if (A.time > 45) A.phase = "abort"; // бір нәрсе кедергі болса — тұрып қалмасын

  const finish = () => {
    t.moving = null;
    setToolShown(t, A.deploy);
    L.toolActive = null;
    openStorage(S, 2.5);
    A.onDone?.(A.id, A.deploy);
  };

  if (A.phase === "abort") {
    finish();
    return;
  }

  if (C) {
    /* ---- Зертханашы өзі тасиды ---- */
    // оқушы жүруді үзіп жіберсе — қайтадан жолға шығады
    if ((A.phase === "walk1" || A.phase === "walk2") && !C.goal && !C.busy && A.target) chemistWalkToStation(C, A.target, A.arrive);
    if (A.phase === "start") {
      A.phase = "walk1";
      t.moving = true;
      // екі қолы бос болсын — өз колбасын үстелге қояды
      C.holding = false;
      C.flask.visible = false;
      const first = A.deploy ? "Station_Storage" : t.def.station;
      A.target = first;
      A.arrive = () => {
        A.target = null;
        A.phase = "pick";
        playChemistAction(C, "grab", {
          onPeak: () => {
            A.carrying = true;
            t.items.forEach((it) => {
              it.group.visible = true;
              it.marker.visible = !A.deploy ? true : it.marker.visible;
            });
          },
          onDone: () => {
            A.phase = "walk2";
            const second = A.deploy ? t.def.station : "Station_Storage";
            A.target = second;
            A.arrive = () => {
              A.target = null;
              A.phase = "put";
              playChemistAction(C, "grab", {
                onPeak: () => {
                  A.carrying = false;
                  if (A.deploy) t.items.forEach((it) => it.group.position.copy(it.home));
                  else t.items.forEach((it) => (it.group.visible = false));
                },
                onDone: finish,
              });
            };
            chemistWalkToStation(C, second, A.arrive);
          },
        });
      };
      chemistWalkToStation(C, first, A.arrive);
    }
    if (A.carrying && C.hand) {
      const hp = C.hand.getWorldPosition(new THREE.Vector3());
      const fwd = new THREE.Vector3(Math.sin(C.heading), 0, Math.cos(C.heading));
      placeAt(t, hp.addScaledVector(fwd, 0.18).add(new THREE.Vector3(0, -0.12, 0)));
    }
    return;
  }

  /* ---- Бақылаушы режимі: құрал өзі ұшады ---- */
  if (A.phase === "start") {
    A.phase = "fly";
    A.time = 0;
    t.moving = true;
    t.items.forEach((it) => {
      it.group.visible = true;
    });
    onFocusStation?.(t.def.station);
  }
  const dur = 1.6;
  const p = Math.min(1, A.time / dur);
  const e = p * p * (3 - 2 * p);
  const it0 = t.items[0];
  const from = A.deploy ? STORAGE_FRONT.clone().setY(0.5) : it0.bottom.clone();
  const to = A.deploy ? it0.bottom.clone() : STORAGE_FRONT.clone().setY(0.5);
  const pos = from.clone().lerp(to, e);
  pos.y += Math.sin(Math.PI * p) * 0.55; // доғамен
  placeAt(t, pos);
  if (p >= 1) finish();
}
