/* ------------------------------------------------------------------------------------------------
 * Зертхана бөлмесіне сапалы Blender модельдерін орнату («3D Құралдар» жинағы).
 *
 * Бөлмедегі барлық әрекет (құю, тамшы, жалын, сымдар, газ түтігі) ескі модельдің объект АТАУЛАРЫНА
 * байланған. Сондықтан әр құрал үшін:
 *   1) жаңа моделді жүктеп, керексіз бөліктерін алып тастаймыз (мыс. дайын сымдар);
 *   2) масштабтап, ескі құралдың орнына дәл қоямыз;
 *   3) ескі құралды бөлмеден алып тастаймыз;
 *   4) жаңа бөліктерді ескі атаулармен қайта атаймыз — интерактив жаңа модельде жұмыс істей береді.
 * Модель жүктелмесе — сол құрал ескі күйінде қалады.
 * ------------------------------------------------------------------------------------------------ */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const range = (n) => Array.from({ length: n }, (_, i) => i);

export const LAB_UPGRADES = [
  {
    id: "reaction_flask",
    glb: "erlenmeyer_250ml",
    target: [1.92, 1.023, -2.42],
    scale: 1.5, // бөлмедегі колба нақтыдан үлкен — ішіндегі тұнба/көпіршіктер сыйсын
    hide: ["Active_ReactionFlask", "Active_ReactionLiquid"],
    rename: { Erlenmeyer_Glass: "Active_ReactionFlask", Erlenmeyer_Liquid: "Active_ReactionLiquid" },
    prefix: "Reaction_",
  },
  {
    id: "titration_flask",
    glb: "erlenmeyer_250ml",
    target: [-1.28, 0.955, 0.48],
    scale: 1.17,
    hide: ["Active_TitrationFlask", "Active_TitrationLiquid"],
    rename: { Erlenmeyer_Glass: "Active_TitrationFlask", Erlenmeyer_Liquid: "Active_TitrationLiquid" },
    prefix: "Titration_",
  },
  {
    id: "scrubber_beaker",
    glb: "beaker_400ml",
    target: [2.34, 0.931, -2.36],
    scale: 1.2,
    remove: ["Glass_StirRod"], // газ түтігі осы стақанға кіреді
    hide: ["Active_Beaker", "Active_BeakerLiquid"],
    rename: { Beaker_Glass: "Active_Beaker", Beaker_Liquid: "Active_BeakerLiquid" },
    prefix: "Active_Beaker_",
  },
  {
    // Бюретка: өз штативі колбаға тым жақын — бөлменің штативі қалады, тек түтік ауысады.
    // Шүмегі колбаның аузынан жоғары (≈1.17 м) болуы үшін модель көтеріледі.
    id: "burette",
    glb: "burette_50ml",
    target: [-1.28, 1.13, 0.48],
    align: "Burette_Tube",
    remove: ["Stand_Base", "Stand_Rod", "Clamp_Arm", "Clamp_Boss"],
    hide: ["Active_Burette", "Active_BuretteLiquid", "Burette_Stopcock"],
    rename: { Burette_Tube: "Active_Burette", Burette_KMnO4: "Active_BuretteLiquid", Stopcock_Plug: "Burette_Stopcock" },
    prefix: "Titr_Burette_",
  },
  {
    id: "ph_meter",
    glb: "ph_meter",
    target: [-1.0, 0.926, 0.48],
    hide: ["Apparatus_PhMeterBase", "Apparatus_PhMeterScreen"],
    rename: { PhMeter_LCD: "Apparatus_PhMeterScreen" },
    prefix: "PhMeter_",
  },
  {
    id: "bunsen",
    glb: "bunsen_burner",
    target: [-0.38, 0.926, 0.5],
    align: "Bunsen_Base",
    remove: ["Flame_Crown"],
    hide: ["Apparatus_BunsenBase", "Apparatus_BunsenBarrel", "Apparatus_BunsenCollar", "Bunsen_GasHose", "Active_BunsenFlameInner", "Active_BunsenFlameOuter"],
    rename: {
      Flame_OuterMantle: "Active_BunsenFlameOuter",
      Flame_InnerCone: "Active_BunsenFlameInner",
      Bunsen_Base: "Apparatus_BunsenBase",
      Burner_Barrel: "Apparatus_BunsenBarrel",
      Air_Collar: "Apparatus_BunsenCollar",
      Gas_Hose: "Bunsen_GasHose",
    },
    // жалын түбінен масштабталсын (лыпылдағанда түбі секірмесін) және ескісіндей кең болсын —
    // әйтпесе 2 см жалынды штативтің алдыңғы аяғы толық жауып қалады
    rebase: ["Flame_OuterMantle", "Flame_InnerCone"],
    widen: { Flame_OuterMantle: 2.2, Flame_InnerCone: 1.8 },
    prefix: "Bunsen_",
  },
  {
    id: "daniell",
    glb: "daniell_cell",
    target: [0.86, 0.926, 0.54],
    align: "SaltBridge_Glass",
    scale: 1.15,
    remove: ["Lead_Black_Anode", "Lead_Red_Cathode"], // сымдарды оқушы өзі жалғайды
    attach: [["SaltBridge_Glass", "SaltBridge_Agar"]], // көпір бір бүтін болып көтеріледі
    hide: [
      "Galvanic_Beaker_0",
      "Galvanic_Beaker_1",
      "Galvanic_Electrolyte_0",
      "Galvanic_Electrolyte_1",
      "Electrode_Copper",
      "Electrode_Zinc",
      "Galvanic_SaltBridge",
      "Galvanic_Voltmeter",
      "Galvanic_VoltmeterLCD",
    ],
    rename: {
      HalfCell_Anode_Zn: "Galvanic_Beaker_0",
      HalfCell_Cathode_Cu: "Galvanic_Beaker_1",
      Electrolyte_Anode_Zn: "Galvanic_Electrolyte_0",
      Electrolyte_Cathode_Cu: "Galvanic_Electrolyte_1",
      Electrode_Plate_Anode_Zn: "Electrode_Zinc",
      Electrode_Plate_Cathode_Cu: "Electrode_Copper",
      SaltBridge_Glass: "Galvanic_SaltBridge",
      Voltmeter_Housing: "Galvanic_Voltmeter",
      Voltmeter_LCD: "Galvanic_VoltmeterLCD",
    },
    prefix: "Galvanic_",
  },
  {
    id: "balance",
    glb: "analytical_balance",
    target: [0.28, 0.926, 0.46],
    hide: ["Apparatus_BalanceBackTower", "Apparatus_BalanceBase", "Apparatus_BalanceGlassChamber", "Apparatus_BalanceLCD", "Apparatus_BalancePan"],
    prefix: "Balance_",
  },
  {
    id: "volumetric_a",
    glb: "volumetric_flask_250ml",
    target: [0.56, 0.926, 0.36],
    hide: ["Volumetric_Flask_0", "Volumetric_Liquid_0"],
    prefix: "Volumetric_A_",
  },
  {
    id: "volumetric_b",
    glb: "volumetric_flask_250ml",
    target: [0.72, 0.926, 0.36],
    scale: 0.8,
    hide: ["Volumetric_Flask_1", "Volumetric_Liquid_1"],
    prefix: "Volumetric_B_",
  },
  {
    // ×1.2 — сынауық биіктігі ескісімен бірдей (17 см), құю геометриясы өзгермейді
    id: "test_tube_rack",
    glb: "test_tube_rack",
    target: [2.82, 0.931, -2.44],
    scale: 1.2,
    hide: [
      "Apparatus_TestTubeRack_Bot",
      "Apparatus_TestTubeRack_Top",
      "Rack_Post_-0.155",
      "Rack_Post_0.155",
      ...range(6).map((i) => `TestTube_Glass_${i}`),
      ...range(6).map((i) => `TestTube_Liquid_${i}`),
    ],
    renameRe: [
      [/^TestTube_(\d)_.+$/, "TestTube_Glass_$1"],
      [/^TestTube_Liq_(\d)$/, "TestTube_Liquid_$1"],
    ],
    prefix: "TestTubeRack_",
  },
  {
    id: "distillation",
    glb: "liebig_distillation",
    target: [-2.625, 0.93, -2.42],
    scale: 1.7,
    hide: [
      "Dist_BoilingFlask",
      "Dist_BoilingLiquid",
      "Dist_CondenserInner",
      "Dist_CondenserOuter",
      "Dist_Distillate",
      "Dist_FlaskNeck",
      "Dist_HeatingMantle",
      "Dist_ReceivingFlask",
      "Dist_StandBase",
      "Dist_StandRod",
    ],
    rename: { Boiling_Liquid: "Dist_BoilingLiquid", Distillate_Pure: "Dist_Distillate", Condenser_WaterJacket: "Dist_CondenserOuter" },
    prefix: "Dist_",
  },
  // Жаңа құралдар (бөлмеде бұрын болмаған)
  { id: "kipp", glb: "kipps_apparatus", target: [-1.7, 0.93, -2.45], scale: 1.1, prefix: "Kipp_" },
  { id: "ghs_bottles", glb: "ghs_reagent_bottles", target: [-0.04, 0.926, 0.33], prefix: "Reagents_" },
];

const LIQUID_NAME = /Liquid|Liq_|_Liq|Electrolyte|KMnO4|Acid|Coolant|Distillate|Buffer_pH|Agar/i;

/* three.js-тегі «өткізгіш» (transmission) шыны бөлмеде ауыр әрі ішіндегі сұйықтықты жасырады —
 * бөлменің өз шынысындай жеңіл мөлдір материалға ауыстырамыз */
function convertMaterial(mesh) {
  const src = mesh.material;
  if (!src || !(src.transmission > 0)) return;
  const liquid = LIQUID_NAME.test(mesh.name);
  const color = src.color ? src.color.clone() : new THREE.Color(0xffffff);
  const { s, l } = color.getHSL({ h: 0, s: 0, l: 0 });
  const tinted = s > 0.2 && l < 0.8; // янтарь шыны / түсті ерітінді
  mesh.material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: liquid ? 0.15 : 0.06,
    metalness: 0,
    transparent: true,
    opacity: liquid ? (tinted ? 0.82 : 0.45) : tinted ? 0.6 : 0.28,
    depthWrite: liquid,
    clearcoat: liquid ? 0.4 : 0.8,
    side: liquid ? THREE.FrontSide : THREE.DoubleSide,
  });
  mesh.material.name = src.name;
  if (!liquid) mesh.castShadow = false;
  src.dispose?.();
}

/* Геометрияның басталу нүктесін түбіне ауыстыру (масштаб түбінен болсын) */
function rebaseToBottom(mesh) {
  mesh.geometry = mesh.geometry.clone();
  mesh.geometry.computeBoundingBox();
  const minY = mesh.geometry.boundingBox.min.y;
  mesh.geometry.translate(0, -minY, 0);
  mesh.position.y += minY * mesh.scale.y;
}

/**
 * @param {THREE.Object3D} model — бөлменің GLB сахнасы (әлі бөлмеге қосылмаған немесе қосылған)
 * @returns {Promise<string[]>} орнатылған жаңартулардың id тізімі
 */
export async function applyLabUpgrades(model, base = "/models/apparatus/") {
  const loader = new GLTFLoader();
  const files = [...new Set(LAB_UPGRADES.map((u) => u.glb))];
  const loaded = new Map();
  const results = await Promise.allSettled(files.map((f) => loader.loadAsync(`${base}${f}.glb`)));
  results.forEach((r, i) => {
    if (r.status === "fulfilled") loaded.set(files[i], r.value.scene);
  });

  const done = [];
  model.updateMatrixWorld(true);
  for (const up of LAB_UPGRADES) {
    const src = loaded.get(up.glb);
    if (!src) continue; // жүктелмеді — ескі құрал қалады
    const obj = src.clone(true);

    (up.remove || []).forEach((n) => {
      const m = obj.getObjectByName(n);
      if (m) m.removeFromParent();
    });
    (up.attach || []).forEach(([parentName, childName]) => {
      const p = obj.getObjectByName(parentName);
      const c = obj.getObjectByName(childName);
      if (p && c) {
        obj.updateMatrixWorld(true);
        p.attach(c);
      }
    });
    (up.rebase || []).forEach((n) => {
      const m = obj.getObjectByName(n);
      if (m?.isMesh) rebaseToBottom(m);
    });
    Object.entries(up.widen || {}).forEach(([n, k]) => {
      const m = obj.getObjectByName(n);
      if (m) {
        m.scale.x *= k;
        m.scale.z *= k;
      }
    });

    // масштаб, сосын ескі құралдың орнына қою
    const group = new THREE.Group();
    group.name = `Upgrade_${up.id}`;
    group.add(obj);
    group.scale.setScalar(up.scale || 1);
    group.updateMatrixWorld(true);
    const full = new THREE.Box3().setFromObject(group);
    const alignObj = up.align ? obj.getObjectByName(up.align) : null;
    const ref = alignObj ? new THREE.Box3().setFromObject(alignObj) : full;
    const c = ref.getCenter(new THREE.Vector3());
    const [tx, ty, tz] = up.target;
    group.position.set(tx - c.x, ty - full.min.y, tz - c.z);

    // ескі құралды алып тастау
    (up.hide || []).forEach((n) => {
      const old = model.getObjectByName(n);
      if (old) old.removeFromParent();
    });

    // атаулар: ескі интерактив атаулары немесе станцияға тиесілі префикс
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.upgraded = true;
      o.castShadow = true;
      o.receiveShadow = true;
      convertMaterial(o);
      let name = (up.rename || {})[o.name];
      if (!name && up.renameRe) {
        for (const [re, rep] of up.renameRe) {
          if (re.test(o.name)) {
            name = o.name.replace(re, rep);
            break;
          }
        }
      }
      o.name = name || `${up.prefix || ""}${o.name}`;
    });
    model.add(group);
    done.push(up.id);
  }
  model.updateMatrixWorld(true);
  return done;
}

/* ------------------------------------------------------------------------------------------------
 * «Тірі» дисплейлер: Blender моделіндегі экран суретінде тұрақты сан салынған («+1.102 V», «7.02»).
 * Оны canvas-текстурамен ауыстырып, нақты мәнді (ЭҚК, pH) экранның өзіне жазамыз.
 * ------------------------------------------------------------------------------------------------ */
export function makeLiveDisplay(mesh, unitLabel) {
  const mat = mesh?.material;
  const old = mat?.map;
  if (!mat || !old) return null;
  const w = 512;
  const h = Math.max(128, Math.round((w * (old.image?.height || 256)) / (old.image?.width || 512)));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = old.flipY;
  tex.colorSpace = old.colorSpace;
  tex.anisotropy = 4;
  mat.map = tex;
  mat.emissiveMap = tex;
  mat.emissive = new THREE.Color(0xffffff);
  mat.needsUpdate = true;
  old.dispose();
  return { canvas, ctx: canvas.getContext("2d"), tex, unitLabel, last: null };
}

export function drawLiveDisplay(d, text, sub) {
  if (!d || d.last === text + sub) return;
  d.last = text + sub;
  const { ctx, canvas } = d;
  const { width: w, height: h } = canvas;
  ctx.fillStyle = "#06251f";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#0c3a31";
  ctx.fillRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = "#5eead4";
  ctx.font = `700 ${Math.round(h * 0.5)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w * 0.8, h * 0.52);
  ctx.font = `700 ${Math.round(h * 0.22)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = "#99f6e4";
  ctx.fillText(d.unitLabel, w * 0.96, h * 0.6);
  if (sub) {
    ctx.textAlign = "left";
    ctx.font = `600 ${Math.round(h * 0.15)}px system-ui, sans-serif`;
    ctx.fillText(sub, w * 0.05, h * 0.18);
  }
  d.tex.needsUpdate = true;
}
