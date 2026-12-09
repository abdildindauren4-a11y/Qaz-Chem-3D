import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createSafeRenderer } from "./safeRenderer.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LAB_STATIONS } from "./labStations.js";
import { applyLabUpgrades, drawLiveDisplay, makeLiveDisplay } from "./labUpgrades.js";
import { installPeriodicPoster } from "./periodicPoster.js";
import { convertMaterial } from "./labUpgrades.js";
import { buildStorageCabinet, initTools, openStorage, requestToolMove, syncTools, toolShown, updateTools } from "./labStorage.js";
import { LAB_TOOLS } from "../../data/lab/labTools.js";
import { apparatusFocus, apparatusMeta, createApparatusRunner } from "./apparatusRunner.js";
import {
  chemistFlaskMouth,
  chemistWalkTo,
  chemistWalkToStation,
  loadChemist,
  nearestStation,
  playChemistAction,
  setChemistFlaskColor,
  updateChemist,
} from "./labChemist.js";
import {
  connectionDragEnd,
  connectionDragMove,
  connectionDragStart,
  connectionPickNear,
  connectionPlanePoint,
  connectionTap,
  initConnections,
  updateConnections,
} from "./labConnections.js";
import {
  attachLiveMechanics,
  triggerApparatusClick,
  updateApparatusMechanics,
} from "./liveApparatusMechanics.js";

/* ------------------------------------------------------------------------------------------------
 * 3D зертхана сахнасы — «тірі» күй.
 *
 * Сахна бірден секірмейді: ата-компоненттен келген `labVisualState` — тек МАҚСАТ. Әр кадрда түстер,
 * сұйықтық деңгейлері, жалын т.б. сол мақсатқа біртіндеп жақындайды. Оған қоса:
 *   • `pourEvent` (id өзгергенде) — реакция колбасына реактивтерді кезекпен құю → араластыру →
 *     тұнбаның түбіне түсуі / газ бөлінуі анимациясы, астында қазақша түсіндірме жазуы;
 *   • бюретка деңгейі төмендесе — шүмек ашылып, сонша тамшы колбаға тамады;
 *   • pH-метр, вольтметр, плита үстінде нақты уақыттағы көрсеткіштер (HTML белгі ретінде).
 * ------------------------------------------------------------------------------------------------ */

const LERP_SPEED = 3.2; // түс/деңгей жақындау жылдамдығы (1/с)
const TUBE_MOUTH = 0.085; // сынауық ортасынан аузына дейін (м)
const POUR_TILT = 1.95; // құйғандағы еңкею бұрышы (рад, ≈112°)

// Модельдегі нақты уақытта өзгеретін объектілер
const M = {
  reactionLiquid: "Active_ReactionLiquid",
  reactionFlask: "Active_ReactionFlask",
  beakerLiquid: "Active_BeakerLiquid",
  hotplateTop: "Apparatus_HotplateTop",
  hotplateDisplay: "Hotplate_Display",
  buretteLiquid: "Active_BuretteLiquid",
  stopcock: "Burette_Stopcock",
  titrationLiquid: "Active_TitrationLiquid",
  phScreen: "Apparatus_PhMeterScreen",
  flameOuter: "Active_BunsenFlameOuter",
  flameInner: "Active_BunsenFlameInner",
  voltLcd: "Galvanic_VoltmeterLCD",
  electrolytes: ["Galvanic_Electrolyte_0", "Galvanic_Electrolyte_1"],
  distBoiling: "Dist_BoilingLiquid",
  distillate: "Dist_Distillate",
  tubes: [0, 1, 2, 3, 4, 5].map((i) => `TestTube_Liquid_${i}`),
};

const tmpColor = new THREE.Color();
const WHITE = new THREE.Color("#ffffff");
const blendColors = (hexes) => {
  const list = hexes.filter(Boolean);
  if (!list.length) return new THREE.Color("#e0f2fe");
  const c = new THREE.Color(0, 0, 0);
  list.forEach((h) => c.add(tmpColor.set(h)));
  return c.multiplyScalar(1 / list.length);
};
// Сұйықтық бетінің колба түбінен биіктігі (деңгей 0–1 бойынша)
const levelScale = (level) => 0.2 + level * 1.05;

export default function LabRoom3DStage({
  activeStation = "overview",
  onSelectStation,
  labVisualState,
  pourEvent = null,
  onPourDone,
  // Қолмен (сенсорлы) жұмыс: сынауықты ұстап құю, колбаны шайқау, плита/шүмекті түрту
  manualMode = false,
  manualResetId = 0,
  onManualPour,
  onToggleHeat,
  onStopcockHold,
  onConnect,
  // «Зертханашы» режимі: бөлмеде жүретін 3D химик
  chemistMode = false,
  onChemistAction,
  // Құралдар шкафы: қай құралдар үстелде, шығару/қайтару бұйрықтары
  deployedTools = null,
  toolCommand = null,
  onToolChange,
  // Аспаптардың дайын тәжірибелері: { expId, apparatus, seq, cmd } (cmd: "start" | "stop" | "pause" | "resume" | "skip")
  apparatusRun = null,
  onApparatusRun,
  caption = "",
  showLabels = true,
  compactHud = false,
}) {
  const containerRef = useRef(null);
  const live = useRef(null); // three.js объектілері мен анимация күйі
  const targetRef = useRef({}); // labVisualState-тен алынған мақсаттар
  const selectRef = useRef(onSelectStation);
  const pourDoneRef = useRef(onPourDone);
  const manualRef = useRef({ manualMode, onManualPour, onToggleHeat, onStopcockHold, onConnect });
  const chemistRef = useRef({ chemistMode, onChemistAction });
  useEffect(() => {
    chemistRef.current = { chemistMode, onChemistAction };
  }, [chemistMode, onChemistAction]);
  const apparatusCbRef = useRef(onApparatusRun);
  useEffect(() => {
    apparatusCbRef.current = onApparatusRun;
  }, [onApparatusRun]);
  const toolRef = useRef({ deployedTools, onToolChange });
  useEffect(() => {
    toolRef.current = { deployedTools, onToolChange };
  }, [deployedTools, onToolChange]);
  const [storagePanel, setStoragePanel] = useState(false);
  const [movingTool, setMovingTool] = useState(null);
  useEffect(() => {
    selectRef.current = onSelectStation;
    pourDoneRef.current = onPourDone;
    manualRef.current = { manualMode, onManualPour, onToggleHeat, onStopcockHold, onConnect };
  }, [onSelectStation, onPourDone, manualMode, onManualPour, onToggleHeat, onStopcockHold, onConnect]);

  const [loadStatus, setLoadStatus] = useState("loading");
  const [pinCoords, setPinCoords] = useState([]);
  const [readoutCoords, setReadoutCoords] = useState({});
  const [grabHints, setGrabHints] = useState([]);
  const [liveCaption, setLiveCaption] = useState("");
  const [chemistUi, setChemistUi] = useState({ status: "off", near: null, holding: false, busy: false });

  /* ---------------- Сахнаны бір рет құру ---------------- */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 880;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c131d);
    scene.fog = new THREE.FogExp2(0x0c131d, 0.028);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 60);
    camera.position.set(-2.65, 2.42, 4.05);

    const renderer = createSafeRenderer(container, { antialias: true, powerPreference: "high-performance" });
    if (!renderer) return undefined; // WebGL2 жоқ — орнына түсіндірме көрсетілді
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Шағылысу ортасы тек сапалы (Blender HDRI-мен жасалған) модельдерге: шыны мен металл жылтырайды,
    // ал бөлменің өз қабырғалары мен үстелдері ағарып кетпейді
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    const applyEnv = (root, intensity = 0.85) =>
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        [].concat(o.material).forEach((m) => {
          if (!("envMap" in m)) return;
          m.envMap = envTex;
          m.envMapIntensity = intensity;
          m.needsUpdate = true;
        });
      });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.15, 1.15, -0.45);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 0.55;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Жарық
    scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.35));
    const overheadDir = new THREE.DirectionalLight(0xffffff, 1.85);
    overheadDir.position.set(1.5, 4.8, 3.2);
    overheadDir.castShadow = true;
    overheadDir.shadow.mapSize.set(1024, 1024);
    scene.add(overheadDir);
    const windowFill = new THREE.DirectionalLight(0xbae6fd, 1.15);
    windowFill.position.set(-5.0, 2.6, 0.5);
    scene.add(windowFill);
    const hoodLight = new THREE.PointLight(0xe0f2fe, 1.6, 3.5);
    hoodLight.position.set(2.35, 2.25, -2.38);
    scene.add(hoodLight);
    const flameLight = new THREE.PointLight(0x38bdf8, 0, 1.8);
    flameLight.position.set(-0.38, 1.14, 0.5);
    scene.add(flameLight);

    // Тұнба түйіршіктері (реакция колбасының ішінде)
    const precipitateGroup = new THREE.Group();
    precipitateGroup.position.set(1.92, 1.032, -2.42);
    precipitateGroup.visible = false;
    scene.add(precipitateGroup);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const pGeo = new THREE.DodecahedronGeometry(0.0045, 0);
    for (let i = 0; i < 110; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      const r = Math.sqrt(Math.random()) * 0.056;
      const a = Math.random() * Math.PI * 2;
      const restY = Math.random() * 0.014;
      m.position.set(Math.cos(a) * r, restY, Math.sin(a) * r);
      m.userData = { restY, phase: Math.random() * Math.PI * 2, delay: Math.random() * 0.9, fallStart: null };
      precipitateGroup.add(m);
    }

    // Газ көпіршіктері
    const bubbleGroup = new THREE.Group();
    bubbleGroup.position.set(1.92, 1.04, -2.42);
    bubbleGroup.visible = false;
    scene.add(bubbleGroup);
    const bMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72, roughness: 0.1 });
    const bGeo = new THREE.SphereGeometry(0.0048, 10, 10);
    for (let i = 0; i < 75; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      const r = Math.sqrt(Math.random()) * 0.048;
      const a = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(a) * r, Math.random() * 0.2, Math.sin(a) * r);
      m.userData = { speed: 0.06 + Math.random() * 0.09, radius: r, angle: a };
      bubbleGroup.add(m);
    }

    // Құю ағыны
    const streamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0032, 1, 10, 1, true), streamMat);
    stream.visible = false;
    scene.add(stream);

    // Бюретка тамшылары
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 });
    const dropGeo = new THREE.SphereGeometry(0.0034, 10, 10);
    const drops = [];
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(dropGeo, dropMat);
      d.visible = false;
      d.userData = { vy: 0 };
      scene.add(d);
      drops.push(d);
    }

    // Бу мен түсті газ түтіні (колбаның үстінде)
    const plume = [];
    const plumeGeo = new THREE.SphereGeometry(0.012, 10, 10);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(plumeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      m.userData = { life: 0, maxLife: 1.6 + Math.random() * 1.2, vx: (Math.random() - 0.5) * 0.03, vz: (Math.random() - 0.5) * 0.03 };
      scene.add(m);
      plume.push(m);
    }

    // Қатты реактив бөлшектері (металл түйіршіктері, ұнтақ) — сынауықтан колбаға түседі
    const chunks = [];
    const chunkGeo = new THREE.DodecahedronGeometry(0.0065, 0);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(chunkGeo, new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.7, roughness: 0.35 }));
      m.visible = false;
      m.userData = { mode: "off", vx: 0, vy: 0, vz: 0, size: 1 };
      scene.add(m);
      chunks.push(m);
    }

    const L = {
      camera,
      chunks,
      chunkTimer: 0,
      plume,
      plumeTimer: 0,
      tubes: [], // қозғалатын сынауықтар: { pivot, home }
      tubeFill: [1, 1, 1, 1, 1, 1], // сынауықтағы сұйықтық үлесі (құйғанда азаяды)
      returning: [],
      controls,
      meshes: {},
      base: {},
      precipitateGroup,
      pMat,
      bubbleGroup,
      bMat,
      stream,
      streamMat,
      drops,
      dropMat,
      flight: null,
      time: 0, // анимация уақыты (с)
      cur: { reactionLevel: 0.75, burette: 1, flame: 0, heat: 0, distill: 0, flare: 0 },
      colors: {},
      tubeShown: [],
      pendingDrops: 0,
      dropTimer: 0,
      lastBurette: null,
      pour: null,
      anchors: {},
      setCaption: setLiveCaption,
      onPourDone: () => pourDoneRef.current && pourDoneRef.current(),
      scene,
      chemist: null,
      applyEnv,
      manualRef,
      drag: null, // { type: "tube"|"flask", ... }
      shake: 0, // шайқау қарқыны (0–1+)
      flaskOffset: new THREE.Vector3(),
      lastResuspend: 0,
      manualCaption: "",
    };
    live.current = L;

    // GLB модельді жүктеу (Blender-де жасалған chemlab_room.glb)
    new GLTFLoader().load(
      "/models/chemlab_room.glb",
      // алдымен сапалы Blender құралдарын ескілердің орнына қоямыз (атаулары сақталады), содан кейін бәрін баптаймыз
      (gltf) =>
        applyLabUpgrades(gltf.scene)
          .catch(() => [])
          .then(() => {
        if (live.current !== L) return; // сахна жабылып қалған
        const model = gltf.scene;
        const meshMap = {};
        model.traverse((child) => {
          if (!child.isMesh) return;
          child.castShadow = true;
          child.receiveShadow = true;
          meshMap[child.name] = child;
          const nm = child.name;
          // жаңа (сапалы) модельдердің шынысы labUpgrades-та бапталған
          const isGlass = !child.userData.upgraded && /Glass|Flask|Beaker|Burette|Sash|CondenserOuter/.test(nm) && !/Liquid/.test(nm);
          if (isGlass) {
            child.material = child.material.clone();
            child.material.transparent = true;
            child.material.opacity = 0.3;
            child.material.depthWrite = false;
            child.material.roughness = 0.06;
          }
          // Түсі өзгеретін объектілерге жеке материал керек
          if (/Liquid|Flame|Electrolyte|Distillate|HotplateTop|LCD/.test(nm)) {
            child.material = child.material.clone();
            if (/Liquid|Flame|Electrolyte|Distillate/.test(nm)) child.material.transparent = true;
          }
        });
        scene.add(model);
        model.updateMatrixWorld(true);
        L.meshes = meshMap;
        // қабырғадағы Менделеев кестесі — жазуы бар шынайы плакат
        installPeriodicPoster(model, renderer);
        model.traverse((o) => {
          if (o.isMesh && o.userData.upgraded) applyEnv(o);
        });
        // құралдар шкафы және шкафтағы құралдар (үстелде тек шығарылғандары тұрады)
        L.storage = buildStorageCabinet(model);
        initTools(L, model);
        if (toolRef.current.deployedTools) syncTools(L, toolRef.current.deployedTools);
        L.stools = [];
        model.traverse((o) => {
          if (/^Stool_/.test(o.name)) L.stools.push(o);
        });

        // Әр сынауықты (шыны + сұйықтық) бір топқа жинаймыз — оны көтеріп, апарып, еңкейтіп құюға болады
        L.tubes = M.tubes.map((liqName, i) => {
          const glass = meshMap[`TestTube_Glass_${i}`];
          const liq = meshMap[liqName];
          if (!glass || !liq) return null;
          const gb = new THREE.Box3().setFromObject(glass);
          const pivot = new THREE.Group();
          pivot.position.set((gb.min.x + gb.max.x) / 2, gb.min.y + TUBE_MOUTH, (gb.min.z + gb.max.z) / 2);
          scene.add(pivot);
          pivot.updateMatrixWorld(true);
          pivot.attach(glass);
          pivot.attach(liq);
          return { pivot, home: pivot.position.clone() };
        });

        // Бастапқы өлшем мен орындарды сақтаймыз (деңгейді осыған қатысты өзгертеміз)
        Object.values(meshMap).forEach((m) => {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          // lb — геометрияның төменгі шегі (жергілікті): деңгей өзгергенде сұйықтық түбі орнында қалсын
          L.base[m.name] = { pos: m.position.clone(), scale: m.scale.clone(), lb: m.geometry.boundingBox.min.y };
        });

        const box = (name) => (meshMap[name] ? new THREE.Box3().setFromObject(meshMap[name]) : null);
        const rl = box(M.reactionLiquid);
        const rf = box(M.reactionFlask);
        const sc = box(M.stopcock);
        const tl = box(M.titrationLiquid);
        if (rl) {
          const c = rl.getCenter(new THREE.Vector3());
          L.anchors.reactionBottom = rl.min.y;
          L.anchors.reactionHeight = rl.max.y - rl.min.y;
          L.anchors.reactionCenter = c;
          precipitateGroup.position.set(c.x, rl.min.y + 0.004, c.z);
          bubbleGroup.position.set(c.x, rl.min.y + 0.01, c.z);
          L.anchors.pgBase = precipitateGroup.position.clone();
          L.anchors.bgBase = bubbleGroup.position.clone();
        }
        if (rf) L.anchors.flaskTop = rf.max.y;
        if (sc) L.anchors.buretteTip = new THREE.Vector3((sc.min.x + sc.max.x) / 2, sc.min.y - 0.012, (sc.min.z + sc.max.z) / 2);
        if (tl) L.anchors.titrationSurface = tl.max.y;

        // Көрсеткіштер орны (pH-метр, вольтметр, плита)
        const above = (name, dy) => {
          const b = box(name);
          return b ? b.getCenter(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0)) : null;
        };
        L.anchors.readouts = {
          ph: above(M.phScreen, 0.05),
          voltage: above(M.voltLcd, 0.06),
          heat: above(M.hotplateDisplay, 0.03),
        };

        // Бастапқы түстерді ағымдағы мән ретінде аламыз
        const colorOf = (name) => (meshMap[name] ? meshMap[name].material.color.clone() : new THREE.Color("#e0f2fe"));
        L.colors = {
          reaction: colorOf(M.reactionLiquid),
          titration: colorOf(M.titrationLiquid),
          burette: colorOf(M.buretteLiquid),
          beaker: colorOf(M.beakerLiquid),
          flame: colorOf(M.flameOuter),
          distill: colorOf(M.distBoiling),
          electrolytes: M.electrolytes.map(colorOf),
          tubes: M.tubes.map(colorOf),
        };
        L.tubeShown = M.tubes.map(() => 1);
        initConnections(L, scene);
        // жаңа Бунзен жалынының жарқылы (Blender-де 4–8.5) бөлмеде түсті аппақ етіп «күйдіреді»
        [M.flameOuter, M.flameInner].forEach((n, i) => {
          const fm = meshMap[n];
          if (fm?.userData.upgraded && fm.material) {
            fm.material.emissiveIntensity = i === 0 ? 1.4 : 1.9;
            fm.material.opacity = i === 0 ? 0.7 : 0.85;
            fm.material.color.setRGB(0, 0, 0); // түсі тек жарқылдан — бөлме жарығымен ағармайды
            fm.userData.emissiveOnly = true;
          }
        });
        // құралдардың өз экраны нақты мәнді көрсетеді (жаңа модельдерде)
        L.lcd = {
          voltage: meshMap[M.voltLcd]?.userData.upgraded ? makeLiveDisplay(meshMap[M.voltLcd], "V") : null,
          ph: meshMap[M.phScreen]?.userData.upgraded ? makeLiveDisplay(meshMap[M.phScreen], "pH") : null,
        };
        L.apparatusMech = attachLiveMechanics(scene, scene);
        L.runner = createApparatusRunner(L.apparatusMech, scene);

        setLoadStatus("ready");
          }),
      undefined,
      () => setLoadStatus("error")
    );

    // 3D объектіні басу → сол жұмыс орнына өту
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    const setRay = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };
    // саусақ кенептен шығып кетсе де сүйреу үзілмесін (ескі/жасанды оқиғаларда қате бермейді)
    const capturePointer = (e) => {
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        /* pointer capture қолжетімсіз — жай ғана өткізіп жібереміз */
      }
    };
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeHit = new THREE.Vector3();

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      const MR = manualRef.current;
      if (L.pour || !Object.keys(L.meshes).length) return;
      setRay(e);
      const hits = raycaster.intersectObjects(scene.children, true);
      const first = hits.find((h) => isShown(h.object) && h.object.name);
      const nm = first?.object?.name || "";

      // «Өзім істеймін»: аспап тәжірибесінде басып тұру / шайқау
      if (L.runner?.manualActive) {
        const names = hits.filter((h) => isShown(h.object)).slice(0, 6).map((h) => h.object.name || "");
        if (L.runner.pointerDown(names)) {
          L.drag = { type: "runner", id: e.pointerId, lx: e.clientX };
          controls.enabled = false;
          capturePointer(e);
          return;
        }
      }

      // Бюретка шүмегі — басып тұрғанда тамшылайды (кез келген режимде)
      if (/Burette_Stopcock|Active_Burette$/.test(nm) && MR.onStopcockHold) {
        L.drag = { type: "stopcock", id: e.pointerId };
        controls.enabled = false;
        MR.onStopcockHold(true);
        return;
      }
      // Жалғау: газ түтігі (тығыннан), сымдар (электродтан), сфералық колба (штативтен)
      const rectDown = renderer.domElement.getBoundingClientRect();
      const distDown = (p) => {
        const v = p.clone().project(camera);
        if (v.z > 1) return 1e9;
        return Math.hypot(rectDown.left + (v.x * 0.5 + 0.5) * rectDown.width - e.clientX, rectDown.top + (-v.y * 0.5 + 0.5) * rectDown.height - e.clientY);
      };
      const startConnection = (cd) => {
        const through = connectionPlanePoint(L, cd);
        const facing = camera.getWorldDirection(new THREE.Vector3()).negate();
        facing.y = 0;
        facing.normalize();
        dragPlane.setFromNormalAndCoplanarPoint(facing, through);
        cd.lastX = e.clientX;
        cd.lastY = e.clientY;
        L.drag = cd;
        controls.enabled = false;
        capturePointer(e);
      };
      const startTube = (i) => {
        const tb = L.tubes[i];
        L.returning = L.returning.filter((r) => r.tube !== tb);
        // Сынауық камераға қараған тік жазықтықта, колбаның тереңдігінде жылжиды: экранда колбаның
        // суретіне апарса — 3D-де де дәл колбаның үстіне келеді (көлденең жазықтықта ол алдына түсетін)
        const c = L.anchors.reactionCenter || tb.home;
        const facing = camera.getWorldDirection(new THREE.Vector3()).negate();
        facing.y = 0;
        facing.normalize();
        dragPlane.setFromNormalAndCoplanarPoint(facing, new THREE.Vector3(c.x, (L.anchors.flaskTop || 1.25) + 0.085, c.z));
        L.drag = { type: "tube", i, tube: tb, id: e.pointerId, target: tb.pivot.position.clone(), notified: false };
        controls.enabled = false;
        capturePointer(e);
      };
      const grabbableTube = (i) => L.tubes[i] && L.tubeShown[i] > 0.5;

      // 1) дәл тиген жалғау нүктесі (тығын, электрод, сфералық колба)
      const exact = connectionDragStart(L, nm, e.pointerId);
      if (exact) return startConnection(exact);

      // тығынға/электродқа өте жақын (≈22 px) басылса — колба емес, жалғау ұсталады
      const veryNear = connectionPickNear(L, targetRef.current, (p) => distDown(p) * 2, e.pointerId);
      if (veryNear) return startConnection(veryNear);

      if (MR.onManualPour) {
        // 2) дәл тиген сынауық немесе колба (колбаның кез келген бөлігі: шкала, магнит)
        const tubeMatch = nm.match(/^TestTube_(?:Glass|Liquid)_(\d)$/);
        if (tubeMatch && grabbableTube(Number(tubeMatch[1]))) return startTube(Number(tubeMatch[1]));
        if (/Active_ReactionFlask|Active_ReactionLiquid|^Reaction_/.test(nm)) {
          L.drag = { type: "flask", id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ldx: 0 };
          controls.enabled = false;
          capturePointer(e);
          return;
        }
      }

      // 3) экранда жақын тұрған жалғау нүктесі (саусақ үшін)
      const near = connectionPickNear(L, targetRef.current, distDown, e.pointerId);
      if (near) return startConnection(near);

      // 4) экранда ең жақын сынауық
      if (MR.onManualPour) {
        let best = -1;
        let bestD = 45;
        L.tubes.forEach((tb, i) => {
          if (!grabbableTube(i)) return;
          const p0 = tb.pivot.position;
          const d = Math.min(
            distDown(p0.clone().add(new THREE.Vector3(0, TUBE_MOUTH, 0))),
            distDown(p0.clone()),
            distDown(p0.clone().add(new THREE.Vector3(0, -0.05, 0)))
          );
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (best >= 0) startTube(best);
      }
    };

    const onPointerMove = (e) => {
      const D = L.drag;
      if (!D || D.id !== e.pointerId) return;
      if (D.type === "runner") {
        L.runner.pointerMove(e.clientX - D.lx);
        D.lx = e.clientX;
        return;
      }
      if (D.type === "gas" || D.type === "wire" || D.type === "florence") {
        D.lastX = e.clientX;
        D.lastY = e.clientY;
        setRay(e);
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) connectionDragMove(L, D, planeHit);
        return;
      }
      if (D.type === "tube") {
        setRay(e);
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          const minY = D.tube.home.y + 0.06;
          D.target.set(Math.max(1.7, Math.min(2.95, planeHit.x)), Math.max(minY, Math.min(1.62, planeHit.y)), Math.max(-2.7, Math.min(-2.12, planeHit.z)));
        }
      } else if (D.type === "flask") {
        const dx = e.clientX - D.lx;
        if (dx * D.ldx < 0 && Math.abs(dx) > 1) L.shake = Math.min(1.6, L.shake + 0.35);
        if (Math.abs(dx) > 0.5) D.ldx = dx;
        D.lx = e.clientX;
        const ox = Math.max(-1, Math.min(1, (e.clientX - D.sx) / 60)) * 0.035;
        const oz = Math.max(-1, Math.min(1, (e.clientY - D.sy) / 60)) * 0.025;
        L.flaskOffset.set(ox, 0, oz);
      }
    };

    const endDrag = (e) => {
      const D = L.drag;
      if (!D || (e && D.id !== e.pointerId)) return;
      if (D.type === "tube") {
        L.returning.push({ tube: D.tube, t: 0, fromPos: D.tube.pivot.position.clone(), fromRot: D.tube.pivot.rotation.z });
      }
      if (D.type === "stopcock") manualRef.current.onStopcockHold?.(false);
      if (D.type === "runner") L.runner?.pointerUp();
      if (D.type === "gas" || D.type === "wire" || D.type === "florence") {
        const rect = renderer.domElement.getBoundingClientRect();
        const screenDist = (p) => {
          if (!p) return 1e9;
          const v = p.clone().project(camera);
          const sx = rect.left + (v.x * 0.5 + 0.5) * rect.width;
          const sy = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
          return Math.hypot(sx - D.lastX, sy - D.lastY);
        };
        connectionDragEnd(L, D, screenDist, manualRef.current.onConnect);
      }
      L.drag = null;
      controls.enabled = true;
    };
    const STATION_BY_NAME = [
      [/FH_|Reaction|TestTube|Hotplate|Active_Beaker/, "Station_FumeHood"],
      [/Titration|Burette|PhMeter/, "Station_Titration"],
      [/Bunsen|Tripod|Florence/, "Station_FlameBunsen"],
      [/Balance|Volumetric/, "Station_Analytical"],
      [/Galvanic|Electrode/, "Station_Electrochem"],
      [/Dist_|Kipp_/, "Station_Distillation"],
      [/Instr_|Bench_Instruments/, "Station_Instruments"],
      [/Anal_|Bench_Analysis/, "Station_Analysis"],
      [/^PT_/, "Station_PeriodicTable"],
      [/^Storage_/, "Station_Storage"],
    ];
    const isShown = (o) => {
      for (let p = o; p; p = p.parent) if (!p.visible) return false;
      return true;
    };
    const onPointerUp = (e) => {
      const wasDrag = L.drag && L.drag.type !== "stopcock";
      endDrag(e);
      if (wasDrag || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
      setRay(e);
      const hitsUp = raycaster.intersectObjects(scene.children, true).filter((h) => isShown(h.object));
      if (hitsUp[0] && /^Storage_/.test(hitsUp[0].object.name || "")) {
        openStorage(L.storage, 8);
        setStoragePanel(true);
        if (chemistRef.current.chemistMode && L.chemist) chemistWalkToStation(L.chemist, "Station_Storage");
        if (selectRef.current) selectRef.current("Station_Storage");
        return;
      }
      const upNames = hitsUp.filter((h) => h.object.visible).map((h) => h.object.name || "");
      if (connectionTap(L, upNames.slice(0, 3), targetRef.current, manualRef.current.onConnect)) return;
      if (hitsUp.some((h) => /Hotplate/.test(h.object.name || ""))) {
        manualRef.current.onToggleHeat?.();
        return;
      }
      // Тірі 3D аспаптар: Кипп, Гофман, Бөлгіш воронка, Бюхнер, Ротавапор, Сокслет, УФ, Центрифуга, Калориметр, Келі, Дьюар, Таразы, Дистилляция
      // «Өзім істеймін» жүріп жатса — басуды тәжірибе қадамы қабылдайды, аспаптың ескі қос/өшірі араласпайды
      if (L.runner?.active && L.runner.click(upNames.slice(0, 6))) {
        L.runnerEmit = 1;
        return;
      }
      if (L.runner?.manualActive) return;
      const mechMsg = triggerApparatusClick(L.apparatusMech, upNames.slice(0, 5), false);
      if (mechMsg) {
        L.setCaption(mechMsg);
      }
      const chem = chemistRef.current.chemistMode && L.chemist;
      for (const hit of hitsUp) {
        const nm = hit.object?.name || "";
        if (chem && /Floor|Rug/i.test(nm)) {
          chemistWalkTo(L.chemist, hit.point.x, hit.point.z);
          break;
        }
        const found = STATION_BY_NAME.find(([re]) => re.test(nm));
        if (found) {
          if (chem) chemistWalkToStation(L.chemist, found[1]);
          if (selectRef.current) selectRef.current(found[1]);
          break;
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", endDrag);

    const KEYMAP = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
    const onKey = (e) => {
      if (!chemistRef.current.chemistMode || !L.chemist) return;
      if (/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || "")) return;
      const k = KEYMAP[e.code];
      if (!k) return;
      e.preventDefault();
      if (e.type === "keydown") L.chemist.keys.add(k);
      else L.chemist.keys.delete(k);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    let rafId = 0;
    let frame = 0;
    let lastNow = performance.now();
    const v3 = new THREE.Vector3();

    const animate = (now) => {
      const dt = Math.min(0.2, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      L.time += dt;
      const t = L.time;
      const k = 1 - Math.exp(-dt * LERP_SPEED);
      const T = targetRef.current;
      const meshes = L.meshes;

      if (L.runner) {
        L.runner.update(dt);
        L.runnerEmit = (L.runnerEmit || 0) + dt;
        if (L.runner.active && L.runnerEmit > 0.2) {
          L.runnerEmit = 0;
          const snap = L.runner.snapshot();
          const cap = snap.done ? `✓ ${snap.result?.conclusion || "Тәжірибе аяқталды"}` : `${snap.stepIdx + 1}/${snap.stepCount} · ${snap.stepText}`;
          if (cap !== L.runnerCap) {
            L.runnerCap = cap;
            L.setCaption(cap);
          }
          apparatusCbRef.current?.(snap);
        }
      }
      updateApparatusMechanics(L.apparatusMech, dt, t);

      // Камераның жұмыс орнына ұшуы
      const fl = L.flight;
      if (fl) {
        fl.progress = Math.min(1, fl.progress + dt * 1.85);
        const ease = 1 - Math.pow(1 - fl.progress, 3);
        camera.position.lerpVectors(fl.startPos, fl.endPos, ease);
        controls.target.lerpVectors(fl.startTarget, fl.endTarget, ease);
        if (fl.progress >= 1) L.flight = null;
      }

      // Құралдарды шкафтан шығару / қайтару
      updateTools(L, dt, chemistRef.current.chemistMode && Boolean(L.chemist?.root.visible), (st) => {
        if (!chemistRef.current.chemistMode && selectRef.current) selectRef.current(st);
      });

      // Зертханашы: жүріс/анимация және камераның артынан еруі
      const CH = L.chemist;
      if (CH && chemistRef.current.chemistMode) {
        updateChemist(CH, dt, camera);
        if (!L.flight) {
          // камера кейіпкердің соңынан көлденеңінен ереді (биіктігі мен бұрышын оқушы өзі басқарады)
          const want = CH.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
          const delta = want.sub(controls.target).multiplyScalar(Math.min(1, dt * 6));
          delta.y = 0;
          controls.target.add(delta);
          camera.position.add(delta);
        }
      }

      if (L.colors.reaction) {
        updatePour(L, dt);
        updateConnections(L, dt, T, t);
        updateManual(L, dt, T);
        updateReturningTubes(L, dt);
        updateChunks(L, dt);

        // Реакция колбасы: құю жүріп жатпаса — мақсатқа жақындаймыз
        const rLiq = meshes[M.reactionLiquid];
        if (rLiq) {
          if (!L.pour) {
            // шайқаған сайын реакция тезірек жүреді (түс тез ауысады)
            if (T.reactionColor) L.colors.reaction.lerp(tmpColor.set(T.reactionColor), Math.min(1, k * (manualRef.current.manualMode ? 0.35 + L.shake * 2.5 : 1)));
            if (typeof T.reactionLevel === "number") L.cur.reactionLevel += (T.reactionLevel - L.cur.reactionLevel) * k;
          }
          rLiq.material.color.copy(L.colors.reaction);
          if (rLiq.material.emissive) rLiq.material.emissive.copy(L.colors.reaction).multiplyScalar(0.22);
          rLiq.material.opacity = 0.84;
          const rb = L.base[M.reactionLiquid];
          const ls = levelScale(L.cur.reactionLevel);
          rLiq.scale.y = rb.scale.y * ls;
          rLiq.position.y = rb.pos.y + rb.lb * rb.scale.y * (1 - ls);
          rLiq.visible = L.cur.reactionLevel > 0.02;
        }

        // Тұнба: пайда болғанда сұйықтық бетінен түбіне біртіндеп түседі
        const pg = L.precipitateGroup;
        if (!L.pour) {
          const want = Boolean(T.precipitate?.present);
          if (want && !pg.visible) startPrecipitate(L, T.precipitate.color_hex);
          if (!want) pg.visible = false;
          else if (T.precipitate.color_hex) L.pMat.color.lerp(tmpColor.set(T.precipitate.color_hex), k);
        }
        if (pg.visible) {
          const surface = (L.anchors.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel);
          for (const p of pg.children) {
            const u = p.userData;
            if (u.fallStart != null) {
              // алдымен бүкіл ерітіндіде лайланып тұрады, сосын баяу түбіне шөгеді
              const startY = u.restY + (surface - u.restY) * u.cloudFrac;
              const prog = Math.min(1, Math.max(0, t - u.fallStart - u.delay * 1.6) / 2.6);
              const e = prog * prog * (3 - 2 * prog);
              p.position.y = startY + (u.restY - startY) * e;
              p.position.x += Math.sin(t * 2 + u.phase) * 0.00004 * (1 - e);
              if (prog >= 1) u.fallStart = null;
            }
            p.rotation.y = t * 0.4 + u.phase;
          }
        }

        // Газ көпіршіктері (немесе қатты қыздырғанда қайнау)
        const bg = L.bubbleGroup;
        bg.visible = L.pour ? L.pour.gasOn : Boolean(T.gas?.present) || (T.hotplateC || 0) >= 90;
        // ерітіндідегі көпіршік әрдайым дерлік түссіз — газдың түсі тек бетінен шыққан түтінде көрінеді
        if (!L.pour && T.gas?.color_hex) L.bMat.color.lerp(tmpColor.set(T.gas.color_hex).lerp(WHITE, 0.75), k);
        if (bg.visible) {
          // көпіршіктер сұйықтық бетіне дейін ғана көтеріліп, сонда жарылады
          const top = Math.max(0.02, (L.anchors.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel) - 0.012);
          for (const b of bg.children) {
            b.position.y += b.userData.speed * dt * 1.6;
            b.position.x = Math.cos(b.userData.angle + t * 3.0) * b.userData.radius;
            if (b.position.y > top) b.position.y = 0.005 + Math.random() * 0.01;
          }
        }

        // Бу (қыздырғанда) және түсті газ түтіні (мысалы, қоңыр NO₂)
        updatePlume(L, dt, T);

        // Плита қызуы
        L.cur.heat += ((T.hotplateC || 0) - L.cur.heat) * k;
        const hp = meshes[M.hotplateTop];
        if (hp && hp.material.emissive) {
          hp.material.emissive.setRGB(1, 0.18, 0.05).multiplyScalar(Math.min(1, L.cur.heat / 120) * 0.9);
        }

        // Скруббер стақаны
        const bk = meshes[M.beakerLiquid];
        // газ түтік арқылы стақанға кіріп жатса — лакмус біртіндеп қызарады (немесе көгереді)
        const gasIntoBeaker = Boolean(L.conn?.beakerBubbles?.visible && T.litmusGasColor);
        const beakerGoal = gasIntoBeaker ? T.litmusGasColor : T.beakerColor;
        if (bk && beakerGoal) {
          L.colors.beaker.lerp(tmpColor.set(beakerGoal), k * (gasIntoBeaker ? 0.35 : 1));
          bk.material.color.copy(L.colors.beaker);
          if (bk.material.emissive) bk.material.emissive.copy(L.colors.beaker).multiplyScalar(0.12);
        }

        // Сынауық сөресі (таңдалған реактивтер)
        if (Array.isArray(T.tubeColors) || L.pour?.tubeColors) {
          M.tubes.forEach((name, i) => {
            const tube = meshes[name];
            if (!tube) return;
            const forced = L.pour?.tubeColors?.[i];
            const c = forced || (T.tubeColors || [])[i];
            // құйылған сынауық біраздан соң қайта толады (келесі тәжірибеге дайын)
            if (!manualRef.current.manualMode && !L.pour && !L.returning.length && L.tubeFill[i] < 1) L.tubeFill[i] = Math.min(1, L.tubeFill[i] + dt * 0.35);
            if (forced) L.tubeShown[i] = 1; // құятын сынауық бірден толы тұрады
            else L.tubeShown[i] += ((c ? 1 : 0) - L.tubeShown[i]) * Math.min(1, k * 1.5);
            if (forced) L.colors.tubes[i].set(forced);
            if (c) L.colors.tubes[i].lerp(tmpColor.set(c), k);
            tube.material.color.copy(L.colors.tubes[i]);
            // модельдегі бастапқы материалдың (KMnO₄) күлгін жарқылы реактив түсін бұрмаламасын
            if (tube.material.emissive) tube.material.emissive.copy(L.colors.tubes[i]).multiplyScalar(0.15);
            tube.material.opacity = 0.88;
            const amount = L.tubeShown[i] * L.tubeFill[i];
            tube.visible = amount > 0.03;
            const b = L.base[name];
            tube.scale.y = b.scale.y * Math.max(0.03, amount);
            tube.position.y = b.pos.y + b.lb * b.scale.y * (1 - amount); // түбінен толады, үстінен азаяды
          });
        }

        // Бюретка: деңгей түскенде тамшылар тамады
        const bur = meshes[M.buretteLiquid];
        if (bur && typeof T.buretteRemainingRatio === "number") {
          const goal = Math.max(0.04, Math.min(1, T.buretteRemainingRatio));
          if (L.lastBurette != null && goal < L.lastBurette - 0.0005) {
            const ml = (L.lastBurette - goal) * 50;
            L.pendingDrops = Math.min(14, L.pendingDrops + Math.max(1, Math.round(ml / 0.25)));
          }
          L.lastBurette = goal;
          L.cur.burette += (goal - L.cur.burette) * k;
          const b = L.base[M.buretteLiquid];
          bur.scale.y = b.scale.y * L.cur.burette;
          bur.position.y = b.pos.y + b.lb * b.scale.y * (1 - L.cur.burette); // жоғарыдан азаяды (түбі орнында)
          if (T.buretteColor) L.colors.burette.lerp(tmpColor.set(T.buretteColor), k);
          bur.material.color.copy(L.colors.burette);
          L.dropMat.color.copy(L.colors.burette);
        }
        updateDrops(L, dt);
        const sc = meshes[M.stopcock];
        if (sc) {
          const open = L.pendingDrops > 0 || L.drops.some((d) => d.visible);
          sc.rotation.y += ((open ? Math.PI / 2 : 0) - sc.rotation.y) * Math.min(1, dt * 8);
        }

        // Титрлеу колбасы: тамшылар түскен сайын түсі біртіндеп өзгереді
        const tLiq = meshes[M.titrationLiquid];
        if (tLiq && T.titrationColor) {
          L.colors.titration.lerp(tmpColor.set(T.titrationColor), k * 0.7);
          tLiq.material.color.copy(L.colors.titration);
          if (tLiq.material.emissive) tLiq.material.emissive.copy(L.colors.titration).multiplyScalar(0.2);
        }

        // Бунзен жалыны
        const flameOn = T.flameOn !== false && Boolean(T.flameColor);
        L.cur.flame += ((flameOn ? 1 : 0) - L.cur.flame) * Math.min(1, k * 1.6);
        L.cur.flare = Math.max(0, L.cur.flare - dt * 1.4);
        if (T.flameColor) L.colors.flame.lerp(tmpColor.set(T.flameColor), Math.min(1, k * 1.4));
        const flick = 1 + Math.sin(t * 19) * 0.055 + Math.cos(t * 13) * 0.035;
        const fs = Math.max(0.001, L.cur.flame) * (1 + L.cur.flare * 0.6);
        const fo = meshes[M.flameOuter];
        const fi = meshes[M.flameInner];
        const fob = L.base[M.flameOuter]?.scale;
        const fib = L.base[M.flameInner]?.scale;
        if (fo && fob) {
          fo.visible = L.cur.flame > 0.02;
          fo.scale.set(fob.x * fs, fob.y * fs * flick, fob.z * fs);
          if (!fo.userData.emissiveOnly) fo.material.color.copy(L.colors.flame);
          if (fo.material.emissive) fo.material.emissive.copy(L.colors.flame);
        }
        if (fi && fib) {
          fi.visible = L.cur.flame > 0.02;
          fi.scale.set(fib.x * fs, fib.y * fs * (1 + Math.cos(t * 23) * 0.06), fib.z * fs);
        }
        flameLight.color.copy(L.colors.flame);
        flameLight.intensity = 2.8 * L.cur.flame * (1 + L.cur.flare);

        // Гальваникалық элемент: ерітінді түстері, вольтметр жарығы
        if (Array.isArray(T.galvanicColors)) {
          M.electrolytes.forEach((name, i) => {
            const m = meshes[name];
            if (!m || !T.galvanicColors[i]) return;
            L.colors.electrolytes[i].lerp(tmpColor.set(T.galvanicColors[i]), k);
            m.material.color.copy(L.colors.electrolytes[i]);
            m.material.opacity = 0.8;
          });
        }
        if (L.lcd) {
          drawLiveDisplay(L.lcd.voltage, typeof T.voltage === "number" ? `${T.voltage >= 0 ? "+" : ""}${T.voltage.toFixed(3)}` : "-.---", "DC VOLT");
          drawLiveDisplay(L.lcd.ph, typeof T.phValue === "number" ? T.phValue.toFixed(2) : "--.--", "25.0 °C · ATC");
        }
        const vl = meshes[M.voltLcd];
        if (vl && vl.material.emissive) {
          const on = typeof T.voltage === "number";
          if (L.lcd?.voltage) vl.material.emissive.setScalar(on ? 1 : 0.15);
          else vl.material.emissive.setRGB(0.2, 1, 0.55).multiplyScalar(on ? 0.9 + Math.sin(t * 3) * 0.08 : 0.05);
        }

        // Айдау қондырғысы
        L.cur.distill += ((T.distillActive ? 1 : 0) - L.cur.distill) * k * 0.5;
        const db = meshes[M.distBoiling];
        if (db) {
          if (T.distillColor) {
            L.colors.distill.lerp(tmpColor.set(T.distillColor), k);
            db.material.color.copy(L.colors.distill);
          }
          db.scale.y = L.base[M.distBoiling].scale.y * (1 + Math.sin(t * 22) * 0.04 * L.cur.distill);
        }
        const dd = meshes[M.distillate];
        if (dd) {
          const db2 = L.base[M.distillate];
          const f = 0.25 + 0.75 * L.cur.distill;
          dd.scale.y = db2.scale.y * f;
          dd.position.y = db2.pos.y + db2.lb * db2.scale.y * (1 - f);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // 3D белгілер мен көрсеткіштердің экрандағы орны (әр 3 кадр сайын)
      frame += 1;
      if (frame % 3 === 0) {
        const cw = container.clientWidth || width;
        const ch = container.clientHeight || height;
        const project = (x, y, z) => {
          v3.set(x, y, z).project(camera);
          if (v3.z >= 1 || v3.x < -0.98 || v3.x > 0.98 || v3.y < -0.95 || v3.y > 0.95) return null;
          return { x: (v3.x * 0.5 + 0.5) * cw, y: (-v3.y * 0.5 + 0.5) * ch };
        };
        const pins = [];
        for (const st of LAB_STATIONS) {
          if (!st.pinPos) continue;
          const pos = project(st.pinPos[0], st.pinPos[1], st.pinPos[2]);
          if (pos) pins.push({ id: st.id, label: st.short_kk, ...pos });
        }
        const r = L.anchors.readouts;
        // көрсеткішті құралға жақын тұрғанда ғана шығарамыз
        const near = (p, d) => p && camera.position.distanceTo(p) < d;
        const readouts = r
          ? {
              ph: toolShown(L, "ph_meter") && near(r.ph, 2.6) ? project(r.ph.x, r.ph.y, r.ph.z) : null,
              voltage: toolShown(L, "daniell") && near(r.voltage, 2.6) ? project(r.voltage.x, r.voltage.y, r.voltage.z) : null,
              heat: near(r.heat, 3.2) ? project(r.heat.x, r.heat.y, r.heat.z) : null,
            }
          : {};
        // Сфералық колбаның температурасы (Бунзен үстінде қызғанда)
        const flor = L.meshes.Active_FlorenceFlask;
        if (flor && (L.florenceTemp || 0) > 30 && camera.position.distanceTo(flor.position) < 2.4) {
          const pos = project(flor.position.x, flor.position.y + 0.27, flor.position.z);
          if (pos) readouts.florence = { ...pos, value: Math.round(L.florenceTemp) };
        }
        // Қолмен режимде: нені ұстауға болатынын көрсететін белгілер (сынауықтар мен колба)
        const grabs = [];
        // Жалғауға болатын нәрселер (кез келген режимде, камера жақын тұрғанда)
        const C = L.conn;
        const Tc = targetRef.current;
        const nearCam = (p, d = 2.2) => p && camera.position.distanceTo(p) < d;
        // Түтік/сым сүйреліп жатқанда — оны қайда апару керегін көрсетеміз
        if (C && L.drag?.type === "gas" && C.anchors.beakerTop) {
          const q = project(C.anchors.beakerTop.x, C.anchors.beakerTop.y + 0.03, C.anchors.beakerTop.z);
          if (q) grabs.push({ id: "target-beaker", kind: "target", label: "↓ стақанға апарыңыз", ...q });
        }
        if (C && L.drag?.type === "wire") {
          const p = L.drag.which === "zn" ? C.anchors.vmMinus : C.anchors.vmPlus;
          const q = p && project(p.x, p.y + 0.03, p.z);
          if (q) grabs.push({ id: "target-terminal", kind: "target", label: L.drag.which === "zn" ? "↓ «−» клемма" : "↓ «+» клемма", ...q });
        }
        if (C && !L.drag) {
          if (Tc.gasTubeAvailable && !Tc.gasTube && toolShown(L, "reaction_flask") && toolShown(L, "scrubber_beaker") && nearCam(C.anchors.gasFrom)) {
            const q = project(C.anchors.gasFrom.x, C.anchors.gasFrom.y + 0.05, C.anchors.gasFrom.z);
            if (q) grabs.push({ id: "gas", kind: "link", label: "🔗 түтікті стақанға тарт", ...q });
          }
          [
            ["zn", "⚡ Zn сымы → «−»"],
            ["cu", "⚡ Cu сымы → «+»"],
          ].forEach(([w, label], i) => {
            const p = C.anchors[w];
            if (p && toolShown(L, "daniell") && !(Tc.galvanicWires || {})[w] && nearCam(p, 1.6)) {
              const q = project(p.x, p.y + 0.04, p.z);
              if (q) grabs.push({ id: `wire-${w}`, kind: "link", label, x: q.x, y: q.y - i * 24 });
            }
          });
          const flr = L.meshes.Active_FlorenceFlask;
          if (flr && nearCam(flr.position, 1.6)) {
            const q = project(flr.position.x, flr.position.y + 0.25, flr.position.z);
            if (q) grabs.push({ id: "florence", kind: "tube", label: "колбаны жылжыт", ...q });
            const base = L.meshes.Apparatus_BunsenBase;
            const bw = base && base.getWorldPosition(new THREE.Vector3());
            const qb = bw && project(bw.x, bw.y + 0.02, bw.z + 0.04);
            if (qb && toolShown(L, "bunsen")) grabs.push({ id: "burner", kind: "target", label: Tc.burnerOn ? "🔥 түртсең — сөнеді" : "🔥 түртіп жақ", ...qb });
          }
        }
        if (manualRef.current.manualMode && !L.drag && L.anchors.reactionCenter && camera.position.distanceTo(L.anchors.reactionCenter) < 2.2) {
          L.tubes.forEach((tb, i) => {
            if (!tb || L.tubeShown[i] < 0.5 || L.tubeFill[i] < 0.1) return;
            const pos = project(tb.pivot.position.x, tb.pivot.position.y + 0.11, tb.pivot.position.z);
            // көрші сынауықтардың белгілері бір-бірін жаппасын — кезекпен жоғары/төмен
            if (pos) grabs.push({ id: `tube-${i}`, kind: "tube", label: (targetRef.current.tubeInfo || [])[i]?.formula || "", x: pos.x, y: pos.y - (i % 2) * 24 });
          });
          const c = L.anchors.reactionCenter;
          if (L.cur.reactionLevel > 0.05) {
            // «шайқа» — колбаның бүйірінде (үстінде газ түтігінің тығыны тұр)
            const pos = project(c.x - 0.11, (L.anchors.reactionBottom || c.y) + 0.07, c.z);
            if (pos) grabs.push({ id: "flask", kind: "flask", ...pos });
          } else {
            const pos = project(c.x, (L.anchors.flaskTop || c.y + 0.2) + 0.05, c.z);
            if (pos) grabs.push({ id: "flask", kind: "target", ...pos });
          }
        }
        if (CH && chemistRef.current.chemistMode) {
          const ui = { status: "ready", near: nearestStation(CH), holding: CH.flask.visible, busy: Boolean(CH.busy) };
          const uk = JSON.stringify(ui);
          if (uk !== L.chemUiKey) {
            L.chemUiKey = uk;
            setChemistUi(ui);
          }
        }
        // Камера қозғалмаса, React-ті қайта сызбаймыз (әлсіз тақталарда маңызды)
        const key = JSON.stringify([pins, readouts, grabs], (k, v) => (typeof v === "number" ? Math.round(v) : v));
        if (key !== L.overlayKey) {
          L.overlayKey = key;
          setPinCoords(pins);
          setReadoutCoords(readouts);
          setGrabHints(grabs);
        }
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || 880;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      cancelAnimationFrame(rafId);
      controls.dispose();
      envTex.dispose();
      renderer.dispose();
      live.current = null;
    };
  }, []);

  /* ---------------- Жұмыс орны ауысса — камера ұшады ---------------- */
  useEffect(() => {
    const L = live.current;
    if (!L) return;
    // Құю жүріп жатқанда басқа жұмыс орнына ауысса — анимацияны бірден аяқтаймыз
    if (L.pour && activeStation !== "Station_FumeHood") finishPour(L);
    if (chemistMode && L.chemist) {
      const C = L.chemist;
      // жеткенде камера 3/4 бұрышқа бұрылады — қолдар мен құйғаны көрінеді
      chemistWalkToStation(C, activeStation, () => {
        const f = new THREE.Vector3(Math.sin(C.heading), 0, Math.cos(C.heading));
        const r = new THREE.Vector3(-f.z, 0, f.x);
        L.flight = {
          progress: 0,
          startPos: L.camera.position.clone(),
          endPos: C.pos.clone().addScaledVector(f, -1.25).addScaledVector(r, 1.35).setY(1.85),
          startTarget: L.controls.target.clone(),
          endTarget: C.pos.clone().addScaledVector(f, 0.35).setY(1.15),
        };
      });
      return;
    }
    const station = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];
    L.flight = {
      progress: 0,
      startPos: L.camera.position.clone(),
      endPos: new THREE.Vector3(...station.camPos),
      startTarget: L.controls.target.clone(),
      endTarget: new THREE.Vector3(...station.target),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStation]);

  /* ---------------- Зертханашы режимін қосу / өшіру ---------------- */
  useEffect(() => {
    const L = live.current;
    if (!L || loadStatus !== "ready") return undefined;
    let cancelled = false;
    const enter = (C) => {
      if (cancelled) return;
      C.root.visible = true;
      C.flask.visible = C.holding;
      L.stools.forEach((o) => (o.visible = false)); // орындықтар жүруге кедергі
      // камера кейіпкердің артына барады
      L.flight = {
        progress: 0,
        startPos: L.camera.position.clone(),
        // оң иықтың үстінен (колба мен қолдар көрініп тұрады)
        endPos: new THREE.Vector3(
          C.pos.x - Math.sin(C.heading) * 2.2 - Math.cos(C.heading) * 0.75,
          2.05,
          C.pos.z - Math.cos(C.heading) * 2.2 + Math.sin(C.heading) * 0.75
        ),
        startTarget: L.controls.target.clone(),
        endTarget: C.pos.clone().add(new THREE.Vector3(0, 1.25, 0)),
      };
      setChemistUi({ status: "ready", near: nearestStation(C), holding: C.flask.visible, busy: false });
    };
    if (chemistMode) {
      if (L.chemist) enter(L.chemist);
      else {
        setChemistUi((u) => ({ ...u, status: "loading" }));
        loadChemist(L.scene, convertMaterial)
          .then((C) => {
            if (!live.current) return;
            L.chemist = C;
            L.applyEnv(C.root, 0.6);
            L.applyEnv(C.flask);
            enter(C);
          })
          .catch(() => setChemistUi((u) => ({ ...u, status: "error" })));
      }
    } else if (L.chemist) {
      L.chemist.root.visible = false;
      L.chemist.flask.visible = false;
      L.chemist.keys.clear();
      L.chemist.move.set(0, 0);
      L.stools.forEach((o) => (o.visible = true));
      setChemistUi((u) => ({ ...u, status: "off" }));
    }
    return () => {
      cancelled = true;
    };
  }, [chemistMode, loadStatus]);

  /* Зертханашының әрекеттері (батырмалар) */
  const doChemist = (kind) => {
    const L = live.current;
    const C = L?.chemist;
    if (!C || C.busy) return;
    const emit = (k) => chemistRef.current.onChemistAction?.(k);
    if (kind === "grab") {
      playChemistAction(C, "grab", {
        onPeak: () => {
          C.holding = !C.flask.visible;
          C.flask.visible = C.holding;
        },
      });
    } else if (kind === "inspect") {
      playChemistAction(C, "inspect", { onPeak: () => emit("inspect") });
    } else if (kind === "pour") {
      emit("pour"); // бет pourEvent жібереді → төмендегі құю оқиғасы анимацияны бастайды
    } else {
      playChemistAction(C, "grab", { onPeak: () => emit(kind) });
    }
  };

  /* ---------------- Мақсатты күй ---------------- */
  useEffect(() => {
    const L = live.current;
    const prevFlame = targetRef.current.flameColor;
    targetRef.current = labVisualState || {};
    // жалын түсі ауысқанда (жаңа тұз енгізілгенде) жалын бір сәт лап етеді
    if (L && labVisualState?.flameColor && prevFlame && prevFlame !== labVisualState.flameColor) L.cur.flare = 1;
  }, [labVisualState]);

  /* ---------------- Құю оқиғасы ---------------- */
  const pourId = pourEvent?.id;
  useEffect(() => {
    const L = live.current;
    if (!L || !pourEvent || !L.colors.reaction) return;
    const pours = pourEvent.pours || [];
    // Әр реактив үшін: сынауықты алу → колбаның үстінде еңкейту → құю (сынауық сосын өзі орнына қайтады)
    const phases = [];
    const fromChemist = Boolean(pourEvent.fromChemist && L.chemist?.flask.visible);
    pours.forEach((p, i) => {
      const hasTube = Boolean(L.tubes[i]) && !fromChemist;
      if (hasTube) {
        phases.push({ type: "fetch", tube: i, label: `${p.formula || "Реактив"} бар сынауық алынды`, dur: 0.95 });
        phases.push({ type: "tilt", tube: i, label: p.label, dur: 0.45 });
      }
      phases.push({ type: "pour", tube: hasTube ? i : null, color: p.color, label: p.label, solid: p.solid || null, floats: Boolean(p.floats), dur: 1.1 });
    });
    phases.push({ type: "mix", label: pourEvent.mixLabel || "Ерітінділер араласуда…", dur: 0.9 });
    phases.push({ type: "result", label: pourEvent.resultLabel || "Реакция аяқталды", dur: 2.6 });
    if (fromChemist) {
      const C = L.chemist;
      const total = phases.reduce((a, ph) => a + ph.dur, 0) - 2.4;
      const ac = L.anchors.reactionCenter;
      C.pourTarget = ac ? new THREE.Vector3(ac.x, (L.anchors.flaskTop || 1.25) + 0.06, ac.z) : null;
      setChemistFlaskColor(C, blendColors(pours.map((p) => p.color)).getStyle());
      playChemistAction(C, "pour", { duration: Math.max(2.5, total), onDone: () => (C.pourTarget = null) });
    }
    // keepContents: колбада бұрыннан ерітінді бар (хаттаманың келесі қадамы) — үстіне қосамыз
    const keep = Boolean(pourEvent.keepContents);
    const startLevel = keep ? L.cur.reactionLevel : 0.12;
    const endLevel = keep ? Math.min(0.95, startLevel + 0.12 * pours.length) : 0.8;
    L.pour = {
      phases,
      idx: -1,
      t: 0,
      phase: null,
      // бұрынғы ерітінді түсі де араласуға қатысады
      poured: keep ? ["#" + L.colors.reaction.getHexString()] : [],
      pouredOffset: keep ? 1 : 0,
      startLevel,
      levelStep: (endLevel - startLevel) / Math.max(1, pours.length),
      final: pourEvent,
      gasOn: false,
      // құю кезінде сынауықтарда сол реактивтің өз түсі тұрады
      tubeColors: pours.map((p) => p.color),
    };
    L.tubeFill = L.tubeFill.map(() => 1); // сынауықтар қайта толтырылған
    resetTubes(L);
    if (!keep) {
      L.precipitateGroup.visible = false;
      L.chunks.forEach((c) => {
        c.visible = false;
        c.userData.mode = "off";
      });
      L.cur.reactionLevel = 0.12;
      L.colors.reaction.set("#e0f2fe");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pourId]);

  /* ---------------- Қолмен режим: колбаны тазалау ---------------- */
  useEffect(() => {
    const L = live.current;
    if (!L || !L.colors.reaction || !manualResetId) return;
    L.pour = null;
    L.cur.reactionLevel = 0;
    L.colors.reaction.set("#e0f2fe");
    L.precipitateGroup.visible = false;
    L.chunks.forEach((c) => {
      c.visible = false;
      c.userData.mode = "off";
    });
    L.tubeFill = L.tubeFill.map(() => 1);
    L.lastFinal = null;
    resetTubes(L);
  }, [manualResetId]);

  /* ---------------- Құралдар: беттің күйі және бұйрықтары ---------------- */
  useEffect(() => {
    const L = live.current;
    if (L?.tools && deployedTools) syncTools(L, deployedTools);
  }, [deployedTools, loadStatus]);

  const runToolMove = (id, deploy) => {
    const L = live.current;
    if (!L?.tools) return;
    setMovingTool(id);
    requestToolMove(L, id, deploy, (doneId, deployed) => {
      setMovingTool((m) => (m === doneId ? null : m));
      toolRef.current.onToolChange?.(doneId, deployed);
    });
  };

  const cmdSeq = toolCommand?.seq;
  useEffect(() => {
    if (!toolCommand || loadStatus !== "ready") return;
    toolCommand.items.forEach((it) => runToolMove(it.id, it.deploy));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdSeq, loadStatus]);

  /* ---------------- Аспаптың дайын тәжірибесі ---------------- */
  const runSeq = apparatusRun?.seq;
  useEffect(() => {
    const L = live.current;
    if (!L?.runner || loadStatus !== "ready" || !apparatusRun) return;
    const { cmd = "start", expId, apparatus, opts } = apparatusRun;
    if (cmd === "param") {
      L.runner.setParam(opts?.key, opts?.val);
      apparatusCbRef.current?.(L.runner.snapshot());
      return;
    }
    if (cmd === "stop") {
      L.runner.stop();
      L.runnerCap = "";
      L.setCaption("");
      apparatusCbRef.current?.(null);
      return;
    }
    if (cmd === "pause" || cmd === "resume") {
      L.runner.setPaused(cmd === "pause");
      apparatusCbRef.current?.(L.runner.snapshot());
      return;
    }
    if (cmd === "skip") {
      L.runner.skip();
      apparatusCbRef.current?.(L.runner.snapshot());
      return;
    }
    const go = () => {
      const f = apparatusFocus(L.apparatusMech, apparatus, L.scene);
      if (f) {
        L.flight = {
          progress: 0,
          startPos: L.camera.position.clone(),
          endPos: f.pos,
          startTarget: L.controls.target.clone(),
          endTarget: f.target,
        };
      }
      L.runner.start(expId, opts || {});
      apparatusCbRef.current?.(L.runner.snapshot());
    };
    // аспап шкафта тұрса — алдымен үстелге шығарамыз
    const tool = apparatusMeta(apparatus)?.tool;
    if (tool && L.tools && !toolShown(L, tool)) {
      setMovingTool(tool);
      requestToolMove(L, tool, true, (doneId, deployed) => {
        setMovingTool((m) => (m === doneId ? null : m));
        toolRef.current.onToolChange?.(doneId, deployed);
        go();
      });
    } else go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSeq, loadStatus]);

  const currentStationObj = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];
  const shownCaption = liveCaption || caption;
  const vs = labVisualState || {};

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div className="stage-3d-frame" style={compactHud ? { height: "450px" } : undefined}>
        <div className="stage-hud-top">
          {compactHud ? (
            <span className="lab-hud-chip">● Интерактивті 3D Зертхана · Тінтуірмен айналдырыңыз</span>
          ) : (
            <div className="station-pill-bar" role="navigation" aria-label="Зертхана жұмыс орындары">
              {LAB_STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`station-pill ${activeStation === st.id ? "is-active" : ""}`}
                  onClick={() => onSelectStation && onSelectStation(st.id)}
                >
                  {st.short_kk}
                </button>
              ))}
            </div>
          )}
        </div>

        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

        {showLabels &&
          !compactHud &&
          loadStatus === "ready" &&
          pinCoords.map((pin) => (
            <button
              key={pin.id}
              type="button"
              className={`lab-hotspot-pin ${activeStation === pin.id ? "is-active" : ""}`}
              style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              onClick={() => onSelectStation && onSelectStation(pin.id)}
            >
              {pin.label}
            </button>
          ))}

        {/* Қолмен режим: ұстауға болатын заттардың белгісі (басуды өткізіп жібереді) */}
        {!compactHud &&
          grabHints.map((g) => (
            <div key={g.id} className={`lab-grab-hint is-${g.kind}`} data-hint={g.id} style={{ left: g.x, top: g.y }}>
              {g.kind === "link"
                ? g.label
                : g.kind === "tube"
                  ? `✋ ${g.label || "ұста"}`
                  : g.kind === "target"
                    ? g.label || "↓ осында құй"
                    : "↔ шайқа"}
            </div>
          ))}

        {/* Құралдардың нақты уақыттағы көрсеткіштері */}
        {!compactHud && loadStatus === "ready" && (
          <>
            {readoutCoords.ph && typeof vs.phValue === "number" && (
              <div className="lab-readout" style={{ left: readoutCoords.ph.x, top: readoutCoords.ph.y }}>
                pH {vs.phValue.toFixed(2)}
              </div>
            )}
            {readoutCoords.voltage && typeof vs.voltage === "number" && (
              <div className="lab-readout" style={{ left: readoutCoords.voltage.x, top: readoutCoords.voltage.y }}>
                {vs.voltage.toFixed(3)} В
              </div>
            )}
            {readoutCoords.florence && (
              <div className="lab-readout is-hot" style={{ left: readoutCoords.florence.x, top: readoutCoords.florence.y }}>
                {readoutCoords.florence.value} °C{readoutCoords.florence.value >= 95 ? " · қайнап жатыр" : ""}
              </div>
            )}
            {readoutCoords.heat && (vs.hotplateC || 0) > 0 && (
              <div className="lab-readout is-hot" style={{ left: readoutCoords.heat.x, top: readoutCoords.heat.y }}>
                {Math.round(vs.hotplateC)} °C
              </div>
            )}
          </>
        )}

        {/* Құралдар шкафы: тізім */}
        {storagePanel && !compactHud && (
          <StoragePanel
            deployed={deployedTools || []}
            moving={movingTool}
            chemist={chemistMode}
            onMove={runToolMove}
            onClose={() => setStoragePanel(false)}
          />
        )}

        {/* Зертханашы: джойстик пен әрекет батырмалары */}
        {chemistMode && !compactHud && (
          <ChemistControls ui={chemistUi} live={live} onAction={doChemist} />
        )}

        <div className="stage-hud-bottom">
          <div className={`lab-hud-caption ${liveCaption ? "is-live" : ""}`} aria-live="polite">
            <div className="lab-hud-caption-title">
              {liveCaption && <span className="lab-live-dot" aria-hidden="true" />}
              {currentStationObj.title_kk}
            </div>
            {!compactHud && <div className="lab-hud-caption-text">{shownCaption || currentStationObj.desc_kk}</div>}
          </div>

          {compactHud && (
            <button
              type="button"
              className="station-pill is-active"
              style={{ padding: "7px 14px", fontSize: "0.8rem" }}
              onClick={() => onSelectStation && onSelectStation("Station_FumeHood")}
            >
              Зертханаға кіру →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Құралдар шкафының тізімі ---------------- */
function StoragePanel({ deployed, moving, chemist, onMove, onClose }) {
  const set = new Set(deployed);
  const inCab = LAB_TOOLS.filter((t) => !set.has(t.id)).length;
  return (
    <div className="storage-panel" role="dialog" aria-label="Құралдар шкафы">
      <div className="storage-head">
        <strong>Құралдар шкафы</strong>
        <span>{inCab} құрал шкафта</span>
        <button type="button" className="storage-close" onClick={onClose} aria-label="Жабу">
          ×
        </button>
      </div>
      <p className="storage-hint">
        {chemist ? "«Шығару» басылса — зертханашы құралды алып, жұмыс орнына апарып қояды." : "«Шығару» басылса — құрал жұмыс орнындағы өз орнына қойылады."}
      </p>
      <div className="storage-grid">
        {LAB_TOOLS.map((t) => {
          const out = set.has(t.id);
          const busy = moving === t.id;
          return (
            <div key={t.id} className={`storage-item ${out ? "is-out" : ""}`}>
              <img src={t.thumb} alt="" loading="lazy" width="480" height="360" />
              <span className="storage-title">{t.title_kk}</span>
              <button type="button" disabled={Boolean(moving)} onClick={() => onMove(t.id, !out)}>
                {busy ? "Тасылуда…" : out ? "Шкафқа қайтару" : "Шығару"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Зертханашы басқаруы ---------------- */

const STATION_ACTIONS = {
  Station_FumeHood: [{ kind: "pour", label: "Колбадан құю (реакция)", needFlask: true }],
  Station_Titration: [{ kind: "drip", label: "Бюреткадан 1 мл тамызу" }],
  Station_FlameBunsen: [{ kind: "burner", label: "Жанарғыны жағу / сөндіру" }],
  Station_Electrochem: [
    { kind: "wires", label: "Сымдарды жалғау / ажырату" },
    { kind: "bridge", label: "Тұз көпірін қою / алу" },
  ],
  Station_Analytical: [{ kind: "weigh", label: "Таразыда өлшеу" }],
  Station_Instruments: [{ kind: "study", label: "Аспаптарды зерттеу" }],
  Station_Analysis: [{ kind: "study", label: "Аспаптарды зерттеу" }],
  Station_PeriodicTable: [{ kind: "study", label: "Кестені оқу" }],
};

function ChemistControls({ ui, live, onAction }) {
  const padRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const setMove = (x, y) => {
    const C = live.current?.chemist;
    if (C) C.move.set(x, y);
  };
  const handle = (e) => {
    const r = padRef.current.getBoundingClientRect();
    const R = r.width / 2;
    let x = (e.clientX - (r.left + R)) / R;
    let y = -(e.clientY - (r.top + R)) / R;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    setKnob({ x, y, active: true });
    setMove(x, y);
  };
  const end = () => {
    setKnob({ x: 0, y: 0, active: false });
    setMove(0, 0);
  };
  if (ui.status === "loading" || ui.status === "off") {
    return <div className="chemist-loading">{ui.status === "loading" ? "Зертханашы жүктелуде…" : ""}</div>;
  }
  if (ui.status === "error") return <div className="chemist-loading">Зертханашы моделі жүктелмеді</div>;
  const extra = (STATION_ACTIONS[ui.near] || []).filter((a) => !a.needFlask || ui.holding);
  return (
    <>
      <div
        ref={padRef}
        className={`chemist-joystick ${knob.active ? "is-active" : ""}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          handle(e);
        }}
        onPointerMove={(e) => knob.active && handle(e)}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Джойстик: зертханашыны жүргізу"
        role="application"
      >
        <span className="chemist-knob" style={{ transform: `translate(${knob.x * 34}px, ${-knob.y * 34}px)` }} />
      </div>
      <div className="chemist-actions" role="toolbar" aria-label="Зертханашы әрекеттері">
        <button type="button" disabled={ui.busy} onClick={() => onAction("grab")}>
          {ui.holding ? "🧪 Колбаны қою" : "✋ Колбаны алу"}
        </button>
        {ui.holding && (
          <button type="button" disabled={ui.busy} onClick={() => onAction("inspect")}>
            👁 Менискті тексеру
          </button>
        )}
        {extra.map((a) => (
          <button key={a.kind} type="button" className="is-primary" disabled={ui.busy} onClick={() => onAction(a.kind)}>
            {a.label}
          </button>
        ))}
        {!ui.near && <span className="chemist-tip">Жұмыс орнына барыңыз — әрекеттер пайда болады</span>}
      </div>
    </>
  );
}

/* ---------------- Көмекші анимациялар ---------------- */

function startPrecipitate(L, colorHex) {
  const pg = L.precipitateGroup;
  pg.visible = true;
  if (colorHex) L.pMat.color.set(colorHex);
  pg.children.forEach((p) => {
    p.userData.restY = p.userData.restY ?? p.position.y;
    p.userData.fallStart = L.time;
    p.userData.cloudFrac = 0.25 + Math.random() * 0.75;
  });
}

/* Құю уақыт сызбасы: құю (әр реактив) → араластыру → нәтиже (тұнба түседі, газ бөлінеді) */
function updatePour(L, dt) {
  const P = L.pour;
  if (!P) {
    L.stream.visible = false;
    return;
  }
  P.t += dt;
  if (P.idx === -1 || P.t >= P.phase.dur) {
    if (P.phase?.type === "pour") {
      P.poured.push(P.phase.color);
      const tb = P.phase.tube != null ? L.tubes[P.phase.tube] : null;
      if (tb) L.returning.push({ tube: tb, t: 0, fromPos: tb.pivot.position.clone(), fromRot: tb.pivot.rotation.z });
    }
    P.idx += 1;
    P.t = 0;
    if (P.idx >= P.phases.length) {
      finishPour(L);
      return;
    }
    P.phase = P.phases[P.idx];
    L.setCaption(P.phase.label || "");
    if (P.phase.type === "result") {
      const f = P.final;
      if (f.precipitate?.present) startPrecipitate(L, f.precipitate.color_hex);
      P.gasOn = Boolean(f.gas?.present);
      if (f.gas?.color_hex) L.bMat.color.set(f.gas.color_hex).lerp(WHITE, 0.75);
    }
  }

  const ph = P.phase;
  const k = Math.min(1, dt * 3.5);
  const a = L.anchors;
  const tube = ph.tube != null ? L.tubes[ph.tube] : null;
  const prog = Math.min(1, P.t / ph.dur);
  const ease = prog * prog * (3 - 2 * prog);
  // сынауықтың колба үстіндегі орны: еңкейгенде аузы дәл колбаның ортасына келеді
  const hover =
    tube && a.reactionCenter
      ? new THREE.Vector3(a.reactionCenter.x + TUBE_MOUTH * Math.sin(POUR_TILT), (a.flaskTop || 1.25) + 0.085, a.reactionCenter.z)
      : null;

  if (ph.type === "fetch" && tube && hover) {
    // доғамен көтеріп апару
    tube.pivot.position.lerpVectors(tube.home, hover, ease);
    tube.pivot.position.y += Math.sin(Math.PI * prog) * 0.12;
    tube.pivot.rotation.z = 0;
    L.stream.visible = false;
    return;
  }
  if (ph.type === "tilt" && tube && hover) {
    tube.pivot.position.copy(hover);
    tube.pivot.rotation.z = POUR_TILT * ease;
    L.stream.visible = false;
    return;
  }

  if (ph.type === "pour" && ph.solid) {
    if (tube && hover) {
      tube.pivot.position.copy(hover);
      tube.pivot.rotation.z = POUR_TILT + Math.sin(P.t * 14) * 0.06; // сілкіп түсіру
      L.tubeFill[ph.tube] = Math.max(0.06, 1 - prog);
    }
    L.stream.visible = false;
    L.chunkTimer -= dt;
    if (L.chunkTimer <= 0 && prog < 0.85 && a.reactionCenter) {
      const from = tube ? tube.pivot.localToWorld(new THREE.Vector3(0, TUBE_MOUTH, 0)) : a.reactionCenter.clone().setY((a.flaskTop || 1.25) + 0.1);
      spawnChunk(L, from, ph.color, ph.solid, ph.floats);
    }
    // қатты заттың көлемі аз — деңгей сәл ғана көтеріледі
    L.cur.reactionLevel += (P.startLevel + P.levelStep * (P.poured.length - P.pouredOffset) - L.cur.reactionLevel) * k;
  } else if (ph.type === "pour") {
    if (tube && hover) {
      tube.pivot.position.copy(hover);
      tube.pivot.rotation.z = POUR_TILT + Math.sin(P.t * 9) * 0.03; // қол дірілі
      L.tubeFill[ph.tube] = Math.max(0.06, 1 - prog);
    }
    const levelGoal = P.startLevel + P.levelStep * (P.poured.length - P.pouredOffset + Math.min(1, P.t / ph.dur));
    L.cur.reactionLevel += (levelGoal - L.cur.reactionLevel) * k;
    L.colors.reaction.lerp(blendColors([...P.poured, ph.color]), k * 0.8);
    // ағын: колбаның үстінен сұйықтық бетіне дейін
    if (a.reactionCenter) {
      const surface = a.reactionBottom + (a.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel);
      let top = (a.flaskTop || surface + 0.2) + 0.16;
      let sx = a.reactionCenter.x;
      let sz = a.reactionCenter.z;
      if (tube) {
        const mouth = tube.pivot.localToWorld(new THREE.Vector3(0, TUBE_MOUTH, 0));
        top = mouth.y;
        sx = mouth.x;
        sz = mouth.z;
      }
      const fade = Math.min(1, P.t / 0.15) * Math.min(1, Math.max(0, ph.dur - P.t) / 0.15);
      const cm = P.final.fromChemist ? chemistFlaskMouth(L.chemist) : null;
      L.stream.visible = fade > 0.05;
      if (cm) {
        // зертханашы колбасынан — қиғаш ағын
        const to = new THREE.Vector3(a.reactionCenter.x, surface, a.reactionCenter.z);
        const dir = to.clone().sub(cm);
        const len = Math.max(0.01, dir.length());
        L.stream.position.copy(cm).addScaledVector(dir, 0.5);
        L.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        L.stream.scale.set(Math.max(0.05, fade), len, Math.max(0.05, fade));
      } else {
        L.stream.quaternion.identity();
        L.stream.scale.set(Math.max(0.05, fade), Math.max(0.01, top - surface), Math.max(0.05, fade));
        L.stream.position.set(sx, (top + surface) / 2, sz);
      }
      L.streamMat.color.set(ph.color || "#e0f2fe");
    }
  } else {
    L.stream.visible = false;
    if (ph.type === "mix") {
      const liq = L.meshes[M.reactionLiquid];
      if (liq) liq.rotation.y += dt * 4; // араластыру
    }
    if (P.final.finalColor) L.colors.reaction.lerp(tmpColor.set(P.final.finalColor), k * (ph.type === "mix" ? 0.7 : 1));
  }
}

/* Бір қатты бөлшекті сынауық аузынан колбаға түсіру */
function spawnChunk(L, from, color, solid, floats) {
  const c = L.chunks.find((x) => x.userData.mode === "off");
  L.chunkTimer = solid === "metal" ? 0.16 : 0.06;
  if (!c) return;
  c.position.copy(from);
  c.visible = true;
  c.material.color.set(color || "#94a3b8");
  c.material.metalness = solid === "metal" ? 0.75 : 0.05;
  c.material.roughness = solid === "metal" ? 0.3 : 0.9;
  const sz = solid === "metal" ? 0.8 + Math.random() * 0.6 : 0.35 + Math.random() * 0.25;
  c.scale.setScalar(sz);
  c.userData = {
    mode: "fall",
    vx: (Math.random() - 0.5) * 0.06,
    vy: 0,
    vz: (Math.random() - 0.5) * 0.06,
    size: sz,
    floats: Boolean(floats),
    spin: Math.random() * 6,
    restR: Math.sqrt(Math.random()) * 0.045,
    restA: Math.random() * Math.PI * 2,
  };
}

/* Қолмен жұмыс: ұсталған сынауық саусақтың артынан жүреді; колбаның үстіне келсе — еңкейіп құяды.
 * Колбаны ұстап оңға-солға тез жылжытса — шайқалады (ерітінді айналады, тұнба қайта лайланады). */
function updateManual(L, dt, T) {
  const a = L.anchors;
  const D = L.drag;
  L.shake = Math.max(0, L.shake - dt * 0.6);
  let caption = "";

  // Колба: ұстағанда сәл жылжиды, жібергенде орнына серіппедей оралады
  if (!D || D.type !== "flask") L.flaskOffset.multiplyScalar(Math.exp(-dt * 8));
  const off = L.flaskOffset;
  [M.reactionFlask, M.reactionLiquid].forEach((name) => {
    const m = L.meshes[name];
    const b = L.base[name];
    if (m && b) {
      m.position.x = b.pos.x + off.x;
      m.position.z = b.pos.z + off.z;
    }
  });
  if (a.pgBase) {
    L.precipitateGroup.position.set(a.pgBase.x + off.x, a.pgBase.y, a.pgBase.z + off.z);
    L.bubbleGroup.position.set(a.bgBase.x + off.x, a.bgBase.y, a.bgBase.z + off.z);
  }
  const liq = L.meshes[M.reactionLiquid];
  if (liq && L.shake > 0.05) liq.rotation.y += dt * L.shake * 14; // ерітінді құйындап айналады
  if (L.shake > 0.7 && L.precipitateGroup.visible && L.time - L.lastResuspend > 1.5) {
    // қатты шайқағанда тұнба қайта көтеріліп, біртіндеп шөгеді
    startPrecipitate(L, null);
    L.lastResuspend = L.time;
  }
  if (D?.type === "flask") caption = L.shake > 0.3 ? "Колба шайқалуда — ерітінді араласып, реакция тездейді" : "Колбаны оңға-солға тез жылжытып шайқаңыз";

  if (D?.type === "tube" && a.reactionCenter) {
    const tb = D.tube;
    const i = D.i;
    const pourPos = new THREE.Vector3(a.reactionCenter.x + TUBE_MOUTH * Math.sin(POUR_TILT), (a.flaskTop || 1.25) + 0.085, a.reactionCenter.z);
    // саусақ (сынауық аузы) колбаның аузына жақын болса құяды
    const mouthX = D.target.x - TUBE_MOUTH * Math.sin(POUR_TILT);
    const dz = D.target.z - a.reactionCenter.z;
    // колбаның үстінде немесе оның суретінің үстінде (түбінен жоғары) — құяды
    const above = D.target.y > (a.reactionBottom || 1.02) + 0.02;
    const near = above && Math.min(Math.hypot(mouthX - a.reactionCenter.x, dz), Math.hypot(D.target.x - a.reactionCenter.x, dz)) < 0.12;
    // колбаға жақын келгенде сынауық өзі колбаның аузына «тартылады»
    const goal = near ? pourPos : D.target;
    tb.pivot.position.lerp(goal, Math.min(1, dt * 14));
    const tiltGoal = near ? POUR_TILT : 0.12;
    tb.pivot.rotation.z += (tiltGoal - tb.pivot.rotation.z) * Math.min(1, dt * 6);
    const info = (T.tubeInfo || [])[i] || {};
    const pouring = near && tb.pivot.rotation.z > POUR_TILT * 0.85 && L.tubeFill[i] > 0.06;
    if (pouring) {
      if (!D.notified) {
        D.notified = true;
        L.manualRef.current.onManualPour?.(i);
      }
      L.tubeFill[i] = Math.max(0.05, L.tubeFill[i] - dt * (info.solid ? 0.45 : 0.32));
      const mouth = tb.pivot.localToWorld(new THREE.Vector3(0, TUBE_MOUTH, 0));
      if (info.solid) {
        L.stream.visible = false;
        L.chunkTimer -= dt;
        if (L.chunkTimer <= 0) spawnChunk(L, mouth, info.color, info.solid, info.floats);
        L.cur.reactionLevel = Math.min(0.95, L.cur.reactionLevel + dt * 0.015);
      } else {
        L.cur.reactionLevel = Math.min(0.95, L.cur.reactionLevel + dt * 0.2);
        const surface = a.reactionBottom + (a.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel);
        L.stream.visible = true;
        L.stream.scale.set(1, Math.max(0.01, mouth.y - surface), 1);
        L.stream.position.set(mouth.x, (mouth.y + surface) / 2, mouth.z);
        L.streamMat.color.set(info.color || "#e0f2fe");
        // құйылып жатқан ерітінді колбадағы түске бірден араласа бастайды
        L.colors.reaction.lerp(tmpColor.set(info.color || "#e0f2fe"), Math.min(1, dt * (L.cur.reactionLevel < 0.15 ? 6 : 0.8)));
      }
      caption = `${info.formula || "Реактив"} ${info.solid ? "колбаға салынуда…" : "колбаға құйылуда…"}`;
    } else {
      L.stream.visible = false;
      caption = L.tubeFill[i] <= 0.06 ? "Сынауық бос — жіберіңіз, ол орнына оралады" : "Сынауықты колбаның үстіне апарыңыз — сонда еңкейіп құяды";
    }
  } else if (!L.pour && L.manualRef.current.manualMode) {
    L.stream.visible = false;
  }

  if (caption !== L.manualCaption) {
    L.manualCaption = caption;
    if (!L.pour) L.setCaption(caption);
  }
}

/* Құюды аяқтау: соңғы күйді бекітіп, ата-компонентке хабарлау */
function finishPour(L) {
  const P = L.pour;
  if (!P) return;
  const f = P.final;
  L.pour = null;
  L.lastFinal = f;
  L.stream.visible = false;
  L.setCaption("");
  resetTubes(L);
  if (f.finalColor) L.colors.reaction.set(f.finalColor);
  if (!f.keepContents) L.cur.reactionLevel = 0.75;
  if (f.precipitate?.present && !L.precipitateGroup.visible) startPrecipitate(L, f.precipitate.color_hex);
  L.onPourDone();
}

/* Қатты бөлшектер: құлайды → түбінде жатады (Na/K — бетте жүзіп айналады); газ бөлінсе — біртіндеп ериді */
function updateChunks(L, dt) {
  const a = L.anchors;
  if (!a.reactionCenter) return;
  const surfaceY = a.reactionBottom + (a.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel);
  const dissolving = Boolean(L.pour?.gasOn) || (!L.pour && targetGasOn(L));
  for (const c of L.chunks) {
    const u = c.userData;
    if (u.mode === "off") continue;
    c.rotation.x += dt * u.spin;
    c.rotation.y += dt * u.spin * 0.7;
    if (u.mode === "fall") {
      u.vy -= 3.0 * dt;
      // сұйықтыққа кірген соң баяулайды
      if (c.position.y < surfaceY) u.vy *= Math.pow(0.02, dt);
      c.position.x += u.vx * dt;
      c.position.y += u.vy * dt;
      c.position.z += u.vz * dt;
      const floor = u.floats ? surfaceY : a.reactionBottom + 0.006;
      if (c.position.y <= floor) {
        c.position.y = floor;
        u.mode = u.floats ? "float" : "rest";
        if (!u.floats) {
          c.position.x = a.reactionCenter.x + Math.cos(u.restA) * u.restR;
          c.position.z = a.reactionCenter.z + Math.sin(u.restA) * u.restR;
        }
      }
    } else if (u.mode === "float") {
      // натрий/калий су бетінде ысылдап, айналып жүгіреді
      u.restA += dt * 3.2;
      c.position.set(a.reactionCenter.x + Math.cos(u.restA) * 0.035, surfaceY, a.reactionCenter.z + Math.sin(u.restA * 1.3) * 0.035);
    }
    if (dissolving && u.mode !== "fall") {
      u.size = Math.max(0, u.size - dt * 0.12);
      c.scale.setScalar(u.size);
      if (u.size <= 0.02) {
        c.visible = false;
        u.mode = "off";
      }
    }
  }
}

function targetGasOn(L) {
  return Boolean(L.lastFinal?.gas?.present);
}

/* Сынауықтарды бірден орнына қою */
function resetTubes(L) {
  L.returning = [];
  L.tubes.forEach((tb) => {
    if (!tb) return;
    tb.pivot.position.copy(tb.home);
    tb.pivot.rotation.z = 0;
  });
}

/* Құйылған сынауық доғамен сөреге қайтады (келесі реактив осы кезде алынады) */
function updateReturningTubes(L, dt) {
  if (!L.returning.length) return;
  L.returning = L.returning.filter((r) => {
    r.t += dt;
    const p = Math.min(1, r.t / 1.0);
    const e = p * p * (3 - 2 * p);
    r.tube.pivot.position.lerpVectors(r.fromPos, r.tube.home, e);
    r.tube.pivot.position.y += Math.sin(Math.PI * p) * 0.09;
    r.tube.pivot.rotation.z = r.fromRot * (1 - Math.min(1, p * 1.8));
    return p < 1;
  });
}

/* Бу мен газ түтіні: қыздырғанда ақ бу, түсті газ бөлінсе — сол түсті түтін */
function updatePlume(L, dt, T) {
  const a = L.anchors;
  if (!a.reactionCenter) return;
  const gasInfo = L.pour ? (L.pour.gasOn ? L.pour.final.gas : null) : T.gas?.present ? T.gas : null;
  const gasHex = gasInfo?.color_hex;
  // түсті газ ғана түтін болып көрінеді (NO₂, Cl₂); өте ашық түстер (H₂, O₂, CO₂) — түссіз газ
  const hsl = gasHex ? new THREE.Color(gasHex).getHSL({ h: 0, s: 0, l: 0 }) : null;
  const coloredGas = Boolean(hsl && hsl.s > 0.25 && hsl.l < 0.85);
  const hot = L.cur.heat > 60;
  // газ түтігі жалғанған болса, түсті газ ауаға емес — стақанға барады
  const emit = (coloredGas && !L.conn?.gasConnected) || hot;
  const color = coloredGas ? gasHex : "#f8fafc";
  const baseOpacity = coloredGas ? 0.5 : 0.22;
  const surfaceY = a.reactionBottom + (a.reactionHeight || 0.09) * levelScale(L.cur.reactionLevel);

  L.plumeTimer -= dt;
  if (emit && L.plumeTimer <= 0) {
    const m = L.plume.find((x) => !x.visible);
    if (m) {
      m.visible = true;
      m.userData.life = 0;
      m.position.set(a.reactionCenter.x + (Math.random() - 0.5) * 0.03, surfaceY + 0.01, a.reactionCenter.z + (Math.random() - 0.5) * 0.03);
      m.material.color.set(color);
      m.userData.baseOpacity = baseOpacity;
    }
    L.plumeTimer = coloredGas ? 0.08 : 0.16;
  }
  for (const m of L.plume) {
    if (!m.visible) continue;
    const u = m.userData;
    u.life += dt;
    const p = u.life / u.maxLife;
    if (p >= 1) {
      m.visible = false;
      continue;
    }
    m.position.y += dt * 0.11;
    m.position.x += u.vx * dt;
    m.position.z += u.vz * dt;
    m.scale.setScalar(0.6 + p * 2.6);
    m.material.opacity = u.baseOpacity * Math.sin(Math.PI * p);
  }
}

/* Бюретка тамшылары: шүмектен колбаға дейін еркін құлайды */
function updateDrops(L, dt) {
  const a = L.anchors;
  if (!a.buretteTip) return;
  L.dropTimer -= dt;
  if (L.pendingDrops > 0 && L.dropTimer <= 0) {
    const d = L.drops.find((x) => !x.visible);
    if (d) {
      d.visible = true;
      d.position.copy(a.buretteTip);
      d.userData.vy = 0;
      L.pendingDrops -= 1;
      L.dropTimer = 0.14;
    }
  }
  const floor = a.titrationSurface ?? a.buretteTip.y - 0.12;
  for (const d of L.drops) {
    if (!d.visible) continue;
    d.userData.vy -= 3.2 * dt;
    d.position.y += d.userData.vy * dt;
    if (d.position.y <= floor) d.visible = false;
  }
}
