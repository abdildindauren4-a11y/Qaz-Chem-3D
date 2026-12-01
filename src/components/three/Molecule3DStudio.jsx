import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const CPK_COLORS = {
  H: "#f8fafc",
  He: "#d9ffff",
  Li: "#cc80ff",
  Be: "#c2ff00",
  B: "#ffb5b5",
  C: "#475569",
  N: "#3b82f6",
  O: "#ef4444",
  F: "#84cc16",
  Ne: "#b3e3f5",
  Na: "#ab5cf2",
  Mg: "#8aff00",
  Al: "#bfa6a6",
  Si: "#f0c8a0",
  P: "#f97316",
  S: "#eab308",
  Cl: "#22c55e",
  K: "#8f40d4",
  Ca: "#3dff00",
  Ti: "#bfc2c7",
  Cr: "#8a99c7",
  Mn: "#9c7ac7",
  Fe: "#e06633",
  Co: "#f090a0",
  Ni: "#50d050",
  Cu: "#c88033",
  Zn: "#7d80b0",
  Br: "#a62929",
  Ag: "#c0c0c0",
  I: "#940094",
  Xe: "#429eb0",
  Cs: "#57178f",
  Ba: "#00c900",
  Pt: "#d0d0e0",
  Au: "#ffd123",
  Hg: "#b8b8d0",
  Pb: "#575961",
};

const COVALENT_RADII_ANG = {
  H: 0.31,
  C: 0.76,
  N: 0.71,
  O: 0.66,
  F: 0.57,
  P: 1.07,
  S: 1.05,
  Cl: 1.02,
  Br: 1.20,
  I: 1.39,
  Na: 1.66,
  K: 2.03,
  Ca: 1.76,
  Mg: 1.41,
  Al: 1.21,
  Si: 1.11,
  Fe: 1.32,
  Cu: 1.32,
  Zn: 1.22,
  Co: 1.26,
  Pt: 1.36,
  Cs: 2.44,
  Ti: 1.60,
  Xe: 1.40,
  B: 0.84,
  Be: 0.96,
};

export default function Molecule3DStudio({ molecules = [] }) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Барлығы");
  const [selectedId, setSelectedId] = useState(molecules[0]?.id || "");
  const [renderStyle, setRenderStyle] = useState("ball_stick");
  const [vibrateIR, setVibrateIR] = useState(false);
  const [pickedAtoms, setPickedAtoms] = useState([]);

  const categories = useMemo(() => {
    const set = new Set(molecules.map((m) => m.category_kk).filter(Boolean));
    return ["Барлығы", ...Array.from(set)];
  }, [molecules]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return molecules.filter((m) => {
      const catOk = categoryFilter === "Барлығы" || m.category_kk === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        String(m.formula || "").toLowerCase().includes(q) ||
        String(m.name_kk || "").toLowerCase().includes(q) ||
        String(m.iupac_en || "").toLowerCase().includes(q)
      );
    });
  }, [molecules, search, categoryFilter]);

  const activeMol = useMemo(
    () => molecules.find((m) => m.id === selectedId) || filtered[0] || molecules[0],
    [molecules, filtered, selectedId]
  );

  // Geometry measurement result (2 atoms = bond distance in Å; 3 atoms = bond angle in degrees)
  const geometryMeasurement = useMemo(() => {
    if (!activeMol?.atoms || pickedAtoms.length < 2) return null;
    const atoms = activeMol.atoms;
    if (pickedAtoms.length === 2) {
      const a = atoms[pickedAtoms[0]];
      const b = atoms[pickedAtoms[1]];
      if (!a || !b) return null;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      return {
        type: "distance",
        label: `${a.el}(#${pickedAtoms[0] + 1}) – ${b.el}(#${pickedAtoms[1] + 1}) арақашықтығы: ${d.toFixed(3)} Å (${(d * 100).toFixed(1)} пм)`,
      };
    }
    if (pickedAtoms.length >= 3) {
      const a = atoms[pickedAtoms[0]];
      const b = atoms[pickedAtoms[1]]; // vertex atom
      const c = atoms[pickedAtoms[2]];
      if (!a || !b || !c) return null;
      const v1 = new THREE.Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
      const v2 = new THREE.Vector3(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
      const deg = (Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * 180) / Math.PI;
      return {
        type: "angle",
        label: `∠ ${a.el}(#${pickedAtoms[0] + 1})–${b.el}(#${pickedAtoms[1] + 1})–${c.el}(#${pickedAtoms[2] + 1}) валенттік бұрышы: ${deg.toFixed(2)}°`,
      };
    }
    return null;
  }, [activeMol, pickedAtoms]);

  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !activeMol?.atoms) return undefined;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e15);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.95));
    const dir1 = new THREE.DirectionalLight(0xffffff, 2.1);
    dir1.position.set(5, 7, 6);
    const dir2 = new THREE.PointLight(0x14b8a6, 1.8, 25);
    dir2.position.set(-5, -3, -4);
    scene.add(dir1, dir2);

    const molGroup = new THREE.Group();
    scene.add(molGroup);

    // Center molecule around centroid
    const atoms = activeMol.atoms;
    const centroid = new THREE.Vector3();
    atoms.forEach((a) => centroid.add(new THREE.Vector3(a.x, a.y, a.z)));
    if (atoms.length > 0) centroid.divideScalar(atoms.length);

    let maxSpan = 1.5;
    const centeredCoords = atoms.map((a) => {
      const v = new THREE.Vector3(a.x - centroid.x, a.y - centroid.y, a.z - centroid.z);
      maxSpan = Math.max(maxSpan, v.length());
      return v;
    });
    camera.position.set(0, maxSpan * 0.65 + 1.2, maxSpan * 2.45 + 2.8);

    const atomMeshes = [];
    atoms.forEach((atom, idx) => {
      const baseR = COVALENT_RADII_ANG[atom.el] || 0.95;
      const radius =
        renderStyle === "spacefill"
          ? baseR * 1.18
          : renderStyle === "wireframe"
          ? 0.12
          : Math.max(0.22, baseR * 0.44);

      let hexColor = CPK_COLORS[atom.el] || "#38bdf8";
      if (renderStyle === "electrostatic") {
        const q = atom.charge_partial ?? 0;
        if (q > 0.08) hexColor = "#3b82f6"; // delta+ blue
        else if (q < -0.08) hexColor = "#ef4444"; // delta- red
        else hexColor = "#cbd5e1";
      }

      const isPicked = pickedAtoms.includes(idx);
      const geo = new THREE.SphereGeometry(radius, 28, 28);
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hexColor),
        roughness: 0.24,
        metalness: 0.15,
        clearcoat: 0.45,
        emissive: isPicked ? new THREE.Color(0x14b8a6) : new THREE.Color(0x000000),
        emissiveIntensity: isPicked ? 0.65 : 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(centeredCoords[idx]);
      mesh.userData = { atomIndex: idx, basePos: centeredCoords[idx].clone() };
      molGroup.add(mesh);
      atomMeshes.push(mesh);
    });

    // Build single / double / triple covalent or coordination bonds
    const bonds = activeMol.bonds || [];
    const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.3 });
    if (renderStyle !== "spacefill") {
      for (const [i, j, order = 1] of bonds) {
        const p1 = centeredCoords[i];
        const p2 = centeredCoords[j];
        if (!p1 || !p2) continue;
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const len = dir.length();
        if (len < 0.05) continue;
        const unit = dir.clone().normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);

        const perp = new THREE.Vector3(0, 0, 1).cross(unit);
        if (perp.lengthSq() < 1e-4) perp.set(1, 0, 0);
        perp.normalize();

        const count = Math.min(3, Math.max(1, Math.round(order)));
        const cylR = count === 1 ? 0.068 : 0.044;
        const offsets = count === 1 ? [0] : count === 2 ? [-0.085, 0.085] : [-0.12, 0, 0.12];

        for (const off of offsets) {
          const bGeo = new THREE.CylinderGeometry(cylR, cylR, len, 14);
          const bMesh = new THREE.Mesh(bGeo, bondMat);
          bMesh.position.copy(p1).addScaledVector(dir, 0.5).addScaledVector(perp, off);
          bMesh.quaternion.copy(quat);
          molGroup.add(bMesh);
        }
      }
    }

    // Raycast Atom Clicking for Bond Length & Bond Angle Measurement
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const onDown = (e) => {
      downXY = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e) => {
      if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(atomMeshes, false);
      if (hits.length > 0) {
        const aIdx = hits[0].object.userData.atomIndex;
        setPickedAtoms((prev) => {
          if (prev.includes(aIdx)) return prev.filter((x) => x !== aIdx);
          if (prev.length >= 3) return [aIdx];
          return [...prev, aIdx];
        });
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    let rafId = 0;
    const t0 = performance.now();
    const animate = (now) => {
      const t = (now - t0) / 1000;
      molGroup.rotation.y = t * 0.22;
      if (vibrateIR) {
        atomMeshes.forEach((m, idx) => {
          const bp = m.userData.basePos;
          const amp = 0.045 * Math.sin(t * 14.0 + idx * 1.3);
          m.position.set(bp.x * (1 + amp), bp.y * (1 - amp * 0.5), bp.z * (1 + amp));
        });
      }
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 500;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    // Контейнер өлшемі өзгергенде (терезе немесе бүйір панель жиылғанда) сахнаны қайта өлшеу
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    };
  }, [activeMol, renderStyle, vibrateIR, pickedAtoms]);

  if (!activeMol) return null;

  return (
    <div className="lab-workbench-grid">
      {/* Left: 3D Molecular Stage & Geometry Measurement HUD */}
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className="stage-3d-frame" style={{ height: "520px" }}>
          <div className="stage-hud-top">
            <div className="station-pill-bar">
              {[
                { id: "ball_stick", label: "Шар-таяқша" },
                { id: "spacefill", label: "Ван-дер-Ваальс (CPK)" },
                { id: "wireframe", label: "Қаңқалық" },
                { id: "electrostatic", label: "δ+ / δ− Заряд" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`station-pill ${renderStyle === st.id ? "is-active" : ""}`}
                  onClick={() => setRenderStyle(st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`btn-secondary ${vibrateIR ? "is-active" : ""}`}
              style={{ padding: "6px 11px", fontSize: "0.8rem" }}
              onClick={() => setVibrateIR((v) => !v)}
            >
              ИҚ тербеліс режимі
            </button>
          </div>

          <div ref={mountRef} style={{ width: "100%", height: "100%" }} />

          <div className="stage-hud-bottom">
            <span className="tag-badge teal">
              {geometryMeasurement
                ? geometryMeasurement.label
                : "Өлшеу құралы: 2 атомды басып байланыс ұзындығын (Å), 3 атомды басып бұрышын (°) өлшеңіз"}
            </span>
            {pickedAtoms.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                onClick={() => setPickedAtoms([])}
              >
                Таңдауды тазалау
              </button>
            )}
          </div>
        </div>

        {/* Selected Molecule Scientific Card */}
        <div className="surface-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ fontSize: "1.35rem" }}>
                {activeMol.name_kk} <span className="chem-mono">({activeMol.formula})</span>
              </h2>
              <p style={{ fontSize: "0.86rem", marginTop: "3px" }}>
                IUPAC: {activeMol.iupac_en || activeMol.formula} · Санаты: {activeMol.category_kk}
              </p>
            </div>
            <span className="tag-badge amber">{activeMol.point_group || "C₁"} симметрия тобы</span>
          </div>

          <hr className="panel-divider" />

          <div className="kv-grid">
            <div className="kv-row">
              <span className="kv-label">Молярлық массасы</span>
              <span className="kv-value">{activeMol.molar_mass} г/моль</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Кеңістіктік геометриясы (VSEPR)</span>
              <span className="kv-value">{activeMol.geometry_kk}</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Гибридтену типі</span>
              <span className="kv-value">{activeMol.hybridization}</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Валенттік бұрышы</span>
              <span className="kv-value">{activeMol.bond_angle_deg}°</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Дипольдік моменті (μ)</span>
              <span className="kv-value">{activeMol.dipole_debye} Д (Дебай)</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">ИҚ жұтылу жолақтары</span>
              <span className="kv-value">
                {Array.isArray(activeMol.ir_bands_cm1) ? activeMol.ir_bands_cm1.join(", ") : activeMol.ir_bands_cm1} см⁻¹
              </span>
            </div>
          </div>

          <p style={{ marginTop: "14px", fontSize: "0.92rem", lineHeight: 1.6 }}>
            {activeMol.description_kk}
          </p>
          {activeMol.applications_kk && (
            <p style={{ marginTop: "8px", fontSize: "0.88rem", color: "var(--ink-muted)" }}>
              Қолданылуы: {activeMol.applications_kk}
            </p>
          )}
        </div>
      </div>

      {/* Right: Searchable 65-Molecule & Crystal Unit Cell Catalog */}
      <aside className="surface-panel" style={{ maxHeight: "820px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <div>
          <h3 style={{ fontSize: "1.08rem" }}>3D Молекулалар мен Кристалдар Каталогы ({molecules.length})</h3>
          <p style={{ fontSize: "0.84rem", marginTop: "2px" }}>
            Нақты Å координаталарымен құрылған бейорганикалық, органикалық, кешенді және кристалдық құрылымдар
          </p>
        </div>

        <input
          type="search"
          className="input-field"
          placeholder="Формула немесе атауы (мысалы: H2SO4, C6H6, кофеин, алмаз)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Молекула іздеу"
        />

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn-ghost ${categoryFilter === cat ? "is-active" : ""}`}
              style={{ padding: "5px 9px", fontSize: "0.78rem" }}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "6px", paddingRight: "4px" }}>
          {filtered.map((mol) => {
            const active = mol.id === activeMol.id;
            return (
              <button
                key={mol.id}
                type="button"
                className={`btn-secondary ${active ? "is-active" : ""}`}
                style={{ justifyContent: "space-between", textAlign: "left", padding: "10px 12px" }}
                onClick={() => {
                  setSelectedId(mol.id);
                  setPickedAtoms([]);
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{mol.name_kk}</div>
                  <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                    {mol.category_kk} · {mol.geometry_kk}
                  </div>
                </div>
                <span className="chem-mono" style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                  {mol.formula}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
