import React, { useEffectEvent, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import {
  CheckCircle2,
  ChevronRight,
  Hammer,
  HelpCircle,
  Library,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import { createSafeRenderer } from "./safeRenderer.js";
import { createStudioSoftboxEnv } from "./borosilicateGlass.js";
import { CPK_COLORS, COVALENT_RADII_ANG } from "./atomStyle.js";
import SkeletalFormula2D from "../diagrams/SkeletalFormula2D.jsx";
import {
  EXTRA_ORGANIC_MOLECULES,
  enrichMoleculeMetadata,
} from "../../data/organicStudyFetchMolecules.js";

const ATOMIC_MASSES = {
  H: 1.008,
  C: 12.011,
  N: 14.007,
  O: 15.999,
  F: 18.998,
  S: 32.06,
  Cl: 35.45,
  P: 30.974,
};

const VALENCE_MAX = {
  H: 1,
  F: 1,
  Cl: 1,
  O: 2,
  S: 2,
  N: 3,
  P: 3,
  C: 4,
};

function makeAtomLabelSprite(text, isDarkBg = false, isChainNumber = false, el = "C") {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 96, 96);

  if (isChainNumber) {
    ctx.beginPath();
    ctx.arc(48, 48, 36, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(13, 148, 136, 0.95)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.font = "800 33px 'Golos Text', sans-serif";
    ctx.fillStyle = "#ffffff";
  } else {
    const darkLetter = el === "H" || el === "S" || el === "F";
    ctx.font = "800 44px 'Golos Text', sans-serif";
    ctx.shadowColor = darkLetter ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = darkLetter ? "#0f172a" : "#ffffff";
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 48, 50);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  const s = isChainNumber ? 0.52 : el === "H" ? 0.23 : 0.29;
  sprite.scale.set(s, s, 1);
  sprite.renderOrder = 999;
  return sprite;
}

// Auto-saturate heavy atoms with tetrahedral Hydrogens for "Build a Molecule" mode!
function buildCustomMoleculeWithHydrogens(heavyAtoms, heavyBonds) {
  const atoms = heavyAtoms.map((a) => ({ ...a }));
  const bonds = heavyBonds.map((b) => [...b]);

  const usedValence = new Array(atoms.length).fill(0);
  for (const [u, v, order = 1] of bonds) {
    usedValence[u] = (usedValence[u] || 0) + order;
    usedValence[v] = (usedValence[v] || 0) + order;
  }

  // Tetrahedral candidate unit directions
  const tetDirs = [
    new THREE.Vector3(1, 1, 1).normalize(),
    new THREE.Vector3(-1, -1, 1).normalize(),
    new THREE.Vector3(-1, 1, -1).normalize(),
    new THREE.Vector3(1, -1, -1).normalize(),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
  ];

  const baseCount = atoms.length;
  for (let i = 0; i < baseCount; i++) {
    const el = atoms[i].el;
    const maxV = VALENCE_MAX[el] || 4;
    const needH = Math.max(0, maxV - (usedValence[i] || 0));
    if (needH === 0) continue;

    // Collect existing bond vectors from atom i
    const neighborDirs = [];
    for (const [u, v] of heavyBonds) {
      const other = u === i ? v : v === i ? u : -1;
      if (other >= 0) {
        const d = new THREE.Vector3(
          atoms[other].x - atoms[i].x,
          atoms[other].y - atoms[i].y,
          atoms[other].z - atoms[i].z
        ).normalize();
        neighborDirs.push(d);
      }
    }

    // Rank directions farthest from existing bonds (with exact trigonal-planar bisector for sp2 atoms!)
    let candidates;
    if (needH === 1 && neighborDirs.length === 2) {
      const bisector = neighborDirs[0].clone().add(neighborDirs[1]).multiplyScalar(-1);
      if (bisector.lengthSq() > 1e-4) {
        candidates = [{ td: bisector.normalize(), score: 10 }];
      }
    }
    if (!candidates) {
      candidates = tetDirs
        .map((td) => {
          const minDot = neighborDirs.reduce((acc, nd) => Math.max(acc, td.dot(nd)), -1);
          return { td, score: -minDot };
        })
        .sort((a, b) => b.score - a.score);
    }

    for (let h = 0; h < needH; h++) {
      const dir = candidates[h % candidates.length].td;
      const hIdx = atoms.length;
      const bondLen = el === "O" ? 0.97 : el === "N" ? 1.01 : 1.09;
      atoms.push({
        el: "H",
        x: Number((atoms[i].x + dir.x * bondLen).toFixed(3)),
        y: Number((atoms[i].y + dir.y * bondLen).toFixed(3)),
        z: Number((atoms[i].z + dir.z * bondLen).toFixed(3)),
      });
      bonds.push([i, hIdx, 1]);
    }
  }

  // Compute Hill formula (C, H, then alphabetical) & Molar mass
  const counts = {};
  let molarMass = 0;
  for (const a of atoms) {
    counts[a.el] = (counts[a.el] || 0) + 1;
    molarMass += ATOMIC_MASSES[a.el] || 12;
  }
  const sub = (n) =>
    n <= 1
      ? ""
      : String(n)
          .split("")
          .map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)] || d)
          .join("");
  let formula = "";
  if (counts.C) {
    formula += `C${sub(counts.C)}`;
    if (counts.H) formula += `H${sub(counts.H)}`;
  }
  Object.keys(counts)
    .filter((k) => (counts.C ? k !== "C" && k !== "H" : true))
    .sort()
    .forEach((k) => {
      formula += `${k}${sub(counts[k])}`;
    });

  return enrichMoleculeMetadata({
    id: "custom_built_mol",
    formula: formula || "CH₄",
    name_kk: `Құрастырылған молекула (${formula})`,
    iupac_en: `Custom 3D Structure (${formula})`,
    category_kk: "Құрастырылған",
    classHeader_kk: "ҚҰРАСТЫРЫЛҒАН МОЛЕКУЛА",
    molar_mass: Number(molarMass.toFixed(2)),
    geometry_kk: "VSEPR кеңістіктік 3D құрастырушы",
    hybridization: "sp³ / sp²",
    bond_angle_deg: 109.5,
    dipole_debye: 0.8,
    description_kk:
      "Сол жақ панельден элемент пен байланыс еселігін таңдап, 3D сахнадағы кез келген ауыр атомды бассаңыз, жаңа буын автоматты түрде сутекпен толықтырылып жалғанады!",
    applications_kk: "Молекулалық модельдеу, валенттілік пен изомерияны қолмен құрастырып зерттеу.",
    atoms,
    bonds,
  });
}

export default function Molecule3DStudio({ molecules = [], initialId }) {
  // Merge extra StudyFetch organic stereoisomers at the top so students immediately discover them!
  const enrichedCatalog = useMemo(() => {
    const existingIds = new Set(molecules.map((m) => m.id));
    const combined = [
      ...EXTRA_ORGANIC_MOLECULES,
      ...molecules.filter((m) => !existingIds.has(m.id) || !EXTRA_ORGANIC_MOLECULES.some((e) => e.id === m.id)),
    ];
    return combined.map((m) => enrichMoleculeMetadata(m));
  }, [molecules]);

  const [leftTab, setLeftTab] = useState("library"); // "library" | "build"
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(enrichedCatalog.find(m => m.id === initialId)?.id || enrichedCatalog[0]?.id || "");
  const [renderStyle, setRenderStyle] = useState("ball_stick"); // "ball_stick" | "spacefill" | "electrostatic"
  const [showHydrogens, setShowHydrogens] = useState(true);
  const [showAtomBadges, setShowAtomBadges] = useState(true);
  const [studioLightBg, setStudioLightBg] = useState(true); // Crisp daylight studio like video_1!
  const [vibrateIR, setVibrateIR] = useState(false);
  const [pickedAtoms, setPickedAtoms] = useState([]);

  // Mastery tracking (EXPLORED | MASTERED | REVIEW)
  const [masteryMap, setMasteryMap] = useState(() => ({
    [selectedId]: "explored",
  }));

  // Step-by-step IUPAC Naming Walkthrough state
  const [walkthroughStep, setWalkthroughStep] = useState(-1); // -1 = inactive, 0..N = active step

  // Interactive Quiz ("Quiz me") state
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState(null);
  const [quizScore, setQuizScore] = useState(0);

  // "Build a Molecule" 3D Constructor state
  const [buildEl, setBuildEl] = useState("C");
  const [buildOrder, setBuildOrder] = useState(1);
  const [builderHeavy, setBuilderHeavy] = useState({
    atoms: [
      { el: "C", x: -0.75, y: -0.22, z: 0 },
      { el: "C", x: 0.75, y: 0.28, z: 0 },
    ],
    bonds: [[0, 1, 1]],
  });

  const builtMolecule = useMemo(
    () => buildCustomMoleculeWithHydrogens(builderHeavy.atoms, builderHeavy.bonds),
    [builderHeavy]
  );

  // Group filtered library molecules by uppercase chemical class header (video_1 sidebar!)
  const groupedLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map();
    for (const m of enrichedCatalog) {
      if (
        q &&
        !String(m.name_kk || "").toLowerCase().includes(q) &&
        !String(m.formula || "").toLowerCase().includes(q) &&
        !String(m.iupac_en || "").toLowerCase().includes(q)
      ) {
        continue;
      }
      const key = m.classHeader_kk || "МОЛЕКУЛАЛАР";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    return Array.from(groups.entries());
  }, [enrichedCatalog, search]);

  const activeMol = useMemo(() => {
    if (leftTab === "build") return builtMolecule;
    return enrichedCatalog.find((m) => m.id === selectedId) || enrichedCatalog[0];
  }, [builtMolecule, enrichedCatalog, leftTab, selectedId]);

  const selectLibraryMolecule = (molId) => {
    setSelectedId(molId);
    setLeftTab("library");
    setPickedAtoms([]);
    setWalkthroughStep(-1);
    setQuizOpen(false);
    setMasteryMap((prev) => ({
      ...prev,
      [molId]: prev[molId] || "explored",
    }));
  };

  // Grow new heavy atom attached to clicked heavy atom in "Build a Molecule" mode!
  const attachBuilderAtom = (parentIdx = builderHeavy.atoms.length - 1) => {
    setBuilderHeavy((prev) => {
      const idx = Math.max(0, Math.min(prev.atoms.length - 1, parentIdx));
      const p = prev.atoms[idx];
      if (!p) {
        return { atoms: [{ el: buildEl, x: 0, y: 0, z: 0 }], bonds: [] };
      }
      let used = 0;
      prev.bonds.forEach(([u, v, o = 1]) => {
        if (u === idx || v === idx) used += o;
      });
      const maxP = VALENCE_MAX[p.el] || 4;
      const maxNew = VALENCE_MAX[buildEl] || 4;
      const order = Math.min(buildOrder, maxP - used, maxNew);
      if (order < 1) return prev; // Valence full!

      const n = prev.atoms.length;
      const angle = n * 1.15;
      const zigY = n % 2 === 0 ? 0.52 : -0.52;
      const zigZ = (n % 3 - 1) * 0.38;
      const newAtom = {
        el: buildEl,
        x: Number((p.x + Math.cos(angle * 0.45) * 1.32 + 0.55).toFixed(3)),
        y: Number((p.y + zigY).toFixed(3)),
        z: Number((p.z + zigZ).toFixed(3)),
      };
      return {
        atoms: [...prev.atoms, newAtom],
        bonds: [...prev.bonds, [idx, n, order]],
      };
    });
  };

  const attachPicked = useEffectEvent(attachBuilderAtom);

  // Highlighted atoms during IUPAC "Walk me through" stepper
  const highlightedAtoms = useMemo(() => {
    if (walkthroughStep < 0 || !activeMol?.namingSteps_kk) return [];
    return activeMol.namingSteps_kk[walkthroughStep]?.highlightAtoms || activeMol.parentChain || [];
  }, [activeMol, walkthroughStep]);

  // Geometry measurement (2 atoms = Å distance, 3 atoms = ° bond angle)
  const geometryMeasurement = useMemo(() => {
    if (!activeMol?.atoms || pickedAtoms.length < 2) return null;
    const atoms = activeMol.atoms;
    if (pickedAtoms.length === 2) {
      const a = atoms[pickedAtoms[0]];
      const b = atoms[pickedAtoms[1]];
      if (!a || !b) return null;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      return `${a.el}(#${pickedAtoms[0] + 1}) – ${b.el}(#${pickedAtoms[1] + 1}): ${d.toFixed(3)} Å`;
    }
    if (pickedAtoms.length >= 3) {
      const a = atoms[pickedAtoms[0]];
      const b = atoms[pickedAtoms[1]];
      const c = atoms[pickedAtoms[2]];
      if (!a || !b || !c) return null;
      const v1 = new THREE.Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
      const v2 = new THREE.Vector3(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
      const deg = (Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * 180) / Math.PI;
      return `∠ ${a.el}–${b.el}–${c.el}: ${deg.toFixed(1)}°`;
    }
    return null;
  }, [activeMol, pickedAtoms]);

  const mountRef = useRef(null);
  const molSceneRef = useRef(null);
  const renderStyleRef = useRef(renderStyle);
  useEffect(() => {
    renderStyleRef.current = renderStyle;
  }, [renderStyle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !activeMol?.atoms) return undefined;

    const width = container.clientWidth || 680;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(studioLightBg ? 0xf3f6fa : 0x0b1120);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);
    const renderer = createSafeRenderer(container, { antialias: true });
    if (!renderer) return undefined;
    const envTex = createStudioSoftboxEnv(renderer, studioLightBg);
    scene.environment = envTex;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = studioLightBg ? 1.04 : 1.1;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    scene.add(new THREE.AmbientLight(0xffffff, studioLightBg ? 1.25 : 0.85));
    const dir1 = new THREE.DirectionalLight(0xffffff, studioLightBg ? 1.75 : 2.0);
    dir1.position.set(5, 7, 6);
    const dir2 = new THREE.DirectionalLight(0x38bdf8, studioLightBg ? 0.45 : 0.95);
    dir2.position.set(-5, -3, -4);
    scene.add(dir1, dir2);

    const molGroup = new THREE.Group();
    const bondsGroup = new THREE.Group();
    const badgesGroup = new THREE.Group();
    molGroup.add(bondsGroup, badgesGroup);
    scene.add(molGroup);

    const atoms = activeMol.atoms;
    const centroid = new THREE.Vector3();
    atoms.forEach((a) => centroid.add(new THREE.Vector3(a.x, a.y, a.z)));
    if (atoms.length > 0) centroid.divideScalar(atoms.length);

    let maxSpan = 1.6;
    const centeredCoords = atoms.map((a) => {
      const v = new THREE.Vector3(a.x - centroid.x, a.y - centroid.y, a.z - centroid.z);
      maxSpan = Math.max(maxSpan, v.length());
      return v;
    });
    // Generous StudyFetch breathing room around the 3D molecule!
    camera.position.set(0, maxSpan * 0.32 + 0.5, maxSpan * 3.55 + 3.9);

    const hiSet = new Set(highlightedAtoms);
    const parentChain = activeMol.parentChain || [];
    const atomMeshes = [];
    const unitSphereGeo = new THREE.SphereGeometry(1, 36, 36);
    const curStyle = renderStyleRef.current;

    atoms.forEach((atom, idx) => {
      if (!showHydrogens && atom.el === "H" && atoms.length > 3) return;

      const baseR = COVALENT_RADII_ANG[atom.el] || 0.92;
      const ballR = Math.max(0.24, baseR * 0.46);
      const spaceR = baseR * 1.34;
      const initR = curStyle === "spacefill" ? spaceR : ballR;

      const cpkHex =
        atom.el === "C"
          ? "#263040"
          : atom.el === "H"
          ? "#f8fafc"
          : CPK_COLORS[atom.el] || "#38bdf8";

      const q = atom.charge_partial ?? 0;
      const elecHex = q > 0.08 ? "#3b82f6" : q < -0.08 ? "#ef4444" : "#cbd5e1";
      const hexColor = curStyle === "electrostatic" ? elecHex : cpkHex;

      const isPicked = pickedAtoms.includes(idx);
      const isWalkHi = hiSet.has(idx);

      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hexColor),
        roughness: atom.el === "H" ? 0.22 : 0.24,
        metalness: 0.06,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.65,
        emissive: isWalkHi
          ? new THREE.Color(0x0d9488)
          : isPicked
          ? new THREE.Color(0xd97706)
          : new THREE.Color(0x000000),
        emissiveIntensity: isWalkHi ? 0.55 : isPicked ? 0.65 : 0,
      });
      const mesh = new THREE.Mesh(unitSphereGeo, mat);
      mesh.scale.setScalar(initR);
      mesh.position.copy(centeredCoords[idx]);
      mesh.userData = {
        atomIndex: idx,
        el: atom.el,
        basePos: centeredCoords[idx].clone(),
        ballR,
        spaceR,
        cpkHex,
        elecHex,
      };
      molGroup.add(mesh);
      atomMeshes.push(mesh);

      // Billboarded Atom Symbol Badge ("C", "H", "O") or Chain Number ("C1..C6")
      const chainPos = parentChain.indexOf(idx);
      if (walkthroughStep >= 0 && chainPos >= 0) {
        const sp = makeAtomLabelSprite(`C${chainPos + 1}`, !studioLightBg, true, atom.el);
        sp.position.copy(centeredCoords[idx]).add(new THREE.Vector3(0, ballR + 0.28, 0));
        molGroup.add(sp);
      } else if (showAtomBadges) {
        const sp = makeAtomLabelSprite(atom.el, !studioLightBg, false, atom.el);
        sp.position.copy(centeredCoords[idx]).add(new THREE.Vector3(0, 0, ballR * 0.92));
        badgesGroup.add(sp);
      }
    });
    badgesGroup.visible = showAtomBadges && curStyle !== "spacefill";

    // Bonds
    const bonds = activeMol.bonds || [];
    const defaultBondMat = new THREE.MeshStandardMaterial({
      color: studioLightBg ? 0x94a3b8 : 0x64748b,
      roughness: 0.32,
      metalness: 0.22,
    });
    const hiBondMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.25,
      metalness: 0.2,
      emissive: new THREE.Color(0x0d9488),
      emissiveIntensity: 0.35,
    });

    for (const [i, j, order = 1] of bonds) {
      if (!showHydrogens && atoms.length > 3 && (atoms[i]?.el === "H" || atoms[j]?.el === "H")) {
        continue;
      }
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
      const offsets = count === 1 ? [0] : count === 2 ? [-0.086, 0.086] : [-0.118, 0, 0.118];
      const useHi = hiSet.has(i) && hiSet.has(j);

      for (const off of offsets) {
        const bGeo = new THREE.CylinderGeometry(cylR, cylR, len, 14);
        const bMesh = new THREE.Mesh(bGeo, useHi ? hiBondMat : defaultBondMat);
        bMesh.position.copy(p1).addScaledVector(dir, 0.5).addScaledVector(perp, off);
        bMesh.quaternion.copy(quat);
        bondsGroup.add(bMesh);
      }
    }
    bondsGroup.visible = curStyle !== "spacefill";

    molSceneRef.current = { atomMeshes, bondsGroup, badgesGroup };

    // Raycast Atom Click (In "Build" mode: grows a new bonded atom; in "Library" mode: measures Å / °!)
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
        if (leftTab === "build" && aIdx < builderHeavy.atoms.length) {
          attachPicked(aIdx);
        } else {
          setPickedAtoms((prev) => {
            if (prev.includes(aIdx)) return prev.filter((x) => x !== aIdx);
            if (prev.length >= 3) return [aIdx];
            return [...prev, aIdx];
          });
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    let rafId = 0;
    const t0 = performance.now();
    const animate = (now) => {
      const t = (now - t0) / 1000;
      if (walkthroughStep < 0 && leftTab !== "build") {
        molGroup.rotation.y = t * 0.22;
      }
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
      const nw = container.clientWidth || 680;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      molSceneRef.current = null;
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      cancelAnimationFrame(rafId);
      unitSphereGeo.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [
    activeMol,
    builderHeavy.atoms.length,
    highlightedAtoms,
    leftTab,
    pickedAtoms,
    showAtomBadges,
    showHydrogens,
    studioLightBg,
    vibrateIR,
    walkthroughStep,
  ]);

  // Smooth GSAP Morph between Ball-and-Stick and Space-Filling CPK (exact StudyFetch video_1 feel!)
  useEffect(() => {
    const ms = molSceneRef.current;
    if (!ms) return;
    const isSpace = renderStyle === "spacefill";
    const isElec = renderStyle === "electrostatic";
    ms.bondsGroup.visible = !isSpace;
    ms.badgesGroup.visible = showAtomBadges && !isSpace;

    ms.atomMeshes.forEach((m) => {
      const targetR = isSpace ? m.userData.spaceR : m.userData.ballR;
      gsap.to(m.scale, {
        x: targetR,
        y: targetR,
        z: targetR,
        duration: 0.4,
        ease: "back.out(1.25)",
      });
      const targetColor = new THREE.Color(isElec ? m.userData.elecHex : m.userData.cpkHex);
      m.material.color.copy(targetColor);
    });
  }, [renderStyle, showAtomBadges]);

  if (!activeMol) return null;

  const currentMastery = masteryMap[activeMol.id] || "explored";
  const currentQuiz = activeMol.quizQuestions?.[quizIdx] || null;

  return (
    <div className="sf-mol-studio-grid">
      {/* 1. LEFT SIDEBAR: LIBRARY | BUILD A MOLECULE (video_1 layout!) */}
      <aside className="sf-left-panel">
        <div className="sf-left-tabs">
          <button
            type="button"
            className={`sf-left-tab ${leftTab === "library" ? "is-active" : ""}`}
            onClick={() => setLeftTab("library")}
          >
            <Library size={15} />
            <span>Кітапхана</span>
          </button>
          <button
            type="button"
            className={`sf-left-tab ${leftTab === "build" ? "is-active" : ""}`}
            onClick={() => {
              setLeftTab("build");
              setWalkthroughStep(-1);
            }}
          >
            <Hammer size={15} />
            <span>Құрастыру</span>
          </button>
        </div>

        {leftTab === "library" ? (
          <>
            <div className="sf-search-box">
              <Search size={15} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Молекула іздеу (гексан, C6H12…)"
              />
            </div>

            <div className="sf-library-scroll">
              {groupedLibrary.map(([header, items]) => (
                <div key={header} className="sf-lib-group">
                  <div className="sf-lib-group-header">{header}</div>
                  {items.map((m) => {
                    const active = m.id === activeMol.id && leftTab === "library";
                    const st = masteryMap[m.id];
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`sf-lib-item ${active ? "is-active" : ""}`}
                        onClick={() => selectLibraryMolecule(m.id)}
                      >
                        <span className="sf-lib-name">
                          {st === "mastered" && <span className="sf-dot mastered" />}
                          {st === "review" && <span className="sf-dot review" />}
                          {m.name_kk.replace(/\s+\([^)]*\)\s*$/, "").trim() || m.name_kk}
                        </span>
                        <span className="sf-lib-formula chem-mono">{m.formula}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </>
        ) : (
          /* BUILD A MOLECULE 3D CONSTRUCTOR */
          <div className="sf-builder-pane">
            <div className="sf-builder-section">
              <span className="sf-label">1. Элемент таңдау</span>
              <div className="sf-el-grid">
                {["C", "O", "N", "Cl", "F", "S"].map((el) => (
                  <button
                    key={el}
                    type="button"
                    className={`sf-el-btn chem-mono ${buildEl === el ? "is-active" : ""}`}
                    onClick={() => setBuildEl(el)}
                  >
                    {el}
                  </button>
                ))}
              </div>
            </div>

            <div className="sf-builder-section">
              <span className="sf-label">2. Байланыс еселігі</span>
              <div className="sf-bond-grid">
                {[
                  { o: 1, label: "— Бірлік" },
                  { o: 2, label: "= Қос" },
                  { o: 3, label: "≡ Үштік" },
                ].map((b) => (
                  <button
                    key={b.o}
                    type="button"
                    className={`sf-bond-btn ${buildOrder === b.o ? "is-active" : ""}`}
                    onClick={() => setBuildOrder(b.o)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => attachBuilderAtom(builderHeavy.atoms.length - 1)}
            >
              <Plus size={16} /> Жаңа {buildEl} атомын жалғау
            </button>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, justifyContent: "center", fontSize: "0.8rem" }}
                onClick={() =>
                  setBuilderHeavy({
                    atoms: [{ el: "C", x: 0, y: 0, z: 0 }],
                    bonds: [],
                  })
                }
              >
                <RotateCcw size={14} /> Метаннан бастау
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, justifyContent: "center", fontSize: "0.8rem" }}
                onClick={() => {
                  const r = 1.39;
                  const ring = Array.from({ length: 6 }, (_, k) => ({
                    el: "C",
                    x: Number((Math.cos((k * Math.PI) / 3) * r).toFixed(3)),
                    y: Number((Math.sin((k * Math.PI) / 3) * r).toFixed(3)),
                    z: 0,
                  }));
                  setBuilderHeavy({
                    atoms: ring,
                    bonds: [
                      [0, 1, 2],
                      [1, 2, 1],
                      [2, 3, 2],
                      [3, 4, 1],
                      [4, 5, 2],
                      [5, 0, 1],
                    ],
                  });
                }}
              >
                Бензол сақинасы
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* 2. CENTER 3D VIEWPORT WITH 2D SKELETAL OVERLAY & BOTTOM PILL CONTROLS */}
      <div className="mobile-molecule"><strong>{activeMol.name_kk}</strong> <span className="chem-mono">{activeMol.formula}</span></div>
      <section className={`sf-center-stage ${studioLightBg ? "is-light" : "is-dark"}`}>
        {/* Floating Top-Left 2D Skeletal Formula Card (video_1!) */}
        <SkeletalFormula2D
          molecule={activeMol}
          highlightedIndices={highlightedAtoms}
          showNumbering={walkthroughStep >= 0}
        />

        {/* Top-Center StudyFetch Class / Name / Formula Header (video_1!) */}
        <div className="sf-stage-top-center">
          <span className="sf-stage-class">{activeMol.classHeader_kk || activeMol.category_kk}</span>
          <strong>{activeMol.name_kk.replace(/\s+\([^)]*\)\s*$/, "").trim()}</strong>
          <em className="chem-mono">{activeMol.formula}</em>
        </div>

        {/* Top-Right CPK Element Legend + Studio Theme + Measurement Badge */}
        <div className="sf-stage-top-right">
          {geometryMeasurement && (
            <span className="sf-measure-pill chem-mono">{geometryMeasurement}</span>
          )}
          <div className="sf-cpk-legend chem-mono">
            {Array.from(new Set((activeMol.atoms || []).map((a) => a.el))).map((el) => {
              const dot =
                el === "C" ? "#263040" : el === "H" ? "#ffffff" : CPK_COLORS[el] || "#38bdf8";
              return (
                <span key={el} className="sf-cpk-chip">
                  <i
                    style={{
                      background: dot,
                      borderColor: el === "H" ? "#94a3b8" : dot,
                    }}
                  />
                  {el}
                </span>
              );
            })}
          </div>
          <button
            type="button"
            className="sf-icon-pill"
            onClick={() => setStudioLightBg((v) => !v)}
            title="Сахна фонын ауыстыру (Ашық / Қараңғы)"
          >
            {studioLightBg ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>

        <div ref={mountRef} className="sf-webgl-mount" />

        {/* Bottom Floating Pill Controls (Ball & stick | Space-filling | Hydrogens | Atoms — video_1!) */}
        <div className="sf-bottom-pill-bar">
          <div className="sf-seg-group">
            <button
              type="button"
              className={renderStyle === "ball_stick" ? "is-active" : ""}
              onClick={() => setRenderStyle("ball_stick")}
            >
              Шар-өзекше
            </button>
            <button
              type="button"
              className={renderStyle === "spacefill" ? "is-active" : ""}
              onClick={() => setRenderStyle("spacefill")}
            >
              Кеңістіктік (CPK)
            </button>
            <button
              type="button"
              className={renderStyle === "electrostatic" ? "is-active" : ""}
              onClick={() => setRenderStyle("electrostatic")}
            >
              Диполь δ+δ−
            </button>
          </div>

          <button
            type="button"
            className={`sf-toggle-pill ${showHydrogens ? "is-on" : ""}`}
            onClick={() => setShowHydrogens((v) => !v)}
          >
            Сутектер (H)
          </button>

          <button
            type="button"
            className={`sf-toggle-pill ${showAtomBadges ? "is-on" : ""}`}
            onClick={() => setShowAtomBadges((v) => !v)}
          >
            Атомдар
          </button>

          <button
            type="button"
            className={`sf-toggle-pill ${vibrateIR ? "is-on" : ""}`}
            onClick={() => setVibrateIR((v) => !v)}
          >
            ИҚ тербеліс
          </button>
        </div>
      </section>

      {/* 3. RIGHT INSPECTOR PANEL: MASTERY + FUNCTIONAL GROUPS + IUPAC WALKTHROUGH + QUIZ ME */}
      <aside className="sf-right-inspector">
        {/* Top Mastery Strip + Quiz Me CTA (video_1 top-right!) */}
        <div className="sf-mastery-row">
          <div className="sf-mastery-pills">
            {[
              { id: "explored", label: "ЗЕРТТЕЛДІ" },
              { id: "mastered", label: "МЕҢГЕРІЛДІ" },
              { id: "review", label: "ҚАЙТАЛАУ" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                className={`sf-status-pill ${st.id} ${currentMastery === st.id ? "is-active" : ""}`}
                onClick={() =>
                  setMasteryMap((prev) => ({ ...prev, [activeMol.id]: st.id }))
                }
              >
                {st.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="sf-quiz-trigger-btn"
            onClick={() => {
              setQuizOpen((v) => !v);
              setQuizIdx(0);
              setQuizPicked(null);
            }}
          >
            <HelpCircle size={14} /> Мені тексер
          </button>
        </div>

        {/* Molecule Heading & Core Formula Metrics */}
        <div>
          <h2 className="sf-mol-title">{activeMol.name_kk}</h2>
          <div className="sf-mol-subtitle">{activeMol.iupac_en}</div>
        </div>

        <div className="sf-metrics-2col">
          <div className="sf-metric-box">
            <span>Формуласы</span>
            <strong className="chem-mono">{activeMol.formula}</strong>
          </div>
          <div className="sf-metric-box">
            <span>Молярлық масса</span>
            <strong className="chem-mono">{activeMol.molar_mass} г/моль</strong>
          </div>
          <div className="sf-metric-box">
            <span>Гибридтенуі</span>
            <strong className="chem-mono">{activeMol.hybridization || "sp³"}</strong>
          </div>
          <div className="sf-metric-box">
            <span>Бұрышы / μ</span>
            <strong className="chem-mono">
              {activeMol.bond_angle_deg || 109.5}° · {activeMol.dipole_debye ?? 0} D
            </strong>
          </div>
        </div>

        {/* Functional Groups & Stereocenter */}
        <div className="sf-info-block">
          <div className="sf-block-header">ФУНКЦИОНАЛДЫҚ ТОПТАР</div>
          <div className="sf-chip-wrap">
            {(activeMol.functional_groups_kk || []).map((fg) => (
              <span key={fg} className="sf-fg-chip">
                {fg}
              </span>
            ))}
          </div>
        </div>

        {activeMol.stereocenter_kk && (
          <div className="sf-info-block stereocenter">
            <div className="sf-block-header">СТЕРЕООРТАЛЫҚ (R/S)</div>
            <p>{activeMol.stereocenter_kk}</p>
          </div>
        )}

        {/* HOW IT'S NAMED + "Walk me through" interactive 3D Chain Highlighter! */}
        <div className="sf-info-block">
          <div className="sf-block-row">
            <span className="sf-block-header">ҚАЛАЙ АТАЛАДЫ (IUPAC)</span>
            <button
              type="button"
              className={`sf-walk-btn ${walkthroughStep >= 0 ? "is-active" : ""}`}
              onClick={() =>
                setWalkthroughStep((s) =>
                  s < 0
                    ? 0
                    : s + 1 >= (activeMol.namingSteps_kk?.length || 4)
                    ? -1
                    : s + 1
                )
              }
            >
              <Sparkles size={13} />
              {walkthroughStep < 0
                ? "Қадамдап көрсет"
                : `Келесі қадам (${walkthroughStep + 1}/${activeMol.namingSteps_kk?.length || 4})`}
            </button>
          </div>

          <div className="sf-steps-list">
            {(activeMol.namingSteps_kk || []).map((st, idx) => (
              <button
                key={st.title}
                type="button"
                className={`sf-step-card ${walkthroughStep === idx ? "is-current" : ""}`}
                onClick={() => setWalkthroughStep(walkthroughStep === idx ? -1 : idx)}
              >
                <div className="sf-step-title">
                  <span>{st.title}</span>
                  <ChevronRight size={14} />
                </div>
                {(walkthroughStep === idx || walkthroughStep < 0) && (
                  <p className="sf-step-detail">{st.detail}</p>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* INLINE QUIZ ME CARD */}
        {quizOpen && currentQuiz && (
          <div className="sf-quiz-card">
            <div className="sf-block-row">
              <span className="sf-block-header">
                ТЕСТ · СҰРАҚ {quizIdx + 1}/{activeMol.quizQuestions.length}
              </span>
              <span className="chem-mono" style={{ fontSize: "0.75rem" }}>
                Ұпай: {quizScore}
              </span>
            </div>
            <p className="sf-quiz-q">{currentQuiz.q}</p>
            <div className="sf-quiz-opts">
              {currentQuiz.options.map((opt, oi) => {
                const chosen = quizPicked === oi;
                const isRight = oi === currentQuiz.correct;
                const cls =
                  quizPicked === null
                    ? ""
                    : isRight
                    ? "is-correct"
                    : chosen
                    ? "is-wrong"
                    : "";
                return (
                  <button
                    key={opt + oi}
                    type="button"
                    className={`sf-quiz-opt ${cls}`}
                    disabled={quizPicked !== null}
                    onClick={() => {
                      setQuizPicked(oi);
                      if (oi === currentQuiz.correct) {
                        setQuizScore((s) => s + 1);
                        if (quizIdx + 1 === activeMol.quizQuestions.length) {
                          setMasteryMap((prev) => ({
                            ...prev,
                            [activeMol.id]: "mastered",
                          }));
                        }
                      }
                    }}
                  >
                    <span>{opt}</span>
                    {quizPicked !== null && isRight && <CheckCircle2 size={15} />}
                  </button>
                );
              })}
            </div>
            {quizPicked !== null && (
              <div className="sf-quiz-foot">
                <p>{currentQuiz.explain}</p>
                {quizIdx + 1 < activeMol.quizQuestions.length ? (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                    onClick={() => {
                      setQuizIdx((i) => i + 1);
                      setQuizPicked(null);
                    }}
                  >
                    Келесі сұрақ →
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                    onClick={() => setQuizOpen(false)}
                  >
                    Аяқтау (Меңгерілді!)
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <p className="sf-mol-desc">{activeMol.description_kk}</p>
      </aside>
    </div>
  );
}
