import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowRight, Pause, Play, RotateCcw, Ruler, ShieldAlert } from "lucide-react";
import { createSafeRenderer } from "./safeRenderer.js";
import { APPARATUS_CATALOG, isApparatusLiquid } from "../../data/lab/apparatusCatalog.js";

/* Сапалы 3D құралдар студиясы: 12 Blender моделін PBR-мен (шыны, мениск, металл) көрсету.
 * Шыны (transmission) дұрыс көрінуі үшін сахнаға RoomEnvironment шағылысу картасы қосылады. */

const cmText = (v) => (v * 100).toFixed(v < 0.1 ? 1 : 0);

// түссіз (өте ашық) ерітінді сүттей болмасын — мөлдірірек, түсті ерітінді — қанығырақ
const liquidOpacity = (color) => {
  const { s, l } = color.getHSL({ h: 0, s: 0, l: 0 });
  return l > 0.82 || s < 0.15 ? 0.32 : 0.8;
};

export default function ApparatusStudio({ onOpenStation }) {
  const [selectedId, setSelectedId] = useState(APPARATUS_CATALOG[0].id);
  const [autoRotate, setAutoRotate] = useState(true);
  const [liquidColor, setLiquidColor] = useState(null);
  const [status, setStatus] = useState("loading");
  const [dims, setDims] = useState(null);
  const [groupFilter, setGroupFilter] = useState("Барлығы");

  const mountRef = useRef(null);
  const three = useRef(null);
  const item = APPARATUS_CATALOG.find((a) => a.id === selectedId) || APPARATUS_CATALOG[0];

  const groups = useMemo(() => ["Барлығы", ...Array.from(new Set(APPARATUS_CATALOG.map((a) => a.group_kk)))], []);
  const list = APPARATUS_CATALOG.filter((a) => groupFilter === "Барлығы" || a.group_kk === groupFilter);

  /* ---- Сахна бір рет құрылады ---- */
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const renderer = createSafeRenderer(container, { antialias: true });
    if (!renderer) {
      setStatus("no-webgl");
      return undefined;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // ортаңғы-қараңғы студия фоны: мөлдір шыны онда анық көрінеді; үстел шеті тұманмен фонға сіңеді
    const BG = 0x3a4656;
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.Fog(BG, 0.9, 2.6);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.01, 20);
    camera.position.set(0.35, 0.25, 0.45);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotateSpeed = 1.2;
    controls.maxPolarAngle = Math.PI * 0.495;

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(0.6, 1.2, 0.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far = 4;
    ["left", "bottom"].forEach((s) => (key.shadow.camera[s] = -0.6));
    ["right", "top"].forEach((s) => (key.shadow.camera[s] = 0.6));
    key.shadow.bias = -0.0005;
    scene.add(key, new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6));

    // зертхана үстелінің беті (көлеңке түседі)
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(3, 64),
      new THREE.MeshStandardMaterial({ color: 0x6b7889, roughness: 0.8, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const holder = new THREE.Group();
    scene.add(holder);

    let raf = 0;
    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    three.current = { renderer, scene, camera, controls, holder, loader: new GLTFLoader(), cache: new Map(), key };

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      controls.dispose();
      three.current?.cache.forEach((obj) =>
        obj.traverse((o) => {
          o.geometry?.dispose?.();
          if (o.material) [].concat(o.material).forEach((m) => m.dispose?.());
        })
      );
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      three.current = null;
    };
  }, []);

  /* ---- Таңдалған модельді жүктеп, камераны соған сыйғызу ---- */
  useEffect(() => {
    const T = three.current;
    if (!T) return undefined;
    let cancelled = false;
    setStatus("loading");
    setLiquidColor(null);

    const show = (obj) => {
      if (cancelled) return;
      T.holder.clear();
      T.holder.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      // моделді үстелдің ортасына, түбін үстел бетіне қоямыз
      obj.position.x -= center.x;
      obj.position.z -= center.z;
      obj.position.y -= box.min.y;
      setDims(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      const dist = (maxDim / (2 * Math.tan((T.camera.fov * Math.PI) / 360))) * 1.55;
      T.controls.target.set(0, size.y * 0.45, 0);
      T.camera.position.set(dist * 0.62, size.y * 0.55 + dist * 0.3, dist * 0.78);
      T.camera.near = maxDim / 100;
      T.camera.far = dist * 20;
      T.camera.updateProjectionMatrix();
      T.controls.minDistance = maxDim * 0.6;
      T.controls.maxDistance = dist * 3;
      setStatus("ready");
    };

    if (T.cache.has(item.id)) {
      show(T.cache.get(item.id));
    } else {
      T.loader.load(
        item.glb,
        (gltf) => {
          const obj = gltf.scene;
          obj.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            // Мөлдір шыны тереңдік буферіне жазбасын — әйтпесе ішіндегі ерітінді «шынының артында» қалып,
            // мүлде сызылмайды
            if (!isApparatusLiquid(o.name) && o.material?.transmission > 0) {
              o.material.depthWrite = false;
              o.castShadow = false;
            }
            if (isApparatusLiquid(o.name)) {
              // three.js-те «өткізгіш» шынының артындағы өткізгіш сұйықтық көрінбейді — сұйықтықты
              // кәдімгі мөлдір түсті материалға ауыстырамыз (Blender-дегідей боялған ерітінді)
              const src = o.material;
              const m = new THREE.MeshPhysicalMaterial({
                color: src.color.clone(),
                roughness: 0.12,
                metalness: 0,
                transparent: true,
                opacity: liquidOpacity(src.color),
                clearcoat: 0.6,
              });
              src.dispose();
              o.material = m;
              o.renderOrder = 2;
              o.userData.baseColor = m.color.clone();
            }
          });
          T.cache.set(item.id, obj);
          show(obj);
        },
        undefined,
        () => !cancelled && setStatus("error")
      );
    }
    return () => {
      cancelled = true;
    };
  }, [item.id, item.glb]);

  useEffect(() => {
    if (three.current) three.current.controls.autoRotate = autoRotate;
  }, [autoRotate, status]);

  /* ---- Ерітінді түсін ауыстыру ---- */
  useEffect(() => {
    const obj = three.current?.cache.get(item.id);
    if (!obj) return;
    obj.traverse((o) => {
      if (!o.isMesh || !o.userData.baseColor) return;
      const c = liquidColor ? new THREE.Color(liquidColor) : o.userData.baseColor;
      o.material.color.copy(c);
      o.material.opacity = liquidOpacity(c);
      if (o.material.attenuationColor) o.material.attenuationColor.copy(c);
    });
  }, [liquidColor, item.id, status]);

  return (
    <div className="lab-workbench-grid">
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className="stage-3d-frame apparatus-stage">
          <div className="stage-hud-top">
            <span className="lab-hud-chip">{item.title_kk}</span>
            <button type="button" className="lab-hud-chip apparatus-hud-btn" onClick={() => setAutoRotate((v) => !v)}>
              {autoRotate ? <Pause size={13} /> : <Play size={13} />} {autoRotate ? "Тоқтату" : "Айналдыру"}
            </button>
          </div>
          <div ref={mountRef} style={{ width: "100%", height: "100%" }} />
          {status === "loading" && <div className="apparatus-loading">3D модель жүктелуде…</div>}
          {status === "error" && <div className="apparatus-loading">Модель жүктелмеді. Интернетті тексеріп, қайта көріңіз.</div>}
          <div className="stage-hud-bottom">
            {dims && (
              <span className="lab-hud-chip">
                <Ruler size={13} /> Нақты өлшемі: {cmText(dims.x)} × {cmText(dims.y)} × {cmText(dims.z)} см
              </span>
            )}
            {item.colors && status === "ready" && (
              <div className="apparatus-swatches" role="group" aria-label="Ерітінді түсі">
                {item.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`apparatus-swatch ${liquidColor === c ? "is-active" : ""}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setLiquidColor(c)}
                    aria-label={`Ерітінді түсі ${c}`}
                  />
                ))}
                <button type="button" className="apparatus-swatch is-reset" onClick={() => setLiquidColor(null)} aria-label="Бастапқы түс">
                  <RotateCcw size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        <section className="surface-panel" aria-label="Құрал туралы">
          <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div>
              <h2 style={{ fontSize: "1.3rem" }}>{item.title_kk}</h2>
              <div className="chem-mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: "2px" }}>
                {item.standard}
              </div>
            </div>
            {onOpenStation && (
              <button type="button" className="btn-primary" onClick={() => onOpenStation(item.station)}>
                3D зертханада қолдану <ArrowRight size={16} />
              </button>
            )}
          </div>
          <p style={{ marginTop: "10px" }}>{item.description_kk}</p>
          <div style={{ marginTop: "10px", fontWeight: 700, fontSize: "0.88rem" }}>Не үшін қолданылады</div>
          <ul className="apparatus-uses">
            {item.uses_kk.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
          <div className="apparatus-safety">
            <ShieldAlert size={16} /> <span>{item.safety_kk}</span>
          </div>
        </section>
      </div>

      <aside className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "12px" }} aria-label="Құралдар каталогы">
        <h3 style={{ fontSize: "1.05rem" }}>Құралдар каталогы ({APPARATUS_CATALOG.length})</h3>
        <div className="rxn-group-chips" role="tablist" aria-label="Құрал топтары">
          {groups.map((g) => (
            <button key={g} type="button" role="tab" aria-selected={groupFilter === g} className={`rxn-chip ${groupFilter === g ? "is-active" : ""}`} onClick={() => setGroupFilter(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="apparatus-grid">
          {list.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`apparatus-card ${a.id === selectedId ? "is-active" : ""}`}
              onClick={() => setSelectedId(a.id)}
              aria-pressed={a.id === selectedId}
            >
              <img src={a.thumb} alt="" loading="lazy" width="480" height="360" />
              <span className="apparatus-card-title">{a.title_kk}</span>
              <span className="apparatus-card-sub">{a.group_kk}</span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
