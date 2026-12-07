import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export default function Apparatus3DStudio({ items = [], onJumpToStation }) {
  const [categoryFilter, setCategoryFilter] = useState("Барлығы");
  const [selectedId, setSelectedId] = useState(items[0]?.id || "");
  const [autoRotate, setAutoRotate] = useState(true);
  const [xrayGlass, setXrayGlass] = useState(false);
  const [explodeRatio, setExplodeRatio] = useState(0);
  const [studioTheme, setStudioTheme] = useState("obsidian"); // "obsidian" | "daylight"
  const [meshParts, setMeshParts] = useState([]);
  const [hoveredPart, setHoveredPart] = useState("");
  const [loading, setLoading] = useState(true);
  const [animClips, setAnimClips] = useState([]);
  const [activeClip, setActiveClip] = useState("Swirl_And_Pour");
  const [heldProp, setHeldProp] = useState("erlenmeyer"); // "erlenmeyer" | "beaker" | "none"

  const stageRef = useRef(null);
  const stateRef = useRef({
    scene: null,
    camera: null,
    controls: null,
    rootGroup: null,
    parts: [],
    mixer: null,
    actions: {},
    handBoneR: null,
    propHolder: null,
    autoRotate: true,
    explodeRatio: 0,
  });

  const categories = useMemo(() => {
    const s = new Set(items.map((x) => x.category_kk).filter(Boolean));
    return ["Барлығы", ...Array.from(s)];
  }, [items]);

  const filteredItems = useMemo(
    () => items.filter((x) => categoryFilter === "Барлығы" || x.category_kk === categoryFilter),
    [items, categoryFilter]
  );

  const activeItem = useMemo(
    () => items.find((x) => x.id === selectedId) || filteredItems[0] || items[0],
    [items, filteredItems, selectedId]
  );

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
    if (stateRef.current.controls) {
      stateRef.current.controls.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.explodeRatio = explodeRatio;
  }, [explodeRatio]);

  // Apply X-Ray wireframe / ultra-translucent mode on glass meshes
  useEffect(() => {
    for (const p of stateRef.current.parts) {
      if (p.isGlass && p.mesh?.material) {
        p.mesh.material.opacity = xrayGlass ? 0.11 : p.baseOpacity;
        p.mesh.material.wireframe = xrayGlass;
      }
    }
  }, [xrayGlass, selectedId]);

  // Studio background theme switch
  useEffect(() => {
    const sc = stateRef.current.scene;
    if (!sc) return;
    sc.background = new THREE.Color(studioTheme === "daylight" ? 0xeef3f9 : 0x0b121c);
  }, [studioTheme]);

  // Initialize Three.js PBR Studio
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const width = el.clientWidth || 720;
    const height = el.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(studioTheme === "daylight" ? 0xeef3f9 : 0x0b121c);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.01, 25);
    camera.position.set(0.32, 0.24, 0.46);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.35;
    controls.minDistance = 0.12;
    controls.maxDistance = 2.4;

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.2);
    keyLight.position.set(-0.9, 1.4, 1.1);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.65);
    rimLight.position.set(1.1, 0.9, -1.0);
    scene.add(rimLight);

    // Subtle dark laboratory pedestal disc
    const pedGeo = new THREE.CylinderGeometry(0.24, 0.255, 0.012, 64);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x16202e,
      metalness: 0.28,
      roughness: 0.32,
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.0065;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const grid = new THREE.PolarGridHelper(0.235, 12, 4, 64, 0x334155, 0x1e293b);
    grid.position.y = 0.0004;
    scene.add(grid);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    stateRef.current.scene = scene;
    stateRef.current.camera = camera;
    stateRef.current.controls = controls;
    stateRef.current.rootGroup = rootGroup;
    stateRef.current.pedestal = pedestal;
    stateRef.current.grid = grid;

    // Raycast hover to identify sub-components
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rootGroup.children, true);
      setHoveredPart(hits[0]?.object?.name ? hits[0].object.name.replace(/_/g, " ") : "");
    };
    renderer.domElement.addEventListener("pointermove", onMove);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      if (stateRef.current.mixer) {
        stateRef.current.mixer.update(dt);
      }
      if (stateRef.current.propHolder && stateRef.current.fingerA && stateRef.current.fingerB && stateRef.current.rootGroup) {
        const rg = stateRef.current.rootGroup;
        const ns = stateRef.current.normScale || 1;
        const vA = new THREE.Vector3();
        const vB = new THREE.Vector3();
        stateRef.current.fingerA.getWorldPosition(vA);
        stateRef.current.fingerB.getWorldPosition(vB);
        rg.worldToLocal(vA);
        rg.worldToLocal(vB);
        const grip = vA.add(vB).multiplyScalar(0.5);
        const isBeaker = stateRef.current.heldPropType === "beaker";
        grip.x += (isBeaker ? 0.018 : 0.015) * ns;
        grip.y += (isBeaker ? -0.076 : -0.118) * ns;
        grip.z += 0.012 * ns;
        stateRef.current.propHolder.position.copy(grip);
        if (stateRef.current.activeClipName === "Swirl_And_Pour") {
          const sw = Math.sin(t * 5.2);
          const pour = Math.max(0, Math.sin(t * 2.1 - 0.8));
          stateRef.current.propHolder.rotation.set(0.08 * sw + 0.38 * pour, 0, 0.12 * Math.cos(t * 5.2) - 0.22 * pour);
        } else {
          stateRef.current.propHolder.rotation.set(0.06, 0, -0.08);
        }
      }
      const exp = stateRef.current.explodeRatio;
      for (const p of stateRef.current.parts) {
        if (!p.mesh.isSkinnedMesh) {
          const target = p.basePos.clone().addScaledVector(p.explodeVec, exp);
          p.mesh.position.lerp(target, Math.min(1, dt * 10));
        }
        if (p.isFlame) {
          p.mesh.scale.set(1, 1 + Math.sin(t * 21) * 0.05, 1);
        }
        if (p.isStirBar) {
          p.mesh.rotation.y += dt * 7.5;
        }
      }
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 720;
      const h = el.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onMove);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  // Load selected GLB asset
  useEffect(() => {
    if (!activeItem?.glb_url || !stateRef.current.rootGroup) return;
    setLoading(true);
    setExplodeRatio(0);
    setAnimClips([]);
    stateRef.current.mixer = null;
    stateRef.current.actions = {};
    stateRef.current.fingerA = null;
    stateRef.current.fingerB = null;
    stateRef.current.propHolder = null;

    const loader = new GLTFLoader();
    loader.load(
      activeItem.glb_url,
      (gltf) => {
        const group = stateRef.current.rootGroup;
        while (group.children.length) group.remove(group.children[0]);

        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.05);
        const normScale = 0.28 / maxDim;
        stateRef.current.normScale = normScale;
        model.scale.setScalar(normScale);
        model.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);

        const parts = [];
        const names = [];
        let fingerA = null;
        let fingerB = null;

        model.traverse((ch) => {
          if (ch.isBone) {
            if (ch.name === "finger3_1_R" || ch.name === "finger3-1.R" || ch.name === "finger3_1R") fingerA = ch;
            if (ch.name === "finger3_3_R" || ch.name === "finger3-3.R" || ch.name === "finger3_3R" || ch.name === "Hand_R") {
              if (!fingerB || ch.name.startsWith("finger3")) fingerB = ch;
            }
          }
          if (!ch.isMesh) return;
          ch.castShadow = true;
          ch.receiveShadow = true;
          ch.frustumCulled = false;
          const nm = ch.name || "Part";
          const matName = ch.material?.name || "";
          const isGlass =
            !ch.isSkinnedMesh &&
            (matName.startsWith("GLASS_") ||
              nm.includes("Glass") ||
              nm.includes("Shield_") ||
              nm.includes("Tube") ||
              nm.includes("Jacket"));
          const isLiquid =
            !ch.isSkinnedMesh &&
            (matName.startsWith("LIQ_") ||
              nm.includes("Liq") ||
              nm.includes("Electrolyte") ||
              nm.includes("Buffer") ||
              nm.includes("Acid") ||
              nm.includes("Coolant") ||
              nm.includes("Distillate"));
          const isFlame = nm.includes("Flame_");
          const isStirBar = nm.includes("StirBar");

          if (isGlass && !isLiquid) {
            const col = ch.material?.color ? ch.material.color.clone() : new THREE.Color(0xffffff);
            ch.material = new THREE.MeshPhysicalMaterial({
              color: col,
              opacity: matName.includes("Amber") ? 0.62 : 0.28,
              transparent: true,
              roughness: matName.includes("Frost") || matName.includes("Joint") ? 0.35 : 0.04,
              metalness: 0.08,
              ior: 1.47,
              reflectivity: 0.95,
              clearcoat: 1.0,
              clearcoatRoughness: 0.03,
              depthWrite: false,
            });
          } else if (isLiquid) {
            const col = ch.material?.color ? ch.material.color.clone() : new THREE.Color(0x0ea5e9);
            ch.material = new THREE.MeshPhysicalMaterial({
              color: col,
              opacity: 0.85,
              transparent: true,
              roughness: 0.06,
              ior: 1.34,
              clearcoat: 0.85,
              depthWrite: false,
            });
          } else if (isFlame) {
            ch.material = ch.material.clone();
            ch.material.transparent = true;
            ch.material.depthWrite = false;
          }

          const pBox = new THREE.Box3().setFromObject(ch);
          const pCtr = pBox.getCenter(new THREE.Vector3());
          const dir = new THREE.Vector3(pCtr.x, Math.max(0.02, pCtr.y * 0.65), pCtr.z);
          if (dir.lengthSq() < 1e-5) dir.set(0, 0.12, 0);
          dir.normalize().multiplyScalar(0.14 / normScale);

          parts.push({
            mesh: ch,
            name: nm,
            isGlass,
            isFlame,
            isStirBar,
            baseOpacity: ch.material?.opacity ?? 1,
            basePos: ch.position.clone(),
            explodeVec: dir,
          });
          if (names.length < 10 && !nm.startsWith("Knurl_") && !nm.startsWith("Crystal_") && !nm.startsWith("Granule_")) {
            names.push(nm.replace(/_/g, " "));
          }
        });

        group.add(model);

        // Set up skeletal animations if present (e.g., Chemist Character!)
        if (gltf.animations && gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(model);
          const actMap = {};
          const clipNames = [];
          for (const clip of gltf.animations) {
            actMap[clip.name] = mixer.clipAction(clip);
            clipNames.push(clip.name);
          }
          stateRef.current.mixer = mixer;
          stateRef.current.actions = actMap;
          const defClip = actMap.Swirl_And_Pour ? "Swirl_And_Pour" : clipNames[0];
          stateRef.current.activeClipName = defClip;
          stateRef.current.playingClip = defClip;
          setActiveClip(defClip);
          if (actMap[defClip]) {
            actMap[defClip].enabled = true;
            actMap[defClip].setEffectiveTimeScale(1);
            actMap[defClip].setEffectiveWeight(1);
            actMap[defClip].reset().play();
            mixer.update(0.36);
          }

          if (fingerA && fingerB) {
            const holder = new THREE.Group();
            holder.scale.setScalar(normScale);
            group.add(holder);
            stateRef.current.fingerA = fingerA;
            stateRef.current.fingerB = fingerB;
            stateRef.current.propHolder = holder;
          }
          setAnimClips(clipNames);
        }

        stateRef.current.parts = parts;
        setMeshParts(names);

        const cam = stateRef.current.camera;
        const ctrls = stateRef.current.controls;
        const scaledH = size.y * normScale;
        ctrls.target.set(0, scaledH * 0.56, 0);
        cam.position.set(-0.18, scaledH * 0.62 + 0.06, 0.36);
        ctrls.update();
        setLoading(false);
      },
      undefined,
      () => setLoading(false)
    );
  }, [activeItem]);

  // Cross-fade skeletal animation clip when activeClip changes
  useEffect(() => {
    stateRef.current.activeClipName = activeClip;
    const actions = stateRef.current.actions;
    if (!actions || !actions[activeClip] || stateRef.current.playingClip === activeClip) return;
    const prev = stateRef.current.playingClip ? actions[stateRef.current.playingClip] : null;
    const next = actions[activeClip];
    next.enabled = true;
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.reset().play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, 0.22, false);
    }
    stateRef.current.playingClip = activeClip;
  }, [activeClip]);

  // Attach / swap real 3D glassware inside Chemist's gloved hand!
  useEffect(() => {
    stateRef.current.heldPropType = heldProp;
    const holder = stateRef.current.propHolder;
    if (!holder) return;
    while (holder.children.length) holder.remove(holder.children[0]);
    if (heldProp === "none") return;
    const url =
      heldProp === "beaker"
        ? "/models/apparatus/beaker_400ml.glb"
        : "/models/apparatus/erlenmeyer_250ml.glb";
    new GLTFLoader().load(url, (g) => {
      const prop = g.scene;
      prop.scale.setScalar(heldProp === "beaker" ? 0.82 : 0.96);
      prop.traverse((ch) => {
        if (!ch.isMesh) return;
        const mn = ch.material?.name || "";
        if (mn.startsWith("GLASS_")) {
          ch.material = new THREE.MeshPhysicalMaterial({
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
          const col = ch.material?.color ? ch.material.color.clone() : new THREE.Color(0xec4899);
          ch.material = new THREE.MeshPhysicalMaterial({
            color: col,
            opacity: 0.86,
            transparent: true,
            roughness: 0.06,
            ior: 1.34,
            clearcoat: 0.85,
            depthWrite: false,
          });
        }
      });
      holder.add(prop);
    });
  }, [heldProp, animClips]);

  if (!activeItem) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Category Filter Bar */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`btn-secondary ${categoryFilter === cat ? "is-active" : ""}`}
            onClick={() => setCategoryFilter(cat)}
            style={{ fontSize: "0.84rem", padding: "7px 13px" }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main 2-Column 3D Inspector + Technical Passport */}
      <div className="lab-workbench-grid">
        <div className="surface-panel" style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <span className="tag-badge teal chem-mono">BLENDER 4.0 PBR · GLB</span>
              <span className="tag-badge amber">{activeItem.grade_kk}</span>
              {hoveredPart && (
                <span className="tag-badge chem-mono">Бөлшек: {hoveredPart}</span>
              )}
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                className={`btn-secondary ${autoRotate ? "is-active" : ""}`}
                onClick={() => setAutoRotate((v) => !v)}
                style={{ padding: "5px 10px", fontSize: "0.8rem" }}
              >
                {autoRotate ? "Айналу: ҚОСУЛЫ" : "Айналу: ӨШІРУЛІ"}
              </button>
              <button
                type="button"
                className={`btn-secondary ${xrayGlass ? "is-active" : ""}`}
                onClick={() => setXrayGlass((v) => !v)}
                style={{ padding: "5px 10px", fontSize: "0.8rem" }}
              >
                {xrayGlass ? "Рентген тор: ИӘ" : "Рентген қимасы"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStudioTheme((t) => (t === "obsidian" ? "daylight" : "obsidian"))}
                style={{ padding: "5px 10px", fontSize: "0.8rem" }}
              >
                {studioTheme === "obsidian" ? "Ашық фон" : "Қараңғы фон"}
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            style={{
              width: "100%",
              height: "470px",
              borderRadius: "var(--radius-md)",
              overflow: "hidden",
              position: "relative",
              border: "1px solid var(--border-subtle)",
            }}
          />

          {animClips.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "4px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                <span className="chem-mono" style={{ fontSize: "0.78rem", opacity: 0.78 }}>Қимыл:</span>
                {[
                  ["Idle_Breathe", "Тыныс алу"],
                  ["Walk_Cycle", "Зертханада жүру"],
                  ["Grab_And_Hold", "Құралды ұстау"],
                  ["Swirl_And_Pour", "Шайқау & Құю"],
                  ["Inspect_Notes", "Менискті тексеру"],
                ]
                  .filter(([k]) => animClips.includes(k))
                  .map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={`btn-secondary ${activeClip === k ? "is-active" : ""}`}
                      onClick={() => setActiveClip(k)}
                      style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                    >
                      {lbl}
                    </button>
                  ))}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                <span className="chem-mono" style={{ fontSize: "0.78rem", opacity: 0.78 }}>Қолына ұстату:</span>
                {[
                  ["erlenmeyer", "Эрленмейер колбасы"],
                  ["beaker", "Гриффин стақаны"],
                  ["none", "Бос қол"],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn-secondary ${heldProp === k ? "is-active" : ""}`}
                    onClick={() => setHeldProp(k)}
                    style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "14px", padding: "6px 4px" }}>
              <label htmlFor="explode-slider" className="chem-mono" style={{ fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                Бөлшектеп ашу (Explode): {Math.round(explodeRatio * 100)}%
              </label>
              <input
                id="explode-slider"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={explodeRatio}
                onChange={(e) => setExplodeRatio(parseFloat(e.target.value))}
                style={{ flex: 1 }}
              />
              {loading && <span className="chem-mono" style={{ fontSize: "0.8rem" }}>3D жүктелуде…</span>}
            </div>
          )}
        </div>

        {/* Right Column: Engineering Passport + Cycles Render Preview + Protocol */}
        <aside className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <img
              src={activeItem.render_url}
              alt={activeItem.title_kk}
              style={{
                width: "96px",
                height: "72px",
                objectFit: "cover",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            />
            <div>
              <h2 style={{ fontSize: "1.18rem", marginBottom: "4px" }}>{activeItem.title_kk}</h2>
              <p style={{ fontSize: "0.84rem", opacity: 0.82 }}>{activeItem.subtitle_kk}</p>
            </div>
          </div>

          <p style={{ fontSize: "0.92rem", lineHeight: 1.55 }}>{activeItem.description_kk}</p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <div style={{ padding: "9px 11px", background: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "0.74rem", opacity: 0.7 }}>Дәлдік / Стандарты</div>
              <div className="chem-mono" style={{ fontSize: "0.84rem", fontWeight: 600 }}>{activeItem.tolerance_kk}</div>
            </div>
            <div style={{ padding: "9px 11px", background: "var(--bg-input)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "0.74rem", opacity: 0.7 }}>Термиялық режим</div>
              <div className="chem-mono" style={{ fontSize: "0.84rem", fontWeight: 600 }}>{activeItem.max_temp_kk}</div>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: "0.9rem", marginBottom: "6px" }}>Жұмыс істеу алгоритмі:</h4>
            <ol style={{ paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "5px", fontSize: "0.86rem", lineHeight: 1.45 }}>
              {activeItem.usage_steps_kk.map((st, idx) => (
                <li key={idx}>{st}</li>
              ))}
            </ol>
          </div>

          <div style={{ padding: "10px 12px", borderRadius: "var(--radius-sm)", background: "rgba(239, 68, 68, 0.09)", border: "1px solid rgba(239, 68, 68, 0.28)", fontSize: "0.84rem" }}>
            <strong>Қауіпсіздік техникасы:</strong> {activeItem.safety_kk}
          </div>

          {meshParts.length > 0 && (
            <div>
              <div style={{ fontSize: "0.76rem", opacity: 0.72, marginBottom: "5px" }}>3D геометрия тораптары ({meshParts.length}):</div>
              <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                {meshParts.map((mp) => (
                  <span key={mp} className="tag-badge chem-mono" style={{ fontSize: "0.73rem" }}>{mp}</span>
                ))}
              </div>
            </div>
          )}

          {onJumpToStation && activeItem.station_jump && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onJumpToStation(activeItem.station_jump)}
              style={{ marginTop: "auto" }}
            >
              3D Зертхана залында осы қондырғымен жұмыс істеу →
            </button>
          )}
        </aside>
      </div>

      {/* 12-Card Visual Blender Cycles Gallery */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))",
          gap: "12px",
        }}
      >
        {filteredItems.map((item) => {
          const active = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className="surface-panel"
              style={{
                padding: "10px",
                textAlign: "left",
                cursor: "pointer",
                border: active ? "2px solid var(--accent-primary)" : "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <img
                src={item.render_url}
                alt={item.title_kk}
                loading="lazy"
                style={{
                  width: "100%",
                  height: "132px",
                  objectFit: "cover",
                  borderRadius: "var(--radius-sm)",
                }}
              />
              <div style={{ fontWeight: 700, fontSize: "0.88rem", lineHeight: 1.3 }}>{item.title_kk}</div>
              <div style={{ fontSize: "0.76rem", opacity: 0.75 }}>{item.category_kk}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
