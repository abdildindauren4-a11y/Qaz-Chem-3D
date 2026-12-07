import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const LAB_STATIONS = [
  {
    id: "overview",
    short_kk: "Жалпы зал",
    title_kk: "Толық 3D Химия Зертханасы",
    desc_kk: "Тінтуірмен еркін айналдырып қараңыз, бекетті таңдаңыз немесе WASD пернелерімен зертханашыны жүргізіңіз.",
    camPos: [-2.65, 2.42, 4.05],
    target: [0.15, 1.15, -0.45],
    pinPos: null,
    standPos: [-0.95, 0, 1.26],
    standYaw: -0.46,
  },
  {
    id: "Station_FumeHood",
    short_kk: "Тартпа шкаф",
    title_kk: "Тартпа шкаф (Реакция және тұнба)",
    desc_kk: "Қышқылдар, сілтілер мен газдар бөлінетін реакциялар жүргізіледі.",
    camPos: [2.12, 1.54, -0.52],
    target: [1.96, 1.24, -2.18],
    pinPos: [2.18, 1.58, -2.35],
    anchorMesh: "Active_ReactionFlask",
    standPos: [1.56, 0, -1.78],
    standYaw: 0.56,
  },
  {
    id: "Station_Titration",
    short_kk: "Титрлеу",
    title_kk: "Қышқылдық-негіздік титрлеу",
    desc_kk: "50 мл бюретка және pH-метр арқылы эквиваленттік нүктені анықтау.",
    camPos: [-1.18, 1.42, 1.88],
    target: [-1.34, 1.22, 0.58],
    pinPos: [-1.22, 1.68, 0.48],
    anchorMesh: "Active_TitrationFlask",
    standPos: [-1.66, 0, 0.98],
    standYaw: 0.54,
  },
  {
    id: "Station_FlameBunsen",
    short_kk: "Жалын",
    title_kk: "Бунзен жанарғысы (Жалын сынағы)",
    desc_kk: "Катиондардың (Li⁺, Na⁺, K⁺, Ca²⁺, Ba²⁺, Cu²⁺) жалын түсін сынау.",
    camPos: [-0.38, 1.40, 1.84],
    target: [-0.54, 1.22, 0.58],
    pinPos: [-0.42, 1.58, 0.50],
    anchorMesh: "Active_FlorenceFlask",
    standPos: [-0.88, 0, 0.98],
    standYaw: 0.54,
  },
  {
    id: "Station_Analytical",
    short_kk: "Таразы",
    title_kk: "Аналитикалық таразы (0.0001 г)",
    desc_kk: "Қатты реактив массасын дәл өлшеп, стандартты ерітінді дайындау.",
    camPos: [0.42, 1.38, 1.78],
    target: [0.24, 1.18, 0.54],
    pinPos: [0.28, 1.54, 0.44],
    anchorMesh: "Apparatus_BalanceGlassChamber",
    standPos: [-0.06, 0, 0.98],
    standYaw: 0.54,
  },
  {
    id: "Station_Electrochem",
    short_kk: "Гальваника",
    title_kk: "Даниэль-Якоби гальваникалық элементі",
    desc_kk: "Жартылай ұяшықтар, тұзды көпірше және Нернст ЭҚК вольтметрі.",
    camPos: [0.88, 1.38, 1.76],
    target: [1.04, 1.16, 0.58],
    pinPos: [0.96, 1.22, 0.52],
    anchorMesh: "Galvanic_SaltBridge",
    standPos: [1.36, 0, 0.98],
    standYaw: -0.54,
  },
  {
    id: "Station_Distillation",
    short_kk: "Дистилляция",
    title_kk: "Либих айдау қондырғысы",
    desc_kk: "Сұйық қоспаларды буландыру және конденсациялау қондырғысы.",
    camPos: [-2.42, 1.48, -0.68],
    target: [-2.36, 1.22, -2.18],
    pinPos: [-2.62, 1.48, -2.42],
    anchorMesh: "Dist_CondenserOuter",
    standPos: [-2.02, 0, -1.78],
    standYaw: -0.54,
  },
  {
    id: "Station_Kipps",
    short_kk: "Кипп аппараты",
    title_kk: "Кипп газ өндіру аппараты (H₂ / CO₂)",
    desc_kk: "Үш сфералы шыны реактор және GHS таңбаланған реактивтер бекеті.",
    camPos: [-1.62, 1.44, -0.82],
    target: [-1.56, 1.20, -2.18],
    pinPos: [-1.88, 1.44, -2.36],
    anchorMesh: "Kipps_ThreeGlobe",
    standPos: [-1.24, 0, -1.78],
    standYaw: -0.54,
  },
];

function computeLabPath(x0, z0, x1, z1) {
  // Route cleanly around central island bench: x in [-1.98, +1.98], z in [-0.62, +0.98]
  const crossesIsland = (z0 > 0.88 && z1 < -0.52) || (z0 < -0.52 && z1 > 0.88);
  if (crossesIsland) {
    const sideX = x0 + x1 >= 0 ? 2.28 : -2.28;
    const zStartAisle = z0 > 0 ? 1.24 : -1.54;
    const zEndAisle = z1 > 0 ? 1.24 : -1.54;
    return [
      [sideX, zStartAisle],
      [sideX, zEndAisle],
      [x1, z1],
    ];
  }
  return [[x1, z1]];
}

function clampLabWalkable(nx, nz, prevX, prevZ) {
  let x = Math.max(-3.25, Math.min(3.25, nx));
  let z = Math.max(-1.82, Math.min(2.75, nz));
  // Keep outside central island bench AABB: x in [-2.02, +2.02], z in [-0.66, +1.00]
  if (x > -2.02 && x < 2.02 && z > -0.66 && z < 1.00) {
    const dxL = Math.abs(x - -2.02);
    const dxR = Math.abs(2.02 - x);
    const dzB = Math.abs(z - -0.66);
    const dzF = Math.abs(1.00 - z);
    const m = Math.min(dxL, dxR, dzB, dzF);
    if (m === dzF) z = 1.00;
    else if (m === dzB) z = -0.66;
    else if (m === dxL) x = -2.02;
    else x = 2.02;
  }
  if (Number.isNaN(x) || Number.isNaN(z)) return [prevX, prevZ];
  return [x, z];
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export default function LabRoom3DStage({
  activeStation = "overview",
  onSelectStation,
  labVisualState,
  showLabels = true,
  compactHud = false,
}) {
  const containerRef = useRef(null);
  const sceneRefs = useRef({
    camera: null,
    controls: null,
    meshes: {},
    precipitateGroup: null,
    bubbleGroup: null,
    flameLight: null,
    flight: null,
    chemist: {
      group: null,
      mixer: null,
      actions: {},
      currentClip: "",
      waypoints: [],
      targetYaw: 2.62,
      workClip: "Swirl_And_Pour",
      fingerA: null,
      fingerB: null,
      propHolder: null,
      propLiqMeshes: [],
      heldProp: "erlenmeyer",
      patrolMode: false,
      patrolIdx: 1,
      patrolWait: 0,
      followCam: false,
    },
  });

  const [loadStatus, setLoadStatus] = useState("loading");
  const [pinCoords, setPinCoords] = useState([]);
  const [chemistWorkClip, setChemistWorkClip] = useState("Swirl_And_Pour");
  const [chemistProp, setChemistProp] = useState("erlenmeyer"); // "erlenmeyer" | "beaker" | "none"
  const [patrolMode, setPatrolMode] = useState(false);
  const [followChemist, setFollowChemist] = useState(false);
  const [isWalkingState, setIsWalkingState] = useState(false);

  const playChemistClip = (clipName) => {
    const ch = sceneRefs.current.chemist;
    if (!ch || !ch.actions[clipName] || ch.currentClip === clipName) return;
    const nextAct = ch.actions[clipName];
    const prevAct = ch.currentClip ? ch.actions[ch.currentClip] : null;
    nextAct.enabled = true;
    nextAct.setEffectiveTimeScale(1);
    nextAct.setEffectiveWeight(1);
    if (!prevAct) {
      nextAct.reset().play();
      if (ch.mixer) ch.mixer.update(0.36);
    } else {
      nextAct.reset().play();
      prevAct.crossFadeTo(nextAct, 0.22, false);
    }
    ch.currentClip = clipName;
  };

  // Sync UI state refs
  useEffect(() => {
    const ch = sceneRefs.current.chemist;
    ch.workClip = chemistWorkClip;
    if (ch.waypoints.length === 0) {
      playChemistClip(chemistWorkClip);
    }
  }, [chemistWorkClip]);

  useEffect(() => {
    sceneRefs.current.chemist.patrolMode = patrolMode;
    if (patrolMode) {
      const nextSt = LAB_STATIONS[1];
      const ch = sceneRefs.current.chemist;
      if (ch.group && nextSt?.standPos) {
        ch.waypoints = computeLabPath(ch.group.position.x, ch.group.position.z, nextSt.standPos[0], nextSt.standPos[2]);
        ch.targetYaw = nextSt.standYaw;
        ch.patrolIdx = 1;
        ch.patrolWait = 0;
      }
    }
  }, [patrolMode]);

  useEffect(() => {
    sceneRefs.current.chemist.followCam = followChemist;
  }, [followChemist]);

  // Swap 3D glassware held in Chemist's gloved right hand
  useEffect(() => {
    const ch = sceneRefs.current.chemist;
    ch.heldProp = chemistProp;
    if (!ch.propHolder) return;
    while (ch.propHolder.children.length) ch.propHolder.remove(ch.propHolder.children[0]);
    ch.propLiqMeshes = [];
    if (chemistProp === "none") return;

    const url =
      chemistProp === "beaker"
        ? "/models/apparatus/beaker_400ml.glb"
        : "/models/apparatus/erlenmeyer_250ml.glb";
    new GLTFLoader().load(url, (g) => {
      if (!sceneRefs.current.chemist.propHolder || sceneRefs.current.chemist.heldProp !== chemistProp) return;
      const prop = g.scene;
      prop.scale.setScalar(chemistProp === "beaker" ? 0.80 : 0.94);
      const liqMeshes = [];
      prop.traverse((m) => {
        if (!m.isMesh) return;
        const mn = m.material?.name || "";
        if (mn.startsWith("GLASS_")) {
          m.material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            opacity: 0.28,
            transparent: true,
            roughness: 0.04,
            ior: 1.47,
            reflectivity: 0.95,
            clearcoat: 1.0,
            depthWrite: false,
          });
        } else if (mn.startsWith("LIQ_")) {
          const initHex = labVisualState?.reactionColor || labVisualState?.titrationColor || "#ec4899";
          m.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(initHex),
            opacity: 0.85,
            transparent: true,
            roughness: 0.06,
            ior: 1.34,
            clearcoat: 0.85,
            depthWrite: false,
          });
          liqMeshes.push(m);
        }
      });
      sceneRefs.current.chemist.propLiqMeshes = liqMeshes;
      sceneRefs.current.chemist.propHolder.add(prop);
    });
  }, [chemistProp, loadStatus]);

  // Initialize Three.js WebGL scene & load Blender MCP chemlab_room.glb + Photoreal Chemist Character
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 880;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c131d);
    scene.fog = new THREE.FogExp2(0x0c131d, 0.026);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 60);
    camera.position.set(-2.65, 2.42, 4.05);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.15, 1.15, -0.45);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 0.55;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;

    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.35);
    scene.add(hemi);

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

    const flameLight = new THREE.PointLight(0x38bdf8, 1.8, 1.8);
    flameLight.position.set(-0.38, 1.14, 0.50);
    scene.add(flameLight);

    const precipitateGroup = new THREE.Group();
    precipitateGroup.position.set(1.92, 1.032, -2.42);
    scene.add(precipitateGroup);

    const bubbleGroup = new THREE.Group();
    bubbleGroup.position.set(1.92, 1.04, -2.42);
    scene.add(bubbleGroup);

    const pGeo = new THREE.DodecahedronGeometry(0.0045, 0);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    for (let i = 0; i < 90; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      const r = Math.sqrt(Math.random()) * 0.056;
      const a = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(a) * r, Math.random() * 0.016, Math.sin(a) * r);
      m.userData = { baseY: m.position.y, phase: Math.random() * Math.PI * 2 };
      precipitateGroup.add(m);
    }
    precipitateGroup.visible = false;

    const bGeo = new THREE.SphereGeometry(0.0048, 10, 10);
    const bMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.72,
      roughness: 0.1,
    });
    for (let i = 0; i < 75; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      const r = Math.sqrt(Math.random()) * 0.048;
      const a = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(a) * r, Math.random() * 0.24, Math.sin(a) * r);
      m.userData = { speed: 0.06 + Math.random() * 0.09, radius: r, angle: a };
      bubbleGroup.add(m);
    }
    bubbleGroup.visible = false;

    sceneRefs.current.camera = camera;
    sceneRefs.current.controls = controls;
    sceneRefs.current.meshes = {};
    sceneRefs.current.precipitateGroup = precipitateGroup;
    sceneRefs.current.precipitateMat = pMat;
    sceneRefs.current.bubbleGroup = bubbleGroup;
    sceneRefs.current.bubbleMat = bMat;
    sceneRefs.current.flameLight = flameLight;
    sceneRefs.current.flight = null;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = roomEnvTex;
    scene.environmentIntensity = 0.65;

    const styleApparatusScene = (subScene, meshMap) => {
      subScene.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        meshMap[child.name] = child;
        const mName = child.material?.name || "";
        if (mName.startsWith("GLASS_")) {
          const col = child.material.color ? child.material.color.clone() : new THREE.Color(0xffffff);
          child.material = new THREE.MeshPhysicalMaterial({
            color: col,
            opacity: mName.includes("Amber") ? 0.62 : 0.28,
            transparent: true,
            roughness: mName.includes("Joint") || mName.includes("Frost") ? 0.34 : 0.04,
            metalness: 0.08,
            ior: 1.47,
            reflectivity: 0.95,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            depthWrite: false,
          });
        } else if (mName.startsWith("LIQ_")) {
          const col = child.material.color ? child.material.color.clone() : new THREE.Color(0x38bdf8);
          child.material = new THREE.MeshPhysicalMaterial({
            color: col,
            opacity: 0.84,
            transparent: true,
            roughness: 0.06,
            ior: 1.34,
            clearcoat: 0.8,
            depthWrite: false,
          });
        }
      });
    };

    const loader = new GLTFLoader();
    loader.load(
      "/models/chemlab_room.glb",
      (gltf) => {
        const model = gltf.scene;
        const meshMap = {};
        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            meshMap[child.name] = child;
            if (
              child.name.includes("Glass") ||
              child.name.includes("Flask") ||
              child.name.includes("Beaker") ||
              child.name.includes("Burette") ||
              child.name.includes("Sash") ||
              child.name.includes("CondenserOuter")
            ) {
              if (!child.name.includes("Liquid")) {
                child.material = child.material.clone();
                child.material.transparent = true;
                child.material.opacity = 0.30;
                child.material.depthWrite = false;
                child.material.roughness = 0.06;
              }
            }
            if (child.name.includes("Liquid") || child.name.includes("Flame")) {
              child.material = child.material.clone();
              child.material.transparent = true;
            }
          }
        });
        scene.add(model);
        sceneRefs.current.meshes = meshMap;

        loader.load("/models/apparatus/kipps_apparatus.glb", (kGltf) => {
          const kObj = kGltf.scene;
          kObj.position.set(-1.92, 0.932, -2.36);
          kObj.scale.setScalar(0.95);
          styleApparatusScene(kObj, meshMap);
          scene.add(kObj);
        });
        loader.load("/models/apparatus/ghs_reagent_bottles.glb", (bGltf) => {
          const bObj = bGltf.scene;
          bObj.position.set(-1.64, 0.932, -2.36);
          bObj.scale.setScalar(0.92);
          styleApparatusScene(bObj, meshMap);
          scene.add(bObj);
        });
        loader.load("/models/apparatus/dewar_liquid_nitrogen.glb", (dGltf) => {
          const dObj = dGltf.scene;
          dObj.position.set(3.46, 0.0, -2.32);
          dObj.scale.setScalar(1.35);
          styleApparatusScene(dObj, meshMap);
          scene.add(dObj);
        });
        loader.load("/models/apparatus/uv_vis_spectrophotometer.glb", (sGltf) => {
          const sObj = sGltf.scene;
          sObj.position.set(0.02, 0.932, 0.44);
          sObj.scale.setScalar(0.95);
          styleApparatusScene(sObj, meshMap);
          scene.add(sObj);
        });

        // Spawn Photorealistic Rigged 3D Laboratory Chemist Character inside the Lab!
        loader.load("/models/apparatus/lab_chemist_character.glb", (cGltf) => {
          const cGroup = new THREE.Group();
          const initSt = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];
          cGroup.position.set(initSt.standPos[0], 0, initSt.standPos[2]);
          cGroup.rotation.y = initSt.standYaw;

          const cModel = cGltf.scene;
          let fingerA = null;
          let fingerB = null;
          cModel.traverse((node) => {
            if (node.isBone) {
              if (node.name === "finger3_1_R" || node.name === "finger3-1.R" || node.name === "finger3_1R") fingerA = node;
              if (node.name === "finger3_3_R" || node.name === "finger3-3.R" || node.name === "finger3_3R" || node.name === "Hand_R") {
                if (!fingerB || node.name.startsWith("finger3")) fingerB = node;
              }
            }
            if (node.isMesh) {
              node.castShadow = !node.name.includes("Lens");
              node.receiveShadow = true;
              node.frustumCulled = false;
            }
          });
          cGroup.add(cModel);

          const propHolder = new THREE.Group();
          cGroup.add(propHolder);

          const mixer = new THREE.AnimationMixer(cModel);
          const actMap = {};
          for (const clip of cGltf.animations || []) {
            actMap[clip.name] = mixer.clipAction(clip);
          }
          const chRef = sceneRefs.current.chemist;
          chRef.group = cGroup;
          chRef.mixer = mixer;
          chRef.actions = actMap;
          chRef.fingerA = fingerA;
          chRef.fingerB = fingerB;
          chRef.propHolder = propHolder;
          chRef.targetYaw = initSt.standYaw;
          chRef.currentClip = "";

          scene.add(cGroup);
          const startClip = actMap[chRef.workClip] ? chRef.workClip : "Idle_Breathe";
          playChemistClip(startClip);

          // Trigger held Erlenmeyer flask attachment on initial spawn
          if (chRef.heldProp !== "none") {
            const pUrl =
              chRef.heldProp === "beaker"
                ? "/models/apparatus/beaker_400ml.glb"
                : "/models/apparatus/erlenmeyer_250ml.glb";
            loader.load(pUrl, (pg) => {
              if (!chRef.propHolder || chRef.heldProp === "none") return;
              while (chRef.propHolder.children.length) chRef.propHolder.remove(chRef.propHolder.children[0]);
              const prop = pg.scene;
              prop.scale.setScalar(chRef.heldProp === "beaker" ? 0.80 : 0.94);
              const liqs = [];
              prop.traverse((m) => {
                if (!m.isMesh) return;
                const mn = m.material?.name || "";
                if (mn.startsWith("GLASS_")) {
                  m.material = new THREE.MeshPhysicalMaterial({
                    color: 0xffffff,
                    opacity: 0.28,
                    transparent: true,
                    roughness: 0.04,
                    ior: 1.47,
                    reflectivity: 0.95,
                    clearcoat: 1.0,
                    depthWrite: false,
                  });
                } else if (mn.startsWith("LIQ_")) {
                  m.material = new THREE.MeshPhysicalMaterial({
                    color: new THREE.Color(0xec4899),
                    opacity: 0.85,
                    transparent: true,
                    roughness: 0.06,
                    ior: 1.34,
                    clearcoat: 0.85,
                    depthWrite: false,
                  });
                  liqs.push(m);
                }
              });
              chRef.propLiqMeshes = liqs;
              chRef.propHolder.add(prop);
            });
          }
        });

        if (meshMap.Active_ReactionFlask) {
          const wp = new THREE.Vector3();
          meshMap.Active_ReactionFlask.getWorldPosition(wp);
          precipitateGroup.position.set(wp.x, wp.y + 0.008, wp.z);
          bubbleGroup.position.set(wp.x, wp.y + 0.015, wp.z);
        }
        setLoadStatus("ready");
      },
      undefined,
      () => {
        setLoadStatus("error");
      }
    );

    // Keyboard WASD / Arrow Keys locomotion for Chemist
    const keysDown = new Set();
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        keysDown.add(k);
        sceneRefs.current.chemist.waypoints = [];
        if (sceneRefs.current.chemist.patrolMode) {
          sceneRefs.current.chemist.patrolMode = false;
          setPatrolMode(false);
        }
      }
    };
    const onKeyUp = (e) => {
      keysDown.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Raycasting click on 3D objects to jump directly to station (and walk Chemist there!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const nm = hit.object?.name || "";
        if (nm.includes("Kipps") || nm.includes("Bottle_") || nm.includes("GL45_")) {
          onSelectStation && onSelectStation("Station_Kipps");
          break;
        }
        if (nm.includes("FH_") || nm.includes("Reaction") || nm.includes("TestTube") || nm.includes("Hotplate")) {
          onSelectStation && onSelectStation("Station_FumeHood");
          break;
        }
        if (nm.includes("Titration") || nm.includes("Burette") || nm.includes("PhMeter")) {
          onSelectStation && onSelectStation("Station_Titration");
          break;
        }
        if (nm.includes("Bunsen") || nm.includes("Tripod") || nm.includes("Florence")) {
          onSelectStation && onSelectStation("Station_FlameBunsen");
          break;
        }
        if (nm.includes("Balance") || nm.includes("Volumetric")) {
          onSelectStation && onSelectStation("Station_Analytical");
          break;
        }
        if (nm.includes("Galvanic") || nm.includes("Electrode")) {
          onSelectStation && onSelectStation("Station_Electrochem");
          break;
        }
        if (nm.includes("Dist_")) {
          onSelectStation && onSelectStation("Station_Distillation");
          break;
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let frameCounter = 0;
    const clock = new THREE.Clock();
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const camFwd = new THREE.Vector3();
    const camRight = new THREE.Vector3();

    const animate = () => {
      const dt = Math.min(0.18, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const fl = sceneRefs.current.flight;
      if (fl) {
        fl.progress = Math.min(1, fl.progress + dt * 1.85);
        const ease = 1 - Math.pow(1 - fl.progress, 3);
        camera.position.lerpVectors(fl.startPos, fl.endPos, ease);
        controls.target.lerpVectors(fl.startTarget, fl.endTarget, ease);
        if (fl.progress >= 1) {
          sceneRefs.current.flight = null;
        }
      }

      // Update Chemist Locomotion, Skeletal Mixer & Gloved Hand Glassware Grip
      const ch = sceneRefs.current.chemist;
      if (ch.group && ch.mixer) {
        let moving = false;

        // 1. WASD / Arrow manual walking relative to camera yaw
        const fwdIn = (keysDown.has("w") || keysDown.has("arrowup") ? 1 : 0) - (keysDown.has("s") || keysDown.has("arrowdown") ? 1 : 0);
        const strIn = (keysDown.has("d") || keysDown.has("arrowright") ? 1 : 0) - (keysDown.has("a") || keysDown.has("arrowleft") ? 1 : 0);
        if (fwdIn !== 0 || strIn !== 0) {
          camera.getWorldDirection(camFwd);
          camFwd.y = 0;
          if (camFwd.lengthSq() < 1e-5) camFwd.set(0, 0, -1);
          camFwd.normalize();
          camRight.set(-camFwd.z, 0, camFwd.x);
          const moveX = camFwd.x * fwdIn + camRight.x * strIn;
          const moveZ = camFwd.z * fwdIn + camRight.z * strIn;
          const mLen = Math.hypot(moveX, moveZ);
          if (mLen > 1e-4) {
            const speed = 1.42;
            const [nx, nz] = clampLabWalkable(
              ch.group.position.x + (moveX / mLen) * speed * dt,
              ch.group.position.z + (moveZ / mLen) * speed * dt,
              ch.group.position.x,
              ch.group.position.z
            );
            ch.group.position.set(nx, 0, nz);
            const desiredYaw = Math.atan2(moveX, moveZ);
            ch.group.rotation.y = lerpAngle(ch.group.rotation.y, desiredYaw, Math.min(1, dt * 11));
            ch.targetYaw = desiredYaw;
            moving = true;
          }
        } else if (ch.waypoints.length > 0) {
          // 2. Smart Aisle Waypoint Pathfinding around Central Island Bench
          const [wx, wz] = ch.waypoints[0];
          const dx = wx - ch.group.position.x;
          const dz = wz - ch.group.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.045) {
            ch.group.position.set(wx, 0, wz);
            ch.waypoints.shift();
          } else {
            const step = Math.min(dist, 1.32 * dt);
            ch.group.position.x += (dx / dist) * step;
            ch.group.position.z += (dz / dist) * step;
            const desiredYaw = Math.atan2(dx, dz);
            ch.group.rotation.y = lerpAngle(ch.group.rotation.y, desiredYaw, Math.min(1, dt * 10));
            moving = true;
          }
        } else {
          // Arrived at station: face apparatus & optionally advance autonomous Lab Patrol
          ch.group.rotation.y = lerpAngle(ch.group.rotation.y, ch.targetYaw, Math.min(1, dt * 7));
          if (ch.patrolMode) {
            ch.patrolWait += dt;
            if (ch.patrolWait > 3.8) {
              ch.patrolWait = 0;
              ch.patrolIdx = (ch.patrolIdx % (LAB_STATIONS.length - 1)) + 1;
              const nxt = LAB_STATIONS[ch.patrolIdx];
              ch.waypoints = computeLabPath(ch.group.position.x, ch.group.position.z, nxt.standPos[0], nxt.standPos[2]);
              ch.targetYaw = nxt.standYaw;
            }
          }
        }

        playChemistClip(moving ? "Walk_Cycle" : ch.workClip);
        ch.mixer.update(dt);
        ch.group.updateMatrixWorld(true);

        // 3. Sub-millimeter Palm Centroid Tracking for Held Glassware inside Right Nitrile Glove
        if (ch.propHolder && ch.fingerA && ch.fingerB) {
          ch.fingerA.getWorldPosition(tmpA);
          ch.fingerB.getWorldPosition(tmpB);
          ch.group.worldToLocal(tmpA);
          ch.group.worldToLocal(tmpB);
          tmpA.add(tmpB).multiplyScalar(0.5);
          const isBeaker = ch.heldProp === "beaker";
          tmpA.x += isBeaker ? 0.018 : 0.015;
          tmpA.y += isBeaker ? -0.076 : -0.118;
          tmpA.z += 0.012;
          ch.propHolder.position.copy(tmpA);
          if (!moving && ch.workClip === "Swirl_And_Pour") {
            const sw = Math.sin(elapsed * 5.2);
            const pour = Math.max(0, Math.sin(elapsed * 2.1 - 0.8));
            ch.propHolder.rotation.set(0.08 * sw + 0.36 * pour, 0, 0.12 * Math.cos(elapsed * 5.2) - 0.20 * pour);
          } else {
            ch.propHolder.rotation.set(0.04, 0, -0.06);
          }
        }

        // Optional 3rd-person Follow Camera tracking Chemist
        if (ch.followCam && !sceneRefs.current.flight) {
          tmpB.set(ch.group.position.x, 1.38, ch.group.position.z);
          controls.target.lerp(tmpB, Math.min(1, dt * 6));
        }

        if (frameCounter % 10 === 0) {
          setIsWalkingState(moving);
        }
      }

      // Animate Bunsen Flame Flicker
      const meshes = sceneRefs.current.meshes;
      if (meshes.Active_BunsenFlameOuter) {
        const s = 1 + Math.sin(elapsed * 19.0) * 0.055 + Math.cos(elapsed * 13.0) * 0.035;
        meshes.Active_BunsenFlameOuter.scale.set(1, s, 1);
      }
      if (meshes.Active_BunsenFlameInner) {
        const s2 = 1 + Math.cos(elapsed * 23.0) * 0.06;
        meshes.Active_BunsenFlameInner.scale.set(1, s2, 1);
      }

      if (bubbleGroup.visible) {
        for (const b of bubbleGroup.children) {
          b.position.y += b.userData.speed * dt * 1.6;
          b.position.x = Math.cos(b.userData.angle + elapsed * 3.0) * b.userData.radius;
          if (b.position.y > 0.24) b.position.y = 0.01;
        }
      }

      if (precipitateGroup.visible) {
        for (const p of precipitateGroup.children) {
          p.rotation.y = elapsed * 0.4 + p.userData.phase;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      frameCounter += 1;
      if (frameCounter % 3 === 0 && container) {
        const cw = container.clientWidth || width;
        const chH = container.clientHeight || height;
        const projected = [];
        for (const st of LAB_STATIONS) {
          if (!st.pinPos) continue;
          const v = new THREE.Vector3(st.pinPos[0], st.pinPos[1], st.pinPos[2]);
          v.project(camera);
          if (v.z < 1.0 && v.x >= -0.98 && v.x <= 0.98 && v.y >= -0.95 && v.y <= 0.95) {
            projected.push({
              id: st.id,
              label: st.short_kk,
              x: (v.x * 0.5 + 0.5) * cw,
              y: (-v.y * 0.5 + 0.5) * chH,
            });
          }
        }
        setPinCoords(projected);
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 880;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Trigger smooth camera flight + walk Chemist to activeStation whenever activeStation changes!
  useEffect(() => {
    const { camera, controls, chemist } = sceneRefs.current;
    const station = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];
    if (camera && controls) {
      sceneRefs.current.flight = {
        progress: 0,
        startPos: camera.position.clone(),
        endPos: new THREE.Vector3(...station.camPos),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(...station.target),
      };
    }
    if (chemist.group && station.standPos) {
      chemist.patrolMode = false;
      setPatrolMode(false);
      const [tx, , tz] = station.standPos;
      const dist = Math.hypot(tx - chemist.group.position.x, tz - chemist.group.position.z);
      if (dist > 0.06) {
        chemist.waypoints = computeLabPath(chemist.group.position.x, chemist.group.position.z, tx, tz);
      } else {
        chemist.waypoints = [];
      }
      chemist.targetYaw = station.standYaw;
    }
  }, [activeStation]);

  // Apply dynamic chemical state (solution colors, precipitates, gas bubbles, titration level, flame test color + Chemist held flask!)
  useEffect(() => {
    const {
      meshes,
      precipitateGroup,
      precipitateMat,
      bubbleGroup,
      bubbleMat,
      flameLight,
      chemist,
    } = sceneRefs.current;
    if (!meshes || Object.keys(meshes).length === 0 || !labVisualState) return;

    if (labVisualState.reactionColor && meshes.Active_ReactionLiquid) {
      const col = new THREE.Color(labVisualState.reactionColor);
      meshes.Active_ReactionLiquid.material.color.copy(col);
      if (meshes.Active_ReactionLiquid.material.emissive) {
        meshes.Active_ReactionLiquid.material.emissive.copy(col).multiplyScalar(0.25);
      }
      meshes.Active_ReactionLiquid.material.opacity = 0.84;
      for (const lm of chemist.propLiqMeshes || []) {
        lm.material.color.copy(col);
      }
    }

    if (precipitateGroup && precipitateMat) {
      const hasPrecip = Boolean(labVisualState.precipitate?.present);
      precipitateGroup.visible = hasPrecip;
      if (hasPrecip && labVisualState.precipitate.color_hex) {
        precipitateMat.color.set(labVisualState.precipitate.color_hex);
      }
    }

    if (bubbleGroup && bubbleMat) {
      const hasGas = Boolean(labVisualState.gas?.present);
      bubbleGroup.visible = hasGas;
      if (hasGas && labVisualState.gas.color_hex) {
        bubbleMat.color.set(labVisualState.gas.color_hex);
      }
    }

    if (labVisualState.titrationColor && meshes.Active_TitrationLiquid) {
      const tCol = new THREE.Color(labVisualState.titrationColor);
      meshes.Active_TitrationLiquid.material.color.copy(tCol);
      if (meshes.Active_TitrationLiquid.material.emissive) {
        meshes.Active_TitrationLiquid.material.emissive.copy(tCol).multiplyScalar(0.2);
      }
    }

    if (typeof labVisualState.buretteRemainingRatio === "number" && meshes.Active_BuretteLiquid) {
      const ratio = Math.max(0.08, Math.min(1.0, labVisualState.buretteRemainingRatio));
      meshes.Active_BuretteLiquid.scale.y = ratio;
    }

    if (labVisualState.flameColor && meshes.Active_BunsenFlameOuter) {
      const fCol = new THREE.Color(labVisualState.flameColor);
      meshes.Active_BunsenFlameOuter.material.color.copy(fCol);
      if (meshes.Active_BunsenFlameOuter.material.emissive) {
        meshes.Active_BunsenFlameOuter.material.emissive.copy(fCol);
      }
      if (flameLight) {
        flameLight.color.copy(fCol);
        flameLight.intensity = 2.8;
      }
    }
  }, [labVisualState, loadStatus]);

  const currentStationObj = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div className="stage-3d-frame" style={compactHud ? { height: "450px" } : undefined}>
        {/* Top Station Camera Flight Bar */}
        <div className="stage-hud-top">
          {compactHud ? (
            <span
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.72)",
                backdropFilter: "blur(8px)",
                color: "#f8fafc",
                padding: "5px 12px",
                borderRadius: "999px",
                fontSize: "0.78rem",
                fontWeight: 600,
                border: "1px solid rgba(255,255,255,0.16)",
              }}
            >
              ● Интерактивті 3D Зертхана · 3D Зертханашы + 8 Бекет
            </span>
          ) : (
            <div className="station-pill-bar" role="navigation" aria-label="Зертхана станциялары">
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

        {/* WebGL Mount */}
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

        {/* Projected 3D Kazakh Apparatus Pins */}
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

        {/* Bottom Contextual Strip */}
        <div className="stage-hud-bottom">
          <div
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.76)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              borderRadius: "12px",
              padding: "7px 13px",
              maxWidth: compactHud ? "100%" : "520px",
              color: "#f8fafc",
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "0.83rem" }}>
              {currentStationObj.title_kk}
              {!compactHud && isWalkingState ? " · Зертханашы келе жатыр…" : ""}
            </div>
            {!compactHud && (
              <div style={{ fontSize: "0.75rem", color: "rgba(226, 232, 240, 0.85)", marginTop: "1px" }}>
                {currentStationObj.desc_kk}
              </div>
            )}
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

      {/* Interactive 3D Chemist Locomotion & Apparatus Grip Bar */}
      {!compactHud && (
        <div
          className="surface-panel"
          style={{
            padding: "10px 14px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
            <span className="tag-badge teal chem-mono" style={{ fontSize: "0.74rem" }}>
              3D ЗЕРТХАНАШЫ (WASD)
            </span>
            {[
              ["Swirl_And_Pour", "Шайқау & Құю"],
              ["Grab_And_Hold", "Құралды ұстау"],
              ["Inspect_Notes", "Менискті тексеру"],
              ["Idle_Breathe", "Күту"],
            ].map(([clip, label]) => (
              <button
                key={clip}
                type="button"
                className={`btn-secondary ${!patrolMode && chemistWorkClip === clip ? "is-active" : ""}`}
                style={{ padding: "4px 10px", fontSize: "0.77rem" }}
                onClick={() => {
                  setPatrolMode(false);
                  setChemistWorkClip(clip);
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className={`btn-secondary ${patrolMode ? "is-active" : ""}`}
              style={{ padding: "4px 10px", fontSize: "0.77rem" }}
              onClick={() => setPatrolMode((p) => !p)}
            >
              {patrolMode ? "Аралау: ҚОСУЛЫ" : "Залды аралау"}
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
            <span className="chem-mono" style={{ fontSize: "0.75rem", opacity: 0.75 }}>Қолында:</span>
            {[
              ["erlenmeyer", "Колба 250 мл"],
              ["beaker", "Стақан 400 мл"],
              ["none", "Бос қол"],
            ].map(([propKey, propLbl]) => (
              <button
                key={propKey}
                type="button"
                className={`btn-secondary ${chemistProp === propKey ? "is-active" : ""}`}
                style={{ padding: "4px 9px", fontSize: "0.77rem" }}
                onClick={() => setChemistProp(propKey)}
              >
                {propLbl}
              </button>
            ))}
            <button
              type="button"
              className={`btn-secondary ${followChemist ? "is-active" : ""}`}
              style={{ padding: "4px 9px", fontSize: "0.77rem" }}
              onClick={() => setFollowChemist((f) => !f)}
            >
              {followChemist ? "Ілеспелі камера: ИӘ" : "Ілеспелі камера"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
