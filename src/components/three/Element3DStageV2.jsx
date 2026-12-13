import {elementPhase} from "../../engines/elementPhase.js";
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createSafeRenderer } from "./safeRenderer.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

function evalOrbitalDensity(l, x, y, z) {
  const r2 = x * x + y * y + z * z;
  const r = Math.sqrt(r2);
  if (r < 1e-4) return { prob: 0, sign: 1 };

  let angular = 1;
  if (l === 0) {
    // s-orbital (spherical with radial node visual)
    angular = (1 - 0.32 * r);
  } else if (l === 1) {
    // p_z dumbbell
    angular = z / r;
  } else if (l === 2) {
    // d_(x^2 - y^2) cloverleaf
    angular = (x * x - y * y) / (r2 + 1e-5);
  } else {
    // f_(xyz) octupolar 8-lobe orbital
    angular = (2.2 * x * y * z) / (r2 * r + 1e-5);
  }

  const radial = Math.pow(r, l) * Math.exp(-r / (1.05 + 0.35 * l));
  const psi = radial * angular;
  return { prob: psi * psi, sign: psi >= 0 ? 1 : -1 };
}

function buildCrystalPositions(latticeName) {
  const key = String(latticeName || "FCC").toUpperCase();
  const pts = [];
  // Corner atoms of unit cell [-1, 1]^3
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        pts.push([x, y, z]);
      }
    }
  }
  if (key.includes("BCC") || key.includes("BODY")) {
    pts.push([0, 0, 0]);
  } else if (key.includes("DIAMOND") || key.includes("TETRAHEDRAL")) {
    pts.push([0, 1, 1], [0, -1, -1], [1, 0, 1], [-1, 0, -1], [1, 1, 0], [-1, -1, 0]);
    pts.push([-0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, 0.5, 0.5]);
  } else if (key.includes("HCP") || key.includes("HEX")) {
    pts.length = 0;
    for (const z of [-1.1, 1.1]) {
      pts.push([0, z, 0]);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        pts.push([1.15 * Math.cos(a), z, 1.15 * Math.sin(a)]);
      }
    }
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + Math.PI / 6;
      pts.push([0.66 * Math.cos(a), 0, 0.66 * Math.sin(a)]);
    }
  } else if (!key.includes("SIMPLE") && !key.includes("MONO")) {
    // Default FCC face centers
    pts.push([1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]);
  }
  return pts;
}

export default function Element3DStageV2({ element, temperatureK = 298 }) {
  const mountRef = useRef(null);
  const [viewMode, setViewMode] = useState("specimen");
  const [showMillerPlane, setShowMillerPlane] = useState(false);

  const meltK = element?.melt;
  const activePhase = elementPhase(element,temperatureK).name;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !element || (viewMode==="specimen" && activePhase==="Дерек жеткіліксіз")) return undefined;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.45, 5.2);

    const renderer = createSafeRenderer(container, { antialias: true, alpha: true });
    if (!renderer) return undefined; // WebGL2 жоқ — орнына түсіндірме көрсетілді
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 11.0;

    const amb = new THREE.AmbientLight(0xdbeafe, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4.5, 6.2, 5.0);
    const rimLight = new THREE.PointLight(0x14b8a6, 2.4, 18);
    rimLight.position.set(-4.2, 2.5, -3.5);
    const warmLight = new THREE.PointLight(0xf59e0b, 1.4, 16);
    warmLight.position.set(3.5, -2.5, 3.0);
    scene.add(amb, keyLight, rimLight, warmLight);

    const root = new THREE.Group();
    scene.add(root);

    const primaryHex = element.specimen_color || element.cpk_hex || "#94a3b8";
    const baseColor = new THREE.Color(primaryHex);

    const dynamicUpdaters = [];

    if (viewMode === "specimen") {
      // Pedestal ring
      const pedGeo = new THREE.CylinderGeometry(1.75, 1.9, 0.12, 48);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x172130, metalness: 0.55, roughness: 0.35 });
      const ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.y = -1.35;
      scene.add(ped);

      if (activePhase === "Қатты") {
        const isMetal =
          element.block === "d" ||
          element.block === "f" ||
          String(element.category || "").includes("metal");
        const geo = isMetal
          ? new THREE.DodecahedronGeometry(1.22, 1)
          : new THREE.OctahedronGeometry(1.25, 1);

        // Subtle crystalline facet displacement
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          const n = 1 + 0.08 * Math.sin(vx * 3.7 + element.number) * Math.cos(vy * 3.1 - vz * 2.4);
          pos.setXYZ(i, vx * n, vy * n, vz * n);
        }
        geo.computeVertexNormals();

        const glowRatio = meltK ? Math.max(0, (temperatureK - 0.65 * meltK) / (0.35 * meltK)) : 0;
        const mat = new THREE.MeshPhysicalMaterial({
          color: baseColor,
          metalness: isMetal ? 0.86 : 0.15,
          roughness: isMetal ? 0.22 : 0.34,
          clearcoat: isMetal ? 0.25 : 0.65,
          emissive: new THREE.Color(0xff5500),
          emissiveIntensity: Math.min(1.4, glowRatio * 0.9),
        });
        const mesh = new THREE.Mesh(geo, mat);
        root.add(mesh);
        dynamicUpdaters.push((t) => {
          mesh.rotation.y = t * 0.35;
          mesh.rotation.x = Math.sin(t * 0.5) * 0.12;
        });
      } else if (activePhase === "Сұйық") {
        // Borosilicate laboratory ampoule + dynamic liquid meniscus
        const ampGeo = new THREE.CylinderGeometry(0.88, 0.88, 2.35, 40, 1, true);
        const ampMat = new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          transparent: true,
          opacity: 0.28,
          roughness: 0.05,
          metalness: 0.05,
          side: THREE.DoubleSide,
        });
        const amp = new THREE.Mesh(ampGeo, ampMat);
        root.add(amp);

        const liqGeo = new THREE.CylinderGeometry(0.82, 0.82, 1.35, 40);
        const isLiquidMetal = element.symbol === "Hg" || element.symbol === "Ga" || element.symbol === "Cs" || meltK > 450;
        const liqMat = new THREE.MeshPhysicalMaterial({
          color: baseColor,
          metalness: isLiquidMetal ? 0.92 : 0.08,
          roughness: isLiquidMetal ? 0.08 : 0.14,
          transparent: !isLiquidMetal,
          opacity: isLiquidMetal ? 1.0 : 0.84,
          emissive: temperatureK > 900 ? new THREE.Color(0xf97316) : baseColor,
          emissiveIntensity: temperatureK > 900 ? 0.55 : 0.08,
        });
        const liq = new THREE.Mesh(liqGeo, liqMat);
        liq.position.y = -0.42;
        root.add(liq);

        dynamicUpdaters.push((t) => {
          root.rotation.y = t * 0.28;
          liq.rotation.z = Math.sin(t * 2.1) * 0.04;
        });
      } else {
        // Gas glass vial + kinetic gas atoms
        const tubeGeo = new THREE.CapsuleGeometry(0.75, 1.5, 16, 36);
        const tubeMat = new THREE.MeshPhysicalMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.22,
          roughness: 0.06,
        });
        root.add(new THREE.Mesh(tubeGeo, tubeMat));

        const coreGlowGeo = new THREE.CapsuleGeometry(0.42, 1.28, 12, 24);
        const glowColor = new THREE.Color(element.flame_color || element.specimen_color || "#38bdf8");
        const coreMat = new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity: 0.28,
        });
        const coreMesh = new THREE.Mesh(coreGlowGeo, coreMat);
        root.add(coreMesh);

        const pCount = 140;
        const pGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(pCount * 3);
        const pVel = [];
        for (let i = 0; i < pCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * 0.56;
          pPos[i * 3] = Math.cos(ang) * rad;
          pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.85;
          pPos[i * 3 + 2] = Math.sin(ang) * rad;
          pVel.push((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.04);
        }
        pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
        const pMat = new THREE.PointsMaterial({
          color: glowColor,
          size: 0.065,
          transparent: true,
          opacity: 0.92,
        });
        const pts = new THREE.Points(pGeo, pMat);
        root.add(pts);

        dynamicUpdaters.push((t) => {
          root.rotation.y = t * 0.25;
          coreMat.opacity = (0.22) + Math.sin(t * 6.0) * 0.08;
          const arr = pGeo.attributes.position.array;
          const speedMult = 1.0;
          for (let i = 0; i < pCount; i++) {
            arr[i * 3] += pVel[i * 3] * speedMult;
            arr[i * 3 + 1] += pVel[i * 3 + 1] * speedMult;
            arr[i * 3 + 2] += pVel[i * 3 + 2] * speedMult;
            const rHoriz = Math.hypot(arr[i * 3], arr[i * 3 + 2]);
            if (rHoriz > 0.58) {
              pVel[i * 3] *= -1;
              pVel[i * 3 + 2] *= -1;
            }
            if (Math.abs(arr[i * 3 + 1]) > 0.95) {
              pVel[i * 3 + 1] *= -1;
            }
          }
          pGeo.attributes.position.needsUpdate = true;
        });
      }
    } else if (viewMode === "orbital") {
      // 3D Spherical Harmonics Quantum Probability Cloud (s, p, d, f)
      const blockMap = { s: 0, p: 1, d: 2, f: 3 };
      const lVal = blockMap[element.block] ?? 1;
      const targetPts = 3600;
      const posArr = new Float32Array(targetPts * 3);
      const colArr = new Float32Array(targetPts * 3);
      const posPhase = new THREE.Color(0x14b8a6); // +psi lobe
      const negPhase = new THREE.Color(0xe15b45); // -psi lobe

      let accepted = 0;
      let guard = 0;
      const bound = 2.35;
      while (accepted < targetPts && guard < 90000) {
        guard += 1;
        const x = (Math.random() * 2 - 1) * bound;
        const y = (Math.random() * 2 - 1) * bound;
        const z = (Math.random() * 2 - 1) * bound;
        const { prob, sign } = evalOrbitalDensity(lVal, x, y, z);
        if (Math.random() * 0.24 < prob) {
          posArr[accepted * 3] = x;
          posArr[accepted * 3 + 1] = z; // orient principal axis vertically
          posArr[accepted * 3 + 2] = y;
          const c = sign >= 0 ? posPhase : negPhase;
          colArr[accepted * 3] = c.r;
          colArr[accepted * 3 + 1] = c.g;
          colArr[accepted * 3 + 2] = c.b;
          accepted += 1;
        }
      }

      const cloudGeo = new THREE.BufferGeometry();
      cloudGeo.setAttribute("position", new THREE.BufferAttribute(posArr.slice(0, accepted * 3), 3));
      cloudGeo.setAttribute("color", new THREE.BufferAttribute(colArr.slice(0, accepted * 3), 3));
      const cloudMat = new THREE.PointsMaterial({
        size: 0.052,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
      });
      const cloud = new THREE.Points(cloudGeo, cloudMat);
      root.add(cloud);

      // Coordinate axes XYZ reference
      const axesHelper = new THREE.AxesHelper(2.0);
      root.add(axesHelper);

      dynamicUpdaters.push((t) => {
        root.rotation.y = t * 0.32;
      });
    } else if (viewMode === "lattice") {
      // 3D Bravais Crystal Unit Cell
      const pts = buildCrystalPositions(element.crystallography?.crystal_system || element.lattice);
      const atomGeo = new THREE.SphereGeometry(0.22, 24, 24);
      const atomMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        metalness: 0.65,
        roughness: 0.22,
        clearcoat: 0.35,
      });

      const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      for (const v of vecs) {
        const m = new THREE.Mesh(atomGeo, atomMat);
        m.position.copy(v);
        root.add(m);
      }

      // Nearest-neighbor coordination bonds
      const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4, roughness: 0.4 });
      for (let i = 0; i < vecs.length; i++) {
        for (let j = i + 1; j < vecs.length; j++) {
          const dist = vecs[i].distanceTo(vecs[j]);
          if (dist > 0.3 && dist <= 1.82) {
            const dir = new THREE.Vector3().subVectors(vecs[j], vecs[i]);
            const cyl = new THREE.CylinderGeometry(0.036, 0.036, dist, 12);
            const bond = new THREE.Mesh(cyl, bondMat);
            bond.position.copy(vecs[i]).addScaledVector(dir, 0.5);
            bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
            root.add(bond);
          }
        }
      }

      // Unit cell wireframe bounding box
      const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2));
      const wire = new THREE.LineSegments(
        boxEdges,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
      );
      root.add(wire);

      if (showMillerPlane) {
        // (111) crystallographic Miller plane slice
        const planeGeo = new THREE.BufferGeometry();
        const verts = new Float32Array([1, -1, -1, -1, 1, -1, -1, -1, 1]);
        planeGeo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
        planeGeo.computeVertexNormals();
        const planeMat = new THREE.MeshBasicMaterial({
          color: 0x14b8a6,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
        });
        root.add(new THREE.Mesh(planeGeo, planeMat));
      }

      dynamicUpdaters.push((t) => {
        root.rotation.y = t * 0.28;
        root.rotation.x = 0.24;
      });
    } else if (viewMode === "bohr") {
      // 3D Multi-shell Bohr Atom
      const nucGroup = new THREE.Group();
      const nucleonCount = Math.min(28, Math.max(2, Math.round(element.number * 0.5)));
      const pMat = new THREE.MeshStandardMaterial({ color: 0xe15b45, roughness: 0.3 });
      const nMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35 });
      const nGeo = new THREE.SphereGeometry(0.12, 16, 16);
      for (let i = 0; i < nucleonCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / nucleonCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const rad = nucleonCount <= 2 ? 0.08 : 0.22;
        const sp = new THREE.Mesh(nGeo, i % 2 === 0 ? pMat : nMat);
        sp.position.set(rad * Math.sin(phi) * Math.cos(theta), rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(theta));
        nucGroup.add(sp);
      }
      root.add(nucGroup);

      const shells = element.shells || [1];
      const eGeo = new THREE.SphereGeometry(0.068, 16, 16);
      const eMat = new THREE.MeshBasicMaterial({ color: 0x14b8a6 });
      const shellGroups = [];

      shells.forEach((count, sIdx) => {
        const radius = 0.58 + sIdx * 0.28;
        const sg = new THREE.Group();
        sg.rotation.x = 0.32 * ((sIdx % 3) - 1);
        sg.rotation.z = 0.24 * (sIdx % 2 === 0 ? 1 : -1);

        const ringGeo = new THREE.RingGeometry(radius - 0.012, radius + 0.012, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x475569,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        sg.add(ring);

        for (let k = 0; k < count; k++) {
          const ang = (2 * Math.PI * k) / count;
          const elMesh = new THREE.Mesh(eGeo, eMat);
          elMesh.position.set(radius * Math.cos(ang), 0, radius * Math.sin(ang));
          sg.add(elMesh);
        }
        root.add(sg);
        shellGroups.push({ sg, speed: (sIdx % 2 === 0 ? 1 : -1) * (0.9 - sIdx * 0.09) });
      });

      dynamicUpdaters.push((t) => {
        for (const item of shellGroups) {
          item.sg.rotation.y = t * item.speed;
        }
      });
    }

    let rafId = 0;
    const tStart = performance.now();
    const animate = (now) => {
      const elapsed = (now - tStart) / 1000;
      for (const fn of dynamicUpdaters) fn(elapsed);
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 560;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    // Контейнер өлшемі өзгергенде (терезе немесе бүйір панель жиылғанда) сахнаны қайта өлшеу
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(rafId);
      controls.dispose();
      scene.traverse(object=>{
        object.geometry?.dispose();
        const materials=Array.isArray(object.material)?object.material:[object.material];
        for (const material of materials){material?.map?.dispose();material?.dispose();}
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [element, viewMode, activePhase, temperatureK, meltK, showMillerPlane]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div
        className="stage-3d-frame"
        style={{ height: "380px" }}
      >
        <div className="stage-hud-top">
          <div className="station-pill-bar" role="tablist" aria-label="3D модель режимі">
            {[
              { id: "specimen", label: "3D Табиғи үлгі" },
              { id: "orbital", label: `3D Орбиталь (${element?.block || "s"}-бұлт)` },
              { id: "lattice", label: "3D Кристалл торы" },
              { id: "bohr", label: "3D Бор атомы" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={viewMode === m.id}
                className={`station-pill ${viewMode === m.id ? "is-active" : ""}`}
                onClick={() => setViewMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className="tag-badge teal">
            {temperatureK} K · {activePhase}
          </span>
        </div>

        {activePhase==="Дерек жеткіліксіз" && viewMode==="specimen" ?
          <p className="phase-note">Бұл температурадағы күйі белгісіз. Атом моделін басқа қойындыдан көре аласың.</p> :
          <div ref={mountRef} style={{ width: "100%", height: "100%" }} />}

        <div className="stage-hud-bottom">
          <span className="tag-badge">
            Тінтуірмен 360° айналдыру · Дөңгелекпен жақындату
          </span>
          {viewMode === "lattice" && (
            <button
              type="button"
              className={`btn-secondary ${showMillerPlane ? "is-active" : ""}`}
              style={{ padding: "5px 10px", fontSize: "0.78rem" }}
              onClick={() => setShowMillerPlane((v) => !v)}
            >
              Миллер (111) жазықтығы
            </button>
          )}
          {viewMode === "orbital" && (
            <span className="tag-badge">
              +ψ (көгілдір) / −ψ (маржан) толқындық фазасы
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
