import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import * as CANNON from "cannon-es";
import gsap from "gsap";
import {
  Atom,
  Droplets,
  Flame,
  FlaskConical,
  Layers,
  Microscope,
  Minus,
  Package,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  TestTubes,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createSafeRenderer } from "./safeRenderer.js";
import {
  createBorosilicateMaterial,
  createRealisticFlameTexture,
  createSoftPuffTexture,
  createStudioSoftboxEnv,
  upgradeGlbGlassMaterials,
} from "./borosilicateGlass.js";
import {
  buildCurvedGlassShard,
  buildJaggedBrokenBeakerCrown,
  buildOverheadStopcockDispenser,
  buildPhotorealAlcoholLamp,
  buildPhotorealBeaker,
  buildPhotorealDropper,
  buildPhotorealEvaporatingDish,
  buildPhotorealFuelCell3D,
  buildPhotorealMatchbox,
  buildPhotorealRetortStand,
  buildPhotorealStopperedBottle,
} from "./nobookGlassware3D.js";
import {
  attachLiveMechanics,
  triggerApparatusClick,
  updateApparatusMechanics,
} from "./liveApparatusMechanics.js";
import { APPARATUS_CATALOG } from "../../data/lab/apparatusCatalog.js";
import { APPARATUS_LIST } from "../../data/lab/apparatusExperiments.js";
import { createApparatusRunner } from "./apparatusRunner.js";
import ApparatusExperimentsPanel from "../lab/ApparatusExperimentsPanel.jsx";
import {
  BEAKER_CATEGORIES,
  BEAKER_CHEMICAL_MAP,
  BEAKER_CHEMICALS,
  BEAKER_REACTIONS_RULES,
  PRODUCT_LABELS,
  computeBeakerPHAndColor,
} from "../../data/lab/beakerReactorEngine.js";
import { playLabSound } from "../../engines/labSoundEffects.js";

const READY_EXPERIMENTS = [
  {
    id: "exp_boil_sublimation",
    title: "Штативте қыздыру & Қайнау",
    eq: "H₂O(с) —(Δ)→ H₂O(бу)↑",
    reagents: ["H2O", "CuSO4", "NaOH"],
    initialMol: { H2O: 8.5, CuSO4: 0.12 },
    beakerOnStand: true,
    lampLit: true,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_fuel_cell",
    title: "H₂–O₂ Қышқылдық отын элементі",
    eq: "2H₂ + O₂ → 2H₂O · E° = +1.23 В",
    reagents: ["H2SO4_conc", "H2O"],
    initialMol: { H2O: 8.0 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: "fuel_cell",
  },
  {
    id: "exp_thermite",
    title: "Термит реакциясы (2500 °C)",
    eq: "2Al + Fe₂O₃ → Al₂O₃ + 2Fe",
    reagents: ["Fe", "Cu", "S"],
    initialMol: { H2O: 0.0 },
    beakerOnStand: true,
    lampLit: true,
    extraGlb: null,
    custom3d: "thermite",
  },
  {
    id: "exp_golden_rain",
    title: "«Алтын жаңбыр» (PbI₂↓)",
    eq: "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃",
    reagents: ["PbNO3_2", "KI", "H2O"],
    initialMol: { H2O: 6.5, PbNO3_2: 0.09 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_na_blast",
    title: "Натрий + Су (3D Жарылыс)",
    eq: "2Na + 2H₂O → 2NaOH + H₂↑",
    reagents: ["Na", "K", "ind_phen", "H2O"],
    initialMol: { H2O: 8.0, ind_phen: 0.008 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_litmus_dropper",
    title: "Тамшуырмен pH Индикаторлар",
    eq: "H⁺ / OH⁻ + Фенолфталеин · Лакмус",
    reagents: ["ind_litmus", "ind_phen", "NaOH", "HCl"],
    initialMol: { H2O: 7.0, NaOH: 0.15 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_fe_blood",
    title: "Fe³⁺ + KSCN (Қан-қызыл кешен)",
    eq: "FeCl₃ + 3KSCN ⇄ [Fe(SCN)₃] + 3KCl",
    reagents: ["FeCl3", "KSCN", "NaOH"],
    initialMol: { H2O: 6.5, FeCl3: 0.08 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_cu_hno3",
    title: "Мыс + HNO₃ (Қоңыр NO₂↑ буы)",
    eq: "Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O",
    reagents: ["Cu", "HNO3", "H2O"],
    initialMol: { H2O: 4.5, HNO3: 0.85 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: null,
    custom3d: null,
  },
  {
    id: "exp_hoffmann",
    title: "Гофман су электролизері (2:1)",
    eq: "2H₂O → 2H₂↑ + O₂↑",
    reagents: ["H2O", "H2SO4_conc"],
    initialMol: { H2O: 6.5 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: "hoffmann_voltameter",
    custom3d: null,
  },
  {
    id: "exp_kipps",
    title: "Кипп газ өндіру аппараты",
    eq: "Zn + 2HCl → ZnCl₂ + H₂↑",
    reagents: ["Zn", "HCl", "CaCO3_s"],
    initialMol: { H2O: 6.0 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: "kipps_apparatus",
    custom3d: null,
  },
  {
    id: "exp_daniell",
    title: "Даниэль гальваникалық элементі",
    eq: "Zn⁰ + Cu²⁺ → Zn²⁺ + Cu⁰ (+1.10 В)",
    reagents: ["CuSO4", "Zn", "Fe"],
    initialMol: { H2O: 6.5, CuSO4: 0.2 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: "daniell_cell",
    custom3d: null,
  },
  {
    id: "exp_sep_funnel",
    title: "Бөлгіш воронкамен экстракция",
    eq: "I₂(сулы) → I₂(CCl₄)",
    reagents: ["KI", "H2O2", "HCl"],
    initialMol: { H2O: 6.0 },
    beakerOnStand: false,
    lampLit: false,
    extraGlb: "separatory_funnel_500ml",
    custom3d: null,
  },
];

function makeStudioWallTexture(mode = "nobook") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (mode === "beaker") {
    const g = ctx.createRadialGradient(256, 220, 30, 256, 256, 360);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.62, "#f1f5f9");
    g.addColorStop(1, "#d8e0ea");
    ctx.fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(240, 210, 40, 256, 256, 360);
    g.addColorStop(0, "#464f5e");
    g.addColorStop(0.62, "#323946");
    g.addColorStop(1, "#212630");
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function frameTrial(S) {
  const bounds = new THREE.Box3().setFromObject(S.extraGlbGroup);
  if (bounds.isEmpty()) return;
  const c = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const half = Math.tan(S.camera.fov * Math.PI / 360);
  const distance = Math.max(size.x / S.camera.aspect, size.y + 0.19 * size.z) * 0.64 / half + size.z * 0.42;
  S.camera.position.set(c.x + distance * 0.09, c.y + distance * 0.18, c.z + distance);
  S.controls.target.copy(c);
  S.controls.update();
}

export default function InteractiveWorkbench3D({
  onSwitchToFullRoom,
  focusTrial,
  presetId,
  initialStudioMode = "nobook",
}) {
  const mountRef = useRef(null);
  const SRef = useRef(null);
  const holdTimerRef = useRef(null);

  // "nobook" = Dark-Slate Modular 3D Bench | "beaker" = White Mirrored Infinity Reactor
  const [studioMode, setStudioMode] = useState(initialStudioMode === "beaker" ? "beaker" : "nobook");
  const [beakerHudTab, setBeakerHudTab] = useState("contents");
  const [beakerCat, setBeakerCat] = useState("neutrals");
  const [doseScale, setDoseScale] = useState(1.0);
  const [heaterSliderC, setHeaterSliderC] = useState(22);

  const [drawerOpen, setDrawerOpen] = useState(() => !focusTrial && !presetId && window.innerWidth >= 1100);
  const [railTab, setRailTab] = useState("vessels"); // "vessels" | "solids" | "liquids" | "presets"
  const [search, setSearch] = useState("");
  const [showMicroIons, setShowMicroIons] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeExpId, setActiveExpId] = useState(presetId || "exp_boil_sublimation");
  const [custom3dMode, setCustom3dMode] = useState(null); // null | "fuel_cell" | "thermite"
  const [fuelCellMode, setFuelCellMode] = useState("generating"); // "reacting" | "generating" | "equilibrium"
  const [fuelCellPaused, setFuelCellPaused] = useState(false);
  const [pourBadge, setPourBadge] = useState("");
  const [toast, setToast] = useState("");
  // «Аспаптар»: 13 аспаптың дайын тәжірибелері (3D Зал-дағыдай)
  const [appxOpen, setAppxOpen] = useState(Boolean(focusTrial));
  const [appxId, setAppxId] = useState(focusTrial?.apparatus || "kipp");
  const [appxExpId, setAppxExpId] = useState(focusTrial?.id || "");
  const [loadingModel, setLoadingModel] = useState(Boolean(focusTrial));
  const [appxSnap, setAppxSnap] = useState(null);

  const [hud, setHud] = useState({
    tempC: 76.4,
    ph: 5.2,
    volMl: 155,
    shattered: false,
    blastReason: "",
    species: [
      { id: "H2O", symbol: "H₂O", name_kk: "Су", mol: 8.5, solubility: "Еріткіш" },
      { id: "CuSO4", symbol: "CuSO₄", name_kk: "Мыс(II) сульфаты", mol: 0.12, solubility: "Еріген" },
    ],
    reactions: [],
  });

  const showToast = useCallback((msg) => {
    if (msg) setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const liveFlags = useRef({
    studioMode,
    showMicroIons,
    muted,
    heaterSliderC,
    custom3dMode,
    fuelCellMode,
    fuelCellPaused,
  });
  useEffect(() => {
    liveFlags.current = {
      studioMode,
      showMicroIons,
      muted,
      heaterSliderC,
      custom3dMode,
      fuelCellMode,
      fuelCellPaused,
    };
  }, [studioMode, showMicroIons, muted, heaterSliderC, custom3dMode, fuelCellMode, fuelCellPaused]);

  /* ---------------- Initialize Photorealistic Three.js + Reflector + cannon-es Scene ---------------- */
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 1080;
    const height = container.clientHeight || 680;

    const renderer = createSafeRenderer(container, { antialias: true, powerPreference: "high-performance" });
    if (!renderer) return undefined;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const darkWallTex = makeStudioWallTexture("nobook");
    const lightWallTex = makeStudioWallTexture("beaker");
    const darkEnv = createStudioSoftboxEnv(renderer, "dark");
    const lightEnv = createStudioSoftboxEnv(renderer, "light");
    scene.background = darkWallTex;
    scene.environment = darkEnv;

    // Eye-level Telephoto Camera (exact NOBOOK & BEAKER studio perspective — ZERO top-down distortion!)
    const camera = new THREE.PerspectiveCamera(25, width / height, 0.04, 18);
    camera.position.set(0.045, 0.205, 1.18);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.045, 0.16, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.45;
    controls.maxDistance = 2.1;
    controls.maxPolarAngle = Math.PI * 0.505;
    controls.minPolarAngle = Math.PI * 0.30;

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.25);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
    keyLight.position.set(0.65, 1.35, 1.1);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const leftRim = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    leftRim.position.set(-0.95, 0.7, 0.65);
    scene.add(leftRim);

    const flameLight = new THREE.PointLight(0xff9429, 0, 0.75);
    scene.add(flameLight);

    // Real-time Glossy Floor Mirror Reflector (placed 1 mm beneath semi-translucent benchtop for subtle 24% studio reflection!)
    const reflectorGeo = new THREE.PlaneGeometry(2.8, 0.92);
    const mirrorFloor = new Reflector(reflectorGeo, {
      clipBias: 0.003,
      textureWidth: Math.round(width * 0.75),
      textureHeight: Math.round(height * 0.75),
      color: 0xcbd5e1,
    });
    mirrorFloor.rotation.x = -Math.PI / 2;
    mirrorFloor.position.set(0, -0.0008, -0.12);
    mirrorFloor.renderOrder = 0;
    scene.add(mirrorFloor);

    // Semi-translucent Studio Countertop Plane OVER the Reflector (78% slate / 74% white + 22-26% real mirror reflection!)
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x2c3340,
      roughness: 0.52,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const benchTop = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.92), benchMat);
    benchTop.rotation.x = -Math.PI / 2;
    benchTop.position.set(0, 0.0002, -0.12);
    benchTop.renderOrder = 1;
    benchTop.receiveShadow = true;
    scene.add(benchTop);

    // Sleek Front Metallic Bevel Trim Lip + Dark Slate Counter Apron (exact NOBOOK bench front in v3_06s!)
    const frontLipGroup = new THREE.Group();
    const frontLipMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.75,
      roughness: 0.25,
    });
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.008, 0.014), frontLipMat);
    frontLip.position.set(0, -0.002, 0.34);
    const frontApron = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.48, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1e242f, roughness: 0.75 })
    );
    frontApron.position.set(0, -0.244, 0.336);
    frontLipGroup.add(frontLip, frontApron);
    scene.add(frontLipGroup);

    // cannon-es 3D Rigid-Body Physics World
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
    const groundPhysMat = new CANNON.Material("bench");
    const glassPhysMat = new CANNON.Material("glass");
    world.addContactMaterial(
      new CANNON.ContactMaterial(groundPhysMat, glassPhysMat, {
        friction: 0.36,
        restitution: 0.42,
      })
    );
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: groundPhysMat,
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);

    // Shared Sprites & Groups
    const puffTex = createSoftPuffTexture();
    const defaultFlameTex = createRealisticFlameTexture(null);

    const nobookPropsGroup = new THREE.Group(); // Retort stand, alcohol lamp, matchbox, dropper, bottles
    const beakerModeGroup = new THREE.Group(); // Overhead blue-stopcock burette
    const extraGlbGroup = new THREE.Group();
    const dynamicShardsGroup = new THREE.Group();
    const ionsGroup = new THREE.Group();
    scene.add(nobookPropsGroup, beakerModeGroup, extraGlbGroup, dynamicShardsGroup, ionsGroup);

    // 3D Acidic H2–O2 Fuel Cell (hidden until preset selected)
    const fuelCell3D = buildPhotorealFuelCell3D(false);
    fuelCell3D.position.set(-0.02, 0, -0.02);
    fuelCell3D.scale.setScalar(1.15);
    fuelCell3D.visible = false;
    scene.add(fuelCell3D);

    // Porcelain Evaporating Dish for Thermite (sits on the wire gauze)
    const thermiteDish = buildPhotorealEvaporatingDish();
    thermiteDish.position.set(-0.145, 0.152, -0.02);
    thermiteDish.visible = false;
    scene.add(thermiteDish);

    // Holder for the standing jagged broken beaker after a blast
    const brokenHolder = new THREE.Group();
    scene.add(brokenHolder);

    // Build Photorealistic Modular Apparatus!
    const stand = buildPhotorealRetortStand();
    stand.position.set(-0.20, 0, -0.02);
    nobookPropsGroup.add(stand);

    const alcoholLamp = buildPhotorealAlcoholLamp(false, defaultFlameTex);
    alcoholLamp.position.set(-0.145, 0, -0.02); // Right under wire gauze!
    nobookPropsGroup.add(alcoholLamp);

    const { boxGroup: matchbox, stickGroup: matchstick, matchFlame } = buildPhotorealMatchbox(defaultFlameTex);
    matchbox.position.set(-0.265, 0, 0.11);
    const matchHome = new THREE.Vector3(-0.265, 0.024, 0.08);
    matchstick.position.copy(matchHome);
    nobookPropsGroup.add(matchbox, matchstick);

    const dropper = buildPhotorealDropper(false);
    const dropperHome = new THREE.Vector3(-0.035, 0.002, 0.07);
    dropper.position.copy(dropperHome);
    dropper.rotation.z = 0.22;
    nobookPropsGroup.add(dropper);

    const bottlesGroup = new THREE.Group();
    nobookPropsGroup.add(bottlesGroup);

    // Overhead Blue-Stopcock Burette for BEAKER Studio Mode (exact v4_06s.jpg!)
    const overheadBurette = buildOverheadStopcockDispenser(true);
    overheadBurette.position.set(0, 0.228, 0);
    beakerModeGroup.add(overheadBurette);
    beakerModeGroup.visible = false;

    // Main Crystal-Clear 350 mL Borosilicate Beaker (starts snapped on Retort Stand wire gauze like v3_06s!)
    let mainBeaker = buildPhotorealBeaker({ radius: 0.052, height: 0.135, maxMl: 350, lightBg: false });
    const standVesselPos = new THREE.Vector3(-0.145, 0.152, -0.02);
    const benchVesselPos = new THREE.Vector3(-0.04, 0, 0.01);
    const centerBeakerPos = new THREE.Vector3(0.0, 0, 0.0);
    mainBeaker.position.copy(standVesselPos);
    scene.add(mainBeaker);

    // Pouring Liquid Stream + Falling Droplets
    const streamMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.72,
      roughness: 0.04,
      ior: 1.33,
    });
    const streamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0024, 1, 16), streamMat);
    streamMesh.visible = false;
    scene.add(streamMesh);

    const droplets = [];
    const dropGeo = new THREE.SphereGeometry(0.0042, 14, 14);
    for (let i = 0; i < 8; i++) {
      const dm = new THREE.Mesh(dropGeo, streamMat.clone());
      dm.visible = false;
      dm.userData = { vy: 0 };
      scene.add(dm);
      droplets.push(dm);
    }

    // Precipitate Snow Crystals inside Beaker (`Алтын жаңбыр PbI2`, `Cu(OH)2`, `AgCl`)
    const precipGroup = new THREE.Group();
    precipGroup.visible = false;
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.15,
    });
    const pGeo = new THREE.OctahedronGeometry(0.0032, 0);
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      const r = Math.sqrt(Math.random()) * 0.044;
      const a = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(a) * r, 0.005 + Math.random() * 0.012, Math.sin(a) * r);
      m.userData = { restY: 0.005 + (i % 5) * 0.002, r, a, fallY: Math.random() * 0.07 };
      precipGroup.add(m);
    }
    scene.add(precipGroup);

    // Glistening Rising Gas/Boiling Bubbles inside Beaker
    const bubblesGroup = new THREE.Group();
    bubblesGroup.visible = false;
    const bMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1.0,
    });
    const bGeo = new THREE.SphereGeometry(0.0028, 10, 10);
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      const r = Math.sqrt(Math.random()) * 0.042;
      const a = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(a) * r, Math.random() * 0.08, Math.sin(a) * r);
      m.userData = { speed: 0.055 + Math.random() * 0.085, r, a };
      bubblesGroup.add(m);
    }
    scene.add(bubblesGroup);

    // Silky Volumetric Gaussian Steam / Colored Vapor Sprites (exact v3_06s steam!)
    const steamSprites = [];
    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puffTex,
          color: 0xf8fafc,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      sp.visible = false;
      sp.userData = { life: 0, maxLife: 1.8 + Math.random() * 0.9, vx: 0 };
      scene.add(sp);
      steamSprites.push(sp);
    }

    // Glowing Exothermic Sparks (for Na / K + H2O & Match strike!)
    const sparks = [];
    for (let i = 0; i < 28; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puffTex,
          color: 0xffb703,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sp.visible = false;
      sp.scale.setScalar(0.018);
      sp.userData = { life: 0, vx: 0, vy: 0, vz: 0 };
      scene.add(sp);
      sparks.push(sp);
    }

    // 3D Sub-Microscopic Ion Spheres
    const ionMeshes = [];
    const ionGeo = new THREE.SphereGeometry(0.0055, 14, 14);
    for (let i = 0; i < 18; i++) {
      const im = new THREE.Mesh(
        ionGeo,
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xf472b6,
          emissive: i % 2 === 0 ? 0x0284c7 : 0xdb2777,
          emissiveIntensity: 0.55,
          roughness: 0.15,
        })
      );
      im.userData = { phase: Math.random() * Math.PI * 2, r: 0.01 + Math.random() * 0.032 };
      ionsGroup.add(im);
      ionMeshes.push(im);
    }

    const S = {
      renderer,
      scene,
      camera,
      controls,
      darkWallTex,
      lightWallTex,
      darkEnv,
      lightEnv,
      benchMat,
      benchTop,
      frontLip: frontLipGroup,
      mirrorFloor,
      hemi,
      keyLight,
      flameLight,
      world,
      glassPhysMat,
      loader: new GLTFLoader(),
      glbCache: new Map(),

      nobookPropsGroup,
      beakerModeGroup,
      overheadBurette,
      stand,
      alcoholLamp,
      lampLit: true, // Lit right on launch like v3_06s so user immediately sees glowing flame + boiling steam!
      matchbox,
      matchstick,
      matchFlame,
      matchLit: false,
      matchHome,
      dropper,
      dropperHome,
      bottlesGroup,
      extraGlbGroup,
      extraMech: null,
      dynamicShardsGroup,
      fuelCell3D,
      thermiteDish,
      brokenHolder,
      thermiteHeat: 0,
      pourGrams: 0,
      pourLabel: "",
      pourLabelTtl: 0,
      fcNeedle: 0,

      mainBeaker,
      beakerPos: standVesselPos.clone(),
      standVesselPos,
      benchVesselPos,
      centerBeakerPos,

      streamMesh,
      streamMat,
      autoStreamTtl: 0,
      droplets,
      precipGroup,
      pMat,
      bubblesGroup,
      steamSprites,
      sparks,
      ionsGroup,
      ionMeshes,

      species: {
        H2O: { mol: 8.5, phase: "liquid", solubility: "Еріткіш" },
        CuSO4: { mol: 0.12, phase: "aqueous", solubility: "Еріген (көгілдір)" },
      },
      reactionsMap: {},
      tempC: 76.0,
      shattered: false,
      blastReason: "",
      rigidItems: [],
      pourSoundTimer: 0,
      fizzSoundTimer: 0,
      drag: null,
    };
    SRef.current = S;

    const spawnSparks = (origin, hex = "#ffb703", count = 10) => {
      let n = 0;
      for (const sp of S.sparks) {
        if (sp.visible) continue;
        sp.visible = true;
        sp.material.color.set(hex);
        sp.position.copy(origin);
        sp.userData.life = 0.35 + Math.random() * 0.35;
        sp.userData.vx = (Math.random() - 0.5) * 0.65;
        sp.userData.vy = 0.25 + Math.random() * 0.55;
        sp.userData.vz = (Math.random() - 0.5) * 0.65;
        if (++n >= count) break;
      }
    };
    S.spawnSparks = spawnSparks;

    const spawnBottles = (chemIds, lightBg = false) => {
      S.bottlesGroup.clear();
      chemIds.forEach((cid, idx) => {
        const chem = BEAKER_CHEMICAL_MAP[cid];
        if (!chem) return;
        const b = buildPhotorealStopperedBottle(chem, lightBg);
        const home = new THREE.Vector3(0.042 + (idx % 3) * 0.074, 0, 0.04 - Math.floor(idx / 3) * 0.105);
        b.position.copy(home);
        b.userData.home = home.clone();
        S.bottlesGroup.add(b);
      });
    };
    S.spawnBottles = spawnBottles;
    spawnBottles(READY_EXPERIMENTS[0].reagents, false);

    const dropSolidPellet3D = (chem, fromPos) => {
      const r = chem.skitters ? 0.008 : 0.0055;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 0),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(chem.color || "#cbd5e1"),
          metalness: chem.cat === "neutrals" && chem.id !== "S" ? 0.78 : 0.1,
          roughness: 0.28,
        })
      );
      S.dynamicShardsGroup.add(mesh);
      const body = new CANNON.Body({
        mass: 0.02,
        shape: new CANNON.Sphere(r),
        position: new CANNON.Vec3(
          fromPos.x + (Math.random() - 0.5) * 0.012,
          fromPos.y,
          fromPos.z + (Math.random() - 0.5) * 0.012
        ),
        material: glassPhysMat,
      });
      S.world.addBody(body);
      S.rigidItems.push({
        mesh,
        body,
        kind: "pellet",
        chemId: chem.id,
        skitters: Boolean(chem.skitters),
        flameColor: chem.flameColor || "#ffb703",
      });
    };
    S.dropSolidPellet3D = dropSolidPellet3D;

    const shatterBeaker3D = (reason, sparkHex = "#ffb703") => {
      if (S.shattered) return;
      S.shattered = true;
      S.blastReason = reason;
      S.mainBeaker.visible = false;
      S.precipGroup.visible = false;
      S.bubblesGroup.visible = false;
      playLabSound("shatter_blast", liveFlags.current.muted, 0.7);
      spawnSparks(S.beakerPos.clone().add(new THREE.Vector3(0, 0.07, 0)), sparkHex, 24);

      const lightBg = liveFlags.current.studioMode === "beaker";
      const bR = S.mainBeaker.userData.radius || 0.055;
      const bH = S.mainBeaker.userData.height || 0.14;

      // Standing jagged lower half of the beaker stays on the bench (BEAKER video look)
      const crown = buildJaggedBrokenBeakerCrown({ radius: bR, height: bH, lightBg });
      crown.position.copy(S.beakerPos);
      crown.scale.set(1, 0.2, 1);
      S.brokenHolder.add(crown);
      gsap.to(crown.scale, { y: 1, duration: 0.12, ease: "power3.out" });

      // Dense white smoke burst
      S.steamSprites.forEach((sp, i) => {
        if (i > 18) return;
        sp.visible = true;
        sp.userData.life = Math.random() * 0.2;
        sp.userData.vx = (Math.random() - 0.5) * 0.12;
        sp.userData.burst = true;
        sp.material.color.set("#f8fafc");
        sp.position.set(
          S.beakerPos.x + (Math.random() - 0.5) * bR * 1.6,
          S.beakerPos.y + bH * (0.3 + Math.random() * 0.6),
          S.beakerPos.z + (Math.random() - 0.5) * bR
        );
      });

      const shardGlassMat = createBorosilicateMaterial({ lightBackground: lightBg, thickness: 1.45 });

      for (let i = 0; i < 22; i++) {
        const curved = i < 14;
        const sz = 0.012 + Math.random() * 0.016;
        const mesh = curved
          ? buildCurvedGlassShard({
              radius: bR,
              arc: 0.3 + Math.random() * 0.45,
              shardH: bH * (0.18 + Math.random() * 0.25),
              lightBg,
              glassMat: shardGlassMat,
            })
          : new THREE.Mesh(new THREE.TetrahedronGeometry(sz, 0), shardGlassMat);
        if (!curved) mesh.scale.set(1.2, 0.28, 0.85);
        S.dynamicShardsGroup.add(mesh);

        const ang = (Math.PI * 2 * i) / 22 + Math.random() * 0.3;
        const bx = S.beakerPos.x + Math.cos(ang) * bR;
        const by = S.beakerPos.y + bH * (0.45 + Math.random() * 0.5);
        const bz = S.beakerPos.z + Math.sin(ang) * bR;

        const body = new CANNON.Body({
          mass: 0.014,
          shape: new CANNON.Sphere(curved ? 0.008 : sz * 0.4),
          position: new CANNON.Vec3(bx, by, bz),
          material: glassPhysMat,
          linearDamping: 0.25,
          angularDamping: 0.4,
        });
        const sp = 0.55 + Math.random() * 1.1;
        body.velocity.set(Math.cos(ang) * sp, 0.7 + Math.random() * 1.2, Math.sin(ang) * sp * 0.6);
        body.angularVelocity.set(
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16
        );
        S.world.addBody(body);
        S.rigidItems.push({ mesh, body, kind: "shard" });
      }
    };
    S.shatterBeaker3D = shatterBeaker3D;

    /* ---------------- Direct 3D Raycast Interactions ---------------- */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPt = new THREE.Vector3();
    let downXY = { x: 0, y: 0 };

    const setRay = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    // three.js жасырын мештерді де «тиді» дейді — аспап тәжірибесі үшін тек көрінетіндерін аламыз
    const visibleHit = h => {
      for (let q = h.object; q; q = q.parent) if (!q.visible) return false;
      return true;
    };
    const shownNames = (hits) =>
      hits
        .slice(0, 6)
        .map((h) => h.object.name || "");
    const findAncestor = (obj, pred) => {
      for (let p = obj; p; p = p.parent) if (pred(p)) return p;
      return null;
    };

    const autoPourBottle = (b) => {
      if (S.shattered) return;
      const chem = b.userData.chem;
      gsap.killTweensOf(b.position);
      gsap.killTweensOf(b.rotation);
      if (b.userData.cap) b.userData.cap.visible = false;
      const hx = S.beakerPos.x + 0.075;
      const hy = S.beakerPos.y + 0.195;
      const hz = S.beakerPos.z;

      gsap
        .timeline({
          onComplete: () => {
            if (b.userData.cap) b.userData.cap.visible = true;
          },
        })
        .to(b.position, { x: hx, y: hy, z: hz, duration: 0.34, ease: "power2.out" })
        .to(b.rotation, { z: 1.92, duration: 0.22 })
        .add(() => {
          const dose =
            chem.id === "H2O" ? 1.5 : chem.phase === "indicator" ? 0.012 : chem.phase === "solid" ? 0.15 : 0.15;
          if (!S.species[chem.id]) {
            S.species[chem.id] = { mol: 0, phase: chem.phase, solubility: chem.solubility_kk };
          }
          S.species[chem.id].mol += dose;
          const g = dose * (chem.molarMass || 40) * (chem.phase === "aqueous" ? 2.4 : 1);
          S.pourGrams = (S.pourLabelTtl > 0 ? S.pourGrams : 0) + g;
          S.pourLabel = `${S.pourGrams.toFixed(1)}g`;
          S.pourLabelTtl = 1.25;
          const mouth = new THREE.Vector3(S.beakerPos.x + 0.008, hy - 0.015, hz);
          if (chem.phase === "solid") {
            playLabSound("drop_solid", liveFlags.current.muted, 0.5);
            for (let k = 0; k < 3; k++) setTimeout(() => dropSolidPellet3D(chem, mouth), k * 85);
          } else {
            playLabSound("pour", liveFlags.current.muted, 0.5);
            S.autoStreamTtl = 0.46;
            S.streamMat.color.set(chem.swatch || "#bae6fd");
          }
        })
        .to(b.rotation, { z: 1.96, duration: 0.45 })
        .to(b.rotation, { z: 0, duration: 0.24 })
        .to(
          b.position,
          { x: b.userData.home.x, y: b.userData.home.y, z: b.userData.home.z, duration: 0.36, ease: "power2.out" },
          "<"
        );
    };

    const onPointerDown = (e) => {
      downXY = { x: e.clientX, y: e.clientY };
      setRay(e);
      const hits = raycaster.intersectObjects(scene.children, true).filter(visibleHit);
      if (!hits.length) return;

      // «Өзім істеймін»: аспап тәжірибесінде басып тұру / шайқау
      if (S.runner?.manualActive && S.runner.pointerDown(shownNames(hits))) {
        controls.enabled = false;
        S.drag = { type: "runner", id: e.pointerId, lx: e.clientX };
        renderer.domElement.setPointerCapture?.(e.pointerId);
        return;
      }

      const camN = camera.getWorldDirection(new THREE.Vector3()).negate();
      camN.y = 0;
      camN.normalize();

      for (const h of hits) {
        // 1) Bottle grab
        const bottle = findAncestor(h.object, (p) => p.userData?.kind === "reagent_bottle");
        if (bottle && liveFlags.current.studioMode === "nobook" && !S.shattered) {
          controls.enabled = false;
          if (bottle.userData.cap) bottle.userData.cap.visible = false;
          dragPlane.setFromNormalAndCoplanarPoint(camN, S.beakerPos);
          S.drag = { type: "bottle", bottle, id: e.pointerId };
          renderer.domElement.setPointerCapture?.(e.pointerId);
          return;
        }

        // 2) Silicone-Bulb Dropper grab (v2_12s!)
        const isDropper = findAncestor(h.object, (p) => p === S.dropper);
        if (isDropper && liveFlags.current.studioMode === "nobook") {
          controls.enabled = false;
          gsap.to(S.dropper.rotation, { z: 0, duration: 0.18 });
          dragPlane.setFromNormalAndCoplanarPoint(camN, S.beakerPos);
          S.drag = { type: "dropper", id: e.pointerId, lastDropAt: 0 };
          renderer.domElement.setPointerCapture?.(e.pointerId);
          return;
        }

        // 3) Matchstick grab (v2_02s!)
        if (h.object.name === "Matchstick3D" && liveFlags.current.studioMode === "nobook") {
          controls.enabled = false;
          dragPlane.setFromNormalAndCoplanarPoint(camN, S.alcoholLamp.position);
          S.drag = { type: "match", id: e.pointerId };
          renderer.domElement.setPointerCapture?.(e.pointerId);
          return;
        }

        // 4) Main Beaker grab (snap onto Retort Stand wire gauze OR place on bench!)
        const isBeaker = findAncestor(h.object, (p) => p === S.mainBeaker);
        if (isBeaker && liveFlags.current.studioMode === "nobook" && !S.shattered) {
          controls.enabled = false;
          dragPlane.setFromNormalAndCoplanarPoint(camN, S.beakerPos);
          S.drag = { type: "beaker", id: e.pointerId };
          renderer.domElement.setPointerCapture?.(e.pointerId);
          return;
        }
      }
    };

    const onPointerMove = (e) => {
      const D = S.drag;
      if (!D || D.id !== e.pointerId) return;
      if (D.type === "runner") {
        S.runner?.pointerMove(e.clientX - D.lx);
        D.lx = e.clientX;
        return;
      }
      setRay(e);
      if (!raycaster.ray.intersectPlane(dragPlane, hitPt)) return;

      if (D.type === "bottle") {
        D.bottle.position.set(
          Math.max(-0.48, Math.min(0.48, hitPt.x)),
          Math.max(0.02, Math.min(0.42, hitPt.y)),
          S.beakerPos.z
        );
      } else if (D.type === "dropper") {
        S.dropper.position.set(
          Math.max(-0.45, Math.min(0.45, hitPt.x)),
          Math.max(0.03, Math.min(0.42, hitPt.y)),
          S.beakerPos.z
        );
        // Hover dropper over any bottle -> suck reagent into glass pipette!
        for (const b of S.bottlesGroup.children) {
          const chem = b.userData.chem;
          if (chem.phase !== "solid" && Math.hypot(S.dropper.position.x - b.position.x, S.dropper.position.y - 0.1) < 0.065) {
            S.dropper.userData.loadedChem = chem;
            S.dropper.userData.tipLiq.visible = true;
            S.dropper.userData.liqMat.color.set(chem.swatch || "#ec4899");
          }
        }
        // Hover dropper above Main Beaker -> squeeze glistening droplets in!
        const now = performance.now();
        if (
          Math.abs(S.dropper.position.x - S.beakerPos.x) < 0.065 &&
          S.dropper.position.y > S.beakerPos.y + 0.13 &&
          now - D.lastDropAt > 260
        ) {
          D.lastDropAt = now;
          const chem = S.dropper.userData.loadedChem || BEAKER_CHEMICAL_MAP.ind_phen;
          if (!S.species[chem.id]) {
            S.species[chem.id] = { mol: 0, phase: chem.phase, solubility: chem.solubility_kk };
          }
          S.species[chem.id].mol += chem.phase === "indicator" ? 0.006 : 0.04;
          const freeDrop = S.droplets.find((d) => !d.visible);
          if (freeDrop) {
            freeDrop.visible = true;
            freeDrop.position.set(S.dropper.position.x, S.dropper.position.y, S.beakerPos.z);
            freeDrop.userData.vy = 0;
            freeDrop.material.color.set(chem.swatch || "#ec4899");
          }
          playLabSound("pour", liveFlags.current.muted, 0.7);
        }
      } else if (D.type === "match") {
        S.matchstick.position.set(
          Math.max(-0.5, Math.min(0.3, hitPt.x)),
          Math.max(0.015, Math.min(0.34, hitPt.y)),
          -0.02
        );
        if (!S.matchLit && S.matchstick.position.distanceTo(new THREE.Vector3(-0.265, 0.02, 0.08)) < 0.14) {
          S.matchLit = true;
          S.matchFlame.visible = true;
          playLabSound("match_strike", liveFlags.current.muted);
          spawnSparks(S.matchstick.position, "#facc15", 8);
        }
        const wickWorld = S.alcoholLamp.position.clone().add(new THREE.Vector3(0, 0.11, 0));
        if (S.matchLit && !S.lampLit && S.matchstick.position.distanceTo(wickWorld) < 0.075) {
          S.lampLit = true;
          playLabSound("match_strike", liveFlags.current.muted);
          showToast("Спиртшам тұтанды! Тор үстіндегі ыдыс қыза бастады.");
        }
      } else if (D.type === "beaker") {
        // Magnetic snap onto Retort Stand Wire Gauze (`v3_06s`!) when dragged near stand ring!
        const nearStand = Math.hypot(hitPt.x - S.standVesselPos.x, hitPt.y - S.standVesselPos.y) < 0.11;
        if (nearStand) {
          S.beakerPos.copy(S.standVesselPos);
        } else {
          S.beakerPos.set(Math.max(-0.08, Math.min(0.12, hitPt.x)), 0, 0.02);
        }
        S.mainBeaker.position.copy(S.beakerPos);
      }
    };

    const onPointerUp = (e) => {
      const D = S.drag;
      const isTap = Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) <= 5;
      if (D) {
        S.drag = null;
        controls.enabled = true;
        if (D.type === "runner") {
          S.runner?.pointerUp();
          return;
        }
        if (D.type === "bottle") {
          if (isTap) {
            autoPourBottle(D.bottle);
            return;
          }
          gsap.to(D.bottle.rotation, { z: 0, duration: 0.3 });
          gsap.to(D.bottle.position, {
            x: D.bottle.userData.home.x,
            y: D.bottle.userData.home.y,
            z: D.bottle.userData.home.z,
            duration: 0.4,
            ease: "power2.out",
            onComplete: () => {
              if (D.bottle.userData.cap) D.bottle.userData.cap.visible = true;
            },
          });
          return;
        }
        if (D.type === "dropper") {
          gsap.to(S.dropper.position, {
            x: S.dropperHome.x,
            y: S.dropperHome.y,
            z: S.dropperHome.z,
            duration: 0.4,
            ease: "power2.out",
          });
          gsap.to(S.dropper.rotation, { z: 0.22, duration: 0.35 });
          return;
        }
        if (D.type === "match") {
          gsap.to(S.matchstick.position, {
            x: S.matchHome.x,
            y: S.matchHome.y,
            z: S.matchHome.z,
            duration: 0.38,
          });
        }
      }

      if (isTap) {
        setRay(e);
        const hits = raycaster.intersectObjects(scene.children, true).filter(visibleHit);
        const names = hits.map((h) => h.object.name || "").filter(Boolean);

        if (names.includes("FuelCellSwitch3D")) {
          setFuelCellMode((m) => (m === "equilibrium" ? "generating" : "equilibrium"));
          playLabSound("match_strike", liveFlags.current.muted);
          return;
        }
        if (names.some((n) => n.startsWith("AlcoholLamp3D"))) {
          S.lampLit = !S.lampLit;
          playLabSound("match_strike", liveFlags.current.muted);
          return;
        }
        if (names.includes("OverheadStopcockPlug")) {
          // Pour water/acid from overhead stopcock in BEAKER mode!
          gsap.fromTo(
            S.overheadBurette.userData.plugGroup.rotation,
            { x: 0 },
            { x: Math.PI / 2, duration: 0.25, yoyo: true, repeat: 1 }
          );
          S.species.H2O = { mol: (S.species.H2O?.mol || 0) + 1.2, phase: "liquid", solubility: "Еріткіш" };
          S.pourGrams = (S.pourLabelTtl > 0 ? S.pourGrams : 0) + 21.6;
          S.pourLabel = `${S.pourGrams.toFixed(1)}g`;
          S.pourLabelTtl = 1.1;
          S.autoStreamTtl = 0.45;
          S.streamMat.color.set("#bae6fd");
          playLabSound("pour", liveFlags.current.muted, 0.5);
          return;
        }
        // «Өзім істеймін»: басуды тәжірибе қадамы қабылдайды
        if (S.runner?.active && S.runner.click(shownNames(hits))) return;
        if (S.runner?.manualActive) return;
        if (S.extraMech) {
          const msg = triggerApparatusClick(S.extraMech, names.slice(0, 5), liveFlags.current.muted);
          if (msg) showToast(msg);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    /* ---------------- 60 FPS Render + Physics + Stoichiometry Loop ---------------- */
    let rafId = 0;
    let lastNow = performance.now();
    let lastUi = 0;

    const animate = (now) => {
      const frameSeconds = Math.max(0, (now - lastNow) / 1000);
      const dt = Math.min(0.045, Math.max(0.004, frameSeconds));
      lastNow = now;
      const elapsed = now / 1000;
      const flags = liveFlags.current;

      // 1) Physics step
      S.world.step(1 / 60, dt, 3);
      const { ph, hex: liqHex, volMl } = computeBeakerPHAndColor(S.species);
      const fillFrac = Math.min(0.96, Math.max(0.0, volMl / 350));
      const liqWorldH = fillFrac * S.mainBeaker.userData.liqMaxH;
      const meniscusWorldY = S.beakerPos.y + 0.006 + liqWorldH;

      for (let i = S.rigidItems.length - 1; i >= 0; i--) {
        const it = S.rigidItems[i];
        if (it.kind === "pellet") {
          if ((S.species[it.chemId]?.mol || 0) <= 0.001 || S.shattered) {
            S.dynamicShardsGroup.remove(it.mesh);
            S.world.removeBody(it.body);
            S.rigidItems.splice(i, 1);
            continue;
          }
          const dx = it.body.position.x - S.beakerPos.x;
          const dz = it.body.position.z - S.beakerPos.z;
          const dr = Math.hypot(dx, dz);
          if (dr > 0.043 && it.body.position.y < S.beakerPos.y + 0.15) {
            it.body.position.x = S.beakerPos.x + (dx / dr) * 0.042;
            it.body.position.z = S.beakerPos.z + (dz / dr) * 0.042;
            it.body.velocity.x *= -0.7;
            it.body.velocity.z *= -0.7;
          }
          const floorY = S.beakerPos.y + 0.011;
          if (it.skitters && fillFrac > 0.03 && it.body.position.y <= meniscusWorldY) {
            it.body.position.y = meniscusWorldY;
            it.body.velocity.y = 0;
            it.body.velocity.x += (Math.random() - 0.5) * 1.5;
            it.body.velocity.z += (Math.random() - 0.5) * 1.5;
            if (Math.random() < 0.35) spawnSparks(it.body.position, it.flameColor, 2);
          } else if (it.body.position.y < floorY) {
            it.body.position.y = floorY;
            it.body.velocity.set(0, 0, 0);
          }
        }
        it.mesh.position.copy(it.body.position);
        it.mesh.quaternion.copy(it.body.quaternion);
      }

      // 2) Dragged Bottle Tilt & Stream Pouring
      let streamActive = false;
      let streamTopPos = new THREE.Vector3(S.beakerPos.x, S.beakerPos.y + 0.20, S.beakerPos.z);

      if (S.drag?.type === "bottle" && !S.shattered) {
        const b = S.drag.bottle;
        const chem = b.userData.chem;
        const nearX = Math.abs(b.position.x - S.beakerPos.x) < 0.14;
        const aboveRim = b.position.y > S.beakerPos.y + 0.125;
        if (nearX && aboveRim) {
          const side = b.position.x >= S.beakerPos.x ? 1 : -1;
          b.rotation.z += (side * 1.92 - b.rotation.z) * Math.min(1, dt * 12);
          if (Math.abs(b.rotation.z) > 1.2) {
            const rate =
              chem.id === "H2O" ? 3.2 : chem.phase === "indicator" ? 0.025 : chem.phase === "solid" ? 0.2 : 0.28;
            if (!S.species[chem.id]) {
              S.species[chem.id] = { mol: 0, phase: chem.phase, solubility: chem.solubility_kk };
            }
            const addedMol = rate * dt;
            S.species[chem.id].mol += addedMol;
            S.pourGrams = (S.pourLabelTtl > 0 ? S.pourGrams : 0) + addedMol * (chem.molarMass || 40) * (chem.phase === "aqueous" ? 2.4 : 1);
            S.pourLabel = `${S.pourGrams.toFixed(1)}g`;
            S.pourLabelTtl = 0.65;
            const mouthW = b.localToWorld(b.userData.mouthLocal.clone());
            if (chem.phase === "solid") {
              S.pourSoundTimer -= dt;
              if (S.pourSoundTimer <= 0) {
                S.pourSoundTimer = 0.22;
                dropSolidPellet3D(chem, mouthW);
                playLabSound("drop_solid", flags.muted, fillFrac);
              }
            } else {
              streamActive = true;
              streamTopPos.copy(mouthW);
              S.streamMat.color.set(chem.swatch || "#bae6fd");
              S.pourSoundTimer -= dt;
              if (S.pourSoundTimer <= 0) {
                S.pourSoundTimer = 0.26;
                playLabSound("pour", flags.muted, fillFrac);
              }
            }
          }
        } else {
          b.rotation.z += (0 - b.rotation.z) * Math.min(1, dt * 10);
        }
      }

      if (S.autoStreamTtl > 0) {
        S.autoStreamTtl -= dt;
        streamActive = true;
        if (flags.studioMode === "beaker") {
          streamTopPos.set(0, 0.198, 0);
        } else {
          streamTopPos.set(S.beakerPos.x + 0.008, S.beakerPos.y + 0.18, S.beakerPos.z);
        }
      }

      S.streamMesh.visible = streamActive && !S.shattered;
      if (S.streamMesh.visible) {
        const len = Math.max(0.015, streamTopPos.y - meniscusWorldY);
        S.streamMesh.scale.set(1, len, 1);
        S.streamMesh.position.set(streamTopPos.x, meniscusWorldY + len / 2, S.beakerPos.z);
      }

      // Update falling pipette droplets
      for (const dr of S.droplets) {
        if (!dr.visible) continue;
        dr.userData.vy -= 4.8 * dt;
        dr.position.y += dr.userData.vy * dt;
        if (dr.position.y <= meniscusWorldY) dr.visible = false;
      }

      // 3) Continuous Stoichiometric Reactions
      let gasBubbling = false;
      let coloredVaporHex = null;
      let pptHex = null;

      if (!S.shattered) {
        for (const rule of BEAKER_REACTIONS_RULES) {
          if (rule.catalyst && (S.species[rule.catalyst]?.mol || 0) < 0.005) continue;
          let lim = Infinity;
          for (const [rId, coeff] of Object.entries(rule.reactants)) {
            lim = Math.min(lim, (S.species[rId]?.mol || 0) / coeff);
          }
          if (lim > 0.0004) {
            const step = Math.min(lim, rule.rate * dt * Math.max(0.22, lim * 1.9));
            for (const [rId, coeff] of Object.entries(rule.reactants)) {
              S.species[rId].mol = Math.max(0, S.species[rId].mol - step * coeff);
            }
            for (const [pId, pMeta] of Object.entries(rule.products)) {
              if (!S.species[pId]) {
                S.species[pId] = { mol: 0, phase: pMeta.phase, solubility: pMeta.label_kk, color: pMeta.color };
              }
              S.species[pId].mol += step * pMeta.stoich;
              if (pMeta.phase === "gas") {
                gasBubbling = true;
                if (rule.gasColor && rule.gasColor !== "#f8fafc" && rule.gasColor !== "#e2e8f0") {
                  coloredVaporHex = rule.gasColor;
                }
              }
            }
            const heatCap = Math.max(0.06, ((S.species.H2O?.mol || 0) * 18) / 1000) * 4.184;
            S.tempC = Math.max(-8, Math.min(240, S.tempC + (-rule.deltaH_kJ * step) / heatCap));

            if (!S.reactionsMap[rule.id]) {
              S.reactionsMap[rule.id] = { id: rule.id, eq: rule.eq, deltaH: rule.deltaH_kJ, mol: 0, at: now };
            }
            S.reactionsMap[rule.id].mol += step;
            S.reactionsMap[rule.id].at = now;

            if (rule.blastThresholdMol && (S.reactionsMap[rule.id].mol >= rule.blastThresholdMol || S.tempC >= 118)) {
              shatterBeaker3D(rule.blastReason_kk, rule.sparkColor || "#ffb703");
              break;
            }
          }
        }

        for (const v of Object.values(S.species)) {
          if (v.phase === "precipitate" && v.mol > 0.003) pptHex = v.color || "#f8fafc";
        }

        // Thermal Physics (Alcohol lamp under Retort Stand in NOBOOK mode OR Heater Slider in BEAKER mode!)
        const onLitStand =
          flags.studioMode === "nobook" &&
          S.lampLit &&
          S.beakerPos.distanceTo(S.standVesselPos) < 0.04;
        const targetEnvC =
          flags.studioMode === "beaker"
            ? flags.heaterSliderC
            : onLitStand
            ? 102.0
            : 22.0;
        S.tempC += (targetEnvC - S.tempC) * (onLitStand || flags.heaterSliderC !== 22 ? 0.45 : 0.12) * dt;

        // Wire gauze glows warm orange when alcohol lamp heats it!
        if (S.stand.userData.gauzeMat) {
          const glow = flags.studioMode === "nobook" && S.lampLit ? 0.55 + Math.sin(elapsed * 6) * 0.08 : 0;
          S.stand.userData.gauzeMat.emissive.setRGB(glow, glow * 0.24, 0.02);
        }

        if (S.tempC >= 74 && fillFrac > 0.04) gasBubbling = true;
      }

      // 4) Update Photorealistic Beaker Liquid, Meniscus, Precipitate, Bubbles & Steam!
      const bk = S.mainBeaker.userData;
      if (bk && !S.shattered) {
        const hasLiq = fillFrac > 0.012;
        bk.liquid.visible = hasLiq;
        bk.meniscus.visible = hasLiq;
        if (hasLiq) {
          const slosh = 1 + Math.sin(elapsed * 9) * (streamActive ? 0.022 : 0.004);
          const f = Math.max(0.03, fillFrac) * slosh;
          bk.liquid.scale.y = f;
          bk.meniscus.position.y = 0.006 + f * bk.liqMaxH;
          bk.meniscus.rotation.z = Math.sin(elapsed * 6) * (streamActive ? 0.03 : 0.006);
          bk.liqMat.color.lerp(new THREE.Color(liqHex), Math.min(1, dt * 6));
          bk.liqMat.opacity = flags.showMicroIons ? 0.25 : flags.studioMode === "beaker" ? 0.58 : 0.52;
        }
      }

      // Precipitate snow settling
      S.precipGroup.visible = Boolean(pptHex) && !S.shattered;
      if (S.precipGroup.visible) {
        S.precipGroup.position.copy(S.beakerPos);
        S.pMat.color.lerp(new THREE.Color(pptHex), Math.min(1, dt * 5));
        for (const p of S.precipGroup.children) {
          if (p.userData.fallY > 0) p.userData.fallY = Math.max(0, p.userData.fallY - dt * 0.032);
          p.position.y = p.userData.restY + p.userData.fallY;
        }
      }

      // Rising Bubbles
      S.bubblesGroup.visible = gasBubbling && !S.shattered;
      if (S.bubblesGroup.visible) {
        S.bubblesGroup.position.copy(S.beakerPos);
        const topH = Math.max(0.015, liqWorldH - 0.004);
        for (const b of S.bubblesGroup.children) {
          b.position.y += b.userData.speed * dt * 1.45;
          b.position.x = Math.cos(b.userData.a + elapsed * 3) * b.userData.r;
          if (b.position.y > topH) b.position.y = 0.005;
        }
      }

      // Silky Gaussian Steam / Colored NO2 Vapor Clouds
      if ((coloredVaporHex || S.tempC >= 70) && !S.shattered && S.mainBeaker.visible) {
        const freeSp = S.steamSprites.find((s) => !s.visible);
        if (freeSp && Math.random() < 0.38) {
          freeSp.visible = true;
          freeSp.userData.life = 0;
          freeSp.userData.vx = (Math.random() - 0.5) * 0.025;
          freeSp.position.set(
            S.beakerPos.x + (Math.random() - 0.5) * 0.035,
            meniscusWorldY + 0.015,
            S.beakerPos.z + (Math.random() - 0.5) * 0.02
          );
          freeSp.material.color.set(coloredVaporHex || "#f1f5f9");
        }
      }
      for (const sp of S.steamSprites) {
        if (!sp.visible) continue;
        sp.userData.life += dt;
        const u = sp.userData.life / sp.userData.maxLife;
        if (u >= 1) {
          sp.visible = false;
          sp.userData.burst = false;
          continue;
        }
        const burst = sp.userData.burst;
        sp.position.y += dt * (burst ? 0.16 : 0.075);
        sp.position.x += sp.userData.vx * dt;
        const sc = burst ? 0.07 + u * 0.32 : 0.042 + u * 0.115;
        sp.scale.set(sc, sc, 1);
        const peak = Math.sin(u * Math.PI);
        sp.material.opacity = (burst ? 0.75 : coloredVaporHex ? 0.58 : 0.42) * peak;
      }

      // Sparks update
      for (const sp of S.sparks) {
        if (!sp.visible) continue;
        sp.userData.life -= dt;
        if (sp.userData.life <= 0) {
          sp.visible = false;
          continue;
        }
        sp.userData.vy -= 2.2 * dt;
        sp.position.x += sp.userData.vx * dt;
        sp.position.y += sp.userData.vy * dt;
        sp.position.z += sp.userData.vz * dt;
      }

      // 5) Alcohol Lamp Multi-Zone Flame Flicker
      const lamp = S.alcoholLamp.userData;
      const showLampFlame = flags.studioMode === "nobook" && S.lampLit;
      lamp.flameSprite.visible = showLampFlame;
      lamp.cap.position.set(showLampFlame ? 0.068 : 0, showLampFlame ? 0.019 : 0.106, showLampFlame ? 0.02 : 0);
      if (showLampFlame) {
        const flk = 1 + Math.sin(elapsed * 24) * 0.06 + Math.cos(elapsed * 17) * 0.04;
        lamp.flameSprite.scale.set(0.054 * flk, 0.084 * flk, 1);
        S.flameLight.color.setHex(0xff9429);
        S.flameLight.position.set(S.alcoholLamp.position.x, 0.14, S.alcoholLamp.position.z);
        S.flameLight.intensity = 1.65 * flk;
      } else {
        S.flameLight.intensity = 0;
      }

      // 6) Sub-Microscopic 3D Ions
      S.ionsGroup.visible = flags.showMicroIons && fillFrac > 0.03 && !S.shattered;
      if (S.ionsGroup.visible) {
        S.ionsGroup.position.copy(S.beakerPos);
        S.ionMeshes.forEach((im, idx) => {
          const a = elapsed * 1.9 + im.userData.phase;
          im.position.set(
            Math.cos(a) * im.userData.r,
            0.012 + (Math.sin(elapsed * 1.4 + idx) * 0.5 + 0.5) * Math.max(0.02, liqWorldH - 0.015),
            Math.sin(a) * im.userData.r
          );
        });
      }

      // 7) Custom live 3D rigs
      if (S.fuelCell3D.visible) {
        const fc = S.fuelCell3D.userData;
        const running = !flags.fuelCellPaused && flags.fuelCellMode !== "equilibrium";
        const speed = running ? 1 : 0;
        const targetNeedle = running ? -0.55 + Math.sin(elapsed * 3.1) * 0.03 : 0;
        S.fcNeedle += (targetNeedle - S.fcNeedle) * Math.min(1, dt * 4);
        if (fc.needlePivot) fc.needlePivot.rotation.z = S.fcNeedle;
        if (fc.bladePivot) {
          const tb = flags.fuelCellMode === "equilibrium" ? 0.9 : 0;
          fc.bladePivot.rotation.z += (tb - fc.bladePivot.rotation.z) * Math.min(1, dt * 6);
        }
        const tmp = new THREE.Vector3();
        fc.electrons.forEach((em) => {
          em.userData.u = (em.userData.u + dt * 0.22 * speed) % 1;
          fc.electronCurve.getPointAt(em.userData.u, tmp);
          em.position.copy(tmp);
          em.visible = running || flags.fuelCellPaused;
        });
        fc.protons.forEach((pm) => {
          pm.userData.u = (pm.userData.u + dt * 0.18 * speed) % 1;
          const u = pm.userData.u;
          pm.position.set(
            fc.leftX + (fc.rightX - fc.leftX) * u,
            0.052 + pm.userData.lane * 0.6 + Math.sin(u * 18 + elapsed) * 0.0015,
            pm.userData.lane
          );
        });
        fc.waterMols.forEach((wg) => {
          wg.userData.u = (wg.userData.u + dt * 0.12 * speed) % 1;
          const u = wg.userData.u;
          wg.position.set(
            fc.rightX + Math.cos(wg.userData.phase) * 0.018,
            0.03 + u * 0.06,
            Math.sin(wg.userData.phase) * 0.012
          );
          wg.rotation.y = elapsed * 1.5 + wg.userData.phase;
          wg.scale.setScalar(Math.sin(u * Math.PI) * 1.1 + 0.05);
        });
      }

      if (S.thermiteDish.visible) {
        const td = S.thermiteDish.userData;
        const lit = flags.studioMode === "nobook" && S.lampLit;
        S.thermiteHeat = Math.max(0, Math.min(1, S.thermiteHeat + (lit ? dt * 0.22 : -dt * 0.15)));
        const h = S.thermiteHeat;
        td.powderMat.emissive.setRGB(h * 1.6, h * h * 0.9, h * h * h * 0.5);
        td.powderMat.emissiveIntensity = 1 + h * 2;
        if (h > 0.55) {
          const origin = S.thermiteDish.position.clone().add(new THREE.Vector3(0, 0.03, 0));
          if (Math.random() < h) spawnSparks(origin, Math.random() < 0.5 ? "#fff7ae" : "#fb923c", 3);
          S.flameLight.intensity = Math.max(S.flameLight.intensity, 2 + h * 4 + Math.random());
          S.flameLight.color.set("#ffb15c");
          S.flameLight.position.copy(origin);
          if (Math.random() < 0.25) {
            const sp = S.steamSprites.find((s) => !s.visible);
            if (sp) {
              sp.visible = true;
              sp.userData.life = 0;
              sp.userData.vx = (Math.random() - 0.5) * 0.04;
              sp.userData.burst = true;
              sp.material.color.set("#e5e7eb");
              sp.position.copy(origin);
            }
          }
        }
      }

      // Advance the lesson clock independently of the physics frame cap on slower devices.
      // Limit catch-up after a suspended tab and keep every integration step small.
      if (S.runner?.active && !document.hidden) {
        const seconds = Math.min(frameSeconds, 0.5);
        const ticks = Math.ceil(seconds / 0.045);
        for (let i = 0; i < ticks; i++) S.runner.update(seconds / ticks);
      }
      if (S.extraMech) updateApparatusMechanics(S.extraMech, dt, elapsed);

      if (S.pourLabelTtl > 0) {
        S.pourLabelTtl = Math.max(0, S.pourLabelTtl - dt);
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastUi > 110) {
        lastUi = now;
        setPourBadge(S.pourLabelTtl > 0 ? S.pourLabel : "");
        if (S.runner?.active) setAppxSnap(S.runner.snapshot());
        const spList = Object.entries(S.species)
          .filter(([, v]) => v.mol >= 0.002)
          .map(([id, v]) => {
            const meta = BEAKER_CHEMICAL_MAP[id] || PRODUCT_LABELS[id] || { symbol: id, name_kk: id };
            return {
              id,
              symbol: meta.symbol,
              name_kk: meta.name_kk,
              mol: v.mol,
              solubility: v.solubility || meta.solubility_kk || "Еріген",
            };
          })
          .sort((a, b) => b.mol - a.mol);

        const rxns = Object.values(S.reactionsMap).sort((a, b) => b.at - a.at);
        setHud({
          tempC: Number(S.tempC.toFixed(1)),
          ph,
          volMl: Math.round(volMl),
          shattered: S.shattered,
          blastReason: S.blastReason,
          species: spList,
          reactions: rxns,
        });
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth || 1080;
      const nh = container.clientHeight || 680;
      camera.aspect = nw / nh;
      // Keep both the stand and bottles inside a portrait screen.
      camera.fov = THREE.MathUtils.clamp(2 * Math.atan(0.292 / camera.aspect) * 180 / Math.PI, 25, 78);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      SRef.current = null;
      ro.disconnect();
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      controls.dispose();
      darkEnv.dispose();
      lightEnv.dispose();
      renderer.dispose();
    };
  }, [showToast]);

  /* ---------------- Seamless Studio Mode Transition (NOBOOK Dark Bench ↔ BEAKER White Cyclorama!) ---------------- */
  const switchStudioMode = useCallback((nextMode) => {
    setStudioMode(nextMode);
    setCustom3dMode(null);
    const S = SRef.current;
    if (!S) return;
    const isBeaker = nextMode === "beaker";

    S.fuelCell3D.visible = false;
    S.thermiteDish.visible = false;
    S.thermiteHeat = 0;
    S.brokenHolder.clear();
    S.shattered = false;
    if (isBeaker) {
      if (S.tempC > 110) S.tempC = 22.0;
      if ((S.species.H2O?.mol || 0) < 1.0) {
        S.species.H2O = { mol: 6.5, phase: "liquid", solubility: "Еріткіш" };
      }
    }

    S.scene.background = isBeaker ? S.lightWallTex : S.darkWallTex;
    S.scene.environment = isBeaker ? S.lightEnv : S.darkEnv;

    // Rebuild main beaker with dark-ink or white-ink etched graduations + optimal refractive rim!
    S.scene.remove(S.mainBeaker);
    S.mainBeaker = buildPhotorealBeaker({
      radius: isBeaker ? 0.062 : 0.052,
      height: isBeaker ? 0.152 : 0.135,
      maxMl: 350,
      lightBg: isBeaker,
    });
    S.mainBeaker.visible = !S.shattered && !S.runner?.active;
    S.beakerPos.copy(isBeaker ? S.centerBeakerPos : S.standVesselPos);
    S.mainBeaker.position.copy(S.beakerPos);
    S.scene.add(S.mainBeaker);

    S.nobookPropsGroup.visible = !isBeaker;
    S.beakerModeGroup.visible = isBeaker && !S.runner?.active;
    S.extraGlbGroup.visible = !isBeaker || Boolean(S.runner?.active); // аспап тәжірибесі екі режимде де көрінеді
    S.frontLip.visible = !isBeaker;

    // White glossy infinity floor in BEAKER mode vs dark matte slate bench in NOBOOK mode!
    S.benchMat.color.set(isBeaker ? 0xeef2f7 : 0x2c3340);
    S.benchMat.opacity = isBeaker ? 0.74 : 0.78;
    S.mirrorFloor.scale.set(1, isBeaker ? 1.6 : 1, 1);
    S.benchTop.scale.set(1, isBeaker ? 1.6 : 1, 1);

    gsap.to(S.camera.position, {
      x: isBeaker ? 0 : 0.045,
      y: isBeaker ? 0.175 : 0.205,
      z: isBeaker ? 1.04 : 1.18,
      duration: 0.55,
      ease: "power2.out",
    });
    gsap.to(S.controls.target, {
      x: isBeaker ? 0 : 0.045,
      y: isBeaker ? 0.142 : 0.16,
      z: 0,
      duration: 0.55,
      ease: "power2.out",
    });
  }, []);

  useEffect(() => {
    if (initialStudioMode === "beaker") {
      const id = requestAnimationFrame(() => switchStudioMode("beaker"));
      return () => cancelAnimationFrame(id);
    }
  }, [initialStudioMode, switchStudioMode]);

  /* ---------------- Dose Chemical from BEAKER Bottom Bar (streams through Overhead Blue Stopcock!) ---------------- */
  const doseFromBeakerDock = useCallback(
    (chemId) => {
      const S = SRef.current;
      if (!S || S.shattered) return;
      const chem = BEAKER_CHEMICAL_MAP[chemId];
      if (!chem) return;

      const base =
        chem.id === "H2O"
          ? 1.4
          : chem.phase === "indicator"
          ? 0.01
          : chem.phase === "solid"
          ? 0.11
          : 0.14;
      const added = base * doseScale;
      if (!S.species[chem.id]) {
        S.species[chem.id] = { mol: 0, phase: chem.phase, solubility: chem.solubility_kk };
      }
      S.species[chem.id].mol += added;
      S.pourGrams = (S.pourLabelTtl > 0 ? S.pourGrams : 0) + added * (chem.molarMass || 40) * (chem.phase === "aqueous" ? 2.4 : 1);
      S.pourLabel = `${S.pourGrams.toFixed(1)}g`;
      S.pourLabelTtl = 1.05;

      if (chem.phase === "solid") {
        playLabSound("drop_solid", muted, 0.5);
        S.dropSolidPellet3D(chem, new THREE.Vector3(0, 0.19, 0));
      } else {
        playLabSound("pour", muted, 0.5);
        gsap.to(S.overheadBurette.userData.plugGroup.rotation, {
          x: Math.PI / 2,
          duration: 0.18,
          yoyo: true,
          repeat: 1,
        });
        S.autoStreamTtl = 0.35;
        S.streamMat.color.set(chem.swatch || "#bae6fd");
      }
    },
    [doseScale, muted]
  );

  const startHoldDock = (chemId) => {
    doseFromBeakerDock(chemId);
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => doseFromBeakerDock(chemId), 220);
  };
  const stopHoldDock = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };
  useEffect(() => () => stopHoldDock(), []);

  /* ---------------- Spawn Photorealistic .glb Instrument or Reagent Bottle ---------------- */
  const spawnGlbInstrument = useCallback(
    (apparatusId, onReady) => {
      const S = SRef.current;
      if (!S) return;
      const request = S.modelRequest = (S.modelRequest || 0) + 1;
      if (S.runner) {
        S.runner.stop();
        S.runner = null;
        setAppxSnap(null);
        S.bottlesGroup.visible = true;
        S.beakerModeGroup.visible = liveFlags.current.studioMode === "beaker";
      }
      S.extraGlbId = null;
      S.extraGlbGroup.clear();
      if (S.extraMech?.emitters) S.extraMech.emitters.forEach((em) => S.scene.remove(em));
      S.extraMech = null;
      if (!apparatusId) return;

      const item = APPARATUS_CATALOG.find((a) => a.id === apparatusId);
      if (!item) return;

      const finish = (sceneClone) => {
        upgradeGlbGlassMaterials(sceneClone, false);
        const b1 = new THREE.Box3().setFromObject(sceneClone);
        const sz = b1.getSize(new THREE.Vector3());
        const scale = Math.min(1.25, Math.max(0.65, 0.28 / (Math.max(sz.x, sz.y, sz.z) || 0.3)));
        sceneClone.scale.setScalar(scale);
        const b2 = new THREE.Box3().setFromObject(sceneClone);
        const c2 = b2.getCenter(new THREE.Vector3());
        sceneClone.position.set(0.09 - c2.x, -b2.min.y, -0.06 - c2.z);
        S.extraGlbGroup.add(sceneClone);
        S.extraMech = attachLiveMechanics(sceneClone, S.scene);
        S.runner = createApparatusRunner(S.extraMech, S.scene);
        S.extraGlbId = apparatusId;
        if (onReady) onReady();
        else showToast(`${item.title_kk} — 3D тетігін тікелей басып іске қосыңыз!`);
      };

      if (S.glbCache.has(item.glb)) {
        finish(S.glbCache.get(item.glb).clone(true));
      } else {
        S.loader.load(item.glb, (g) => {
          if (SRef.current !== S || request !== S.modelRequest) return;
          S.glbCache.set(item.glb, g.scene);
          finish(g.scene.clone(true));
        }, undefined, () => {
          if (SRef.current === S && request === S.modelRequest) {
            setLoadingModel(false);
            showToast("Аспап жүктелмеді. Қайта бастау үшін тәжірибе батырмасын басыңыз.");
          }
        });
      }
    },
    [showToast]
  );

  useEffect(() => {
    const S = SRef.current;
    if (!focusTrial || !S) return;
    S.mainBeaker.visible = S.nobookPropsGroup.visible = S.lampLit = false;
    S.tempC = 22;
    const glb = APPARATUS_LIST.find(a=>a.id===focusTrial.apparatus)?.glb;
    spawnGlbInstrument(glb, () => {
      frameTrial(S);
      setLoadingModel(false);
    });
  }, [focusTrial, spawnGlbInstrument]);

  /* ---------------- Аспаптың дайын тәжірибесі: модельді үстелге қойып, қадамдарды жүргізу ---------------- */
  const appxCommand = useCallback(
    (cmd, exp, opts) => {
      const S = SRef.current;
      if (!S) return;
      if (cmd === "param") {
        S.runner?.setParam(opts?.key, opts?.val);
        if (S.runner) setAppxSnap(S.runner.snapshot());
        return;
      }
      if (cmd === "stop") {
        S.runner?.stop();
        setAppxSnap(null);
        S.mainBeaker.visible = !focusTrial && !S.shattered;
        S.bottlesGroup.visible = true;
        S.beakerModeGroup.visible = liveFlags.current.studioMode === "beaker";
        S.extraGlbGroup.visible = liveFlags.current.studioMode !== "beaker";
        return;
      }
      if (cmd === "pause" || cmd === "resume" || cmd === "skip") {
        if (!S.runner) return;
        if (cmd === "skip") S.runner.skip();
        else S.runner.setPaused(cmd === "pause");
        setAppxSnap(S.runner.snapshot());
        return;
      }
      if (!exp) return;
      setAppxExpId(exp.id);
      const glbId = APPARATUS_LIST.find((a) => a.id === exp.apparatus)?.glb;
      const go = () => {
        // басқа 3D сахналарды жасырамыз — үстелде тек аспап тұрады
        setCustom3dMode(null);
        S.fuelCell3D.visible = false;
        S.thermiteDish.visible = false;
        S.thermiteHeat = 0;
        S.mainBeaker.visible = false;
        S.beakerModeGroup.visible = false; // BEAKER режимінің штативі де аспапты жаппасын
        S.bottlesGroup.visible = false; // алдындағы реактив бөтелкелері аспапты жаппасын
        S.extraGlbGroup.visible = true;
        if (focusTrial) frameTrial(S);
        else {
        const box = new THREE.Box3().setFromObject(S.extraGlbGroup);
        if (!box.isEmpty()) {
          const c = box.getCenter(new THREE.Vector3());
          const sz = box.getSize(new THREE.Vector3());
          // камера көру бұрышы тар (25°): аспап толық сыйып, сол жақтағы панельден оңға қарай тұрсын
          const d = Math.min(2.0, Math.max(0.75, Math.max(sz.x, sz.y * 1.25, sz.z) * 3.4));
          const sx = -d * 0.13;
          gsap.to(S.camera.position, { x: c.x + sx + d * 0.1, y: c.y + d * 0.22, z: c.z + d, duration: 0.6, ease: "power2.out" });
          gsap.to(S.controls.target, { x: c.x + sx, y: c.y, z: c.z, duration: 0.6, ease: "power2.out" });
        }
        }
        setLoadingModel(false);
        S.runner.start(exp.id, opts || {});
        setAppxSnap(S.runner.snapshot());
      };
      if (S.extraGlbId === glbId && S.runner) go();
      else {setLoadingModel(true); spawnGlbInstrument(glbId, go);}
    },
    [spawnGlbInstrument, focusTrial]
  );

  const resetReactor = useCallback((initialMol = { H2O: 8.0 }) => {
    const S = SRef.current;
    if (!S) return;
    for (const it of S.rigidItems) {
      S.dynamicShardsGroup.remove(it.mesh);
      S.world.removeBody(it.body);
    }
    S.rigidItems = [];
    S.brokenHolder.clear();
    S.shattered = false;
    S.blastReason = "";
    S.pourGrams = 0;
    S.pourLabel = "";
    S.pourLabelTtl = 0;
    setPourBadge("");
    S.reactionsMap = {};
    S.species = {};
    Object.entries(initialMol).forEach(([k, mol]) => {
      const m = BEAKER_CHEMICAL_MAP[k];
      S.species[k] = { mol, phase: m?.phase || "liquid", solubility: m?.solubility_kk || "Еріген" };
    });
    S.tempC = 22.0;
    S.mainBeaker.visible = !liveFlags.current.custom3dMode;
    setHeaterSliderC(22);
  }, []);

  const loadPresetExperiment = useCallback(
    (exp) => {
      setActiveExpId(exp.id);
      if (studioMode !== "nobook") switchStudioMode("nobook");
      setCustom3dMode(exp.custom3d || null);
      resetReactor(exp.initialMol);
      const S = SRef.current;
      if (S) {
        S.lampLit = Boolean(exp.lampLit);
        S.tempC = exp.custom3d === "thermite" ? 2480.0 : exp.lampLit ? 76.0 : 22.0;

        if (exp.custom3d === "fuel_cell") {
          setFuelCellMode("generating");
          setFuelCellPaused(false);
          S.fuelCell3D.visible = true;
          S.thermiteDish.visible = false;
          S.mainBeaker.visible = false;
          S.nobookPropsGroup.visible = false;
          S.precipGroup.visible = false;
          S.bubblesGroup.visible = false;
          gsap.to(S.camera.position, { x: -0.015, y: 0.165, z: 0.78, duration: 0.5, ease: "power2.out" });
          gsap.to(S.controls.target, { x: -0.015, y: 0.125, z: -0.02, duration: 0.5, ease: "power2.out" });
        } else if (exp.custom3d === "thermite") {
          S.fuelCell3D.visible = false;
          S.thermiteDish.visible = true;
          S.thermiteHeat = 0.68;
          S.mainBeaker.visible = false;
          S.nobookPropsGroup.visible = true;
          S.precipGroup.visible = false;
          S.bubblesGroup.visible = false;
          S.spawnBottles(exp.reagents, false);
          gsap.to(S.camera.position, { x: -0.04, y: 0.21, z: 1.02, duration: 0.5, ease: "power2.out" });
          gsap.to(S.controls.target, { x: -0.06, y: 0.155, z: -0.02, duration: 0.5, ease: "power2.out" });
        } else {
          S.fuelCell3D.visible = false;
          S.thermiteDish.visible = false;
          S.thermiteHeat = 0;
          S.nobookPropsGroup.visible = true;
          S.mainBeaker.visible = true;
          S.beakerPos.copy(exp.beakerOnStand ? S.standVesselPos : S.benchVesselPos);
          S.mainBeaker.position.copy(S.beakerPos);
          S.spawnBottles(exp.reagents, false);
          gsap.to(S.camera.position, { x: 0.045, y: 0.205, z: 1.18, duration: 0.5, ease: "power2.out" });
          gsap.to(S.controls.target, { x: 0.045, y: 0.16, z: 0, duration: 0.5, ease: "power2.out" });
        }
      }
      spawnGlbInstrument(exp.extraGlb);
    },
    [resetReactor, spawnGlbInstrument, studioMode, switchStudioMode]
  );

  const presetLoaded = useRef(null);
  useEffect(() => {
    if (!presetId || presetLoaded.current === SRef.current) return;
    const preset = READY_EXPERIMENTS.find(e => e.id === presetId);
    if (preset) {
      const id = requestAnimationFrame(() => {
        if (!SRef.current) return;
        presetLoaded.current = SRef.current;
        loadPresetExperiment(preset);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [presetId, loadPresetExperiment]);

  const addBottleToBench = (chemId) => {
    const S = SRef.current;
    if (!S) return;
    const chem = BEAKER_CHEMICAL_MAP[chemId];
    if (!chem) return;
    const existing = S.bottlesGroup.children.find((c) => c.userData?.chemId === chemId);
    if (existing) {
      gsap.fromTo(existing.scale, { x: 1.25, y: 1.25, z: 1.25 }, { x: 1, y: 1, z: 1, duration: 0.35 });
      return;
    }
    if (S.bottlesGroup.children.length >= 5) {
      S.bottlesGroup.remove(S.bottlesGroup.children[0]);
    }
    const idx = S.bottlesGroup.children.length;
    const b = buildPhotorealStopperedBottle(chem, false);
    const home = new THREE.Vector3(0.042 + (idx % 3) * 0.074, 0, 0.04 - Math.floor(idx / 3) * 0.105);
    b.position.copy(home);
    b.userData.home = home.clone();
    S.bottlesGroup.add(b);
  };

  const drawerItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (railTab === "vessels") {
      return APPARATUS_CATALOG.filter(
        (a) => !q || a.title_kk.toLowerCase().includes(q)
      );
    }
    if (railTab === "solids") {
      return BEAKER_CHEMICALS.filter(
        (c) => c.phase === "solid" && (!q || c.symbol.toLowerCase().includes(q) || c.name_kk.toLowerCase().includes(q))
      );
    }
    if (railTab === "liquids") {
      return BEAKER_CHEMICALS.filter(
        (c) => c.phase !== "solid" && (!q || c.symbol.toLowerCase().includes(q) || c.name_kk.toLowerCase().includes(q))
      );
    }
    return READY_EXPERIMENTS;
  }, [railTab, search]);

  const beakerCategoryChems = useMemo(
    () => BEAKER_CHEMICALS.filter((c) => c.cat === beakerCat),
    [beakerCat]
  );

  return (
    <div className={`wb3d-viewport mode-${studioMode}${focusTrial ? " qa-focused" : ""}`}>
      {/* PHOTOREALISTIC 3D WEBGL CANVAS */}
      <div ref={mountRef} className="wb3d-canvas-mount" />

      {/* TOP-LEFT: SEAMLESS STUDIO SWITCHER (NOBOOK 3D Үстел | BEAKER 3D Реактор | Зертхана Залы) */}
      {loadingModel && <div className="qa-loading" role="status">Аспап жүктелуде…</div>}
      <div className="wb3d-top-left">
        <div className={`wb3d-mode-pill ${studioMode === "beaker" ? "light-glass" : ""}`}>
          <button
            type="button"
            className={studioMode === "nobook" ? "is-active" : ""}
            onClick={() => switchStudioMode("nobook")}
          >
            <FlaskConical size={14} /> Құрастыру
          </button>
          <button
            type="button"
            className={studioMode === "beaker" ? "is-active" : ""}
            onClick={() => switchStudioMode("beaker")}
          >
            <Droplets size={14} /> BEAKER 3D
          </button>
          {onSwitchToFullRoom && (
            <button type="button" onClick={onSwitchToFullRoom}>
              <Layers size={14} /> 3D зал
            </button>
          )}
        </div>
        <button
          type="button"
          className={`wb3d-appx-toggle ${appxOpen ? "is-active" : ""}`}
          aria-expanded={appxOpen}
          onClick={() => {
            if (appxOpen && appxSnap) appxCommand("stop");
            if (!appxOpen) setDrawerOpen(false);
            setAppxOpen((v) => !v);
          }}
        >
          <Microscope size={14} /> Аспаптар · 36 тәжірибе
        </button>
        <a className="qa-back" href="#lab">Каталог</a>
      </div>

      {appxOpen && (
        <div className="surface-panel wb3d-appx-panel">
          <ApparatusExperimentsPanel
            apparatusId={appxId}
            onApparatus={(id) => {
              setAppxId(id);
              setAppxExpId("");
            }}
            expId={appxExpId}
            onExp={setAppxExpId}
            snap={appxSnap}
            onCommand={appxCommand}
          />
        </div>
      )}
      {appxOpen && appxSnap && (
        <div className="wb3d-appx-caption">
          {appxSnap.done ? `✓ ${appxSnap.result?.conclusion || ""}` : `${appxSnap.stepIdx + 1}/${appxSnap.stepCount} · ${appxSnap.stepText}`}
        </div>
      )}

      {/* =====================================================================
          MODE A: BEAKER / CHEMIST WHITE STUDIO HUD (exact v4_06s & v4_18s!)
         ===================================================================== */}
      {studioMode === "beaker" && !appxOpen && (
        <>
          {/* Top Dark Folder Card: CONTENTS | REACTIONS */}
          <div className="bk3d-folder-wrap">
            <div className="bk3d-folder-tabs">
              <button
                type="button"
                className={`bk3d-tab ${beakerHudTab === "contents" ? "is-active" : ""}`}
                onClick={() => setBeakerHudTab("contents")}
              >
                ҚҰРАМЫ
              </button>
              <button
                type="button"
                className={`bk3d-tab ${beakerHudTab === "reactions" ? "is-active" : ""}`}
                onClick={() => setBeakerHudTab("reactions")}
              >
                РЕАКЦИЯЛАР
              </button>
            </div>
            <div className="bk3d-folder-card">
              {beakerHudTab === "contents" ? (
                <table className="bk3d-table">
                  <thead>
                    <tr>
                      <th>Зат</th>
                      <th>Мөлшері</th>
                      <th>Күйі</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hud.species.slice(0, 4).map((sp) => (
                      <tr key={sp.id}>
                        <td className="chem-mono">{sp.symbol}</td>
                        <td className="chem-mono">{sp.mol.toFixed(2)} моль</td>
                        <td>{sp.solubility}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : hud.reactions.length === 0 ? (
                <div className="bk3d-empty">Реакция жоқ — төменнен екі реагент қосыңыз</div>
              ) : (
                <div className="bk3d-rxns">
                  {hud.reactions.slice(0, 3).map((r) => (
                    <div key={r.id} className="bk3d-rxn-row chem-mono">
                      <span>{r.eq}</span>
                      <em>{r.deltaH < 0 ? `${r.deltaH} кДж` : `+${r.deltaH} кДж`}</em>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Left Vertical Pill Controls (+ 1.0 - & Temp/pH) — exact v4_06s! */}
          <div className="bk3d-left-pills">
            <div className="bk3d-pill-capsule">
              <button
                type="button"
                onClick={() => setDoseScale((d) => Math.min(2.5, Number((d + 0.5).toFixed(1))))}
              >
                <Plus size={15} />
              </button>
              <span className="chem-mono">{doseScale.toFixed(1)}</span>
              <button
                type="button"
                onClick={() => setDoseScale((d) => Math.max(0.5, Number((d - 0.5).toFixed(1))))}
              >
                <Minus size={15} />
              </button>
            </div>

            <div className="bk3d-pill-readout chem-mono">
              <span>{hud.tempC.toFixed(0)}°C</span>
              <span>pH {hud.ph.toFixed(1)}</span>
            </div>
          </div>

          {/* Right Vertical Heater Slider — exact v4_06s! */}
          <div className="bk3d-right-slider">
            <input
              type="range"
              min="0"
              max="180"
              value={heaterSliderC}
              onChange={(e) => setHeaterSliderC(Number(e.target.value))}
              aria-label="Қыздырғыш"
            />
            <Flame size={16} />
          </div>

          {/* Bottom Slide-Up Chemical Swatches + 7 White Category Pills — exact v4_06s! */}
          <div className="bk3d-bottom-bar">
            <div className="bk3d-chem-swatches">
              {beakerCategoryChems.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="bk3d-swatch-btn"
                  style={{ "--sw": c.swatch || "#0284c7" }}
                  onMouseDown={() => startHoldDock(c.id)}
                  onMouseUp={stopHoldDock}
                  onMouseLeave={stopHoldDock}
                >
                  <span className="bk3d-sw-top" />
                  <strong className="chem-mono">{c.symbol}</strong>
                  <small>{c.name_kk.split("(")[0].trim()}</small>
                </button>
              ))}
            </div>

            <div className="bk3d-white-pills">
              {BEAKER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`bk3d-white-pill ${beakerCat === cat.id ? "is-active" : ""}`}
                  onClick={() => setBeakerCat(cat.id)}
                >
                  {cat.label_kk.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {pourBadge && !hud.shattered && <div className="wb3d-pour-badge chem-mono">{pourBadge}</div>}

      {/* =====================================================================
          MODE B: NOBOOK DARK-SLATE 3D SANDBOX HUD + 2-COLUMN ICON DRAWER
         ===================================================================== */}
      {studioMode === "nobook" && (
        <>
          {/* Quick 1-Click Preset Strip (minimal, sleek dark glass pills) */}
          <div className="nb3d-quick-strip" style={appxOpen ? { display: "none" } : undefined}>
            {[
              { id: "exp_boil_sublimation", label: "Қайнау" },
              { id: "exp_fuel_cell", label: "Отын элементі" },
              { id: "exp_thermite", label: "Термит 2500°C" },
              { id: "exp_golden_rain", label: "Алтын жаңбыр" },
            ].map((item) => {
              const ex = READY_EXPERIMENTS.find((r) => r.id === item.id);
              if (!ex) return null;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={activeExpId === item.id ? "is-active" : ""}
                  onClick={() => loadPresetExperiment(ex)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Minimal Floating Vessel Telemetry (just like v2_02s!) */}
          {custom3dMode !== "fuel_cell" && !appxOpen && (
            <div className="nb3d-vessel-tag chem-mono">
              {custom3dMode === "thermite" ? (
                <>
                  <div>2Al + Fe₂O₃ → Al₂O₃ + 2Fe</div>
                  <div>temp: {hud.tempC.toFixed(0)} °C · ΔH = −852 кДж</div>
                </>
              ) : (
                <>
                  <div>
                    {hud.species.slice(0, 2).map((s) => `${s.symbol}`).join(" + ") || "Бос стақан"}
                  </div>
                  <div>temp: {hud.tempC.toFixed(1)} °C</div>
                  <div>pH: {hud.ph.toFixed(2)} · {hud.volMl} мл</div>
                  {hud.reactions[0] && <div className="nb3d-eq">{hud.reactions[0].eq}</div>}
                </>
              )}
            </div>
          )}

          {/* Fuel Cell Bottom Pill Bar: [⏸ | Реакция | Ток өндіру | Тепе-теңдік] (exact video_3 00:08!) */}
          {custom3dMode === "fuel_cell" && (
            <div className="nb3d-fc-pillbar">
              <button
                type="button"
                className="fc-pause-btn"
                onClick={() => setFuelCellPaused((p) => !p)}
                aria-label={fuelCellPaused ? "Жалғастыру" : "Кідірту"}
              >
                {fuelCellPaused ? <Play size={15} /> : <Pause size={15} />}
              </button>
              <button
                type="button"
                className={fuelCellMode === "reacting" ? "is-active" : ""}
                onClick={() => {
                  setFuelCellPaused(false);
                  setFuelCellMode("reacting");
                }}
              >
                Реакция
              </button>
              <button
                type="button"
                className={fuelCellMode === "generating" ? "is-active" : ""}
                onClick={() => {
                  setFuelCellPaused(false);
                  setFuelCellMode("generating");
                }}
              >
                Ток өндіру
              </button>
              <button
                type="button"
                className={fuelCellMode === "equilibrium" ? "is-active" : ""}
                onClick={() => {
                  setFuelCellPaused(false);
                  setFuelCellMode("equilibrium");
                }}
              >
                Тепе-теңдік
              </button>
            </div>
          )}

          {/* Right Collapsible NOBOOK Vertical-Rail + 2-Column Glass Grid Drawer (exact v2_06s & v3_06s!) */}
          <button
            type="button"
            className={"wb3d-drawer-toggle" + (drawerOpen ? " expanded" : "")}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? "Құралдарды жабу" : "Құралдарды ашу"}
          >
            {drawerOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>

          <aside className={`nb3d-drawer ${drawerOpen ? "is-open" : ""}`}>
            {/* Left Vertical Icon Strip */}
            <div className="nb3d-icon-rail">
              <button
                type="button"
                className={railTab === "vessels" ? "is-active" : ""}
                onClick={() => setRailTab("vessels")}
              >
                <TestTubes size={20} />
                <span>Құралдар</span>
              </button>
              <button
                type="button"
                className={railTab === "solids" ? "is-active" : ""}
                onClick={() => setRailTab("solids")}
              >
                <Package size={20} />
                <span>Қатты</span>
              </button>
              <button
                type="button"
                className={railTab === "liquids" ? "is-active" : ""}
                onClick={() => setRailTab("liquids")}
              >
                <Droplets size={20} />
                <span>Сұйық</span>
              </button>
              <button
                type="button"
                className={railTab === "presets" ? "is-active" : ""}
                onClick={() => setRailTab("presets")}
              >
                <Sparkles size={20} />
                <span>Тәжірибе</span>
              </button>
            </div>

            {/* Right 2-Column Visual Grid */}
            <div className="nb3d-grid-pane">
              {railTab !== "presets" && (
                <div className="nb3d-search">
                  <Search size={14} />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Іздеу…"
                  />
                </div>
              )}

              {railTab === "vessels" && (
                <div className="nb3d-2col-grid">
                  {drawerItems.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      className="nb3d-square-card"
                      onClick={() => spawnGlbInstrument(ap.id)}
                    >
                      <img src={ap.thumb} alt="" loading="lazy" />
                      <span>{ap.title_kk.split("(")[0].trim()}</span>
                    </button>
                  ))}
                </div>
              )}

              {(railTab === "solids" || railTab === "liquids") && (
                <div className="nb3d-2col-grid">
                  {drawerItems.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="nb3d-square-card chem"
                      onClick={() => addBottleToBench(c.id)}
                    >
                      <div className="nb3d-bottle-preview" style={{ "--c": c.swatch || "#38bdf8" }}>
                        <strong className="chem-mono">{c.symbol}</strong>
                      </div>
                      <span>{c.name_kk.split("(")[0].trim()}</span>
                    </button>
                  ))}
                </div>
              )}

              {railTab === "presets" && (
                <div className="nb3d-preset-list">
                  {READY_EXPERIMENTS.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      className={`wb3d-exp-card ${activeExpId === ex.id ? "is-active" : ""}`}
                      onClick={() => loadPresetExperiment(ex)}
                    >
                      <div>
                        <strong>{ex.title}</strong>
                        <span className="chem-mono">{ex.eq}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </>
      )}

      {/* BOTTOM-LEFT: SHARED COMPACT CONTROLS */}
      <div className="wb3d-bottom-left">
        <button
          type="button"
          className={`wb3d-ctrl-pill ${showMicroIons ? "is-on" : ""}`}
          onClick={() => setShowMicroIons((v) => !v)}
        >
          <Atom size={14} /> Иондар 3D
        </button>
        <button
          type="button"
          className="wb3d-ctrl-pill"
          aria-label={muted ? "Дыбысты қосу" : "Дыбысты өшіру"}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
        <button
          type="button"
          className="wb3d-ctrl-pill"
          aria-label="Бастапқы күйге қайтару"
          onClick={() => resetReactor({ H2O: 8.0 })}
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {toast && <div className="wb3d-toast">{toast}</div>}

      {/* SHATTERED GLASS RESET (exact v4_18s pink circular ↻ reset!) */}
      {hud.shattered && (
        <div className="bk3d-shatter-center">
          <button
            type="button"
            className="bk3d-pink-reset"
            onClick={() => resetReactor({ H2O: 8.0 })}
            aria-label="Жаңа стақан"
          >
            <RotateCcw size={34} />
          </button>
          <p>{hud.blastReason}</p>
        </div>
      )}
    </div>
  );
}
