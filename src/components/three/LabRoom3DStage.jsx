import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createSafeRenderer } from "./safeRenderer.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const LAB_STATIONS = [
  {
    id: "overview",
    short_kk: "Жалпы зал",
    title_kk: "Толық 3D Химия Зертханасы",
    desc_kk: "Тінтуірмен еркін айналдырып қараңыз немесе жұмыс орнын таңдаңыз.",
    camPos: [-2.65, 2.42, 4.05],
    target: [0.15, 1.15, -0.45],
    pinPos: null,
  },
  {
    id: "Station_FumeHood",
    short_kk: "Тартпа шкаф",
    title_kk: "Тартпа шкаф (Реакция және тұнба)",
    desc_kk: "Қышқылдар, сілтілер мен газдар бөлінетін реакциялар жүргізіледі.",
    camPos: [2.12, 1.54, -0.52],
    target: [2.18, 1.12, -2.42],
    pinPos: [2.18, 1.58, -2.35],
    anchorMesh: "Active_ReactionFlask",
  },
  {
    id: "Station_Titration",
    short_kk: "Титрлеу",
    title_kk: "Қышқылдық-негіздік титрлеу",
    desc_kk: "50 мл бюретка және pH-метр арқылы эквиваленттік нүктені анықтау.",
    camPos: [-1.18, 1.38, 1.62],
    target: [-1.16, 1.14, 0.48],
    pinPos: [-1.22, 1.68, 0.48],
    anchorMesh: "Active_TitrationFlask",
  },
  {
    id: "Station_FlameBunsen",
    short_kk: "Жалын",
    title_kk: "Бунзен жанарғысы (Жалын сынағы)",
    desc_kk: "Катиондардың (Li⁺, Na⁺, K⁺, Ca²⁺, Ba²⁺, Cu²⁺) жалын түсін сынау.",
    camPos: [-0.38, 1.36, 1.58],
    target: [-0.38, 1.16, 0.50],
    pinPos: [-0.42, 1.58, 0.50],
    anchorMesh: "Active_FlorenceFlask",
  },
  {
    id: "Station_Analytical",
    short_kk: "Таразы",
    title_kk: "Аналитикалық таразы (0.0001 г)",
    desc_kk: "Қатты реактив массасын дәл өлшеп, стандартты ерітінді дайындау.",
    camPos: [0.42, 1.32, 1.52],
    target: [0.42, 1.08, 0.44],
    pinPos: [0.28, 1.54, 0.44],
    anchorMesh: "Apparatus_BalanceGlassChamber",
  },
  {
    id: "Station_Electrochem",
    short_kk: "Гальваника",
    title_kk: "Даниэль-Якоби гальваникалық элементі",
    desc_kk: "Жартылай ұяшықтар, тұзды көпірше және Нернст ЭҚК вольтметрі.",
    camPos: [0.88, 1.28, 1.44],
    target: [0.86, 1.02, 0.52],
    pinPos: [0.96, 1.22, 0.52],
    anchorMesh: "Galvanic_SaltBridge",
  },
  {
    id: "Station_Distillation",
    short_kk: "Дистилляция",
    title_kk: "Либих айдау қондырғысы",
    desc_kk: "Сұйық қоспаларды буландыру және конденсациялау қондырғысы.",
    camPos: [-2.55, 1.46, -0.92],
    target: [-2.62, 1.14, -2.42],
    pinPos: [-2.62, 1.48, -2.42],
    anchorMesh: "Dist_CondenserOuter",
  },
];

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
  });

  const [loadStatus, setLoadStatus] = useState("loading");
  const [pinCoords, setPinCoords] = useState([]);

  // Initialize Three.js WebGL scene & load Blender MCP chemlab_room.glb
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

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.15, 1.15, -0.45);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 0.55;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Realistic Laboratory Illumination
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

    // Dynamic Particle Groups for Chemical Reactions inside Fume Hood & Burette
    const precipitateGroup = new THREE.Group();
    precipitateGroup.position.set(1.92, 1.032, -2.42);
    scene.add(precipitateGroup);

    const bubbleGroup = new THREE.Group();
    bubbleGroup.position.set(1.92, 1.04, -2.42);
    scene.add(bubbleGroup);

    // Pre-create 90 precipitate crystal grains & 75 effervescent gas bubbles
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

    sceneRefs.current = {
      camera,
      controls,
      meshes: {},
      precipitateGroup,
      precipitateMat: pMat,
      bubbleGroup,
      bubbleMat: bMat,
      flameLight,
      flight: null,
    };

    // Load Blender MCP authored chemlab_room.glb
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
            // Ensure glass meshes render cleanly with transparency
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

        // Align dynamic reaction particle origins directly to Active_ReactionFlask world position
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

    // Raycasting click on 3D objects to jump directly to station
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

    const animate = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      // Smooth Camera Flight Interpolation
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

      // Animate Rising Effervescent Gas Bubbles
      if (bubbleGroup.visible) {
        for (const b of bubbleGroup.children) {
          b.position.y += b.userData.speed * dt * 1.6;
          b.position.x = Math.cos(b.userData.angle + elapsed * 3.0) * b.userData.radius;
          if (b.position.y > 0.24) {
            b.position.y = 0.01;
          }
        }
      }

      // Subtle Precipitate Settling Shimmer
      if (precipitateGroup.visible) {
        for (const p of precipitateGroup.children) {
          p.rotation.y = elapsed * 0.4 + p.userData.phase;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D screen coordinates for floating Kazakh station badges every 3 frames
      frameCounter += 1;
      if (frameCounter % 3 === 0 && container) {
        const cw = container.clientWidth || width;
        const ch = container.clientHeight || height;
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
              y: (-v.y * 0.5 + 0.5) * ch,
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
    // Контейнер өлшемі өзгергенде (терезе немесе бүйір панель жиылғанда) сахнаны қайта өлшеу
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Trigger smooth camera flight whenever activeStation changes
  useEffect(() => {
    const { camera, controls } = sceneRefs.current;
    if (!camera || !controls) return;
    const station = LAB_STATIONS.find((s) => s.id === activeStation) || LAB_STATIONS[0];
    sceneRefs.current.flight = {
      progress: 0,
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...station.camPos),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...station.target),
    };
  }, [activeStation]);

  // Apply dynamic chemical state (solution colors, precipitates, gas bubbles, titration level, flame test color)
  useEffect(() => {
    const {
      meshes,
      precipitateGroup,
      precipitateMat,
      bubbleGroup,
      bubbleMat,
      flameLight,
    } = sceneRefs.current;
    if (!meshes || Object.keys(meshes).length === 0 || !labVisualState) return;

    if (labVisualState.reactionColor && meshes.Active_ReactionLiquid) {
      const col = new THREE.Color(labVisualState.reactionColor);
      meshes.Active_ReactionLiquid.material.color.copy(col);
      if (meshes.Active_ReactionLiquid.material.emissive) {
        meshes.Active_ReactionLiquid.material.emissive.copy(col).multiplyScalar(0.25);
      }
      meshes.Active_ReactionLiquid.material.opacity = 0.84;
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
              ● Интерактивті 3D Зертхана · Тінтуірмен айналдырыңыз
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
              maxWidth: compactHud ? "100%" : "490px",
              color: "#f8fafc",
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "0.83rem" }}>
              {currentStationObj.title_kk}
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
    </div>
  );
}
