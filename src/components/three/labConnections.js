/* ------------------------------------------------------------------------------------------------
 * 3D зертханадағы «апараттарды жалғау» (сенсормен / тінтуірмен):
 *   • Газ түтігі: колбаның тығынынан түтікті тартып, стақанға апарады. Жалғанса, газ ауаға шықпай,
 *     стақандағы лакмусқа барып көпіршіктенеді және оның түсін өзгертеді.
 *   • Бунзен жанарғысы: табанын түртсе — жанады/сөнеді. Сфералық колбаны штативке қойса, жалын
 *     жанып тұрғанда біртіндеп қызады да қайнайды; үстелге алса — суиды.
 *   • Гальваникалық элемент: Zn және Cu электродтарынан сымды тартып вольтметрге жалғайды, тұз
 *     көпірін түртіп қояды/алады. Тізбек толық тұйықталғанда ғана ЭҚК бар, сымдармен электрон ағады.
 * Химиялық күй (қай нәрсе жалғанған) ата-компонентте сақталады; мұнда тек 3D көрінісі мен қимылдар.
 * ------------------------------------------------------------------------------------------------ */
import * as THREE from "three";

const CABLE_SEGMENTS = 40;

function makeCable(color, radius) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.92 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.visible = false;
  mesh.userData.radius = radius;
  return mesh;
}

// Кабельді екі нүкте арасында салбырап тұратын доға етіп қайта салу
function setCable(mesh, from, to, sag = 0.08, lift = 0.1) {
  const mid1 = from.clone().lerp(to, 0.25);
  const mid2 = from.clone().lerp(to, 0.75);
  const top = Math.max(from.y, to.y) + lift;
  mid1.y = top;
  mid2.y = top - sag * 0.3;
  const curve = new THREE.CatmullRomCurve3([from.clone(), from.clone().setY(from.y + lift * 0.6), mid1, mid2, to.clone().setY(to.y + 0.04), to.clone()]);
  mesh.geometry.dispose();
  mesh.geometry = new THREE.TubeGeometry(curve, CABLE_SEGMENTS, mesh.userData.radius, 8, false);
  mesh.userData.curve = curve;
  mesh.visible = true;
}

const boxOf = (m) => (m ? new THREE.Box3().setFromObject(m) : null);

/** Модель жүктелгеннен кейін бір рет: жалғау нысандары мен нүктелерін дайындау */
export function initConnections(L, scene) {
  const M = L.meshes;
  const C = { anchors: {}, base: {} };
  L.conn = C;

  // --- Газ түтігі: колбаның аузындағы резеңке тығын + түтік
  const flaskBox = boxOf(M.Active_ReactionFlask);
  const beakerBox = boxOf(M.Active_Beaker);
  if (flaskBox && beakerBox) {
    const fc = flaskBox.getCenter(new THREE.Vector3());
    const stopper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.015, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.8 })
    );
    stopper.name = "Conn_GasStopper";
    stopper.position.set(fc.x, flaskBox.max.y + 0.006, fc.z);
    stopper.visible = false;
    scene.add(stopper);
    C.stopper = stopper;
    C.anchors.gasFrom = new THREE.Vector3(fc.x, flaskBox.max.y + 0.02, fc.z);
    const bc = beakerBox.getCenter(new THREE.Vector3());
    C.anchors.gasTo = new THREE.Vector3(bc.x, beakerBox.min.y + 0.025, bc.z);
    C.anchors.beakerTop = new THREE.Vector3(bc.x, beakerBox.max.y, bc.z);
    C.gasTube = makeCable(0xcbd5e1, 0.0045);
    C.gasTube.name = "Conn_GasTube";
    scene.add(C.gasTube);

    // стақандағы көпіршіктер (газ түтік арқылы келгенде)
    const g = new THREE.Group();
    const bm = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.75, roughness: 0.1 });
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), bm);
      s.position.set((Math.random() - 0.5) * 0.02, Math.random() * 0.08, (Math.random() - 0.5) * 0.02);
      s.userData.speed = 0.06 + Math.random() * 0.08;
      g.add(s);
    }
    g.position.copy(C.anchors.gasTo);
    g.visible = false;
    scene.add(g);
    C.beakerBubbles = g;
  }

  // --- Бунзен: сфералық колба штативте / үстелде
  const flor = M.Active_FlorenceFlask;
  const florLiq = M.Active_FlorenceLiquid;
  if (flor && florLiq) {
    C.base.florence = flor.position.clone();
    C.base.florenceLiq = florLiq.position.clone();
    // үстелдегі орны — штативтің оң жағында
    C.anchors.florencePark = new THREE.Vector3(flor.position.x + 0.22, 0.927, flor.position.z + 0.02);
    C.florPos = flor.position.clone();
    C.florTemp = 22;
    const g = new THREE.Group();
    const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.1 });
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), bm);
      const r = Math.sqrt(Math.random()) * 0.05;
      const a = Math.random() * Math.PI * 2;
      s.position.set(Math.cos(a) * r, Math.random() * 0.07, Math.sin(a) * r);
      s.userData.speed = 0.05 + Math.random() * 0.08;
      g.add(s);
    }
    g.visible = false;
    scene.add(g);
    C.florBubbles = g;
  }

  // --- Гальваника: электрод ұштары, вольтметр клеммалары, сымдар, электрондар
  const zn = boxOf(M.Electrode_Zinc);
  const cu = boxOf(M.Electrode_Copper);
  const vm = boxOf(M.Galvanic_Voltmeter);
  if (zn && cu && vm) {
    const top = (b) => new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.004, (b.min.z + b.max.z) / 2);
    C.anchors.zn = top(zn);
    C.anchors.cu = top(cu);
    const vc = vm.getCenter(new THREE.Vector3());
    C.anchors.vmMinus = new THREE.Vector3(vc.x - 0.035, vm.max.y + 0.004, vc.z - 0.015);
    C.anchors.vmPlus = new THREE.Vector3(vc.x + 0.035, vm.max.y + 0.004, vc.z - 0.015);
    // клеммалар (қара «−», қызыл «+»)
    [
      ["minus", C.anchors.vmMinus, 0x18181b],
      ["plus", C.anchors.vmPlus, 0xdc2626],
    ].forEach(([key, p, col]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
      t.position.copy(p).add(new THREE.Vector3(0, 0.002, 0));
      t.name = `Conn_Terminal_${key}`;
      scene.add(t);
    });
    C.wireZn = makeCable(0x18181b, 0.0028);
    C.wireZn.name = "Conn_Wire_zn";
    C.wireCu = makeCable(0xdc2626, 0.0028);
    C.wireCu.name = "Conn_Wire_cu";
    scene.add(C.wireZn, C.wireCu);
    // электрондар: Zn (анод) → сым → вольтметр → сым → Cu (катод)
    C.electrons = [];
    const em = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (let i = 0; i < 14; i++) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 8, 8), em);
      e.visible = false;
      e.userData.u = i / 14;
      scene.add(e);
      C.electrons.push(e);
    }
  }
  const sb = M.Galvanic_SaltBridge;
  if (sb) {
    C.base.saltBridge = sb.position.clone();
    sb.traverse((m) => {
      if (!m.material) return;
      m.material = m.material.clone();
      m.material.transparent = true;
    });
    C.bridgeLift = 0;
  }
}

/* ---------- Басу / сүйреу ---------- */

/** Сүйреуді бастау: тиген нысан жалғауға қатысты болса — drag объектісін қайтарады */
export function connectionDragStart(L, name, pointerId) {
  const C = L.conn;
  if (!C) return null;
  if (name === "Conn_GasStopper" && C.anchors.gasFrom) return { type: "gas", id: pointerId, end: C.anchors.gasFrom.clone() };
  if (name === "Electrode_Zinc" && C.anchors.zn) return { type: "wire", which: "zn", id: pointerId, end: C.anchors.zn.clone() };
  if (name === "Electrode_Copper" && C.anchors.cu) return { type: "wire", which: "cu", id: pointerId, end: C.anchors.cu.clone() };
  if (/Active_Florence(Flask|Liquid)/.test(name) && C.florPos) return { type: "florence", id: pointerId, end: C.florPos.clone() };
  return null;
}

/** Саусақ (сенсор) үшін: дәл тимесе де, экранда 45 px ішіндегі жалғау нүктесін ұстаймыз */
export function connectionPickNear(L, T, screenDist, pointerId) {
  const C = L.conn;
  if (!C) return null;
  const cands = [];
  if (T.gasTubeAvailable && C.anchors.gasFrom) cands.push(["Conn_GasStopper", C.anchors.gasFrom, 45]);
  // жалғанып қойған сым қайта ұсталмасын (оны түртіп ажыратады)
  const wires = T.galvanicWires || {};
  if (C.anchors.zn && !wires.zn) cands.push(["Electrode_Zinc", C.anchors.zn, 45]);
  if (C.anchors.cu && !wires.cu) cands.push(["Electrode_Copper", C.anchors.cu, 45]);
  let best = null;
  for (const [name, p, r] of cands) {
    const d = screenDist(p);
    if (d < r && (!best || d < best.d)) best = { name, d };
  }
  return best ? connectionDragStart(L, best.name, pointerId) : null;
}

/** Сүйреу аяқталды: нысана экранда 55 px-тен жақын болса — жалғанды */
export function connectionDragEnd(L, D, screenDist, onConnect) {
  const C = L.conn;
  if (D.type === "gas") {
    const ok = screenDist(C.anchors.beakerTop) < 70 || screenDist(C.anchors.gasTo) < 70;
    onConnect?.("gasTube", ok);
  } else if (D.type === "wire") {
    const target = D.which === "zn" ? C.anchors.vmMinus : C.anchors.vmPlus;
    const other = D.which === "zn" ? C.anchors.vmPlus : C.anchors.vmMinus;
    const ok = screenDist(target) < 55 || screenDist(other) < 40;
    onConnect?.(D.which === "zn" ? "wireZn" : "wireCu", ok);
  } else if (D.type === "florence") {
    const onTripod = D.end.distanceTo(C.base.florence) < 0.14;
    onConnect?.("florenceOnTripod", onTripod);
  }
}

/** Түрту: жалғанған түтік/сымды ажырату, тұз көпірін қою/алу, жанарғыны жағу/сөндіру */
export function connectionTap(L, names, T, onConnect) {
  if (!L.conn || !onConnect) return false;
  const act = (kind, value) => {
    onConnect(kind, value);
    return true;
  };
  for (const nm of names) {
    if (nm === "Conn_GasTube") return act("gasTube", false);
    if (nm === "Conn_Wire_zn") return act("wireZn", false);
    if (nm === "Conn_Wire_cu") return act("wireCu", false);
    if (nm === "Galvanic_SaltBridge") return act("saltBridge", T.saltBridge === false);
    if (/Apparatus_Bunsen(Base|Barrel|Collar)|Bunsen_GasHose/.test(nm)) return act("burner", !T.burnerOn);
  }
  return false;
}

/* ---------- Әр кадр ---------- */

export function updateConnections(L, dt, T, t) {
  const C = L.conn;
  if (!C) return;
  const D = L.drag;

  // Газ түтігі
  if (C.gasTube) {
    const dragging = D?.type === "gas";
    // колба шкафта тұрса — тығын да, түтік те жоқ
    const flaskOut = L.tools?.reaction_flask ? L.tools.reaction_flask.shown : true;
    C.stopper.visible = flaskOut && (dragging || Boolean(T.gasTube) || Boolean(T.gasTubeAvailable));
    if (dragging) setCable(C.gasTube, C.anchors.gasFrom, D.end, 0.06, 0.08);
    else if (T.gasTube) {
      if (!C.gasConnected) setCable(C.gasTube, C.anchors.gasFrom, C.anchors.gasTo, 0.06, 0.12);
    } else C.gasTube.visible = false;
    C.gasConnected = !dragging && Boolean(T.gasTube);
    // газ бөлініп жатса — стақанда көпіршік
    const gasFlowing = C.gasConnected && (L.pour ? L.pour.gasOn : Boolean(T.gas?.present));
    C.beakerBubbles.visible = gasFlowing;
    if (gasFlowing) {
      for (const b of C.beakerBubbles.children) {
        b.position.y += b.userData.speed * dt;
        if (b.position.y > 0.085) b.position.set((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.02);
      }
    }
  }

  // Бунзен: колбаның орны және қызуы
  const flor = L.meshes.Active_FlorenceFlask;
  const florLiq = L.meshes.Active_FlorenceLiquid;
  if (flor && florLiq && C.base.florence) {
    let goal;
    if (D?.type === "florence") goal = D.end;
    else goal = T.florenceOnTripod === false ? C.anchors.florencePark : C.base.florence;
    C.florPos.lerp(goal, Math.min(1, dt * (D?.type === "florence" ? 16 : 7)));
    flor.position.copy(C.florPos);
    florLiq.position.copy(C.florPos).add(C.base.florenceLiq.clone().sub(C.base.florence));
    const onTripod = C.florPos.distanceTo(C.base.florence) < 0.02;
    const heating = onTripod && T.flameOn !== false && Boolean(T.flameColor) && D?.type !== "florence";
    const goalT = heating ? 100 : 22;
    C.florTemp += (goalT - C.florTemp) * Math.min(1, dt * (heating ? 0.22 : 0.12));
    const boiling = C.florTemp > 92;
    C.florBubbles.visible = C.florTemp > 70;
    if (C.florBubbles.visible) {
      C.florBubbles.position.copy(florLiq.position).add(new THREE.Vector3(0, 0.006, 0));
      const speed = boiling ? 2.2 : 0.7;
      for (const b of C.florBubbles.children) {
        b.position.y += b.userData.speed * dt * speed;
        if (b.position.y > 0.075) b.position.y = 0;
      }
    }
    florLiq.scale.y = 1 + (boiling ? Math.sin(t * 25) * 0.035 : 0);
    L.florenceTemp = C.florTemp;
  }

  // Гальваника: тұз көпірі, сымдар, электрон ағыны
  const sb = L.meshes.Galvanic_SaltBridge;
  if (sb && C.base.saltBridge) {
    const want = T.saltBridge !== false ? 0 : 1;
    C.bridgeLift += (want - C.bridgeLift) * Math.min(1, dt * 6);
    sb.position.y = C.base.saltBridge.y + C.bridgeLift * 0.16;
    // көпір (шыны + ішіндегі агар) алынғанда мөлдірленеді
    sb.traverse((m) => {
      if (!m.material) return;
      if (m.userData.baseOpacity == null) m.userData.baseOpacity = m.material.opacity;
      m.material.opacity = m.userData.baseOpacity * (1 - C.bridgeLift * 0.75);
    });
  }
  if (C.wireZn) {
    const w = T.galvanicWires || {};
    const draw = (mesh, which, connected, to) => {
      const from = C.anchors[which];
      if (D?.type === "wire" && D.which === which) setCable(mesh, from, D.end, 0.03, 0.06);
      else if (connected) {
        if (!mesh.userData.connected) setCable(mesh, from, to, 0.03, 0.07);
      } else mesh.visible = false;
      mesh.userData.connected = connected && !(D?.type === "wire" && D.which === which);
    };
    draw(C.wireZn, "zn", Boolean(w.zn), C.anchors.vmMinus);
    draw(C.wireCu, "cu", Boolean(w.cu), C.anchors.vmPlus);
    const closed = C.wireZn.userData.connected && C.wireCu.userData.connected && T.saltBridge !== false;
    C.electrons.forEach((e) => {
      e.visible = closed;
      if (!closed) return;
      // жол: Zn сымы (электродтан вольтметрге), содан Cu сымы (вольтметрден электродқа)
      e.userData.u = (e.userData.u + dt * 0.18) % 1;
      const u = e.userData.u;
      const zc = C.wireZn.userData.curve;
      const cc = C.wireCu.userData.curve;
      if (!zc || !cc) return;
      if (u < 0.5) e.position.copy(zc.getPoint(u * 2));
      else e.position.copy(cc.getPoint(1 - (u - 0.5) * 2));
    });
  }
}

/** Сүйреу кезінде түтік/сым ұшын, немесе колбаны саусақ нүктесіне апару */
export function connectionDragMove(L, D, hit) {
  if (D.type === "florence") {
    D.end.set(hit.x, Math.max(0.927, Math.min(1.45, hit.y)), D.end.z);
  } else {
    D.end.copy(hit);
  }
}

/** Сүйреу жазықтығы өтетін нүкте */
export function connectionPlanePoint(L, D) {
  const C = L.conn;
  if (D.type === "gas") return C.anchors.gasFrom;
  if (D.type === "wire") return C.anchors[D.which];
  if (D.type === "florence") return C.base.florence;
  return null;
}
